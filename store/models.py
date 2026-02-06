import uuid

from django.contrib.auth import get_user_model
from django.db import models

User = get_user_model()


class Profile(models.Model):
    """User profile with shipping address and membership info."""
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    phone = models.CharField(max_length=32, blank=True)
    
    # Default shipping address
    shipping_name = models.CharField(max_length=120, blank=True)
    shipping_street = models.CharField(max_length=200, blank=True)
    shipping_city = models.CharField(max_length=100, blank=True)
    shipping_postcode = models.CharField(max_length=16, blank=True)
    
    # Stripe customer
    stripe_customer_id = models.CharField(max_length=255, blank=True, db_index=True)
    
    # Membership
    is_member = models.BooleanField(default=False)
    
    def __str__(self):
        return f"Profile for {self.user.email}"


class Product(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    description = models.TextField(blank=True)
    price_cents = models.PositiveIntegerField()
    weight_grams = models.PositiveIntegerField(
        default=500,
        help_text="Product weight in grams (used for shipping calculation)"
    )
    image = models.ImageField(
        upload_to='products/',
        blank=True,
        null=True,
        help_text="Product image"
    )
    is_active = models.BooleanField(default=True)
    # NOTE: MVP shortcut — is_active is used as "in stock" on the storefront.
    # Consider splitting into is_published + stock_quantity later.
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.name
    
    @property
    def image_url(self) -> str:
        """Return image URL or a placeholder if no image."""
        if self.image:
            return self.image.url
        return ""
    
    @property
    def price_formatted(self) -> str:
        """Return price formatted as Euro currency."""
        return f"€{self.price_cents / 100:.2f}"


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"

    # Link to user (nullable for guest checkout)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)

    # Customer contact
    email = models.EmailField()
    phone = models.CharField(max_length=32, blank=True)

    # Shipping address
    shipping_name = models.CharField(max_length=120)
    shipping_street = models.CharField(max_length=200)
    shipping_city = models.CharField(max_length=100)
    shipping_postcode = models.CharField(max_length=16)
    shipping_country = models.CharField(max_length=2, default="NL")

    # Money (all in cents)
    currency = models.CharField(max_length=3, default="EUR")
    subtotal_cents = models.PositiveIntegerField(default=0)
    discount_cents = models.PositiveIntegerField(default=0)
    shipping_cents = models.PositiveIntegerField(default=0)
    total_cents = models.PositiveIntegerField(default=0)

    # Stripe
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True, db_index=True)

    def __str__(self):
        return f"Order {self.id} - {self.status}"

    @property
    def total_formatted(self):
        return f"€{self.total_cents / 100:.2f}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items")

    # Snapshot fields (frozen at checkout time)
    product_name = models.CharField(max_length=200)
    unit_price_cents = models.PositiveIntegerField()
    weight_grams = models.PositiveIntegerField(default=0)

    quantity = models.PositiveIntegerField()
    line_total_cents = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.quantity}x {self.product_name}"


class ProductImage(models.Model):
    product = models.ForeignKey(Product, related_name="gallery_images", on_delete=models.CASCADE)
    image = models.ImageField(upload_to="products/gallery/")
    alt_text = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"Image for {self.product.name}"


class VisitorDay(models.Model):
    """
    One row per anonymous visitor per local calendar day.
    Used to compute unique visitors over a week via DISTINCT(visitor_id).
    """
    visitor_id = models.UUIDField(db_index=True)
    day = models.DateField(db_index=True)
    hits = models.PositiveIntegerField(default=1)
    first_seen_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["visitor_id", "day"], name="uniq_visitorday_visitor_day"),
        ]

    def __str__(self) -> str:
        return f"{self.visitor_id} @ {self.day}"