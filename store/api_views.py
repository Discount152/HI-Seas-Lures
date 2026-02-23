"""
Public storefront JSON API views.

These endpoints power the React storefront (Next.js on :3001).
All responses are JSON. No HTML rendering.
"""
import json

from django.conf import settings as django_settings
from django.contrib.auth import authenticate, login, logout
from django.core.paginator import Paginator
from django.db.models import Count, F, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.cache import cache_page
from django.core.cache import cache
from django_ratelimit.decorators import ratelimit

from .categories import CATEGORIES, CATEGORY_BY_SLUG
from .models import Order, OrderItem, Product, ProductTag, Profile
from .shapes import SHAPES
from . import cart as cart_module
from . import shipping


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _product_to_dict(product: Product, *, include_gallery: bool = False, include_variants: bool = False, include_stock: bool = False) -> dict:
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
    if include_variants:
        variants = []
        for variant in product.variants.all():
            variants.append({
                "id": variant.id,
                "color_name": variant.color_name,
                "color_hex": variant.color_hex,
                "image_url": variant.image_url,
                "is_default": variant.is_default,
            })
        data["variants"] = variants
    if include_stock:
        main_level = next(
            (s for s in product.stock_levels.all() if s.location_id == "main"),
            None,
        )
        data["available_quantity"] = main_level.available_quantity if main_level else None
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
    ).prefetch_related("gallery_images", "tags")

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

    # Optional tag filters (AND: product must have all selected tags)
    water_type = request.GET.get("water_type", "").strip()
    species_str = request.GET.get("species", "").strip()
    depth_current_str = request.GET.get("depth_current", "").strip()
    required_tag_slugs = []
    if water_type:
        required_tag_slugs.append(water_type)
    if species_str:
        required_tag_slugs.extend(s.strip() for s in species_str.split(",") if s.strip())
    if depth_current_str:
        required_tag_slugs.extend(s.strip() for s in depth_current_str.split(",") if s.strip())
    if required_tag_slugs:
        tags = ProductTag.objects.filter(slug__in=required_tag_slugs)
        tag_slugs_found = set(tags.values_list("slug", flat=True))
        tag_slugs_requested = set(required_tag_slugs)
        if tag_slugs_requested <= tag_slugs_found:
            qs = qs.filter(tags__in=tags).annotate(
                matching_tag_count=Count("tags", filter=Q(tags__in=tags))
            ).filter(matching_tag_count=len(required_tag_slugs)).distinct()

    # Sorting
    sort = request.GET.get("sort", "newest").strip().lower()
    best_sellers_has_sales = None

    if sort == "price_asc":
        qs = qs.order_by("price_cents")
    elif sort == "price_desc":
        qs = qs.order_by("-price_cents")
    elif sort == "name":
        qs = qs.order_by("name")
    elif sort in ("newest", "new_arrivals"):
        qs = qs.order_by("-created_at")
    elif sort == "best_sellers_14d":
        cutoff = timezone.now() - timezone.timedelta(days=14)
        paid_filter = Q(
            order_items__order__status=Order.Status.PAID,
            order_items__order__created_at__gte=cutoff,
        )
        qs = qs.annotate(
            unique_orders_14d=Coalesce(
                Count("order_items__order", distinct=True, filter=paid_filter), 0
            ),
            units_sold_14d=Coalesce(
                Sum("order_items__quantity", filter=paid_filter), 0
            ),
        )
        best_sellers_has_sales = Order.objects.filter(
            status=Order.Status.PAID, created_at__gte=cutoff
        ).exists()
        qs = qs.order_by("-unique_orders_14d", "-units_sold_14d", "-created_at", "-id")
    else:
        qs = qs.order_by("-created_at")

    meta, items = _paginate(qs, request)
    resp = {**meta, "results": [_product_to_dict(p) for p in items]}
    if best_sellers_has_sales is not None:
        resp["best_sellers_has_sales"] = best_sellers_has_sales
    return JsonResponse(resp)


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
        related = Product.objects.filter(related_q & kw_q).prefetch_related("gallery_images")[:8]
    else:
        related = Product.objects.filter(related_q).prefetch_related("gallery_images")[:8]

    data = _product_to_dict(product, include_gallery=True)
    data["category"] = cat
    data["related"] = [_product_to_dict(p) for p in related]
    return JsonResponse(data)


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

@require_GET
@cache_page(60 * 60)  # Cache for 1 hour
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
# Tags (for shop sidebar filters)
# ---------------------------------------------------------------------------

