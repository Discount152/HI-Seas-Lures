"""
Public storefront JSON API views.

These endpoints power the React storefront (Next.js on :3001).
All responses are JSON. No HTML rendering.
"""
import json

from django.conf import settings as django_settings
from django.contrib.auth import authenticate, login, logout
from django.core.paginator import Paginator
from django.db.models import F, Q
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST

from .categories import CATEGORIES, CATEGORY_BY_SLUG
from .models import Order, OrderItem, Product, Profile
from .shapes import SHAPES
from . import cart as cart_module
from . import shipping


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _product_to_dict(product: Product, *, include_gallery: bool = False) -> dict:
    """Serialize a Product to a JSON-safe dict."""
    data = {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": product.description,
        "price_cents": product.price_cents,
        "price_formatted": product.price_formatted,
        "weight_grams": product.weight_grams,
        "is_active": product.is_active,
        "is_limited_drop": product.is_limited_drop,
        "limited_drop_released_at": (
            product.limited_drop_released_at.isoformat()
            if product.limited_drop_released_at
            else None
        ),
        "image_url": product.primary_image_url,
        "created_at": product.created_at.isoformat(),
    }
    if include_gallery:
        images = []
        if product.image:
            images.append({"url": product.image.url, "alt": product.name})
        for img in product.gallery_images.all():
            images.append({
                "id": img.id,
                "url": img.image.url,
                "alt": img.alt_text or product.name,
                "sort_order": img.sort_order,
                "is_primary": img.is_primary,
            })
        data["images"] = images
    return data


def _paginate(queryset, request, per_page: int = 12) -> dict:
    """Paginate a queryset and return a JSON-safe dict with results + pagination metadata."""
    page_number = request.GET.get("page", 1)
    try:
        page_number = int(page_number)
    except (ValueError, TypeError):
        page_number = 1

    paginator = Paginator(queryset, per_page)
    page = paginator.get_page(page_number)

    return {
        "page": page.number,
        "num_pages": paginator.num_pages,
        "count": paginator.count,
        "has_next": page.has_next(),
        "has_previous": page.has_previous(),
    }, list(page.object_list)


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

@require_GET
def api_products(request) -> JsonResponse:
    """List active, published products with optional filters."""
    qs = Product.objects.filter(
        is_archived=False, is_published=True
    ).prefetch_related("gallery_images")

    # Optional filters
    shape = request.GET.get("shape", "").strip()
    if shape:
        from .shapes import SHAPE_BY_SLUG
        shape_data = SHAPE_BY_SLUG.get(shape)
        if shape_data:
            q = Q()
            for kw in [shape_data["name"].lower()]:
                q |= Q(name__icontains=kw) | Q(slug__icontains=kw)
            qs = qs.filter(q)

    category = request.GET.get("category", "").strip()
    if category:
        cat = CATEGORY_BY_SLUG.get(category)
        if cat:
            q = Q()
            for kw in cat["keywords"]:
                q |= Q(name__icontains=kw) | Q(slug__icontains=kw)
            qs = qs.filter(q)

    q_search = request.GET.get("q", "").strip()
    if q_search:
        tokens = q_search.lower().split()
        for t in tokens:
            qs = qs.filter(Q(name__icontains=t) | Q(description__icontains=t))

    # Sorting
    sort = request.GET.get("sort", "newest").strip().lower()
    if sort == "price_asc":
        qs = qs.order_by("price_cents")
    elif sort == "price_desc":
        qs = qs.order_by("-price_cents")
    elif sort == "name":
        qs = qs.order_by("name")
    else:
        qs = qs.order_by("-created_at")

    meta, items = _paginate(qs, request)
    return JsonResponse({
        **meta,
        "results": [_product_to_dict(p) for p in items],
    })


