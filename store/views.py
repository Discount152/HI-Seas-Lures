import json
from django.db import transaction
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.http import require_POST, require_GET
from django.views.decorators.csrf import csrf_exempt

from django.contrib.auth.decorators import login_required

from .models import Product, Order, OrderItem, Profile, PromoCode
from . import cart
from . import shipping


def _product_available_quantity(product: Product) -> int:
    """Return available quantity for product at location 'main'. 0 if no StockLevel."""
    level = next(
        (s for s in product.stock_levels.all() if s.location_id == "main"),
        None,
    )
    return level.available_quantity if level else 0


def _assign_invoice_to_order(order: Order) -> None:
    """Assign sequential invoice number and dates to order (call when order becomes PAID)."""
    if order.invoice_number:
        return
    from bo.models import CompanySettings
    today = timezone.localtime(timezone.now()).date()
    simplified = order.total_cents < 10000  # < €100
    with transaction.atomic():
        settings_obj = CompanySettings.get_singleton()
        num = settings_obj.next_invoice_number
        settings_obj.next_invoice_number = num + 1
        settings_obj.save(update_fields=["next_invoice_number"])
        order.invoice_number = str(num)
        order.invoice_date = today
        order.supply_date = today
        update_fields = ["invoice_number", "invoice_date", "supply_date"]
        if hasattr(order, "simplified_invoice"):
            order.simplified_invoice = simplified
            update_fields.append("simplified_invoice")
        order.save(update_fields=update_fields)


def home(request: HttpRequest) -> HttpResponse:
    """Homepage with featured products and random limited drop for card."""
    from django.db.models.functions import Random

    featured = Product.objects.filter(is_archived=False, is_published=True).order_by("-created_at")[:8]
    limited_qs = Product.objects.filter(
        is_archived=False, is_published=True, is_limited_drop=True
    )
    limited_drop_product = limited_qs.order_by(Random()).first()
    return render(request, "store/home.html", {
        "featured": featured,
        "limited_drop_product": limited_drop_product,
    })


def product_list(request: HttpRequest) -> HttpResponse:
    """List all products (including out-of-stock)."""
    products = Product.objects.filter(is_archived=False, is_published=True).order_by("-created_at")
    return render(request, "store/product_list.html", {"products": products})


def product_detail(request: HttpRequest, slug: str) -> HttpResponse:
    """Product detail page with gallery, breadcrumbs, and related products."""
    from django.db.models import Q
    from django.http import Http404
    from .categories import CATEGORIES

    product = get_object_or_404(Product, slug=slug)
    if product.is_archived or not product.is_published:
        raise Http404("Product not available")

    # Build image list: Product.image first (if exists), then gallery_images
    images = []
    if product.image:
        images.append({"url": product.image.url, "alt": product.name})
    for img in product.gallery_images.all():
        images.append({"url": img.image.url, "alt": img.alt_text or product.name})
    
    # Determine category for breadcrumb + related products
    category = None
    for c in CATEGORIES:
        for kw in c["keywords"]:
            if kw.lower() in product.name.lower() or kw.lower() in product.slug.lower():
                category = c
                break
        if category:
            break
    
    # Related products: same category or random if no category (exclude archived/unpublished)
    related_q = Q(is_active=True) & Q(is_archived=False) & Q(is_published=True) & ~Q(id=product.id)
    if category:
        kw_q = Q()
        for kw in category["keywords"]:
            kw_q |= Q(name__icontains=kw) | Q(slug__icontains=kw)
        related = Product.objects.filter(related_q & kw_q)[:8]
    else:
        related = Product.objects.filter(related_q)[:8]
    
    return render(request, "store/product_detail.html", {
        "product": product,
        "images": images,
        "category": category,
        "related": related,
    })


def about(request: HttpRequest) -> HttpResponse:
    return render(request, "store/coming_soon.html", {"page_title": "About Us"})

def contact(request: HttpRequest) -> HttpResponse:
    return render(request, "store/coming_soon.html", {"page_title": "Contact"})

def stories(request: HttpRequest) -> HttpResponse:
    return render(request, "store/coming_soon.html", {"page_title": "Stories"})


def shop(request: HttpRequest) -> HttpResponse:
    """Curated shop page: All Baits with shape cards and optional ?shape= filter."""
    shape = request.GET.get("shape", "")
    return render(request, "store/shop.html", {"shape": shape})


