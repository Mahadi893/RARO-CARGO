from rest_framework import serializers

from .models import Category, Order, OrderItem, Product, Shipment, ShipmentTracking, User


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default="")

    class Meta:
        model = Product
        fields = ["id", "name", "image", "description", "price", "category", "category_name", "stock"]


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6, required=False)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "phone", "address", "is_staff", "password"]
        read_only_fields = ["is_staff"]

    def create(self, validated):
        return User.objects.create_user(**validated)


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShipmentTracking
        fields = ["status", "location", "note", "created_at"]


class ShipmentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.number", read_only=True)
    events = EventSerializer(many=True, read_only=True)

    class Meta:
        model = Shipment
        fields = ["tracking_id", "order_number", "status", "current_location", "estimated_delivery", "events"]


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["name", "price", "quantity"]


class OrderSerializer(serializers.ModelSerializer):
    number = serializers.CharField(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    shipment = ShipmentSerializer(read_only=True)
    customer = serializers.CharField(source="user.first_name", read_only=True)

    class Meta:
        model = Order
        fields = ["id", "number", "customer", "status", "payment_method", "payment_status", "full_name", "phone",
                  "address", "city", "total", "created_at", "items", "shipment"]