@require_GET
def api_product_detail(request, slug: str) -> JsonResponse:
    """Product detail with gallery and related products."""
    from django.http import Http404

    try:
        product = Product.objects.prefetch_related("gallery_images").get(slug=slug)
    except Product.DoesNotExist:
        return JsonResponse({"error": "Product not found"}, status=404)

    if product.is_archived or not product.is_published:
        return JsonResponse({"error": "Product not available"}, status=404)

    # Determine category
    cat = None
    for c in CATEGORIES:
        for kw in c["keywords"]:
            if kw.lower() in product.name.lower() or kw.lower() in product.slug.lower():
                cat = c
                break
        if cat:
            break

    # Related products
    related_q = Q(is_active=True) & Q(is_archived=False) & Q(is_published=True) & ~Q(id=product.id)
    if cat:
        kw_q = Q()
        for kw in cat["keywords"]:
            kw_q |= Q(name__icontains=kw) | Q(slug__icontains=kw)
        related = Product.objects.filter(related_q & kw_q)[:8]
    else:
        related = Product.objects.filter(related_q)[:8]

    data = _product_to_dict(product, include_gallery=True)
    data["category"] = cat
    data["related"] = [_product_to_dict(p) for p in related]
    return JsonResponse(data)


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

@require_GET
def api_categories(request) -> JsonResponse:
    """List all categories."""
    return JsonResponse({"categories": CATEGORIES})


@require_GET
def api_category_detail(request, slug: str) -> JsonResponse:
    """Products in a specific category."""
    cat = CATEGORY_BY_SLUG.get(slug)
    if not cat:
        return JsonResponse({"error": "Category not found"}, status=404)

    q = Q()
    for kw in cat["keywords"]:
        q |= Q(name__icontains=kw) | Q(slug__icontains=kw)

    products = Product.objects.filter(
        q, is_archived=False, is_published=True
    ).order_by("name")

    return JsonResponse({
        "category": cat,
        "products": [_product_to_dict(p) for p in products],
    })


# ---------------------------------------------------------------------------
# Search
# ---------------------------------------------------------------------------

@require_GET
def api_search(request) -> JsonResponse:
    """Search products by name/description. Returns JSON results (no redirect)."""
    from django.utils.text import slugify

    q = (request.GET.get("q") or "").strip()
    if not q:
        return JsonResponse({"results": [], "query": ""})

    base = Product.objects.filter(is_archived=False, is_published=True)

    # Exact match
    exact = base.filter(Q(name__iexact=q) | Q(slug__iexact=slugify(q))).first()
    if exact:
        return JsonResponse({
            "results": [_product_to_dict(exact)],
            "query": q,
            "exact_match": True,
            "redirect_slug": exact.slug,
        })

    # Token AND match
    tokens = q.lower().split()
    qs = base
    for t in tokens:
        qs = qs.filter(Q(name__icontains=t) | Q(description__icontains=t))

    products = list(qs.order_by("name")[:100])

    # Single result for multi-word query
    if len(tokens) > 1 and len(products) == 1:
        return JsonResponse({
            "results": [_product_to_dict(products[0])],
            "query": q,
            "exact_match": True,
            "redirect_slug": products[0].slug,
        })

    return JsonResponse({
        "results": [_product_to_dict(p) for p in products],
        "query": q,
    })


# ---------------------------------------------------------------------------
# Limited Drops
# ---------------------------------------------------------------------------

@require_GET
def api_limited_drops(request) -> JsonResponse:
    """Limited drop products (paginated, sortable)."""
    qs = Product.objects.filter(
        is_archived=False, is_published=True, is_limited_drop=True
    ).prefetch_related("gallery_images")

    sort = (request.GET.get("sort") or "newest").strip().lower()
    if sort == "oldest":
        qs = qs.order_by(F("limited_drop_released_at").asc(nulls_last=True), "id")
    else:
        qs = qs.order_by(F("limited_drop_released_at").desc(nulls_last=True), "-id")

    meta, items = _paginate(qs, request)
    return JsonResponse({
        **meta,
        "results": [_product_to_dict(p) for p in items],
        "sort": sort if sort in ("newest", "oldest") else "newest",
    })


# ---------------------------------------------------------------------------
# Homepage
# ---------------------------------------------------------------------------

