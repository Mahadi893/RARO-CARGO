from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView

from . import views

router = DefaultRouter()
router.register("products", views.ProductViewSet, basename="product")
router.register("categories", views.CategoryViewSet, basename="category")

urlpatterns = [
    path("", include(router.urls)),
    path("auth/login/", TokenObtainPairView.as_view()),
    path("auth/register/", views.register),
    path("auth/me/", views.me),
    path("orders/", views.orders),
    path("track/<str:tracking_id>/", views.track),
    path("payment/<str:result>/", views.payment_callback),
    path("admin/stats/", views.admin_stats),
    path("admin/customers/", views.admin_customers),
    path("admin/orders/<int:pk>/status/", views.admin_order_status),
    path("admin/shipments/<str:tracking_id>/", views.admin_shipment_update),
]
