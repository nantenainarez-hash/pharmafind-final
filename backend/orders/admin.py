from django.contrib import admin
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['subtotal']


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'client', 'pharmacy', 'status', 'total_price', 'created_at']
    list_filter = ['status', 'pharmacy']
    search_fields = ['client__username', 'pharmacy__name']
    inlines = [OrderItemInline]
    readonly_fields = ['total_price', 'created_at', 'updated_at']