@require_GET
def api_home(request) -> JsonResponse:
    """Homepage data: featured products, limited drop sidebar, shapes, shipping threshold."""
    from django.db.models.functions import Random

    featured = Product.objects.filter(
        is_archived=False, is_published=True
    ).order_by("-created_at")[:8]

    limited_qs = Product.objects.filter(
        is_archived=False, is_published=True, is_limited_drop=True
    )
    limited_drop_product = limited_qs.order_by(Random()).first()

    threshold_cents = shipping.FREE_SHIPPING_THRESHOLD_CENTS
    return JsonResponse({
        "featured": [_product_to_dict(p) for p in featured],
        "limited_drop_product": (
            _product_to_dict(limited_drop_product) if limited_drop_product else None
        ),
        "shapes": SHAPES,
        "free_shipping_threshold_cents": threshold_cents,
        "free_shipping_threshold_formatted": (
            shipping.format_cents_as_euro(threshold_cents) if threshold_cents else None
        ),
        "show_limited_drop": getattr(django_settings, "LIMITED_DROP_ENABLED", False),
    })


# ---------------------------------------------------------------------------
# Store config (shapes, categories, etc.)
# ---------------------------------------------------------------------------

@require_GET
def api_config(request) -> JsonResponse:
    """Store configuration data (shapes, categories, shipping threshold)."""
    threshold_cents = shipping.FREE_SHIPPING_THRESHOLD_CENTS
    return JsonResponse({
        "shapes": SHAPES,
        "categories": CATEGORIES,
        "free_shipping_threshold_cents": threshold_cents,
        "free_shipping_threshold_formatted": (
            shipping.format_cents_as_euro(threshold_cents) if threshold_cents else None
        ),
        "show_limited_drop": getattr(django_settings, "LIMITED_DROP_ENABLED", False),
    })


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@require_GET
def api_auth_me(request) -> JsonResponse:
    """Current user info (public, not staff-only)."""
    if not request.user.is_authenticated:
        return JsonResponse({
            "is_authenticated": False,
            "user": None,
        })

    profile_obj = Profile.objects.filter(user=request.user).first()
    return JsonResponse({
        "is_authenticated": True,
        "user": {
            "id": request.user.id,
            "email": request.user.email,
            "is_member": profile_obj.is_member if profile_obj else False,
        },
    })


@require_POST
def api_auth_login(request) -> JsonResponse:
    """JSON login endpoint (wraps Django auth)."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request body"}, status=400)

    email = (data.get("email") or "").strip()
    password = data.get("password") or ""

    if not email or not password:
        return JsonResponse({"error": "Email and password are required"}, status=400)

    # Django allauth uses email as login — authenticate via ModelBackend
    from django.contrib.auth import get_user_model
    User = get_user_model()
    user_obj = User.objects.filter(email__iexact=email).first()
    if not user_obj:
        return JsonResponse({"error": "Invalid email or password"}, status=400)

    user = authenticate(request, username=user_obj.username, password=password)
    if user is None:
        return JsonResponse({"error": "Invalid email or password"}, status=400)

    if not user.is_active:
        return JsonResponse({"error": "Account is inactive"}, status=400)

    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    profile_obj = Profile.objects.filter(user=user).first()

    return JsonResponse({
        "success": True,
        "user": {
            "id": user.id,
            "email": user.email,
            "is_member": profile_obj.is_member if profile_obj else False,
        },
    })


@require_POST
def api_auth_logout(request) -> JsonResponse:
    """JSON logout endpoint."""
    logout(request)
    return JsonResponse({"success": True})


@require_POST
def api_auth_signup(request) -> JsonResponse:
    """JSON signup endpoint (creates user via Django)."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request body"}, status=400)

    email = (data.get("email") or "").strip()
    password1 = data.get("password") or ""
    password2 = data.get("password_confirm") or ""

    if not email or "@" not in email:
        return JsonResponse({"error": "A valid email address is required"}, status=400)
    if not password1:
        return JsonResponse({"error": "Password is required"}, status=400)
    if password1 != password2:
        return JsonResponse({"error": "Passwords do not match"}, status=400)
    if len(password1) < 8:
        return JsonResponse({"error": "Password must be at least 8 characters"}, status=400)

    from django.contrib.auth import get_user_model
    User = get_user_model()
    if User.objects.filter(email__iexact=email).exists():
        return JsonResponse({"error": "An account with this email already exists"}, status=400)

    user = User.objects.create_user(
        username=email,  # allauth uses email as login
        email=email,
        password=password1,
    )
    # Create profile
    Profile.objects.get_or_create(user=user)

    login(request, user, backend="django.contrib.auth.backends.ModelBackend")

    return JsonResponse({
        "success": True,
        "user": {
            "id": user.id,
            "email": user.email,
            "is_member": False,
        },
    })


