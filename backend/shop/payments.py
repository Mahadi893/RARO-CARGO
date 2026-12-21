"""Optional SSLCommerz sandbox integration. Disabled unless SSLC_STORE_ID / SSLC_STORE_PASS are set."""
import requests
from django.conf import settings

BASE = "https://sandbox.sslcommerz.com"


def configured():
    return bool(settings.SSLC_STORE_ID and settings.SSLC_STORE_PASS)


def init_session(order):
    api = settings.BACKEND_URL + "/api/payment/"
    data = {
        "store_id": settings.SSLC_STORE_ID, "store_passwd": settings.SSLC_STORE_PASS,
        "total_amount": str(order.total), "currency": "BDT", "tran_id": order.number,
        "success_url": api + "success/", "fail_url": api + "fail/", "cancel_url": api + "fail/",
        "cus_name": order.full_name, "cus_email": order.user.email or "customer@example.com",
        "cus_add1": order.address, "cus_city": order.city, "cus_country": "Bangladesh", "cus_phone": order.phone,
        "shipping_method": "Courier", "product_name": "RARO CARGO order", "product_category": "General", "product_profile": "general",
        "ship_name": order.full_name, "ship_add1": order.address, "ship_city": order.city, "ship_postcode": "1000", "ship_country": "Bangladesh",
        "num_of_item": order.items.count(),
    }
    j = requests.post(BASE + "/gwprocess/v4/api.php", data=data, timeout=20).json()
    if j.get("status") != "SUCCESS":
        raise RuntimeError(j.get("failedreason", "SSLCommerz session failed"))
    return j["GatewayPageURL"]


def is_valid(val_id):
    r = requests.get(BASE + "/validator/api/validationserverAPI.php", timeout=20, params={
        "val_id": val_id, "store_id": settings.SSLC_STORE_ID, "store_passwd": settings.SSLC_STORE_PASS, "format": "json"})
    return r.json().get("status") in ("VALID", "VALIDATED")