def limited(request: HttpRequest) -> HttpResponse:
    """Limited Drops: published, not archived, limited products; sort by release date."""
    from django.core.paginator import Paginator
    from django.db.models import F

    qs = Product.objects.filter(
        is_archived=False, is_published=True, is_limited_drop=True
    ).prefetch_related("gallery_images")
    sort = (request.GET.get("sort") or "newest").strip().lower()
    if sort == "oldest":
        qs = qs.order_by(F("limited_drop_released_at").asc(nulls_last=True), "id")
    else:
        qs = qs.order_by(F("limited_drop_released_at").desc(nulls_last=True), "-id")

    paginator = Paginator(qs, 12)
    page_number = request.GET.get("page", 1)
    page = paginator.get_page(page_number)
    return render(request, "store/limited.html", {
        "page": page,
        "products": page.object_list,
        "sort": sort if sort in ("newest", "oldest") else "newest",
    })


def colors(request: HttpRequest) -> HttpResponse:
    """Stub for Color Library."""
    return render(request, "store/coming_soon.html", {"page_title": "Color Library"})


def bundles(request: HttpRequest) -> HttpResponse:
    """Stub for Bundles."""
    return render(request, "store/coming_soon.html", {"page_title": "Bundles"})


def category_index(request: HttpRequest) -> HttpResponse:
    from .categories import CATEGORIES
    return render(request, "store/category_index.html", {"categories": CATEGORIES})


def category_detail(request: HttpRequest, category_slug: str) -> HttpResponse:
    from django.db.models import Q
    from django.http import Http404
    from .categories import CATEGORY_BY_SLUG
    
    category = CATEGORY_BY_SLUG.get(category_slug)
    if not category:
        raise Http404("Category not found")
    
    q = Q()
    for kw in category["keywords"]:
        q |= Q(name__icontains=kw) | Q(slug__icontains=kw)
    
    products = Product.objects.filter(q, is_archived=False, is_published=True).order_by("name")
    return render(request, "store/category_detail.html", {"category": category, "products": products})


def search(request: HttpRequest) -> HttpResponse:
    """Smart product search with redirect for specific matches."""
    from django.db.models import Q
    from django.utils.text import slugify
    
    q = (request.GET.get("q") or "").strip()
    if not q:
        return redirect("store:product_list")

    base = Product.objects.filter(is_archived=False, is_published=True)

    # Exact match by name or slug → direct to product
    exact = base.filter(Q(name__iexact=q) | Q(slug__iexact=slugify(q))).first()
    if exact:
        return redirect("store:product_detail", slug=exact.slug)
    
    # Token AND match on name OR description
    tokens = q.lower().split()
    qs = base
    for t in tokens:
        qs = qs.filter(Q(name__icontains=t) | Q(description__icontains=t))
    
    # Multi-word query with single result → direct to product
    if len(tokens) > 1 and qs.count() == 1:
        return redirect("store:product_detail", slug=qs.first().slug)
    
    return render(request, "store/product_list.html", {
        "products": qs.order_by("name")[:100],
        "search_query": q,
    })


# ============================================================================
# Account Views
# ============================================================================

@login_required
def profile(request: HttpRequest) -> HttpResponse:
    """User profile page."""
    profile_obj, _ = Profile.objects.get_or_create(user=request.user)
    orders = Order.objects.filter(user=request.user).order_by('-created_at')[:5]
    
    if request.method == 'POST':
        # Update profile
        profile_obj.phone = request.POST.get('phone', '')
        profile_obj.shipping_name = request.POST.get('shipping_name', '')
        profile_obj.shipping_street = request.POST.get('shipping_street', '')
        profile_obj.shipping_city = request.POST.get('shipping_city', '')
        profile_obj.shipping_postcode = request.POST.get('shipping_postcode', '')
        profile_obj.save()
        return redirect('store:profile')
    
    return render(request, "store/profile.html", {
        "profile": profile_obj,
        "orders": orders,
    })


# ============================================================================
# Cart Views
# ============================================================================

def cart_detail(request: HttpRequest) -> HttpResponse:
    """Cart page (fallback for non-JS users)."""
    lines, total_cents = cart.get_lines_and_total(request)
    return render(
        request,
        "store/cart.html",
        {
            "lines": lines,
            "total_cents": total_cents,
            "total_formatted": shipping.format_cents_as_euro(total_cents),
        },
    )


