from django.contrib import admin
from django.utils.html import format_html
from .models import Product, Order, OrderItem, Profile, ProductImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ("image", "alt_text", "sort_order")


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "is_member", "shipping_city", "stripe_customer_id")
    list_filter = ("is_member",)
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
        ("Status", {"fields": ("is_active",)}),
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