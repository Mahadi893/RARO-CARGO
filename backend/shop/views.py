from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.shortcuts import redirect
from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated, SAFE_METHODS, BasePermission
from rest_framework.response import Response

from . import payments
from .models import Category, Order, OrderItem, Product, Shipment, User
from .serializers import CategorySerializer, OrderSerializer, ProductSerializer, ShipmentSerializer, UserSerializer


class AdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or bool(request.user and request.user.is_staff)


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [AdminOrReadOnly]

    def get_queryset(self):
        qs = Product.objects.select_related("category").order_by("-id")
        p = self.request.query_params
        if p.get("search"):
            qs = qs.filter(Q(name__icontains=p["search"]) | Q(description__icontains=p["search"]))
        if p.get("category"):
            qs = qs.filter(category_id=p["category"])
        return qs


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AdminOrReadOnly]


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    s = UserSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    if not request.data.get("password"):
        return Response({"password": ["Required."]}, status=400)
    s.save()
    return Response(s.data, status=201)


@api_view(["GET", "PATCH"])
def me(request):
    if request.method == "PATCH":
        s = UserSerializer(request.user, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
    return Response(UserSerializer(request.user).data)


@api_view(["GET", "POST"])
def orders(request):
    if request.method == "GET":
        qs = Order.objects.filter(user=request.user) if not request.query_params.get("all") or not request.user.is_staff else Order.objects.all()
        qs = qs.select_related("shipment", "user").prefetch_related("items", "shipment__events").order_by("-id")
        return Response(OrderSerializer(qs, many=True).data)
    d = request.data
    items = d.get("items") or []
    missing = [f for f in ("full_name", "phone", "address", "city") if not str(d.get(f, "")).strip()]
    if not items:
        return Response({"detail": "Your cart is empty."}, status=400)
    if missing:
        return Response({"detail": "Please fill in: " + ", ".join(missing)}, status=400)
    method = d.get("payment_method", "COD")
    if method not in ("COD", "ONLINE"):
        return Response({"detail": "Invalid payment method."}, status=400)
    if method == "ONLINE" and not payments.configured():
        return Response({"detail": "Online payment is not configured. Please choose Cash on Delivery."}, status=400)
    try:
        with transaction.atomic():
            order = Order.objects.create(user=request.user, payment_method=method, full_name=d["full_name"],
                                         phone=d["phone"], address=d["address"], city=d["city"])
            total = Decimal(0)
            for it in items:
                p = Product.objects.select_for_update().get(pk=it["product"])
                qty = int(it["quantity"])
                if qty < 1 or qty > p.stock:
                    raise ValueError(f"Only {p.stock} of '{p.name}' in stock.")
                p.stock -= qty
                p.save()
                OrderItem.objects.create(order=order, product=p, name=p.name, price=p.price, quantity=qty)
                total += p.price * qty
            order.total = total
            order.save()
            ship = Shipment.objects.create(order=order)
            ship.add_event("Shipment Created", ship.current_location, "Order received")
    except (ValueError, Product.DoesNotExist, KeyError) as e:
        return Response({"detail": str(e) if isinstance(e, ValueError) else "Invalid product in cart."}, status=400)
    payment_url = None
    if method == "ONLINE":
        try:
            payment_url = payments.init_session(order)
        except Exception as e:  # noqa
            return Response({"detail": f"Order {order.number} was created but the payment gateway failed: {e}"}, status=502)
    return Response({"order": OrderSerializer(order).data, "payment_url": payment_url}, status=201)


@api_view(["POST", "GET"])
@permission_classes([AllowAny])
def payment_callback(request, result):
    """SSLCommerz posts here after payment. Only marks Paid if SSLCommerz validation confirms it."""
    data = request.POST or request.GET
    order = Order.objects.filter(pk=int(data.get("tran_id", "RC-0").replace("RC-", "") or 0)).first()
    ok = False
    if order and result == "success" and payments.configured():
        try:
            ok = payments.is_valid(data.get("val_id", ""))
        except Exception:  # noqa
            ok = False
    if order:
        order.payment_status = "Paid" if ok else "Failed"
        order.save()
    return redirect(f"{settings.FRONTEND_URL}/orders?payment={'success' if ok else 'failed'}")


@api_view(["GET"])
@permission_classes([AllowAny])
def track(request, tracking_id):
    s = Shipment.objects.filter(tracking_id__iexact=tracking_id.strip()).select_related("order").first()
    if not s:
        return Response({"detail": "No shipment found with that tracking ID."}, status=404)
    return Response(ShipmentSerializer(s).data)


# ---------- Admin API ----------
@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_stats(request):
    o = Order.objects
    return Response({
        "orders": o.count(), "pending": o.filter(status="Pending").count(),
        "revenue": o.exclude(status="Cancelled").aggregate(t=Sum("total"))["t"] or 0,
        "customers": User.objects.filter(is_staff=False).count(), "products": Product.objects.count(),
        "low_stock": Product.objects.filter(stock__lte=5).count(),
    })


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_customers(request):
    qs = User.objects.filter(is_staff=False).annotate(order_count=Count("orders")).order_by("-id")
    return Response([{**UserSerializer(u).data, "order_count": u.order_count} for u in qs])


@api_view(["POST"])
@permission_classes([IsAdminUser])
def admin_order_status(request, pk):
    order = Order.objects.get(pk=pk)
    status = request.data.get("status")
    if status not in Order.STATUSES:
        return Response({"detail": "Invalid status."}, status=400)
    with transaction.atomic():
        if status == "Cancelled" and order.status != "Cancelled":
            for it in order.items.select_related("product"):
                if it.product:
                    it.product.stock += it.quantity
                    it.product.save()
        order.status = status
        order.save()
    return Response(OrderSerializer(order).data)


@api_view(["POST"])
@permission_classes([IsAdminUser])
def admin_shipment_update(request, tracking_id):
    s = Shipment.objects.get(tracking_id=tracking_id)
    status = request.data.get("status")
    if status not in Shipment.STATUSES:
        return Response({"detail": "Invalid shipment status."}, status=400)
    if request.data.get("estimated_delivery"):
        s.estimated_delivery = request.data["estimated_delivery"]
    s.add_event(status, request.data.get("location") or s.current_location, request.data.get("note", ""))
    if status == "Delivered":
        s.order.status = "Delivered"
        s.order.save()
    elif status in ("Picked Up", "In Transit", "Out for Delivery") and s.order.status in ("Pending", "Confirmed", "Processing"):
        s.order.status = "Shipped"
        s.order.save()
    return Response(ShipmentSerializer(s).data)