def _get_optional_variant_id(request, product_id: int):
    """Parse optional variant_id from POST; validate it belongs to product. Return (variant_id or None, error_response or None)."""
    from .models import ProductVariant

    raw = request.POST.get("variant_id", "").strip()
    if not raw:
        return None, None
    try:
        vid = int(raw)
    except (ValueError, TypeError):
        return None, JsonResponse({"error": "Invalid variant."}, status=400) if request.headers.get("X-Requested-With") == "XMLHttpRequest" else (None, None)
    if not ProductVariant.objects.filter(product_id=product_id, id=vid).exists():
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            return None, JsonResponse({"error": "Variant not found for this product."}, status=400)
        return None, None
    return vid, None


@require_POST
def cart_add(request: HttpRequest, product_id: int) -> HttpResponse:
    """Add product (optionally a specific variant) to cart."""
    product = get_object_or_404(Product, id=product_id)

    # Block archived, unpublished, and out-of-stock products
    if product.is_archived or not product.is_published:
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            return JsonResponse({"error": "This product is no longer available."}, status=400)
        return redirect("store:product_list")
    available = _product_available_quantity(product)
    if available <= 0:
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            return JsonResponse({"error": "This product is out of stock."}, status=400)
        return redirect("store:product_detail", slug=product.slug)

    variant_id, err = _get_optional_variant_id(request, product_id)
    if err is not None:
        return err

    try:
        qty = int(request.POST.get("qty", "1"))
    except (ValueError, TypeError):
        qty = 1
    qty = min(qty, available)
    cart.add(request, product_id, qty=qty, variant_id=variant_id)

    # Return JSON if AJAX request
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return cart_data_json(request)

    return redirect("store:cart_detail")


@require_POST
def cart_update(request: HttpRequest, product_id: int) -> HttpResponse:
    """Update product (or product+variant) quantity in cart."""
    product = get_object_or_404(Product, id=product_id)

    # Block archived, unpublished, and out-of-stock products
    if product.is_archived or not product.is_published:
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            return JsonResponse({"error": "This product is no longer available."}, status=400)
        return redirect("store:cart_detail")
    available = _product_available_quantity(product)
    if available <= 0:
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            return JsonResponse({"error": "This product is out of stock."}, status=400)
        return redirect("store:cart_detail")

    variant_id, err = _get_optional_variant_id(request, product_id)
    if err is not None:
        return err

    try:
        qty = int(request.POST.get("qty", "1"))
    except (ValueError, TypeError):
        qty = 1
    qty = min(max(0, qty), available)
    cart.set_qty(request, product_id, qty=qty, variant_id=variant_id)

    # Return JSON if AJAX request
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return cart_data_json(request)

    return redirect("store:cart_detail")


@require_POST
def cart_remove(request: HttpRequest, product_id: int) -> HttpResponse:
    """Remove product (or product+variant) from cart."""
    variant_id = None
    raw = request.POST.get("variant_id", "").strip()
    if raw:
        try:
            variant_id = int(raw)
        except (ValueError, TypeError):
            pass
    cart.remove(request, product_id, variant_id=variant_id)

    # Return JSON if AJAX request
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return cart_data_json(request)

    return redirect("store:cart_detail")


# ============================================================================
# Cart API (for drawer AJAX)
# ============================================================================

@require_GET
def cart_data(request: HttpRequest) -> JsonResponse:
    """Return cart data as JSON for the drawer."""
    return cart_data_json(request)


