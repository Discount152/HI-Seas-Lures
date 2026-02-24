import uuid
import re

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator, MinValueValidator, MaxValueValidator
from django.db import models

User = get_user_model()


# ---------------------------------------------------------------------------
# Validators
# ---------------------------------------------------------------------------

def validate_phone_number(value: str) -> None:
    """Validate phone number format (international format preferred)."""
    if not value:
        return
    # Allow digits, spaces, +, -, (, )
    phone_pattern = re.compile(r'^[\d\s\+\-\(\)]+$')
    if not phone_pattern.match(value):
        raise ValidationError("Phone number contains invalid characters. Use digits, spaces, +, -, (, or ).")
    # Remove non-digits for length check
    digits_only = re.sub(r'\D', '', value)
    if len(digits_only) < 7 or len(digits_only) > 15:
        raise ValidationError("Phone number must be between 7 and 15 digits.")


def validate_postcode(value: str) -> None:
    """Validate postcode format (basic validation, country-specific rules vary)."""
    if not value:
        return
    # Basic validation: alphanumeric, spaces, dashes allowed
    # Length typically 4-10 characters
    postcode_pattern = re.compile(r'^[A-Za-z0-9\s\-]{4,10}$')
    if not postcode_pattern.match(value):
        raise ValidationError("Postcode format is invalid. Use 4-10 alphanumeric characters, spaces, or dashes.")


class Profile(models.Model):
    """User profile with shipping address and membership info."""
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    phone = models.CharField(max_length=32, blank=True, validators=[validate_phone_number])
    
    # Default shipping address
    shipping_name = models.CharField(max_length=120, blank=True)
    shipping_street = models.CharField(max_length=200, blank=True)
    shipping_city = models.CharField(max_length=100, blank=True)
    shipping_state = models.CharField(max_length=100, blank=True)
    shipping_postcode = models.CharField(max_length=16, blank=True, validators=[validate_postcode])
    shipping_country = models.CharField(max_length=2, blank=True, default="")
    
    # Stripe customer
    stripe_customer_id = models.CharField(max_length=255, blank=True, db_index=True)
    
    # Membership
    is_member = models.BooleanField(default=False)
    
    # B2B: customer group for wholesale/tiered pricing (optional)
    customer_group = models.ForeignKey(
        "CustomerGroup",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="profiles",
    )
    # Multi-currency: preferred display/payment currency (e.g. EUR, USD)
    preferred_currency = models.CharField(max_length=3, default="EUR", blank=True)
    
    def __str__(self):
        return f"Profile for {self.user.email}"


class CurrencyExchangeRate(models.Model):
    """Exchange rate from base currency (EUR) to target. Rate = 1 EUR = rate units of to_currency."""
    to_currency = models.CharField(max_length=3, unique=True, db_index=True)
    rate = models.DecimalField(max_digits=12, decimal_places=6, help_text="1 EUR = rate units of to_currency")
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Currency exchange rate"
        verbose_name_plural = "Currency exchange rates"
    
    def __str__(self):
        return f"1 EUR = {self.rate} {self.to_currency}"


class CustomerGroup(models.Model):
    """B2B customer group (e.g. wholesale) for tiered pricing."""
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=80, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ["name"]
    
    def __str__(self):
        return self.name


class TieredPrice(models.Model):
    """Per-product, per-group tiered/wholesale price (min quantity → price in cents)."""
    product = models.ForeignKey(
        "Product",
        on_delete=models.CASCADE,
        related_name="tiered_prices",
    )
    customer_group = models.ForeignKey(
        CustomerGroup,
        on_delete=models.CASCADE,
        related_name="tiered_prices",
    )
    min_quantity = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1)],
        help_text="Minimum quantity for this price tier",
    )
    price_cents = models.PositiveIntegerField(
        validators=[MinValueValidator(1)],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ["customer_group", "min_quantity"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "customer_group", "min_quantity"],
                name="uniq_tiered_product_group_minqty",
            ),
        ]
    
    def __str__(self):
        return f"{self.product.name} @ {self.customer_group.slug} qty>={self.min_quantity}: €{self.price_cents/100:.2f}"


