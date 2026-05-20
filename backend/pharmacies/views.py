from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Q
from .models import Pharmacy
from .serializers import PharmacySerializer, PharmacyRegisterSerializer, _haversine


class PharmacyListView(generics.ListAPIView):
    serializer_class = PharmacySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Pharmacy.objects.all()
        city = self.request.query_params.get('city')
        if city:
            qs = qs.filter(city__icontains=city)
        verified = self.request.query_params.get('verified')
        if verified is not None:
            qs = qs.filter(verified=verified.lower() == 'true')
        return qs


class PharmacyDetailView(generics.RetrieveAPIView):
    queryset = Pharmacy.objects.all()
    serializer_class = PharmacySerializer
    permission_classes = [permissions.AllowAny]


class NearbyPharmaciesView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
            radius = float(request.query_params.get('radius', 5))
        except (TypeError, ValueError):
            return Response({'error': 'Paramètres invalides.'}, status=400)

        pharmacies = Pharmacy.objects.all()
        results = []
        for p in pharmacies:
            dist = _haversine(lat, lng, p.latitude, p.longitude)
            if dist <= radius:
                results.append((dist, p))

        results.sort(key=lambda x: x[0])
        serializer = PharmacySerializer(
            [p for _, p in results],
            many=True,
            context={'request': request}
        )
        return Response({'success': True, 'data': serializer.data})


class PharmacyRegisterView(generics.CreateAPIView):
    serializer_class = PharmacyRegisterSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        pharmacy = serializer.save(owner=self.request.user)
        self.request.user.role = 'pharmacy'
        self.request.user.save(update_fields=['role'])


class PharmacyDashboardView(generics.RetrieveUpdateAPIView):
    serializer_class = PharmacySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user.pharmacy


class StatsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from medicines.models import Medicine
        from django.db.models import Count
        return Response({
            'pharmacies': Pharmacy.objects.count(),
            'medicines': Medicine.objects.count(),
            'cities': Pharmacy.objects.values('city').distinct().count(),
        })