def cart_data_json(request: HttpRequest) -> JsonResponse:
    """Helper to build cart JSON response."""
    lines, subtotal_cents = cart.get_lines_and_total(request)
    
    # Calculate total weight
    total_weight = sum(
        line.product.weight_grams * line.quantity 
        for line in lines
    )
    
    # Check free shipping progress
    free_shipping_remaining = shipping.get_free_shipping_remaining(subtotal_cents)
    
    items = []
    for line in lines:
        image_url = line.product.primary_image_url
        variant_display_name = None
        variant_image_url = None
        if line.variant:
            if line.variant.image_url:
                variant_image_url = line.variant.image_url
                image_url = line.variant.image_url
            variant_display_name = line.variant.color_name
        unit_cents = getattr(line, "effective_unit_price_cents", line.product.price_cents)
        line_total = getattr(line, "effective_line_total_cents", line.line_total_cents)
        item = {
            "id": line.product.id,
            "name": line.product.name,
            "slug": line.product.slug,
            "price_cents": unit_cents,
            "price_formatted": shipping.format_cents_as_euro(unit_cents),
            "quantity": line.quantity,
            "line_total_cents": line_total,
            "line_total_formatted": shipping.format_cents_as_euro(line_total),
            "image_url": image_url,
            "weight_grams": line.product.weight_grams,
        }
        if line.variant:
            item["variant_id"] = line.variant.id
            item["variant_display_name"] = variant_display_name
            item["variant_image_url"] = variant_image_url or ""
        items.append(item)
    
    return JsonResponse({
        "items": items,
        "item_count": sum(line.quantity for line in lines),
        "subtotal_cents": subtotal_cents,
        "subtotal_formatted": shipping.format_cents_as_euro(subtotal_cents),
        "total_weight_grams": total_weight,
        "free_shipping_remaining_cents": free_shipping_remaining,
        "free_shipping_remaining_formatted": (
            shipping.format_cents_as_euro(free_shipping_remaining)
            if free_shipping_remaining else None
        ),
        "free_shipping_threshold_cents": shipping.FREE_SHIPPING_THRESHOLD_CENTS,
    })


@require_POST
def apply_coupon(request: HttpRequest) -> JsonResponse:
    """Validate promo code and store discount in session. Returns discountCents for current cart."""
    try:
        data = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        data = {}
    code = (data.get("code") or request.POST.get("code", "")).strip().upper()
    if not code:
        return JsonResponse({"error": "Code is required"}, status=400)

    lines, subtotal_cents = cart.get_lines_and_total(request)
    if not lines or subtotal_cents <= 0:
        return JsonResponse({"error": "Cart is empty"}, status=400)

    promo = PromoCode.objects.filter(code__iexact=code, is_active=True).first()
    if not promo:
        return JsonResponse({"error": "Invalid or expired code"}, status=400)
    now = timezone.now()
    if promo.valid_from and now < promo.valid_from:
        return JsonResponse({"error": "This code is not yet valid"}, status=400)
    if promo.valid_until and now > promo.valid_until:
        return JsonResponse({"error": "This code has expired"}, status=400)

    discount_cents = promo.discount_for_subtotal(subtotal_cents)
    request.session["pending_coupon_code"] = promo.code
    request.session["pending_coupon_discount_cents"] = discount_cents
    request.session.modified = True

    return JsonResponse({
        "success": True,
        "code": promo.code,
        "discountCents": discount_cents,
    })


@require_POST
def remove_coupon(request: HttpRequest) -> JsonResponse:
    """Clear applied coupon from session."""
    for key in ("pending_coupon_code", "pending_coupon_discount_cents"):
        request.session.pop(key, None)
    request.session.modified = True
    return JsonResponse({"success": True})


@require_POST
def estimate_shipping(request: HttpRequest) -> JsonResponse:
    """Return shipping options for given address (postcode + country)."""
    try:
        data = json.loads(request.body) if request.body else {}
        postcode = (data.get("postcode") or "").strip()
        country = (data.get("country") or "").strip().upper()[:2]
    except json.JSONDecodeError:
        postcode = request.POST.get("postcode", "")
        country = (request.POST.get("country") or "").strip().upper()[:2]

    lines, subtotal_cents = cart.get_lines_and_total(request)
    total_weight = sum(line.product.weight_grams * line.quantity for line in lines)

    try:
        options = shipping.get_shipping_options(total_weight, subtotal_cents, country, postcode)
    except ValueError as e:
        return JsonResponse({"success": False, "error": str(e)}, status=400)

    # First option for backward compat (single shipping_cents / shipping_formatted)
    first = options[0]
    shipping_cents = first["price_cents"]
    total_cents = subtotal_cents + shipping_cents
    return JsonResponse({
        "success": True,
        "postcode": shipping.normalize_postcode(postcode) if country == "NL" else postcode,
        "shipping_cents": shipping_cents,
        "shipping_formatted": shipping.format_cents_as_euro(shipping_cents),
        "shipping_description": first.get("label", ""),
        "subtotal_cents": subtotal_cents,
        "subtotal_formatted": shipping.format_cents_as_euro(subtotal_cents),
        "total_cents": total_cents,
        "total_formatted": shipping.format_cents_as_euro(total_cents),
        "options": [
            {
                "carrier": o["carrier"],
                "label": o["label"],
                "price_cents": o["price_cents"],
                "eta_days": o.get("eta_days"),
            }
            for o in options
        ],
    })