@require_POST
def api_auth_password_reset(request) -> JsonResponse:
    """JSON password reset request (sends email via allauth)."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request body"}, status=400)

    email = (data.get("email") or "").strip()
    if not email or "@" not in email:
        return JsonResponse({"error": "A valid email address is required"}, status=400)

    # Use Django's built-in password reset
    from django.contrib.auth import get_user_model
    from django.contrib.auth.forms import PasswordResetForm

    form = PasswordResetForm(data={"email": email})
    if form.is_valid():
        form.save(request=request, use_https=request.is_secure())

    # Always return success to prevent email enumeration
    return JsonResponse({"success": True, "message": "If an account exists, a reset email has been sent."})


# ---------------------------------------------------------------------------
# Profile
# ---------------------------------------------------------------------------

@require_GET
def api_profile(request) -> JsonResponse:
    """Get user profile (authenticated)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    profile_obj, _ = Profile.objects.get_or_create(user=request.user)
    return JsonResponse({
        "email": request.user.email,
        "phone": profile_obj.phone,
        "shipping_name": profile_obj.shipping_name,
        "shipping_street": profile_obj.shipping_street,
        "shipping_city": profile_obj.shipping_city,
        "shipping_postcode": profile_obj.shipping_postcode,
        "is_member": profile_obj.is_member,
    })


def api_profile_update(request) -> JsonResponse:
    """Update user profile (authenticated, PATCH)."""
    if request.method != "PATCH":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid request body"}, status=400)

    profile_obj, _ = Profile.objects.get_or_create(user=request.user)

    updatable_fields = ["phone", "shipping_name", "shipping_street", "shipping_city", "shipping_postcode"]
    update_fields = []
    for field in updatable_fields:
        if field in data:
            setattr(profile_obj, field, (data[field] or "").strip())
            update_fields.append(field)

    if update_fields:
        profile_obj.save(update_fields=update_fields)

    return JsonResponse({
        "success": True,
        "email": request.user.email,
        "phone": profile_obj.phone,
        "shipping_name": profile_obj.shipping_name,
        "shipping_street": profile_obj.shipping_street,
        "shipping_city": profile_obj.shipping_city,
        "shipping_postcode": profile_obj.shipping_postcode,
        "is_member": profile_obj.is_member,
    })


# ---------------------------------------------------------------------------
# Order history
# ---------------------------------------------------------------------------

@require_GET
def api_orders(request) -> JsonResponse:
    """User's order history (authenticated)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    orders = (
        Order.objects.filter(user=request.user)
        .prefetch_related("items")
        .order_by("-created_at")[:20]
    )

    results = []
    for order in orders:
        results.append({
            "id": order.id,
            "status": order.status,
            "created_at": order.created_at.isoformat(),
            "email": order.email,
            "subtotal_cents": order.subtotal_cents,
            "discount_cents": order.discount_cents,
            "shipping_cents": order.shipping_cents,
            "total_cents": order.total_cents,
            "total_formatted": order.total_formatted,
            "items": [
                {
                    "product_name": item.product_name,
                    "quantity": item.quantity,
                    "unit_price_cents": item.unit_price_cents,
                    "line_total_cents": item.line_total_cents,
                }
                for item in order.items.all()
            ],
        })

    return JsonResponse({"orders": results})
