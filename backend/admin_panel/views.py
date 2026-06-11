"""
admin_panel/views.py
Toutes les vues API réservées à l'administrateur PharmaFind.
"""
from django.db.models import Count, Sum, Q
from django.utils import timezone
from datetime import timedelta

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response

from accounts.models import User
from pharmacies.models import Pharmacy
from medicines.models import Medicine, StockItem
from orders.models import Order

from .permissions import IsAdmin


# ═══════════════════════════════════════════════════════════════
#  TABLEAU DE BORD — statistiques globales
# ═══════════════════════════════════════════════════════════════

class AdminDashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        now = timezone.now()
        last_30 = now - timedelta(days=30)
        last_7  = now - timedelta(days=7)

        # Compteurs généraux
        total_users      = User.objects.count()
        total_clients    = User.objects.filter(role='client').count()
        total_pharmacists= User.objects.filter(role='pharmacy').count()
        total_pharmacies = Pharmacy.objects.count()
        verified_ph      = Pharmacy.objects.filter(verified=True).count()
        pending_ph       = Pharmacy.objects.filter(verified=False).count()
        total_medicines  = Medicine.objects.count()
        total_orders     = Order.objects.count()
        pending_orders   = Order.objects.filter(status='pending').count()
        completed_orders = Order.objects.filter(status='completed').count()
        cancelled_orders = Order.objects.filter(status='cancelled').count()

        # Revenus (total commandes complétées)
        revenue = Order.objects.filter(status='completed').aggregate(
            total=Sum('total_price')
        )['total'] or 0

        # Nouvelles inscriptions 30 derniers jours
        new_users_30   = User.objects.filter(date_joined__gte=last_30).count()
        new_orders_30  = Order.objects.filter(created_at__gte=last_30).count()
        new_orders_7   = Order.objects.filter(created_at__gte=last_7).count()

        # Commandes par statut
        orders_by_status = list(
            Order.objects.values('status')
            .annotate(count=Count('id'))
            .order_by('status')
        )

        # Top 5 médicaments les plus commandés
        top_medicines = list(
            StockItem.objects.values('medicine__name')
            .annotate(total_orders=Count('medicine__order_items'))
            .order_by('-total_orders')[:5]
        )

        # Activité des 7 derniers jours (commandes par jour)
        daily_activity = []
        for i in range(6, -1, -1):
            day = now - timedelta(days=i)
            count = Order.objects.filter(
                created_at__date=day.date()
            ).count()
            daily_activity.append({
                'date': day.strftime('%d/%m'),
                'commandes': count,
            })

        return Response({
            'users': {
                'total': total_users,
                'clients': total_clients,
                'pharmacists': total_pharmacists,
                'new_30d': new_users_30,
            },
            'pharmacies': {
                'total': total_pharmacies,
                'verified': verified_ph,
                'pending_verification': pending_ph,
            },
            'medicines': {
                'total': total_medicines,
            },
            'orders': {
                'total': total_orders,
                'pending': pending_orders,
                'completed': completed_orders,
                'cancelled': cancelled_orders,
                'new_30d': new_orders_30,
                'new_7d': new_orders_7,
                'by_status': orders_by_status,
            },
            'revenue': float(revenue),
            'daily_activity': daily_activity,
            'top_medicines': top_medicines,
        })


# ═══════════════════════════════════════════════════════════════
#  GESTION DES UTILISATEURS
# ═══════════════════════════════════════════════════════════════

class AdminUserListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = User.objects.all().order_by('-date_joined')

        # Filtres
        role = request.query_params.get('role')
        if role:
            qs = qs.filter(role=role)
        search = request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(username__icontains=search) |
                Q(email__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search)
            )
        is_active = request.query_params.get('is_active')
        if is_active is not None:
            qs = qs.filter(is_active=(is_active.lower() == 'true'))

        data = []
        for u in qs:
            entry = {
                'id': u.id,
                'username': u.username,
                'email': u.email,
                'first_name': u.first_name,
                'last_name': u.last_name,
                'role': u.role,
                'phone': u.phone,
                'is_active': u.is_active,
                'date_joined': u.date_joined,
                'last_login': u.last_login,
            }
            if u.role == 'pharmacy':
                try:
                    entry['pharmacy_id'] = u.pharmacy.id
                    entry['pharmacy_name'] = u.pharmacy.name
                    entry['pharmacy_verified'] = u.pharmacy.verified
                except Exception:
                    pass
            data.append(entry)

        return Response({'count': len(data), 'results': data})


class AdminUserDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, pk):
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)

        data = {
            'id': u.id,
            'username': u.username,
            'email': u.email,
            'first_name': u.first_name,
            'last_name': u.last_name,
            'role': u.role,
            'phone': u.phone,
            'is_active': u.is_active,
            'date_joined': u.date_joined,
            'last_login': u.last_login,
        }
        return Response(data)

    def patch(self, request, pk):
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)

        allowed = ['first_name', 'last_name', 'email', 'phone', 'role', 'is_active']
        for field in allowed:
            if field in request.data:
                setattr(u, field, request.data[field])
        u.save()
        return Response({'detail': 'Mis à jour.', 'id': u.id})

    def delete(self, request, pk):
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)
        if u == request.user:
            return Response({'detail': 'Impossible de supprimer votre propre compte.'}, status=400)
        u.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminToggleUserView(APIView):
    """Activer / désactiver un compte utilisateur."""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)
        if u == request.user:
            return Response({'detail': 'Impossible de modifier votre propre statut.'}, status=400)
        u.is_active = not u.is_active
        u.save(update_fields=['is_active'])
        return Response({'is_active': u.is_active, 'username': u.username})


# ═══════════════════════════════════════════════════════════════
#  GESTION DES PHARMACIES
# ═══════════════════════════════════════════════════════════════

class AdminPharmacyListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = Pharmacy.objects.select_related('owner').order_by('-created_at')

        search = request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(name__icontains=search) | Q(city__icontains=search)
            )
        verified = request.query_params.get('verified')
        if verified is not None:
            qs = qs.filter(verified=(verified.lower() == 'true'))

        data = []
        for p in qs:
            data.append({
                'id': p.id,
                'name': p.name,
                'address': p.address,
                'city': p.city,
                'phone': p.phone,
                'opening_hours': p.opening_hours,
                'latitude': p.latitude,
                'longitude': p.longitude,
                'verified': p.verified,
                'total_products': p.total_products,
                'owner_id': p.owner.id if p.owner else None,
                'owner_name': p.owner.get_full_name() or p.owner.username if p.owner else None,
                'owner_email': p.owner.email if p.owner else None,
                'created_at': p.created_at,
                'updated_at': p.updated_at,
                'total_orders': p.orders.count(),
            })

        return Response({'count': len(data), 'results': data})


class AdminPharmacyDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, pk):
        try:
            p = Pharmacy.objects.select_related('owner').get(pk=pk)
        except Pharmacy.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)
        return Response({
            'id': p.id,
            'name': p.name,
            'address': p.address,
            'city': p.city,
            'phone': p.phone,
            'opening_hours': p.opening_hours,
            'latitude': p.latitude,
            'longitude': p.longitude,
            'verified': p.verified,
            'total_products': p.total_products,
            'owner_id': p.owner.id if p.owner else None,
            'owner_name': p.owner.get_full_name() if p.owner else None,
            'created_at': p.created_at,
        })

    def patch(self, request, pk):
        try:
            p = Pharmacy.objects.get(pk=pk)
        except Pharmacy.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)

        allowed = ['name', 'address', 'city', 'phone', 'opening_hours',
                   'latitude', 'longitude', 'verified']
        for field in allowed:
            if field in request.data:
                setattr(p, field, request.data[field])
        p.save()
        return Response({'detail': 'Mis à jour.', 'id': p.id, 'verified': p.verified})

    def delete(self, request, pk):
        try:
            p = Pharmacy.objects.get(pk=pk)
        except Pharmacy.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)
        p.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminVerifyPharmacyView(APIView):
    """Vérifier / dé-vérifier une pharmacie."""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            p = Pharmacy.objects.get(pk=pk)
        except Pharmacy.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)
        p.verified = not p.verified
        p.save(update_fields=['verified'])
        return Response({'verified': p.verified, 'name': p.name})


# ═══════════════════════════════════════════════════════════════
#  GESTION DES MÉDICAMENTS
# ═══════════════════════════════════════════════════════════════

class AdminMedicineListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = Medicine.objects.all().order_by('name')

        search = request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(name__icontains=search) | Q(category__icontains=search)
            )
        category = request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)

        data = []
        for m in qs:
            data.append({
                'id': m.id,
                'name': m.name,
                'category': m.category,
                'description': m.description,
                'requires_prescription': m.requires_prescription,
                'image': request.build_absolute_uri(m.image.url) if m.image else None,
                'stock_count': m.stock_items.count(),
                'created_at': m.created_at,
            })

        return Response({'count': len(data), 'results': data})

    def post(self, request):
        """Créer un nouveau médicament dans le catalogue global."""
        name = request.data.get('name', '').strip()
        if not name:
            return Response({'detail': 'Le nom est obligatoire.'}, status=400)

        m = Medicine.objects.create(
            name=name,
            category=request.data.get('category', 'Autre'),
            description=request.data.get('description', ''),
            requires_prescription=request.data.get('requires_prescription', False),
        )
        if 'image' in request.FILES:
            m.image = request.FILES['image']
            m.save()

        return Response({'id': m.id, 'name': m.name}, status=status.HTTP_201_CREATED)


class AdminMedicineDetailView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        try:
            m = Medicine.objects.get(pk=pk)
        except Medicine.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)

        for field in ['name', 'category', 'description', 'requires_prescription']:
            if field in request.data:
                setattr(m, field, request.data[field])
        if 'image' in request.FILES:
            m.image = request.FILES['image']
        m.save()
        return Response({'detail': 'Mis à jour.', 'id': m.id})

    def delete(self, request, pk):
        try:
            m = Medicine.objects.get(pk=pk)
        except Medicine.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)
        m.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ═══════════════════════════════════════════════════════════════
#  GESTION DES COMMANDES
# ═══════════════════════════════════════════════════════════════

class AdminOrderListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = Order.objects.select_related(
            'client', 'pharmacy'
        ).prefetch_related('items__medicine').order_by('-created_at')

        status_f = request.query_params.get('status')
        if status_f:
            qs = qs.filter(status=status_f)
        search = request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(client__username__icontains=search) |
                Q(pharmacy__name__icontains=search)
            )
        pharmacy_id = request.query_params.get('pharmacy_id')
        if pharmacy_id:
            qs = qs.filter(pharmacy_id=pharmacy_id)

        data = []
        for o in qs:
            data.append({
                'id': o.id,
                'client_id': o.client.id,
                'client_name': o.client.get_full_name() or o.client.username,
                'client_email': o.client.email,
                'pharmacy_id': o.pharmacy.id,
                'pharmacy_name': o.pharmacy.name,
                'status': o.status,
                'status_display': o.get_status_display(),
                'total_price': float(o.total_price),
                'items_count': o.items.count(),
                'created_at': o.created_at,
                'updated_at': o.updated_at,
            })

        return Response({'count': len(data), 'results': data})


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, pk):
        try:
            o = Order.objects.select_related('client', 'pharmacy').prefetch_related(
                'items__medicine', 'prescription'
            ).get(pk=pk)
        except Order.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)

        items = [{
            'id': i.id,
            'medicine_name': i.medicine.name,
            'quantity': i.quantity,
            'unit_price': float(i.unit_price),
            'subtotal': float(i.subtotal),
        } for i in o.items.all()]

        return Response({
            'id': o.id,
            'client_id': o.client.id,
            'client_name': o.client.get_full_name() or o.client.username,
            'client_email': o.client.email,
            'client_phone': o.client.phone,
            'pharmacy_id': o.pharmacy.id,
            'pharmacy_name': o.pharmacy.name,
            'pharmacy_address': o.pharmacy.address,
            'status': o.status,
            'status_display': o.get_status_display(),
            'note': o.note,
            'total_price': float(o.total_price),
            'items': items,
            'created_at': o.created_at,
            'updated_at': o.updated_at,
        })

    def patch(self, request, pk):
        """L'admin peut forcer le statut d'une commande."""
        try:
            o = Order.objects.get(pk=pk)
        except Order.DoesNotExist:
            return Response({'detail': 'Introuvable.'}, status=404)

        new_status = request.data.get('status')
        valid = [s for s, _ in Order.STATUS_CHOICES]
        if new_status and new_status in valid:
            o.status = new_status
            o.save(update_fields=['status', 'updated_at'])
        return Response({'id': o.id, 'status': o.status})