@require_GET
@cache_page(60 * 60)  # Cache for 1 hour
def api_tags(request) -> JsonResponse:
    """List product tags grouped by category (water_type, species, depth_current).
    Excludes color; used by the shop sidebar.
    Always returns all three keys so the sidebar can show section headings even when empty."""
    # Try cache first
    cache_key = "api_tags_response"
    cached = cache.get(cache_key)
    if cached is not None:
        return JsonResponse(cached)
    
    categories_for_sidebar = [
        ProductTag.Category.WATER_TYPE,
        ProductTag.Category.SPECIES,
        ProductTag.Category.DEPTH_CURRENT,
    ]
    tags = ProductTag.objects.filter(
        category__in=categories_for_sidebar
    ).order_by("category", "name")
    grouped = {cat: [] for cat in categories_for_sidebar}
    for t in tags:
        grouped[t.category].append({"slug": t.slug, "name": t.name})
    
    response_data = {"tags": grouped}
    cache.set(cache_key, response_data, 60 * 60)  # Cache for 1 hour
    return JsonResponse(response_data)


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

    # Paginated results
    meta, items = _paginate(qs.order_by("name"), request, per_page=20)
    products = items

    # Single result for multi-word query
    if len(tokens) > 1 and len(products) == 1:
        return JsonResponse({
            "results": [_product_to_dict(products[0])],
            "query": q,
            "exact_match": True,
            "redirect_slug": products[0].slug,
        })

    return JsonResponse({
        **meta,
        "results": [_product_to_dict(p) for p in products],
        "query": q,
        "exact_match": False,
    })


# ---------------------------------------------------------------------------
# Limited Drops
# ---------------------------------------------------------------------------

@require_GET
def api_limited_drops(request) -> JsonResponse:
    """Limited drop products (paginated, sortable)."""
    qs = Product.objects.filter(
        is_archived=False, is_published=True, is_limited_drop=True
    ).prefetch_related("gallery_images", "stock_levels")

    sort = (request.GET.get("sort") or "newest").strip().lower()
    if sort == "oldest":
        qs = qs.order_by(F("limited_drop_released_at").asc(nulls_last=True), "id")
    else:
        qs = qs.order_by(F("limited_drop_released_at").desc(nulls_last=True), "-id")

    meta, items = _paginate(qs, request)
    return JsonResponse({
        **meta,
        "results": [_product_to_dict(p, include_gallery=True, include_stock=True) for p in items],
        "sort": sort if sort in ("newest", "oldest") else "newest",
    })


# ---------------------------------------------------------------------------
# Homepage
# ---------------------------------------------------------------------------

