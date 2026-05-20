from rest_framework import serializers
from .models import Pharmacy
import math


class PharmacySerializer(serializers.ModelSerializer):
    total_products = serializers.ReadOnlyField()
    is_open = serializers.SerializerMethodField()
    distance = serializers.SerializerMethodField()

    class Meta:
        model = Pharmacy
        fields = [
            'id', 'name', 'address', 'city', 'phone',
            'latitude', 'longitude', 'opening_hours',
            'verified', 'total_products', 'is_open', 'distance',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'verified']

    def get_is_open(self, obj):
        hours = obj.opening_hours
        if hours == '24h/24':
            return True
        if not hours or '-' not in hours:
            return False
        from datetime import datetime
        parts = hours.split('-')
        try:
            now = datetime.now()
            now_mins = now.hour * 60 + now.minute
            open_h, open_m = map(int, parts[0].strip().split(':'))
            close_h, close_m = map(int, parts[1].strip().split(':'))
            return open_h * 60 + open_m <= now_mins <= close_h * 60 + close_m
        except Exception:
            return False

    def get_distance(self, obj):
        request = self.context.get('request')
        if not request:
            return None
        try:
            lat = float(request.query_params.get('lat', 0))
            lng = float(request.query_params.get('lng', 0))
            if lat == 0 and lng == 0:
                return None
            return round(_haversine(lat, lng, obj.latitude, obj.longitude), 2)
        except (TypeError, ValueError):
            return None


class PharmacyRegisterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pharmacy
        fields = [
            'name', 'address', 'city', 'phone',
            'latitude', 'longitude', 'opening_hours',
        ]


def _haversine(lat1, lon1, lat2, lon2):
    R = 6371
    dLat = math.radians(lat2 - lat1)
    dLon = math.radians(lon2 - lon1)
    a = math.sin(dLat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dLon/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
