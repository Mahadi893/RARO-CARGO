import random
import string

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    phone = models.CharField(max_length=20, blank=True)
    address = models.CharField(max_length=255, blank=True)


class Category(models.Model):
    name = models.CharField(max_length=80, unique=True)

    class Meta:
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=150)
    image = models.ImageField(upload_to="products/", blank=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="products")
    stock = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Order(models.Model):
    STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="orders")
    status = models.CharField(max_length=20, default="Pending", choices=[(s, s) for s in STATUSES])
    payment_method = models.CharField(max_length=10, default="COD", choices=[("COD", "Cash on Delivery"), ("ONLINE", "SSLCommerz")])
    payment_status = models.CharField(max_length=10, default="Unpaid")  # Unpaid / Paid / Failed
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=80)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def number(self):
        return f"RC-{self.pk:05d}"

    def __str__(self):
        return self.number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, null=True, on_delete=models.SET_NULL)
    name = models.CharField(max_length=150)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()


def new_tracking_id():
    while True:
        tid = "RC" + "".join(random.choices(string.digits, k=10))
        if not Shipment.objects.filter(tracking_id=tid).exists():
            return tid


class Shipment(models.Model):
    STATUSES = ["Shipment Created", "Picked Up", "In Transit", "Out for Delivery", "Delivered"]
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="shipment")
    tracking_id = models.CharField(max_length=20, unique=True, default=new_tracking_id)
    status = models.CharField(max_length=20, default="Shipment Created", choices=[(s, s) for s in STATUSES])
    current_location = models.CharField(max_length=120, default="RARO CARGO Warehouse, Dhaka")
    estimated_delivery = models.DateField(null=True, blank=True)

    def add_event(self, status, location, note=""):
        self.status, self.current_location = status, location
        self.save()
        return ShipmentTracking.objects.create(shipment=self, status=status, location=location, note=note)

    def __str__(self):
        return self.tracking_id


class ShipmentTracking(models.Model):
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name="events")
    status = models.CharField(max_length=20)
    location = models.CharField(max_length=120)
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