@require_GET
def api_home(request) -> JsonResponse:
    """Homepage data: featured products, highlight card products, shapes, shipping threshold."""
    from django.db.models.functions import Random

    base_qs = Product.objects.filter(is_archived=False, is_published=True)

    featured = base_qs.order_by("-created_at")[:8]

    limited_qs = base_qs.filter(is_limited_drop=True)
    limited_drop_product = limited_qs.order_by(Random()).first()

    # Highlight card products (up to 4 each, randomized)
    highlights_new = list(base_qs.order_by("-created_at")[:8])
    highlights_limited = list(limited_qs.order_by(Random())[:4])

    # Best sellers: top 4 by units sold in last 14 days
    cutoff = timezone.now() - timezone.timedelta(days=14)
    paid_filter = Q(
        order_items__order__status=Order.Status.PAID,
        order_items__order__created_at__gte=cutoff,
    )
    best_qs = base_qs.annotate(
        units_sold_14d=Coalesce(Sum("order_items__quantity", filter=paid_filter), 0)
    ).order_by("-units_sold_14d", "-created_at")[:4]
    best_list = list(best_qs)
    has_actual_sales = any(getattr(p, "units_sold_14d", 0) > 0 for p in best_list)
    if not has_actual_sales:
        best_list = list(base_qs.order_by(Random())[:4])

    threshold_cents = shipping.FREE_SHIPPING_THRESHOLD_CENTS
    return JsonResponse({
        "featured": [_product_to_dict(p) for p in featured],
        "limited_drop_product": (
            _product_to_dict(limited_drop_product) if limited_drop_product else None
        ),
        "highlights_new": [_product_to_dict(p) for p in highlights_new],
        "highlights_limited": [_product_to_dict(p) for p in highlights_limited],
        "highlights_best_sellers": [_product_to_dict(p) for p in best_list],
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
@cache_page(60 * 30)  # Cache for 30 minutes (config may change more frequently)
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


@require_GET
def api_storefront_copy(request) -> JsonResponse:
    """Public storefront copy (merged defaults + DB overrides). Optional ?area=home|footer|..."""
    from bo.storefront_copy_utils import get_merged_storefront_copy
    area = request.GET.get("area", "").strip() or None
    merged = get_merged_storefront_copy(area=area)
    return JsonResponse(merged)


# ---------------------------------------------------------------------------
# Builder Results
# ---------------------------------------------------------------------------

@require_GET
def api_builder_results(request) -> JsonResponse:
    """Filter products by builder selections using AND logic (must have ALL tags)."""
    water_type = request.GET.get("water_type", "").strip()
    species_str = request.GET.get("species", "").strip()
    depth_current_str = request.GET.get("depth_current", "").strip()
    
    if not water_type:
        return JsonResponse({"error": "water_type is required"}, status=400)
    
    # Build list of required tag slugs
    required_tag_slugs = []
    
    # Add water type tag
    required_tag_slugs.append(water_type)
    
    # Add species tags
    if species_str:
        species_list = [s.strip() for s in species_str.split(",") if s.strip()]
        required_tag_slugs.extend(species_list)
    
    # Add depth/current tags
    if depth_current_str:
        depth_current_list = [d.strip() for d in depth_current_str.split(",") if d.strip()]
        required_tag_slugs.extend(depth_current_list)
    
    if not required_tag_slugs:
        return JsonResponse({"error": "At least one selection is required"}, status=400)
    
    # Get ProductTag objects for the slugs
    tags = ProductTag.objects.filter(slug__in=required_tag_slugs)
    tag_slugs_found = set(tags.values_list("slug", flat=True))
    tag_slugs_requested = set(required_tag_slugs)
    
    # Check if all requested tags exist
    if tag_slugs_found != tag_slugs_requested:
        missing = tag_slugs_requested - tag_slugs_found
        return JsonResponse({
            "error": f"Invalid tag slugs: {', '.join(missing)}"
        }, status=400)
    
    # Filter products that have ALL required tags (AND logic)
    # We use annotation to count matching tags and filter for exact match
    qs = Product.objects.filter(
        is_archived=False,
        is_published=True,
        tags__in=tags
    ).prefetch_related("gallery_images", "variants", "tags").annotate(
        matching_tag_count=Count("tags", filter=Q(tags__in=tags))
    ).filter(
        matching_tag_count=len(required_tag_slugs)  # Must have all tags
    ).distinct()
    
    # Sort by creation date (newest first)
    qs = qs.order_by("-created_at")
    
    meta, items = _paginate(qs, request)
    resp = {
        **meta,
        "results": [_product_to_dict(p, include_variants=True) for p in items]
    }
    return JsonResponse(resp)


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
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
        },
    })


@require_POST
@ratelimit(key='ip', rate='5/m', method='POST', block=True)
def api_auth_login(request) -> JsonResponse:
    """JSON login endpoint (wraps Django auth)."""
    # Rate limit check (handled by decorator, but check if already rate limited)
    if getattr(request, 'limited', False):
        return JsonResponse({"error": "Too many login attempts. Please try again later."}, status=429)
    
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
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser,
        },
    })


@require_POST
def api_auth_logout(request) -> JsonResponse:
    """JSON logout endpoint."""
    logout(request)
    return JsonResponse({"success": True})


@require_POST
@ratelimit(key='ip', rate='3/m', method='POST', block=True)
def api_auth_signup(request) -> JsonResponse:
    """JSON signup endpoint (creates user via Django)."""
    # Rate limit check
    if getattr(request, 'limited', False):
        return JsonResponse({"error": "Too many signup attempts. Please try again later."}, status=429)
    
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
@ratelimit(key='ip', rate='3/m', method='POST', block=True)
def api_auth_password_reset(request) -> JsonResponse:
    """JSON password reset request (sends email via allauth)."""
    # Rate limit check
    if getattr(request, 'limited', False):
        return JsonResponse({"success": True}, status=200)  # Always return success to prevent email enumeration
    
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
        "shipping_state": profile_obj.shipping_state,
        "shipping_postcode": profile_obj.shipping_postcode,
        "shipping_country": profile_obj.shipping_country or "",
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

    updatable_fields = ["phone", "shipping_name", "shipping_street", "shipping_city", "shipping_state", "shipping_postcode", "shipping_country"]
    update_fields = []
    for field in updatable_fields:
        if field in data:
            value = (data[field] or "").strip()
            if field == "shipping_country":
                value = value.upper()[:2]
            setattr(profile_obj, field, value)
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
        "shipping_state": profile_obj.shipping_state,
        "shipping_postcode": profile_obj.shipping_postcode,
        "shipping_country": profile_obj.shipping_country or "",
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

    # Paginated order history
    qs = Order.objects.filter(user=request.user).prefetch_related("items").order_by("-created_at")
    meta, items = _paginate(qs, request, per_page=20)
    
    orders = items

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

    return JsonResponse({
        **meta,
        "orders": results,
    })