class ProductTag(models.Model):
    """Tags for categorizing products (water type, species, depth/current, color)."""
    class Category(models.TextChoices):
        WATER_TYPE = "water_type", "Water Type"
        SPECIES = "species", "Species"
        DEPTH_CURRENT = "depth_current", "Depth & Current"
        COLOR = "color", "Color"
    
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(max_length=50, unique=True)
    category = models.CharField(max_length=20, choices=Category.choices, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ["category", "name"]
        indexes = [
            models.Index(fields=["category", "slug"]),
        ]
    
    def __str__(self) -> str:
        return f"{self.get_category_display()}: {self.name}"


class Product(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    sku = models.CharField(
        max_length=50,
        unique=True,
        null=True,
        blank=True,
        validators=[
            RegexValidator(
                r'^[A-Z0-9_-]+$',
                message='SKU must contain only uppercase letters, numbers, dashes, and underscores.'
            )
        ],
        help_text="Stock Keeping Unit (SKU) - uppercase alphanumeric, dashes, underscores only",
        verbose_name="SKU",
    )
    description = models.TextField(blank=True)
    price_cents = models.PositiveIntegerField(
        validators=[MinValueValidator(1, message="Price must be greater than 0.")]
    )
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
    is_active = models.BooleanField(default=True, db_index=True)
    # NOTE: MVP shortcut — is_active is used as "in stock" on the storefront.
    is_archived = models.BooleanField(default=False, db_index=True)
    is_published = models.BooleanField(default=False, db_index=True)
    is_limited_drop = models.BooleanField(default=False, db_index=True)
    limited_drop_released_at = models.DateTimeField(null=True, blank=True, db_index=True)
    # Phase 3: recurring subscription product (e.g. Lure of the month)
    is_subscription = models.BooleanField(default=False, db_index=True)
    # Dutch VAT rate (percent): 0, 9, 21. Used for invoices and VAT reports.
    vat_rate = models.PositiveSmallIntegerField(
        default=21,
        choices=[(0, "0%"), (9, "9%"), (21, "21%")],
        help_text="VAT rate for this product (Dutch BTW: 0, 9, 21%)",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    tags = models.ManyToManyField(ProductTag, blank=True, related_name="products")

    def clean(self):
        """Normalize SKU: strip whitespace, uppercase, convert empty string to None."""
        if self.sku is not None:
            self.sku = self.sku.strip().upper()
            if self.sku == "":
                self.sku = None
        super().clean()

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

    @property
    def primary_image_url(self) -> str:
        """Primary image: Product.image first, then gallery is_primary, then first by sort_order."""
        if self.image:
            return self.image.url
        primary = self.gallery_images.filter(is_primary=True).first()
        if primary:
            return primary.image.url
        first = self.gallery_images.order_by("sort_order", "id").first()
        if first:
            return first.image.url
        return ""

    def save(self, *args, **kwargs):
        # Normalize SKU (clean() is not called by save() automatically)
        if self.sku is not None:
            self.sku = self.sku.strip().upper()
            if self.sku == "":
                self.sku = None
        from django.utils import timezone
        if self.is_archived:
            self.is_published = False
        if self.pk:
            old = Product.objects.only("is_published", "is_limited_drop", "is_archived").filter(pk=self.pk).first()
            if old:
                old_live = old.is_published and old.is_limited_drop and (not old.is_archived)
                new_live = self.is_published and self.is_limited_drop and (not self.is_archived)
                if new_live and not old_live:
                    self.limited_drop_released_at = timezone.now()
        super().save(*args, **kwargs)


class ProductSkuAlias(models.Model):
    """
    Legacy SKU strings that still resolve to a product (e.g. after SKU edit).
    Keeps printed QR labels working when SKU is changed.
    """
    sku = models.CharField(max_length=50, unique=True)  # unique=True already creates an index
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="sku_aliases"
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Product SKU Alias"
        verbose_name_plural = "Product SKU Aliases"

    def __str__(self) -> str:
        return f"{self.sku} → {self.product.name}"


class StockLevel(models.Model):
    """
    Cached stock quantity per product and location.
    This is the "source of truth" for current inventory levels.
    """
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="stock_levels"
    )
    location_id = models.CharField(max_length=50, default="main")
    quantity = models.IntegerField(default=0)
    reserved_quantity = models.PositiveIntegerField(default=0)
    reorder_point = models.PositiveIntegerField(null=True, blank=True)
    reorder_quantity = models.PositiveIntegerField(null=True, blank=True)
    last_movement_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["product", "location_id"],
                name="uniq_stocklevel_product_location"
            ),
        ]
        indexes = [
            models.Index(fields=["quantity"], name="stocklevel_quantity_idx"),
            models.Index(fields=["last_movement_at"], name="stocklevel_last_mov_idx"),
        ]
        verbose_name = "Stock Level"
        verbose_name_plural = "Stock Levels"

    @property
    def available_quantity(self) -> int:
        """Return available quantity (on-hand minus reserved)."""
        return self.quantity - self.reserved_quantity

    @property
    def is_low_stock(self) -> bool:
        """Return True if quantity is at or below reorder point."""
        if self.reorder_point is None:
            return False
        return self.quantity <= self.reorder_point

    def __str__(self) -> str:
        return f"{self.product.name} @ {self.location_id}: {self.quantity}"


