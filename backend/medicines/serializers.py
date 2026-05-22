from rest_framework import serializers
from .models import Medicine, StockItem


class MedicineSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Medicine
        fields = ['id', 'name', 'category', 'description', 'requires_prescription', 'image', 'image_url', 'created_at']
        read_only_fields = ['id', 'created_at', 'image_url']
        extra_kwargs = {'image': {'required': False}}

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None


class StockItemSerializer(serializers.ModelSerializer):
    medicine_id          = serializers.IntegerField(source='medicine.id', read_only=True)
    medicine_name        = serializers.CharField(source='medicine.name', read_only=True)
    medicine_image       = serializers.SerializerMethodField()
    category             = serializers.CharField(source='medicine.category', read_only=True)
    requires_prescription = serializers.BooleanField(source='medicine.requires_prescription', read_only=True)
    description          = serializers.CharField(source='medicine.description', read_only=True)
    medicine             = serializers.PrimaryKeyRelatedField(queryset=Medicine.objects.all(), write_only=True)

    class Meta:
        model = StockItem
        fields = [
            'id', 'medicine', 'medicine_id', 'medicine_name',
            'medicine_image', 'description',
            'category', 'requires_prescription',
            'quantity', 'price', 'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']

    def get_medicine_image(self, obj):
        if obj.medicine.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.medicine.image.url)
            return obj.medicine.image.url
        return None


class SearchResultSerializer(serializers.Serializer):
    medicine_id           = serializers.IntegerField()
    medicine_name         = serializers.CharField()
    category              = serializers.CharField()
    description           = serializers.CharField()
    requires_prescription = serializers.BooleanField()
    medicine_image        = serializers.CharField(allow_null=True)
    pharmacy_id           = serializers.IntegerField()
    pharmacy_name         = serializers.CharField()
    address               = serializers.CharField()
    phone                 = serializers.CharField()
    latitude              = serializers.FloatField()
    longitude             = serializers.FloatField()
    opening_hours         = serializers.CharField()
    quantity              = serializers.IntegerField()
    price                 = serializers.DecimalField(max_digits=10, decimal_places=2)
    distance              = serializers.FloatField(allow_null=True)
    updated_at            = serializers.DateTimeField()
