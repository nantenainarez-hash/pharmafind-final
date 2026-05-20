from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db import transaction
from .models import Order, OrderItem, Prescription
from .serializers import (
    OrderSerializer, OrderCreateSerializer,
    OrderStatusSerializer, PrescriptionSerializer,
)
from medicines.models import StockItem
from pharmacies.models import Pharmacy


# ── Helper ──────────────────────────────────────────────────────────────────

def _get_pharmacy_for_user(user):
    try:
        p = user.pharmacy
        if p is None:
            raise PermissionDenied('Aucune pharmacie associée à ce compte.')
        return p
    except Exception:
        raise PermissionDenied('Aucune pharmacie associée à ce compte.')


# ══════════════════════════════════════════════════════════
#  CLIENT — passer et suivre ses commandes
# ══════════════════════════════════════════════════════════

class ClientOrderListCreateView(APIView):
    """
    GET  /api/orders/          → liste des commandes du client connecté
    POST /api/orders/          → créer une nouvelle commande
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(
            client=request.user
        ).prefetch_related('items__medicine', 'prescription').select_related('pharmacy')
        serializer = OrderSerializer(orders, many=True, context={'request': request})
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Get pharmacy
        try:
            pharmacy = Pharmacy.objects.get(id=data['pharmacy_id'])
        except Pharmacy.DoesNotExist:
            raise ValidationError({'pharmacy_id': 'Pharmacie introuvable.'})

        # Create order
        order = Order.objects.create(
            client=request.user,
            pharmacy=pharmacy,
            note=data.get('note', ''),
        )

        total = 0
        has_rx = False

        for item_data in data['items']:
            # Verify stock exists and has enough quantity
            try:
                stock = StockItem.objects.get(
                    pharmacy=pharmacy,
                    medicine_id=item_data['medicine_id'],
                )
            except StockItem.DoesNotExist:
                order.delete()
                raise ValidationError({
                    'items': f"Le médicament ID {item_data['medicine_id']} n'est pas disponible dans cette pharmacie."
                })

            if stock.quantity < item_data['quantity']:
                order.delete()
                raise ValidationError({
                    'items': f"Stock insuffisant pour '{stock.medicine.name}' (disponible: {stock.quantity})."
                })

            if stock.medicine.requires_prescription:
                has_rx = True

            unit_price = stock.price
            OrderItem.objects.create(
                order=order,
                medicine=stock.medicine,
                quantity=item_data['quantity'],
                unit_price=unit_price,
            )
            total += item_data['quantity'] * float(unit_price)

        order.total_price = total
        order.save(update_fields=['total_price'])

        return Response(
            OrderSerializer(order, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )


class ClientOrderDetailView(generics.RetrieveDestroyAPIView):
    """
    GET    /api/orders/<id>/   → détail de la commande
    DELETE /api/orders/<id>/   → annuler (seulement si pending)
    """
    serializer_class   = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(
            client=self.request.user
        ).prefetch_related('items__medicine', 'prescription').select_related('pharmacy')

    def destroy(self, request, *args, **kwargs):
        order = self.get_object()
        if order.status not in ('pending', 'confirmed'):
            raise ValidationError({'status': 'Impossible d\'annuler une commande déjà en préparation ou complétée.'})
        order.status = 'cancelled'
        order.save(update_fields=['status'])
        return Response({'detail': 'Commande annulée.'})


# ══════════════════════════════════════════════════════════
#  PRESCRIPTION — upload d'ordonnance par le client
# ══════════════════════════════════════════════════════════

class UploadPrescriptionView(APIView):
    """
    POST /api/orders/<order_id>/prescription/
    Multipart: { image: File, note?: string }
    """
    permission_classes = [permissions.IsAuthenticated]
    parser_classes     = [MultiPartParser, FormParser]

    def post(self, request, order_id):
        try:
            order = Order.objects.get(id=order_id, client=request.user)
        except Order.DoesNotExist:
            raise NotFound('Commande introuvable.')

        if order.status == 'cancelled':
            raise ValidationError({'order': 'Impossible d\'ajouter une ordonnance à une commande annulée.'})

        if hasattr(order, 'prescription'):
            # Update existing prescription
            prescription = order.prescription
            if 'image' in request.FILES:
                prescription.image = request.FILES['image']
            if 'note' in request.data:
                prescription.note = request.data['note']
            prescription.verified = False  # Reset verification on update
            prescription.save()
        else:
            if 'image' not in request.FILES:
                raise ValidationError({'image': "L'image de l'ordonnance est requise."})
            prescription = Prescription.objects.create(
                order=order,
                image=request.FILES['image'],
                note=request.data.get('note', ''),
            )

        serializer = PrescriptionSerializer(prescription, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ══════════════════════════════════════════════════════════
#  PHARMACIEN — gérer les commandes reçues
# ══════════════════════════════════════════════════════════

class PharmacistOrderListView(APIView):
    """
    GET /api/orders/pharmacy/
    ?status=pending|confirmed|ready|completed|cancelled
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        pharmacy = _get_pharmacy_for_user(request.user)
        orders = Order.objects.filter(
            pharmacy=pharmacy
        ).prefetch_related('items__medicine', 'prescription').select_related('client')

        status_filter = request.query_params.get('status')
        if status_filter:
            orders = orders.filter(status=status_filter)

        serializer = OrderSerializer(orders, many=True, context={'request': request})
        return Response({
            'count':  orders.count(),
            'orders': serializer.data,
        })