# ============================================================================
# Checkout Views
# ============================================================================

def checkout(request: HttpRequest) -> HttpResponse:
    """Checkout page with shipping form and payment."""
    from django.conf import settings as django_settings
    from django.contrib import messages
    
    lines, subtotal_cents = cart.get_lines_and_total(request)
    
    if not lines:
        return redirect("store:home")
    
    # Block checkout if any items are archived, unpublished, or out of stock
    if any(line.product.is_archived or not line.product.is_published for line in lines):
        messages.error(request, "Some items in your cart are no longer available.")
        return redirect("store:cart_detail")
    for line in lines:
        available = _product_available_quantity(line.product)
        if available <= 0 or line.quantity > available:
            messages.error(request, "Some items in your cart are no longer available or quantity exceeds stock.")
            return redirect("store:cart_detail")
    
    # Calculate total weight for shipping
    total_weight = sum(
        line.product.weight_grams * line.quantity 
        for line in lines
    )
    
    # Get profile for prefilling if logged in
    profile_data = None
    is_member = False
    if request.user.is_authenticated:
        profile_obj, _ = Profile.objects.get_or_create(user=request.user)
        is_member = profile_obj.is_member
        profile_data = {
            "email": request.user.email,
            "phone": profile_obj.phone,
            "shipping_name": profile_obj.shipping_name,
            "shipping_street": profile_obj.shipping_street,
            "shipping_city": profile_obj.shipping_city,
            "shipping_postcode": profile_obj.shipping_postcode,
        }
    
    return render(request, "store/checkout.html", {
        "lines": lines,
        "subtotal_cents": subtotal_cents,
        "subtotal_formatted": shipping.format_cents_as_euro(subtotal_cents),
        "total_weight_grams": total_weight,
        "free_shipping_threshold": shipping.FREE_SHIPPING_THRESHOLD_CENTS,
        "stripe_public_key": getattr(django_settings, 'STRIPE_PUBLIC_KEY', ''),
        "profile": profile_data,
        "is_member": is_member,
    })


@require_POST
def init_payment_intent(request: HttpRequest) -> JsonResponse:
    """Create PaymentIntent early (no Order yet) so Payment Element can mount."""
    import stripe
    from django.conf import settings as django_settings
    
    stripe_secret = django_settings.STRIPE_SECRET_KEY
    if not stripe_secret:
        return JsonResponse({"error": "Stripe secret key not configured"}, status=500)
    
    lines, subtotal_cents = cart.get_lines_and_total(request)
    if not lines:
        return JsonResponse({"error": "Cart is empty"}, status=400)
    
    # Use subtotal as initial amount (shipping added later)
    if subtotal_cents <= 0:
        return JsonResponse({"error": "Invalid cart total"}, status=400)

    # VAT for display (same formula as create_order; use effective line total when B2B tiered)
    tax_cents = 0
    for line in lines:
        vat_rate = getattr(line.product, "vat_rate", 21)
        line_total = getattr(line, "effective_line_total_cents", line.line_total_cents)
        tax_cents += round(line_total * vat_rate / 100)
    
    # Discount: coupon (from session) takes precedence over member discount
    MEMBER_DISCOUNT_PERCENT = 10
    discount_cents = request.session.get("pending_coupon_discount_cents")
    if discount_cents is None:
        discount_cents = 0
    discount_cents = min(discount_cents, subtotal_cents)
    is_member = False

    try:
        customer_id = None
        customer_session_secret = None

        # For logged-in users, create/get Stripe Customer for saved payment methods
        if request.user.is_authenticated:
            profile_obj, _ = Profile.objects.get_or_create(user=request.user)
            is_member = profile_obj.is_member

            # Member discount only when no coupon applied
            if discount_cents == 0 and is_member:
                discount_cents = subtotal_cents * MEMBER_DISCOUNT_PERCENT // 100
            
            # Get or create Stripe Customer
            if profile_obj.stripe_customer_id:
                customer_id = profile_obj.stripe_customer_id
            else:
                customer = stripe.Customer.create(
                    email=request.user.email,
                    metadata={"user_id": str(request.user.id)},
                    api_key=stripe_secret,
                )
                profile_obj.stripe_customer_id = customer.id
                profile_obj.save(update_fields=["stripe_customer_id"])
                customer_id = customer.id
            
            # Create CustomerSession for saved payment methods display
            customer_session = stripe.CustomerSession.create(
                customer=customer_id,
                components={"payment_element": {"enabled": True}},
                api_key=stripe_secret,
            )
            customer_session_secret = customer_session.client_secret
        
        # Create PaymentIntent (with customer if logged in)
        intent_params = {
            "amount": subtotal_cents - discount_cents,
            "currency": "eur",
            "automatic_payment_methods": {"enabled": True},
        }
        if customer_id:
            intent_params["customer"] = customer_id
            intent_params["setup_future_usage"] = "off_session"  # Allow saving payment method
        
        intent = stripe.PaymentIntent.create(**intent_params, api_key=stripe_secret)
        
        # Store PI ID and discount in session for later use
        request.session["pending_payment_intent_id"] = intent.id
        request.session["pending_subtotal_cents"] = subtotal_cents
        request.session["pending_discount_cents"] = discount_cents
        
        response_data = {
            "clientSecret": intent.client_secret,
            "paymentIntentId": intent.id,
            "discountCents": discount_cents,
            "isMember": is_member,
            "taxCents": tax_cents,
        }
        if request.session.get("pending_coupon_code"):
            response_data["appliedCouponCode"] = request.session["pending_coupon_code"]
        if customer_session_secret:
            response_data["customerSessionClientSecret"] = customer_session_secret

        return JsonResponse(response_data)
    except stripe.error.StripeError as e:
        return JsonResponse({"error": f"Stripe error: {str(e)}"}, status=500)


