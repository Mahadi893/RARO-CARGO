from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Category, Order, OrderItem, Product, Shipment, ShipmentTracking, User

admin.site.site_header = "RARO CARGO Admin"
admin.site.register(User, UserAdmin)
admin.site.register(Category)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "category", "price", "stock"]
    list_filter = ["category"]
    search_fields = ["name"]


class ItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["number", "user", "status", "payment_method", "payment_status", "total", "created_at"]
    list_filter = ["status", "payment_method"]
    inlines = [ItemInline]


class EventInline(admin.TabularInline):
    model = ShipmentTracking
    extra = 0


@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = ["tracking_id", "order", "status", "current_location", "estimated_delivery"]
    inlines = [EventInline]