class PharmacistOrderDetailView(APIView):
    """
    GET   /api/orders/pharmacy/<id>/         → détail d'une commande
    PATCH /api/orders/pharmacy/<id>/status/  → changer le statut
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_order(self, request, order_id):
        pharmacy = _get_pharmacy_for_user(request.user)
        try:
            return Order.objects.get(id=order_id, pharmacy=pharmacy)
        except Order.DoesNotExist:
            raise NotFound('Commande introuvable.')

    def get(self, request, order_id):
        order = self._get_order(request, order_id)
        serializer = OrderSerializer(
            Order.objects.prefetch_related('items__medicine', 'prescription')
                         .select_related('client', 'pharmacy')
                         .get(id=order.id),
            context={'request': request}
        )
        return Response(serializer.data)


class PharmacistOrderStatusView(APIView):
    """PATCH /api/orders/pharmacy/<id>/status/"""
    permission_classes = [permissions.IsAuthenticated]

    ALLOWED_TRANSITIONS = {
        'pending':   ['confirmed', 'cancelled'],
        'confirmed': ['ready',     'cancelled'],
        'ready':     ['completed'],
        'completed': [],
        'cancelled': [],
    }

    @transaction.atomic
    def patch(self, request, order_id):
        pharmacy = _get_pharmacy_for_user(request.user)
        try:
            order = Order.objects.select_for_update().get(id=order_id, pharmacy=pharmacy)
        except Order.DoesNotExist:
            raise NotFound('Commande introuvable.')

        serializer = OrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data['status']

        allowed = self.ALLOWED_TRANSITIONS.get(order.status, [])
        if new_status not in allowed:
            raise ValidationError({
                'status': f"Transition '{order.status}' → '{new_status}' non autorisée."
            })

        # When confirming: deduct stock
        if new_status == 'confirmed':
            for item in order.items.select_related('medicine').all():
                try:
                    stock = StockItem.objects.select_for_update().get(
                        pharmacy=pharmacy, medicine=item.medicine
                    )
                    if stock.quantity < item.quantity:
                        raise ValidationError({
                            'stock': f"Stock insuffisant pour '{item.medicine.name}' (restant: {stock.quantity})."
                        })
                    stock.quantity -= item.quantity
                    stock.save(update_fields=['quantity'])
                except StockItem.DoesNotExist:
                    raise ValidationError({'stock': f"'{item.medicine.name}' n'est plus en stock."})

        order.status = new_status
        order.save(update_fields=['status'])

        return Response(OrderSerializer(order, context={'request': request}).data)


class PharmacistPrescriptionVerifyView(APIView):
    """PATCH /api/orders/pharmacy/<id>/prescription/verify/"""
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, order_id):
        pharmacy = _get_pharmacy_for_user(request.user)
        try:
            order = Order.objects.get(id=order_id, pharmacy=pharmacy)
        except Order.DoesNotExist:
            raise NotFound('Commande introuvable.')

        if not hasattr(order, 'prescription'):
            raise NotFound("Pas d'ordonnance pour cette commande.")

        order.prescription.verified = True
        order.prescription.save(update_fields=['verified'])
        return Response({'detail': 'Ordonnance vérifiée.'})


# ══════════════════════════════════════════════════════════
#  STATS commandes pour le tableau de bord pharmacien
# ══════════════════════════════════════════════════════════

class PharmacistOrderStatsView(APIView):
    """GET /api/orders/pharmacy/stats/"""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        pharmacy = _get_pharmacy_for_user(request.user)
        qs = Order.objects.filter(pharmacy=pharmacy)
        return Response({
            'total':     qs.count(),
            'pending':   qs.filter(status='pending').count(),
            'confirmed': qs.filter(status='confirmed').count(),
            'ready':     qs.filter(status='ready').count(),
            'completed': qs.filter(status='completed').count(),
            'cancelled': qs.filter(status='cancelled').count(),
            'rx_pending': qs.filter(
                status__in=['pending', 'confirmed'],
                items__medicine__requires_prescription=True,
                prescription__isnull=True,
            ).distinct().count(),
        })