@require_POST
def update_payment_intent(request: HttpRequest) -> JsonResponse:
    """Update PaymentIntent amount when shipping cost changes."""
    import stripe
    from django.conf import settings as django_settings
    
    stripe_secret = django_settings.STRIPE_SECRET_KEY
    if not stripe_secret:
        return JsonResponse({"error": "Stripe secret key not configured"}, status=500)
    
    pi_id = request.session.get("pending_payment_intent_id")
    if not pi_id:
        return JsonResponse({"error": "No payment intent found"}, status=400)
    
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request"}, status=400)
    
    postcode = (data.get("postcode") or "").strip()
    country = (data.get("country") or "").strip().upper()[:2]
    client_shipping_cents = data.get("shipping_cents")
    lines, subtotal_cents = cart.get_lines_and_total(request)
    if not lines:
        return JsonResponse({"error": "Cart is empty"}, status=400)
    total_weight = sum(line.product.weight_grams * line.quantity for line in lines)
    try:
        options = shipping.get_shipping_options(total_weight, subtotal_cents, country, postcode)
    except ValueError:
        options = []
    if options:
        if client_shipping_cents is not None and any(o["price_cents"] == client_shipping_cents for o in options):
            shipping_cents = client_shipping_cents
        else:
            shipping_cents = options[0]["price_cents"]
    else:
        shipping_cents = 0
    # Discount: coupon (if applied) else what init used
    discount_cents = request.session.get("pending_coupon_discount_cents")
    if discount_cents is None:
        discount_cents = request.session.get("pending_discount_cents", 0)
    discount_cents = min(discount_cents, subtotal_cents)

    total_cents = subtotal_cents - discount_cents + shipping_cents
    
    try:
        stripe.PaymentIntent.modify(pi_id, amount=total_cents, api_key=stripe_secret)
        request.session["pending_total_cents"] = total_cents
        request.session["pending_shipping_cents"] = shipping_cents
        
        return JsonResponse({"success": True, "total_cents": total_cents})
    except stripe.error.StripeError as e:
        return JsonResponse({"error": f"Stripe error: {str(e)}"}, status=500)


@require_POST
def validate_address(request: HttpRequest) -> JsonResponse:
    """Optional address validation; returns suggested address if provider recommends a correction. Non-blocking."""
    try:
        data = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({"suggested": None})
    # Stub: no external provider integrated; return no suggestion so checkout flow unchanged.
    # To integrate ShipEngine or similar: call their API with address fields, map response to suggested shape.
    _ = data.get("shipping_street") or data.get("shipping_city") or data.get("postcode") or data.get("country")
    return JsonResponse({"suggested": None})