class StockMovement(models.Model):
    """
    Audit trail of all stock changes.
    Every inventory movement creates a record here.
    """
    class MovementType(models.TextChoices):
        ADJUSTMENT = "adjustment", "Manual Adjustment"
        SALE = "sale", "Sale"
        CYCLE_COUNT = "cycle_count", "Cycle Count"
        RECEIPT = "receipt", "Stock Received"
        RETURN = "return", "Return/Refund"
        TRANSFER = "transfer", "Transfer"
        DAMAGE = "damage", "Damaged/Lost"

    movement_id = models.UUIDField(unique=True, editable=False, default=uuid.uuid4)
    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="stock_movements"
    )
    stock_level = models.ForeignKey(
        StockLevel,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="movements"
    )
    location_id = models.CharField(max_length=50, default="main")
    movement_type = models.CharField(max_length=20, choices=MovementType.choices)
    quantity_delta = models.IntegerField()
    quantity_before = models.IntegerField()
    quantity_after = models.IntegerField()
    reference_type = models.CharField(max_length=50, null=True, blank=True)
    reference_id = models.CharField(max_length=255, null=True, blank=True)
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="stock_movements"
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Note: CheckConstraint is defined in migration 0009_add_inventory_models.py
        # to avoid issues with F() expressions in model Meta
        indexes = [
            models.Index(fields=["product", "created_at"], name="stockmovement_prod_created_idx"),
            models.Index(fields=["movement_type", "created_at"], name="stockmovement_type_created_idx"),
            models.Index(fields=["reference_type", "reference_id"], name="stockmovement_reference_idx"),
        ]
        ordering = ["-created_at"]
        verbose_name = "Stock Movement"
        verbose_name_plural = "Stock Movements"

    def clean(self):
        """Validate location consistency and quantity math."""
        # Validate location consistency if stock_level is provided
        if self.stock_level and self.location_id != self.stock_level.location_id:
            raise ValidationError(
                {"location_id": "location_id must match stock_level.location_id"}
            )
        
        # Validate quantity math
        if self.quantity_after != self.quantity_before + self.quantity_delta:
            raise ValidationError(
                {"quantity_after": "quantity_after must equal quantity_before + quantity_delta"}
            )
        
        super().clean()

    def __str__(self) -> str:
        sku = self.product.sku or f"PROD-{self.product.id}"
        delta_sign = "+" if self.quantity_delta >= 0 else ""
        return f"{self.get_movement_type_display()}: {delta_sign}{self.quantity_delta} units ({sku})"


