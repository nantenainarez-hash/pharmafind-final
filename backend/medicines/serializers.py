from rest_framework import serializers
from .models import Medicine, StockItem


class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = ['id', 'name', 'category', 'description', 'requires_prescription', 'created_at']
        read_only_fields = ['id', 'created_at']


class StockItemSerializer(serializers.ModelSerializer):
    medicine_id = serializers.IntegerField(source='medicine.id', read_only=True)
    medicine_name = serializers.CharField(source='medicine.name', read_only=True)
    category = serializers.CharField(source='medicine.category', read_only=True)
    requires_prescription = serializers.BooleanField(source='medicine.requires_prescription', read_only=True)
    medicine = serializers.PrimaryKeyRelatedField(queryset=Medicine.objects.all(), write_only=True)

    class Meta:
        model = StockItem
        fields = [
            'id', 'medicine', 'medicine_id', 'medicine_name',
            'category', 'requires_prescription',
            'quantity', 'price', 'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']


class SearchResultSerializer(serializers.Serializer):
    medicine_id = serializers.IntegerField()
    medicine_name = serializers.CharField()
    category = serializers.CharField()
    description = serializers.CharField()
    requires_prescription = serializers.BooleanField()
    pharmacy_id = serializers.IntegerField()
    pharmacy_name = serializers.CharField()
    address = serializers.CharField()
    phone = serializers.CharField()
    latitude = serializers.FloatField()
    longitude = serializers.FloatField()
    opening_hours = serializers.CharField()
    quantity = serializers.IntegerField()
    price = serializers.DecimalField(max_digits=10, decimal_places=2)
    distance = serializers.FloatField(allow_null=True)
    updated_at = serializers.DateTimeField()