@require_POST
def create_order(request: HttpRequest) -> JsonResponse:
    """Create Order and attach to existing PaymentIntent."""
    import stripe
    from django.conf import settings as django_settings
    
    stripe_secret = django_settings.STRIPE_SECRET_KEY
    if not stripe_secret:
        return JsonResponse({"error": "Stripe secret key not configured"}, status=500)
    
    pi_id = request.session.get("pending_payment_intent_id")
    if not pi_id:
        return JsonResponse({"error": "No payment intent found"}, status=400)
    
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request"}, status=400)
    
    lines, subtotal_cents = cart.get_lines_and_total(request)
    if not lines:
        return JsonResponse({"error": "Cart is empty"}, status=400)
    
    # Extract and validate customer/shipping data
    email = (data.get("email") or "").strip()
    phone = (data.get("phone") or "").strip()
    shipping_name = (data.get("shipping_name") or "").strip()
    shipping_street = (data.get("shipping_street") or "").strip()
    shipping_city = (data.get("shipping_city") or "").strip()
    shipping_state = (data.get("shipping_state") or "").strip()
    postcode = (data.get("postcode") or "").strip()
    shipping_country = (data.get("country") or "").strip().upper()[:2]

    # Validate required fields
    missing = []
    if not email or "@" not in email:
        missing.append("email")
    if not shipping_name:
        missing.append("shipping_name")
    if not shipping_street:
        missing.append("shipping_street")
    if not shipping_city:
        missing.append("shipping_city")
    if not postcode:
        missing.append("postcode")
    if not shipping_country or len(shipping_country) != 2:
        missing.append("country")
    if missing:
        return JsonResponse({"error": f"Missing required fields: {', '.join(missing)}"}, status=400)
    
    # Shipping: use session (from update_payment_intent) if it matches options for this address
    total_weight = sum(line.product.weight_grams * line.quantity for line in lines)
    try:
        options = shipping.get_shipping_options(total_weight, subtotal_cents, shipping_country, postcode)
    except ValueError:
        options = []
    session_shipping = request.session.get("pending_shipping_cents")
    if options:
        if session_shipping is not None and any(o["price_cents"] == session_shipping for o in options):
            shipping_cents = session_shipping
        else:
            shipping_cents = options[0]["price_cents"]
    else:
        shipping_cents = session_shipping if session_shipping is not None else 0
    
    # Discount: coupon (from session) else member discount
    MEMBER_DISCOUNT_PERCENT = 10
    discount_cents = request.session.get("pending_coupon_discount_cents")
    if discount_cents is None:
        discount_cents = 0
        if request.user.is_authenticated:
            profile_obj = Profile.objects.filter(user=request.user).first()
            if profile_obj and profile_obj.is_member:
                discount_cents = subtotal_cents * MEMBER_DISCOUNT_PERCENT // 100
    discount_cents = min(discount_cents, subtotal_cents)

    total_cents = subtotal_cents - discount_cents + shipping_cents
    if total_cents <= 0:
        return JsonResponse({"error": "Invalid order total"}, status=400)
    
    try:
        # Prevent double-order on same PaymentIntent (race condition guard)
        existing = Order.objects.filter(stripe_payment_intent_id=pi_id).first()
        if existing:
            return JsonResponse({"orderId": existing.id})

        # Re-validate stock before creating order (may have changed since checkout)
        for line in lines:
            available = _product_available_quantity(line.product)
            if available <= 0 or line.quantity > available:
                return JsonResponse({
                    "error": "Some items are out of stock or quantity exceeds availability. Please update your cart."
                }, status=400)

        # VAT per line (Dutch BTW); use effective line total when B2B tiered pricing applies
        total_vat_cents = 0
        item_vat_list = []
        for line in lines:
            vat_rate = getattr(line.product, "vat_rate", 21)
            line_total = getattr(line, "effective_line_total_cents", line.line_total_cents)
            line_vat = round(line_total * vat_rate / 100)
            total_vat_cents += line_vat
            item_vat_list.append((line, vat_rate, line_vat))

        # Create Order (PENDING status)
        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            email=email,
            phone=phone,
            shipping_name=shipping_name,
            shipping_street=shipping_street,
            shipping_city=shipping_city,
            shipping_state=shipping_state,
            shipping_postcode=postcode,
            shipping_country=shipping_country,
            subtotal_cents=subtotal_cents,
            discount_cents=discount_cents,
            shipping_cents=shipping_cents,
            total_cents=total_cents,
            total_vat_cents=total_vat_cents,
            stripe_payment_intent_id=pi_id,
        )

        # Create OrderItems (snapshot with VAT)
        for (line, vat_rate, vat_cents) in item_vat_list:
            unit_cents = getattr(line, "effective_unit_price_cents", line.product.price_cents)
            line_total = getattr(line, "effective_line_total_cents", line.line_total_cents)
            OrderItem.objects.create(
                order=order,
                product=line.product,
                product_name=line.product.name,
                unit_price_cents=unit_cents,
                weight_grams=line.product.weight_grams,
                vat_rate_percent=vat_rate,
                vat_cents=vat_cents,
                quantity=line.quantity,
                line_total_cents=line_total,
            )
        
        # Update PaymentIntent with order_id metadata
        stripe.PaymentIntent.modify(pi_id, metadata={"order_id": str(order.id)}, api_key=stripe_secret)
        
        # Clear session payment and coupon data
        for key in ["pending_payment_intent_id", "pending_subtotal_cents", "pending_total_cents", "pending_shipping_cents", "pending_discount_cents", "pending_coupon_code", "pending_coupon_discount_cents"]:
            request.session.pop(key, None)
        
        return JsonResponse({"orderId": order.id})
    except stripe.error.StripeError as e:
        return JsonResponse({"error": f"Stripe error: {str(e)}"}, status=500)
    except Exception as e:
        return JsonResponse({"error": f"Server error: {str(e)}"}, status=500)


