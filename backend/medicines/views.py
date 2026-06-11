import math
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db.models import Q

from .models import Medicine, StockItem
from .serializers import (
    MedicineListSerializer,
    MedicineDetailSerializer,
    StockItemSerializer,
    SearchResultSerializer,
    PharmacyStockDetailSerializer,
)


def _haversine(lat1, lon1, lat2, lon2):
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


# ─────────────────────────────────────────────────────────────────────────────
# Public: liste des médicaments (GET uniquement)
# ─────────────────────────────────────────────────────────────────────────────

class MedicineListView(generics.ListAPIView):
    """GET seulement - Liste des médicaments"""
    serializer_class   = MedicineListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Medicine.objects.all()
        q  = self.request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(generic_name__icontains=q) | Q(category__icontains=q))
        cat = self.request.query_params.get('category')
        if cat:
            qs = qs.filter(category=cat)
        return qs


# ─────────────────────────────────────────────────────────────────────────────
# Public: détail d'un médicament  →  GET /api/medicines/<id>/
# ─────────────────────────────────────────────────────────────────────────────

class MedicineDetailView(generics.RetrieveAPIView):
    queryset           = Medicine.objects.all()
    serializer_class   = MedicineDetailSerializer
    permission_classes = [permissions.AllowAny]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx


# ─────────────────────────────────────────────────────────────────────────────
# Public: autocomplétion  →  GET /api/medicines/autocomplete/?q=...
# ─────────────────────────────────────────────────────────────────────────────

class AutocompleteView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        if len(q) < 2:
            return Response([])
        names = list(
            Medicine.objects.filter(
                Q(name__icontains=q) | Q(generic_name__icontains=q)
            ).values_list('name', flat=True)[:10]
        )
        return Response(names)


# ─────────────────────────────────────────────────────────────────────────────
# Public: recherche multi-pharmacies  →  GET /api/medicines/search/?q=...
# ─────────────────────────────────────────────────────────────────────────────

class SearchView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        if not q:
            return Response({'error': 'Paramètre q requis.'}, status=400)

        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
        except (TypeError, ValueError):
            lat, lng = 0, 0

        stocks = StockItem.objects.filter(
            Q(medicine__name__icontains=q) |
            Q(medicine__generic_name__icontains=q) |
            Q(medicine__category__icontains=q),
            quantity__gt=0,
        ).select_related('medicine', 'pharmacy')

        results = []
        for item in stocks:
            p = item.pharmacy
            m = item.medicine
            dist = _haversine(lat, lng, p.latitude, p.longitude) if lat and lng else None
            results.append({
                'medicine_id':           m.id,
                'medicine_name':         m.name,
                'category':              m.category,
                'description':           m.description,
                'requires_prescription': m.requires_prescription,
                'photo':                 m.photo,
                'pharmacy_id':           p.id,
                'pharmacy_name':         p.name,
                'address':               p.address,
                'phone':                 p.phone,
                'latitude':              p.latitude,
                'longitude':             p.longitude,
                'opening_hours':         p.opening_hours,
                'quantity':              item.quantity,
                'price':                 float(item.price),
                'distance':              round(dist, 2) if dist is not None else None,
                'updated_at':            item.updated_at,
            })

        if lat and lng:
            results.sort(key=lambda x: x['distance'] or 9999)

        return Response({'success': True, 'data': results, 'count': len(results)})


# ─────────────────────────────────────────────────────────────────────────────
# Public: stock d'un médicament dans toutes les pharmacies
# GET /api/medicines/<medicine_id>/pharmacies/
# ─────────────────────────────────────────────────────────────────────────────

class MedicinePharmaciesView(APIView):
    """Retourne la liste des pharmacies qui ont ce médicament en stock."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        try:
            medicine = Medicine.objects.get(pk=pk)
        except Medicine.DoesNotExist:
            return Response({'error': 'Médicament introuvable.'}, status=404)

        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
        except (TypeError, ValueError):
            lat, lng = 0, 0

        stocks = StockItem.objects.filter(
            medicine=medicine
        ).select_related('pharmacy').order_by('price')

        results = []
        for item in stocks:
            p = item.pharmacy
            dist = _haversine(lat, lng, p.latitude, p.longitude) if lat and lng else None
            results.append({
                'pharmacy_id':   p.id,
                'pharmacy_name': p.name,
                'address':       p.address,
                'phone':         p.phone,
                'latitude':      p.latitude,
                'longitude':     p.longitude,
                'opening_hours': p.opening_hours,
                'verified':      p.verified,
                'quantity':      item.quantity,
                'price':         float(item.price),
                'distance':      round(dist, 2) if dist is not None else None,
                'updated_at':    item.updated_at,
            })

        if lat and lng:
            results.sort(key=lambda x: x['distance'] or 9999)

        return Response(results)


# ─────────────────────────────────────────────────────────────────────────────
# Public: stock d'une pharmacie spécifique
# GET /api/medicines/pharmacies/<pharmacy_id>/stock/
# ─────────────────────────────────────────────────────────────────────────────

class PharmacyStockView(generics.ListAPIView):
    serializer_class   = StockItemSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return StockItem.objects.filter(
            pharmacy_id=self.kwargs['pharmacy_id']
        ).select_related('medicine')


# ─────────────────────────────────────────────────────────────────────────────
# Pharmacien : gestion de son propre stock
# GET/POST  /api/medicines/stock/
# GET/PATCH/DELETE  /api/medicines/stock/<pk>/
# ─────────────────────────────────────────────────────────────────────────────

class MyStockListView(generics.ListCreateAPIView):
    serializer_class   = StockItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes     = [JSONParser, MultiPartParser, FormParser]

    def _get_pharmacy(self):
        try:
            p = self.request.user.pharmacy
            if p is None:
                raise PermissionDenied('Aucune pharmacie associée.')
            return p
        except Exception:
            raise PermissionDenied('Aucune pharmacie associée.')

    def get_queryset(self):
        return StockItem.objects.filter(
            pharmacy=self._get_pharmacy()
        ).select_related('medicine')

    def perform_create(self, serializer):
        pharmacy = self._get_pharmacy()
        medicine = serializer.validated_data.get('medicine')
        if StockItem.objects.filter(pharmacy=pharmacy, medicine=medicine).exists():
            raise ValidationError({'medicine': 'Ce médicament est déjà dans votre stock.'})
        serializer.save(pharmacy=pharmacy)


class MyStockDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class   = StockItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        try:
            p = self.request.user.pharmacy
            if p is None:
                return StockItem.objects.none()
            return StockItem.objects.filter(pharmacy=p).select_related('medicine')
        except Exception:
            return StockItem.objects.none()

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)


# ─────────────────────────────────────────────────────────────────────────────
# Admin : CRUD médicaments avec upload photo
# ⚠️ POST /api/medicines/admin/create/  →  créer un médicament
# PATCH /api/medicines/admin/<pk>/  →  modifier + uploader photo
# ─────────────────────────────────────────────────────────────────────────────

class MedicineAdminCreateView(generics.CreateAPIView):
    """Créer un médicament (admin uniquement)."""
    queryset           = Medicine.objects.all()
    serializer_class   = MedicineDetailSerializer
    permission_classes = [permissions.IsAdminUser]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]


class MedicineAdminUpdateView(generics.RetrieveUpdateDestroyAPIView):
    """Modifier / supprimer un médicament (admin uniquement)."""
    queryset           = Medicine.objects.all()
    serializer_class   = MedicineDetailSerializer
    permission_classes = [permissions.IsAdminUser]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)