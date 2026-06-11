from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Q
from .models import Pharmacy
from .serializers import PharmacySerializer, PharmacyRegisterSerializer
import math


def _haversine(lat1, lon1, lat2, lon2):
    R = 6371
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = math.sin(d_lat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lon/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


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
    serializer_class = PharmacySerializer
    permission_classes = [permissions.AllowAny]
    queryset = Pharmacy.objects.all()


class PharmacyNearbyView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
            radius = float(request.query_params.get('radius', 5))
        except (TypeError, ValueError):
            return Response({'error': 'Paramètres lat/lng invalides.'}, status=400)

        pharmacies = Pharmacy.objects.all()
        results = []
        for p in pharmacies:
            dist = _haversine(lat, lng, p.latitude, p.longitude)
            if dist <= radius:
                data = PharmacySerializer(p).data
                data['distance'] = round(dist, 2)
                results.append(data)

        results.sort(key=lambda x: x['distance'])
        return Response({'success': True, 'data': results, 'count': len(results)})


class PharmacyStatsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from medicines.models import Medicine
        pharmacies_count = Pharmacy.objects.count()
        medicines_count  = Medicine.objects.count()
        cities_count     = Pharmacy.objects.values('city').distinct().count()
        return Response({
            'pharmacies': pharmacies_count,
            'medicines':  medicines_count,
            'cities':     cities_count,
        })


class PharmacyRegisterView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        # Vérifier que l'utilisateur est un pharmacien
        if request.user.role not in ('pharmacy', 'admin'):
            return Response(
                {'detail': 'Seuls les pharmaciens peuvent enregistrer une pharmacie.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Vérifier si l'utilisateur a déjà une pharmacie
        if hasattr(request.user, 'pharmacy'):
            return Response(
                {'detail': 'Vous avez déjà une pharmacie enregistrée.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = PharmacyRegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        pharmacy = serializer.save(owner=request.user)
        return Response(
            PharmacySerializer(pharmacy).data,
            status=status.HTTP_201_CREATED
        )


class PharmacyDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # Vérification du rôle
        if request.user.role not in ('pharmacy', 'admin'):
            return Response(
                {'detail': 'Accès réservé aux pharmaciens.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Récupérer la pharmacie liée au compte
        try:
            pharmacy = request.user.pharmacy
        except Exception:
            return Response(
                {
                    'detail': 'Aucune pharmacie liée à ce compte.',
                    'code': 'no_pharmacy',
                    'redirect': '/pharmacie/inscription'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PharmacySerializer(pharmacy)
        return Response(serializer.data)

    def patch(self, request):
        if request.user.role not in ('pharmacy', 'admin'):
            return Response(
                {'detail': 'Accès réservé aux pharmaciens.'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            pharmacy = request.user.pharmacy
        except Exception:
            return Response(
                {'detail': 'Aucune pharmacie liée à ce compte.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PharmacySerializer(pharmacy, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        serializer.save()
        return Response(serializer.data)
