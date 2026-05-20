from rest_framework import serializers
from .models import Order, OrderItem, Prescription


class OrderItemSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(source='medicine.name', read_only=True)
    medicine_id   = serializers.IntegerField(source='medicine.id', read_only=True)
    subtotal      = serializers.SerializerMethodField()

    class Meta:
        model  = OrderItem
        fields = ['id', 'medicine_id', 'medicine_name', 'quantity', 'unit_price', 'subtotal']

    def get_subtotal(self, obj):
        return float(obj.subtotal)


class OrderItemCreateSerializer(serializers.Serializer):
    medicine_id = serializers.IntegerField()
    quantity    = serializers.IntegerField(min_value=1, max_value=999)


class PrescriptionSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model  = Prescription
        fields = ['id', 'image_url', 'note', 'verified', 'uploaded_at']

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None


class OrderSerializer(serializers.ModelSerializer):
    items            = OrderItemSerializer(many=True, read_only=True)
    prescription     = PrescriptionSerializer(read_only=True)
    status_label     = serializers.CharField(source='get_status_display', read_only=True)
    client_name      = serializers.CharField(source='client.username', read_only=True)
    pharmacy_name    = serializers.CharField(source='pharmacy.name', read_only=True)
    pharmacy_phone   = serializers.CharField(source='pharmacy.phone', read_only=True)
    has_rx_medicine  = serializers.SerializerMethodField()

    class Meta:
        model  = Order
        fields = [
            'id', 'client_name', 'pharmacy_name', 'pharmacy_phone',
            'status', 'status_label', 'note', 'total_price',
            'items', 'prescription', 'has_rx_medicine',
            'created_at', 'updated_at',
        ]

    def get_has_rx_medicine(self, obj):
        return obj.items.filter(medicine__requires_prescription=True).exists()


class OrderCreateSerializer(serializers.Serializer):
    pharmacy_id = serializers.IntegerField()
    items       = OrderItemCreateSerializer(many=True)
    note        = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('La commande doit contenir au moins un médicament.')
        return value


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.STATUS_CHOICES)
