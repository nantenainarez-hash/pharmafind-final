from rest_framework import serializers
from .models import Medicine, StockItem


class MedicineListSerializer(serializers.ModelSerializer):
    """Sérialiseur léger pour la liste et l'autocomplétion."""
    photo = serializers.SerializerMethodField()

    class Meta:
        model  = Medicine
        fields = ['id', 'name', 'generic_name', 'category', 'description',
                  'requires_prescription', 'form', 'dosage_strength', 'photo', 'created_at']

    def get_photo(self, obj):
        return obj.photo


class MedicineDetailSerializer(serializers.ModelSerializer):
    """Sérialiseur complet pour la page détail."""
    photo = serializers.SerializerMethodField()

    class Meta:
        model  = Medicine
        fields = [
            'id', 'name', 'generic_name', 'category', 'description',
            'composition', 'indications', 'contraindications',
            'side_effects', 'dosage', 'storage',
            'requires_prescription', 'form', 'dosage_strength',
            'laboratory', 'amm_number',
            'photo', 'created_at', 'updated_at',
        ]

    def get_photo(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return obj.photo


class StockItemSerializer(serializers.ModelSerializer):
    medicine_id   = serializers.IntegerField(source='medicine.id',   read_only=True)
    medicine_name = serializers.CharField(source='medicine.name',     read_only=True)
    category      = serializers.CharField(source='medicine.category', read_only=True)
    requires_prescription = serializers.BooleanField(
        source='medicine.requires_prescription', read_only=True
    )

    class Meta:
        model  = StockItem
        fields = [
            'id', 'medicine', 'medicine_id', 'medicine_name',
            'category', 'requires_prescription',
            'quantity', 'price', 'updated_at',
        ]


class SearchResultSerializer(serializers.Serializer):
    """Sérialiseur pour les résultats de recherche (non lié à un modèle)."""
    medicine_id           = serializers.IntegerField()
    medicine_name         = serializers.CharField()
    category              = serializers.CharField()
    description           = serializers.CharField()
    requires_prescription = serializers.BooleanField()
    photo                 = serializers.CharField(allow_null=True)
    pharmacy_id           = serializers.IntegerField()
    pharmacy_name         = serializers.CharField()
    address               = serializers.CharField()
    phone                 = serializers.CharField()
    latitude              = serializers.FloatField()
    longitude             = serializers.FloatField()
    opening_hours         = serializers.CharField()
    quantity              = serializers.IntegerField()
    price                 = serializers.FloatField()
    distance              = serializers.FloatField(allow_null=True)
    updated_at            = serializers.DateTimeField()


class PharmacyStockDetailSerializer(serializers.Serializer):
    """Stock d'une pharmacie pour la page détail médicament."""
    pharmacy_id    = serializers.IntegerField()
    pharmacy_name  = serializers.CharField()
    address        = serializers.CharField()
    phone          = serializers.CharField()
    latitude       = serializers.FloatField()
    longitude      = serializers.FloatField()
    opening_hours  = serializers.CharField()
    verified       = serializers.BooleanField()
    quantity       = serializers.IntegerField()
    price          = serializers.FloatField()
    distance       = serializers.FloatField(allow_null=True)
    updated_at     = serializers.DateTimeField()
