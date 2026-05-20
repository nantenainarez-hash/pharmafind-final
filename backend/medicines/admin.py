from django.contrib import admin
from .models import Medicine, StockItem

@admin.register(Medicine)
class MedicineAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'requires_prescription']
    list_filter = ['category', 'requires_prescription']
    search_fields = ['name']

@admin.register(StockItem)
class StockItemAdmin(admin.ModelAdmin):
    list_display = ['medicine', 'pharmacy', 'quantity', 'price', 'updated_at']
    list_filter = ['pharmacy', 'medicine__category']
    search_fields = ['medicine__name', 'pharmacy__name']
    list_editable = ['quantity', 'price']