class PromoCode(models.Model):
    """Promo/coupon code for cart discount. Applied at checkout."""
    class DiscountType(models.TextChoices):
        PERCENT = "percent", "Percentage"
        FIXED = "fixed", "Fixed amount (cents)"

    code = models.CharField(max_length=64, unique=True, db_index=True)
    discount_type = models.CharField(max_length=20, choices=DiscountType.choices, default=DiscountType.PERCENT)
    amount = models.PositiveIntegerField(help_text="Percent (1-100) or fixed amount in cents")
    valid_from = models.DateTimeField(null=True, blank=True)
    valid_until = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Promo code"
        verbose_name_plural = "Promo codes"

    def __str__(self):
        return f"{self.code} ({self.get_discount_type_display()})"

    def discount_for_subtotal(self, subtotal_cents: int) -> int:
        """Return discount in cents for given subtotal. Cap at subtotal for fixed."""
        if self.discount_type == self.DiscountType.PERCENT:
            return min(subtotal_cents * self.amount // 100, subtotal_cents)
        return min(self.amount, subtotal_cents)


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"

    # Link to user (nullable for guest checkout)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)

    # Customer contact
    email = models.EmailField(db_index=True)
    phone = models.CharField(max_length=32, blank=True, validators=[validate_phone_number])

    # Shipping address
    shipping_name = models.CharField(max_length=120)
    shipping_street = models.CharField(max_length=200)
    shipping_city = models.CharField(max_length=100)
    shipping_state = models.CharField(max_length=100, blank=True)
    shipping_postcode = models.CharField(max_length=16, validators=[validate_postcode])
    shipping_country = models.CharField(max_length=2, default="NL")

    # Money (all in cents)
    currency = models.CharField(max_length=3, default="EUR")
    subtotal_cents = models.PositiveIntegerField(default=0)
    discount_cents = models.PositiveIntegerField(default=0)
    shipping_cents = models.PositiveIntegerField(default=0)
    total_cents = models.PositiveIntegerField(default=0)
    total_vat_cents = models.PositiveIntegerField(default=0, help_text="Total VAT amount for the order (sum of line VAT)")

    # Invoice (Dutch BTW)
    invoice_number = models.CharField(max_length=32, unique=True, null=True, blank=True, db_index=True)
    invoice_date = models.DateField(null=True, blank=True)
    supply_date = models.DateField(null=True, blank=True)
    customer_vat_id = models.CharField(max_length=32, blank=True)
    simplified_invoice = models.BooleanField(
        default=False,
        help_text="True for small amounts (< €100); simplified invoice rules apply.",
    )

    # Stripe
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True, db_index=True)

    class Meta:
        indexes = [
            models.Index(fields=["status", "created_at"], name="order_status_created_idx"),
            models.Index(fields=["user", "status", "created_at"], name="order_user_status_created_idx"),
            models.Index(fields=["email", "created_at"], name="order_email_created_idx"),
        ]
        ordering = ["-created_at"]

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
    vat_rate_percent = models.PositiveSmallIntegerField(default=21)
    vat_cents = models.PositiveIntegerField(default=0)

    quantity = models.PositiveIntegerField()
    line_total_cents = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.quantity}x {self.product_name}"


class Subscription(models.Model):
    """Recurring subscription (e.g. Lure of the month). Wire to Stripe Billing or ReCharge later."""
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        PAUSED = "paused", "Paused"
        CANCELLED = "cancelled", "Cancelled"
        PAST_DUE = "past_due", "Past due"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="subscriptions")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="subscriptions")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    quantity = models.PositiveIntegerField(default=1)
    stripe_subscription_id = models.CharField(max_length=255, blank=True, db_index=True)
    current_period_end = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "status"], name="store_sub_user_status_idx")]

    def __str__(self):
        return f"{self.user.email} — {self.product.name} ({self.status})"