def checkout_success(request: HttpRequest) -> HttpResponse:
    """Order confirmation page - only clears cart if payment confirmed."""
    payment_intent = request.GET.get("payment_intent", "")
    
    order = None
    if payment_intent:
        order = Order.objects.filter(stripe_payment_intent_id=payment_intent).first()
    
    # Only clear cart if order is PAID
    if order and order.status == Order.Status.PAID:
        cart.clear(request)
        return render(request, "store/checkout_success.html", {"order": order, "paid": True})
    
    # Payment may still be processing (webhook hasn't fired yet)
    # Check with Stripe directly as fallback
    if order and order.status == Order.Status.PENDING:
        import stripe
        from django.conf import settings as django_settings
        stripe_secret = django_settings.STRIPE_SECRET_KEY
        
        try:
            intent = stripe.PaymentIntent.retrieve(payment_intent, api_key=stripe_secret)
            if intent.status == "succeeded":
                _assign_invoice_to_order(order)
                order.status = Order.Status.PAID
                order.save(update_fields=["status"])
                from store.inventory import apply_order_paid_inventory
                apply_order_paid_inventory(order)
                cart.clear(request)
                return render(request, "store/checkout_success.html", {"order": order, "paid": True})
            elif intent.status in ("requires_payment_method", "canceled"):
                order.status = Order.Status.FAILED
                order.save(update_fields=["status"])
                return render(request, "store/checkout_success.html", {"order": order, "failed": True})
        except Exception:
            pass
    
    # Check if already failed
    if order and order.status == Order.Status.FAILED:
        return render(request, "store/checkout_success.html", {"order": order, "failed": True})
    
    # Show pending state
    return render(request, "store/checkout_success.html", {"order": order, "paid": False})


@csrf_exempt
@require_POST
def stripe_webhook(request: HttpRequest) -> HttpResponse:
    """Handle Stripe webhook events."""
    import stripe
    from django.conf import settings as django_settings
    
    payload = request.body
    sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
    webhook_secret = getattr(django_settings, "STRIPE_WEBHOOK_SECRET", "")
    
    if not webhook_secret:
        return HttpResponse("Webhook secret not configured", status=500)
    
    try:
        event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
    except ValueError:
        return HttpResponse("Invalid payload", status=400)
    except stripe.error.SignatureVerificationError:
        return HttpResponse("Invalid signature", status=400)
    
    # Handle payment events
    if event["type"] == "payment_intent.succeeded":
        pi = event["data"]["object"]
        order_id = pi.get("metadata", {}).get("order_id")
        if order_id:
            from store.inventory import apply_order_paid_inventory
            try:
                order = Order.objects.get(id=order_id, status=Order.Status.PENDING)
            except Order.DoesNotExist:
                pass
            else:
                with transaction.atomic():
                    _assign_invoice_to_order(order)
                    order.status = Order.Status.PAID
                    order.save(update_fields=["status"])
                    apply_order_paid_inventory(order)
    
    elif event["type"] == "payment_intent.payment_failed":
        pi = event["data"]["object"]
        order_id = pi.get("metadata", {}).get("order_id")
        if order_id:
            Order.objects.filter(id=order_id, status=Order.Status.PENDING).update(status=Order.Status.FAILED)
    
    return HttpResponse("OK", status=200)
