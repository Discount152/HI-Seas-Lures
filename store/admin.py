from django.contrib import admin
from django.utils.html import format_html
from .models import BlogPost, CurrencyExchangeRate, CustomerGroup, NewsletterSubscriber, Product, Order, OrderItem, Profile, ProductImage, PromoCode, Return, ReturnItem, Review, Subscription, TieredPrice


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ("image", "alt_text", "sort_order")


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "is_member", "customer_group", "shipping_city", "stripe_customer_id")
    list_filter = ("is_member", "customer_group")
    search_fields = ("user__email", "shipping_name")
    readonly_fields = ("stripe_customer_id",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "price_cents", "weight_grams", "is_active", "image_preview", "created_at")
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ("name", "description")
    list_filter = ("is_active",)
    inlines = [ProductImageInline]
    fieldsets = (
        (None, {"fields": ("name", "slug", "description", "image")}),
        ("Pricing & Shipping", {"fields": ("price_cents", "weight_grams")}),
        ("Status", {"fields": ("is_active", "is_subscription")}),
    )
    
    def image_preview(self, obj):
        if obj.image:
            return format_html('<img src="{}" width="40" height="40" style="object-fit: cover; border-radius: 4px;" />', obj.image.url)
        return "-"
    image_preview.short_description = "Image"


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product", "product_name", "unit_price_cents", "quantity", "line_total_cents")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "status", "user", "email", "total_formatted", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("email", "shipping_name", "stripe_payment_intent_id", "user__email")
    readonly_fields = ("created_at", "updated_at", "stripe_payment_intent_id")
    inlines = [OrderItemInline]


@admin.register(PromoCode)
class PromoCodeAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "amount", "is_active", "valid_from", "valid_until", "created_at")
    list_filter = ("is_active", "discount_type")
    search_fields = ("code",)
    ordering = ("-created_at",)


class ReturnItemInline(admin.TabularInline):
    model = ReturnItem
    extra = 0
    readonly_fields = ("order_item", "quantity")


@admin.register(Return)
class ReturnAdmin(admin.ModelAdmin):
    list_display = ("id", "rma_number", "order", "user", "status", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("rma_number", "order__id")
    readonly_fields = ("rma_number", "created_at", "updated_at")
    inlines = [ReturnItemInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "user", "rating", "status", "created_at")
    list_filter = ("status", "rating")
    search_fields = ("product__name", "user__email", "title", "body")
    readonly_fields = ("created_at", "updated_at")
    list_editable = ("status",)


@admin.register(CustomerGroup)
class CustomerGroupAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ("name", "slug")


class TieredPriceInline(admin.TabularInline):
    model = TieredPrice
    extra = 0
    fields = ("customer_group", "min_quantity", "price_cents")


@admin.register(TieredPrice)
class TieredPriceAdmin(admin.ModelAdmin):
    list_display = ("product", "customer_group", "min_quantity", "price_cents", "created_at")
    list_filter = ("customer_group",)
    search_fields = ("product__name",)
    ordering = ("product", "customer_group", "min_quantity")


@admin.register(CurrencyExchangeRate)
class CurrencyExchangeRateAdmin(admin.ModelAdmin):
    list_display = ("to_currency", "rate", "updated_at")
    list_editable = ("rate",)
    ordering = ("to_currency",)


@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "is_published", "published_at", "created_at")
    list_filter = ("is_published",)
    search_fields = ("title", "excerpt", "body")
    prepopulated_fields = {"slug": ("title",)}
    ordering = ("-published_at", "-created_at")


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "product", "status", "quantity", "current_period_end", "created_at")
    list_filter = ("status",)
    search_fields = ("user__email", "product__name")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("-created_at",)


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display = ("email", "created_at")
    search_fields = ("email",)
    readonly_fields = ("created_at",)
    ordering = ("-created_at",)