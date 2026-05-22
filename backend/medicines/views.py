from rest_framework import generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db.models import Q
from .models import Medicine, StockItem
from .serializers import MedicineSerializer, StockItemSerializer, SearchResultSerializer
from pharmacies.serializers import _haversine


class MedicineListView(generics.ListCreateAPIView):
    serializer_class = MedicineSerializer
    parser_classes   = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx

    def get_queryset(self):
        qs = Medicine.objects.all()
        q  = self.request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(category__icontains=q))
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)
        return qs


class MedicineDetailView(generics.RetrieveUpdateAPIView):
    serializer_class  = MedicineSerializer
    permission_classes = [permissions.AllowAny]
    queryset          = Medicine.objects.all()
    parser_classes    = [MultiPartParser, FormParser, JSONParser]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx


class AutocompleteView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get('q', '')
        if len(q) < 2:
            return Response([])
        names = Medicine.objects.filter(name__icontains=q).values_list('name', flat=True)[:8]
        return Response(list(names))


class SearchView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        if not q:
            return Response({'error': 'Parametre q requis.'}, status=400)

        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
        except (TypeError, ValueError):
            lat, lng = 0, 0

        stocks = StockItem.objects.filter(
            Q(medicine__name__icontains=q) | Q(medicine__category__icontains=q),
            quantity__gt=0
        ).select_related('medicine', 'pharmacy')

        results = []
        for item in stocks:
            p    = item.pharmacy
            m    = item.medicine
            dist = _haversine(lat, lng, p.latitude, p.longitude) if lat and lng else None

            image_url = None
            if m.image:
                image_url = request.build_absolute_uri(m.image.url)

            results.append({
                'medicine_id':           m.id,
                'medicine_name':         m.name,
                'category':              m.category,
                'description':           m.description,
                'requires_prescription': m.requires_prescription,
                'medicine_image':        image_url,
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

        serializer = SearchResultSerializer(results, many=True)
        return Response({'success': True, 'data': serializer.data, 'count': len(results)})


class StockListView(generics.ListCreateAPIView):
    serializer_class = StockItemSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx

    def get_queryset(self):
        pharmacy_id = self.kwargs.get('pharmacy_id') or self.request.query_params.get('pharmacy_id')
        if pharmacy_id:
            return StockItem.objects.filter(pharmacy_id=pharmacy_id).select_related('medicine')
        return StockItem.objects.none()

    def perform_create(self, serializer):
        pharmacy = self.request.user.pharmacy
        serializer.save(pharmacy=pharmacy)


class StockDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class   = StockItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx

    def get_queryset(self):
        return StockItem.objects.filter(pharmacy=self.request.user.pharmacy)
