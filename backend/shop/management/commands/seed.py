
import io
from datetime import date, timedelta

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from PIL import Image, ImageDraw

from shop.models import (
    Category,
    Order,
    OrderItem,
    Product,
    Shipment,
    User,
)


PRODUCTS = [
    ("Electronics", "Wireless Earbuds", "Bluetooth 5.3 earbuds with charging case and 24-hour battery.", 2490, 40, "#0B2545"),
    ("Electronics", "Smart Watch Fit", "Heart-rate, sleep tracking and 7-day battery life.", 4990, 25, "#13315C"),
    ("Electronics", "Power Bank 20000mAh", "Fast-charging power bank with dual USB outputs.", 2250, 60, "#1D4E89"),
    ("Electronics", "Portable Speaker", "Water-resistant speaker with deep bass.", 3190, 30, "#0B2545"),
    ("Home & Kitchen", "Electric Kettle 1.8L", "Stainless-steel kettle with auto shut-off.", 1650, 50, "#E8751A"),
    ("Home & Kitchen", "Non-stick Cookware Set", "5-piece cookware set, induction friendly.", 5400, 15, "#F28C28"),
    ("Home & Kitchen", "Vacuum Flask 1L", "Keeps drinks hot for 12 hours.", 990, 80, "#E8751A"),
    ("Fashion", "Canvas Backpack", "Durable 25L backpack with laptop sleeve.", 1890, 45, "#13315C"),
    ("Fashion", "Cotton Polo Shirt", "Breathable everyday polo in navy.", 850, 100, "#0B2545"),
    ("Office", "Ergonomic Office Chair", "Adjustable mesh chair with lumbar support.", 11900, 8, "#F28C28"),
    ("Office", "Mechanical Keyboard", "Tenkeyless keyboard with tactile switches.", 3800, 20, "#1D4E89"),
    ("Office", "Cargo Shipping Box Pack", "Pack of 20 sturdy corrugated shipping boxes.", 1200, 70, "#E8751A"),
]


def make_image(title, color):
    """Generate a simple placeholder product image."""

    img = Image.new("RGB", (600, 450), color)
    draw = ImageDraw.Draw(img)

    draw.rectangle(
        [180, 120, 420, 300],
        outline="white",
        width=6
    )

    draw.line(
        [180, 180, 420, 180],
        fill="white",
        width=6
    )

    draw.line(
        [300, 120, 300, 180],
        fill="white",
        width=6
    )

    draw.text(
        (40, 380),
        title,
        fill="white"
    )

    buffer = io.BytesIO()
    img.save(buffer, format="PNG")

    return ContentFile(buffer.getvalue())


class Command(BaseCommand):

    help = "Create demo users, categories, products and missing product images"

    def handle(self, *args, **kwargs):

        pw = settings.DEMO_PASSWORD

        # ---------------------------------
        # 1. CREATE DEMO USERS
        # ---------------------------------

        for username, name, staff in [
            ("fardin", "Fardin", False),
            ("ratin", "Ratin", False),
            ("fardin_admin", "Fardin (Admin)", True),
        ]:

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "first_name": name,
                    "email": f"{username}@example.com",
                    "is_staff": staff,
                    "is_superuser": staff,
                    "phone": "01700000000",
                    "address": "House 1, Road 2, Dhanmondi, Dhaka",
                }
            )

            user.set_password(pw)
            user.save()

        self.stdout.write(self.style.SUCCESS("Demo users ready."))

        # ---------------------------------
        # 2. CREATE PRODUCTS AND IMAGES
        # ---------------------------------

        for cat, name, desc, price, stock, color in PRODUCTS:

            category, _ = Category.objects.get_or_create(
                name=cat
            )

            product, created = Product.objects.get_or_create(
                name=name,
                defaults={
                    "description": desc,
                    "price": price,
                    "stock": stock,
                    "category": category,
                }
            )

            # Check missing image
            image_missing = (
                not product.image
                or not product.image.name
                or not product.image.storage.exists(product.image.name)
            )

            if image_missing:

                filename = slugify(name).replace("-", "_") + ".png"

                product.image.save(
                    filename,
                    make_image(name, color),
                    save=True
                )

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Image created: {name}"
                    )
                )

        self.stdout.write(self.style.SUCCESS("Products and images ready."))

        # ---------------------------------
        # 3. CREATE DEMO ORDER
        # ---------------------------------

        if not Order.objects.exists():

            user = User.objects.get(username="fardin")

            order = Order.objects.create(
                user=user,
                status="Shipped",
                full_name="Fardin",
                phone="01700000000",
                address="House 1, Road 2, Dhanmondi",
                city="Dhaka"
            )

            product = Product.objects.first()

            OrderItem.objects.create(
                order=order,
                product=product,
                name=product.name,
                price=product.price,
                quantity=1
            )

            order.total = product.price
            order.save()

            # ---------------------------------
            # 4. CREATE SHIPMENT
            # ---------------------------------

            shipment = Shipment.objects.create(
                order=order,
                estimated_delivery=date.today() + timedelta(days=2)
            )

            shipment.add_event(
                "Shipment Created",
                "RARO CARGO Warehouse, Dhaka",
                "Order received"
            )

            shipment.add_event(
                "Picked Up",
                "RARO CARGO Warehouse, Dhaka",
                "Parcel collected"
            )

            shipment.add_event(
                "In Transit",
                "Dhaka Sorting Hub"
            )

            self.stdout.write(
                f"Demo tracking ID: {shipment.tracking_id}"
            )

        self.stdout.write(
            self.style.SUCCESS("Demo data ready.")
        )
