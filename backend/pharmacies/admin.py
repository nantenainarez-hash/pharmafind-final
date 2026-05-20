from django.contrib import admin
from .models import Pharmacy

@admin.register(Pharmacy)
class PharmacyAdmin(admin.ModelAdmin):
    list_display = ['name', 'city', 'phone', 'verified', 'total_products']
    list_filter = ['city', 'verified']
    search_fields = ['name', 'address', 'city']
    list_editable = ['verified']