class Return(models.Model):
    """Customer return request (RMA) for an order."""
    class Status(models.TextChoices):
        REQUESTED = "requested", "Requested"
        APPROVED = "approved", "Approved"
        RECEIVED = "received", "Received"
        REFUNDED = "refunded", "Refunded"
        REJECTED = "rejected", "Rejected"

    order = models.ForeignKey(Order, on_delete=models.PROTECT, related_name="returns")
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="returns")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.REQUESTED, db_index=True)
    reason = models.TextField(blank=True)
    rma_number = models.CharField(max_length=32, unique=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Return"
        verbose_name_plural = "Returns"

    def __str__(self):
        return f"Return {self.rma_number or self.id} ({self.order_id})"


class ReturnItem(models.Model):
    """Line item in a return (references order item and quantity to return)."""
    return_request = models.ForeignKey(Return, on_delete=models.CASCADE, related_name="items")
    order_item = models.ForeignKey(OrderItem, on_delete=models.PROTECT, related_name="return_items")
    quantity = models.PositiveIntegerField()

    class Meta:
        verbose_name = "Return item"
        verbose_name_plural = "Return items"
        constraints = [
            models.UniqueConstraint(fields=["return_request", "order_item"], name="uniq_returnitem_return_orderitem"),
        ]

    def __str__(self):
        return f"{self.quantity}x {self.order_item.product_name}"


class ProductVariant(models.Model):
    """Color variants for products with variant-specific images."""
    product = models.ForeignKey(
        Product,
        related_name="variants",
        on_delete=models.CASCADE
    )
    color_name = models.CharField(max_length=50)
    color_hex = models.CharField(max_length=7, blank=True, help_text="Hex color code (e.g., #FF0000)")
    image = models.ImageField(
        upload_to="products/variants/",
        blank=True,
        null=True,
        help_text="Variant-specific product image"
    )
    is_default = models.BooleanField(default=False, db_index=True)
    sort_order = models.PositiveIntegerField(default=0, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ["sort_order", "id"]
        indexes = [
            models.Index(fields=["product", "is_default"]),
        ]
    
    def __str__(self) -> str:
        return f"{self.product.name} - {self.color_name}"
    
    @property
    def image_url(self) -> str:
        """Return variant image URL or empty string."""
        if self.image:
            return self.image.url
        return ""


class ProductImage(models.Model):
    product = models.ForeignKey(Product, related_name="gallery_images", on_delete=models.CASCADE)
    image = models.ImageField(upload_to="products/gallery/")
    alt_text = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveIntegerField(default=0, db_index=True)
    is_primary = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"Image for {self.product.name}"


class Wishlist(models.Model):
    """User wishlist (saved products)."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wishlist_items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wishlist_entries")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "product"], name="uniq_wishlist_user_product"),
        ]
        verbose_name = "Wishlist item"
        verbose_name_plural = "Wishlist items"

    def __str__(self):
        return f"{self.user.email} — {self.product.name}"


class Review(models.Model):
    """User review for a product (rating, title, body); moderated via status."""
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="reviews"
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="product_reviews"
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text="1-5 stars",
    )
    title = models.CharField(max_length=200, blank=True)
    body = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["product", "status"]),
        ]
        verbose_name = "Product review"
        verbose_name_plural = "Product reviews"

    def __str__(self):
        return f"Review by {self.user.email} for {self.product.name} ({self.rating}★)"


class BlogPost(models.Model):
    """Simple blog / Angler resources; can be replaced by headless CMS later."""
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    excerpt = models.TextField(blank=True)
    body = models.TextField(blank=True)
    is_published = models.BooleanField(default=False, db_index=True)
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-published_at", "-created_at"]
        verbose_name = "Blog post"
        verbose_name_plural = "Blog posts"

    def __str__(self):
        return self.title


class NewsletterSubscriber(models.Model):
    """Email captured from storefront newsletter signup; can be synced to ESP (Klaviyo, etc.)."""
    email = models.EmailField(unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Newsletter subscriber"
        verbose_name_plural = "Newsletter subscribers"

    def __str__(self):
        return self.email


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
        indexes = [
            models.Index(fields=["day", "visitor_id"], name="idx_visitorday_day_visitor"),
        ]

    def __str__(self) -> str:
        return f"{self.visitor_id} @ {self.day}"