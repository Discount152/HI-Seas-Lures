"""
Public storefront JSON API views.

These endpoints power the React storefront (Next.js on :3001).
All responses are JSON. No HTML rendering.
"""
import json
from typing import Optional

from django.conf import settings as django_settings
from django.contrib.auth import authenticate, login, logout
from django.core.paginator import Paginator
from django.db.models import Avg, Count, F, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.cache import cache_page
from django.core.cache import cache
from django_ratelimit.decorators import ratelimit

from .categories import CATEGORIES, CATEGORY_BY_SLUG
from .models import BlogPost, CustomerGroup, NewsletterSubscriber, Order, OrderItem, Product, ProductTag, Profile, Return, ReturnItem, Review, Subscription, Wishlist
from .shapes import SHAPES
from . import cart as cart_module
from . import shipping


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_customer_group(request) -> Optional[CustomerGroup]:
    """Return the authenticated user's customer_group for B2B pricing, or None."""
    if not getattr(request, "user", None) or not getattr(request.user, "is_authenticated", False):
        return None
    profile = Profile.objects.filter(user=request.user).select_related("customer_group").first()
    return profile.customer_group if profile else None


def _product_to_dict(
    product: Product,
    *,
    include_gallery: bool = False,
    include_variants: bool = False,
    include_stock: bool = False,
    customer_group=None,
    display_currency: Optional[str] = None,
) -> dict:
    """Serialize a Product to a JSON-safe dict. If display_currency given (multi-currency), format prices in that currency."""
    from . import currency as currency_module
    if display_currency and display_currency != "EUR":
        price_formatted = currency_module.format_price(product.price_cents, display_currency)
    else:
        price_formatted = product.price_formatted
    data = {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": product.description,
        "price_cents": product.price_cents,
        "price_formatted": price_formatted,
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
        "is_subscription": getattr(product, "is_subscription", False),
    }
    if customer_group:
        tiers = list(
            product.tiered_prices.filter(customer_group=customer_group)
            .order_by("min_quantity")
            .values_list("min_quantity", "price_cents")
        )
        if tiers:
            data["tiered_prices"] = [{"min_quantity": m, "price_cents": p} for m, p in tiers]
            from . import pricing
            data["wholesale_price_cents"] = pricing.get_effective_unit_price_cents(
                product, customer_group, 1
            )
            w_formatted = currency_module.format_price(data["wholesale_price_cents"], display_currency or "EUR")
            data["wholesale_price_formatted"] = w_formatted
    if display_currency:
        data["display_currency"] = display_currency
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
    ).prefetch_related("gallery_images", "tags", "stock_levels")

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

    qs = qs.prefetch_related("tiered_prices", "stock_levels")
    meta, items = _paginate(qs, request)
    cg = _get_customer_group(request)
    from django.conf import settings as django_settings
    display_currency = None
    if getattr(django_settings, "FEATURE_MULTI_CURRENCY", False):
        from . import currency as currency_module
        display_currency = currency_module.get_request_currency(request)
    resp = {**meta, "results": [_product_to_dict(p, customer_group=cg, display_currency=display_currency, include_stock=True) for p in items]}
    if best_sellers_has_sales is not None:
        resp["best_sellers_has_sales"] = best_sellers_has_sales
    return JsonResponse(resp)


def _get_related_products(product: Product, limit: int = 8):
    """Return related products (same category/keywords) for personalization / you-may-like."""
    related_q = Q(is_active=True) & Q(is_archived=False) & Q(is_published=True) & ~Q(id=product.id)
    cat = None
    for c in CATEGORIES:
        for kw in c["keywords"]:
            if kw.lower() in product.name.lower() or kw.lower() in product.slug.lower():
                cat = c
                break
        if cat:
            break
    if cat:
        kw_q = Q()
        for kw in cat["keywords"]:
            kw_q |= Q(name__icontains=kw) | Q(slug__icontains=kw)
        return list(
            Product.objects.filter(related_q & kw_q)
            .prefetch_related("gallery_images", "tiered_prices", "stock_levels")[:limit]
        )
    return list(
        Product.objects.filter(related_q).prefetch_related("gallery_images", "tiered_prices", "stock_levels")[:limit]
    )


@require_GET
def api_product_detail(request, slug: str) -> JsonResponse:
    """Product detail with gallery and related products."""
    from django.http import Http404

    try:
        product = Product.objects.prefetch_related("gallery_images", "variants", "tiered_prices", "stock_levels").get(slug=slug)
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

    related = _get_related_products(product, 8)

    cg = _get_customer_group(request)
    from django.conf import settings as django_settings
    display_currency = None
    if getattr(django_settings, "FEATURE_MULTI_CURRENCY", False):
        from . import currency as currency_module
        display_currency = currency_module.get_request_currency(request)
    data = _product_to_dict(product, include_gallery=True, include_variants=True, include_stock=True, customer_group=cg, display_currency=display_currency)
    data["category"] = cat
    data["related"] = [_product_to_dict(p, customer_group=cg, display_currency=display_currency, include_stock=True) for p in related]
    # Aggregate rating from approved reviews
    agg = Review.objects.filter(product=product, status=Review.Status.APPROVED).aggregate(
        avg=Avg("rating"), count=Count("id")
    )
    data["review_rating_avg"] = round(agg["avg"], 1) if agg["avg"] is not None else None
    data["review_count"] = agg["count"] or 0
    return JsonResponse(data)


@require_GET
def api_recommendations(request) -> JsonResponse:
    """You-may-like: related products for a given product, or curated list (e.g. best sellers) when no product context."""
    product_id = request.GET.get("product_id", "").strip()
    slug_param = request.GET.get("slug", "").strip()
    limit = min(20, max(1, int(request.GET.get("limit", "8"))))
    cg = _get_customer_group(request)
    display_currency = None
    if getattr(django_settings, "FEATURE_MULTI_CURRENCY", False):
        from . import currency as currency_module
        display_currency = currency_module.get_request_currency(request)

    if product_id or slug_param:
        try:
            if product_id:
                product = Product.objects.get(id=int(product_id))
            else:
                product = Product.objects.get(slug=slug_param)
        except (Product.DoesNotExist, ValueError, TypeError):
            return JsonResponse({"results": []})
        if product.is_archived or not product.is_published:
            return JsonResponse({"results": []})
        related = _get_related_products(product, limit)
        results = [_product_to_dict(p, customer_group=cg, display_currency=display_currency) for p in related]
        return JsonResponse({"results": results})

    # No product context: return best sellers (14d) for homepage/cart "You may like"
    cutoff = timezone.now() - timezone.timedelta(days=14)
    paid_filter = Q(
        order_items__order__status=Order.Status.PAID,
        order_items__order__created_at__gte=cutoff,
    )
    qs = (
        Product.objects.filter(is_active=True, is_archived=False, is_published=True)
        .annotate(
            units_sold_14d=Coalesce(Sum("order_items__quantity", filter=paid_filter), 0),
        )
        .filter(units_sold_14d__gt=0)
        .order_by("-units_sold_14d", "-created_at")
        .prefetch_related("gallery_images", "tiered_prices")[:limit]
    )
    if not qs.exists():
        qs = (
            Product.objects.filter(is_active=True, is_archived=False, is_published=True)
            .order_by("-created_at")
            .prefetch_related("gallery_images", "tiered_prices")[:limit]
        )
    results = [_product_to_dict(p, customer_group=cg, display_currency=display_currency) for p in qs]
    return JsonResponse({"results": results})


@require_GET
def api_product_reviews(request, slug: str) -> JsonResponse:
    """List approved reviews for a product (paginated)."""
    try:
        product = Product.objects.get(slug=slug)
    except Product.DoesNotExist:
        return JsonResponse({"error": "Product not found"}, status=404)
    if product.is_archived or not product.is_published:
        return JsonResponse({"error": "Product not available"}, status=404)

    qs = Review.objects.filter(product=product, status=Review.Status.APPROVED).select_related("user").order_by("-created_at")
    meta, items = _paginate(qs, request, per_page=10)
    reviews = [
        {
            "id": r.id,
            "user_display": r.user.get_full_name() or r.user.email.split("@")[0],
            "rating": r.rating,
            "title": r.title or "",
            "body": r.body or "",
            "created_at": r.created_at.isoformat(),
        }
        for r in items
    ]
    return JsonResponse({**meta, "reviews": reviews})


@require_POST
def api_review_create(request) -> JsonResponse:
    """Create a review (auth required). Product by slug or id; rating 1-5; optional title and body."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)
    try:
        body = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    product_slug = body.get("product_slug") or ""
    product_id = body.get("product_id")
    rating = body.get("rating")
    title = (body.get("title") or "").strip()[:200]
    body_text = (body.get("body") or "").strip()[:2000]

    if product_id is not None:
        try:
            product = Product.objects.get(id=product_id)
        except (Product.DoesNotExist, TypeError, ValueError):
            return JsonResponse({"error": "Product not found"}, status=404)
    elif product_slug:
        try:
            product = Product.objects.get(slug=product_slug)
        except Product.DoesNotExist:
            return JsonResponse({"error": "Product not found"}, status=404)
    else:
        return JsonResponse({"error": "product_id or product_slug required"}, status=400)

    if product.is_archived or not product.is_published:
        return JsonResponse({"error": "Product not available"}, status=400)

    try:
        r = int(rating)
        if r < 1 or r > 5:
            raise ValueError("Rating must be 1-5")
    except (TypeError, ValueError):
        return JsonResponse({"error": "rating must be 1-5"}, status=400)

    review, created = Review.objects.get_or_create(
        product=product,
        user=request.user,
        defaults={"rating": r, "title": title, "body": body_text, "status": Review.Status.PENDING},
    )
    if not created:
        review.rating = r
        review.title = title
        review.body = body_text
        review.status = Review.Status.PENDING
        review.save(update_fields=["rating", "title", "body", "status", "updated_at"])

    return JsonResponse({
        "id": review.id,
        "rating": review.rating,
        "title": review.title,
        "body": review.body,
        "status": review.status,
        "created_at": review.created_at.isoformat(),
        "message": "Review submitted for moderation.",
    }, status=201)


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
    ).prefetch_related("stock_levels").order_by("name")

    return JsonResponse({
        "category": cat,
        "products": [_product_to_dict(p, include_stock=True) for p in products],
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

    base = Product.objects.filter(is_archived=False, is_published=True).prefetch_related("stock_levels")

    # Exact match
    exact = base.filter(Q(name__iexact=q) | Q(slug__iexact=slugify(q))).first()
    if exact:
        return JsonResponse({
            "results": [_product_to_dict(exact, include_stock=True)],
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
            "results": [_product_to_dict(products[0], include_stock=True)],
            "query": q,
            "exact_match": True,
            "redirect_slug": products[0].slug,
        })

    return JsonResponse({
        **meta,
        "results": [_product_to_dict(p, include_stock=True) for p in products],
        "query": q,
        "exact_match": False,
    })


@require_GET
def api_search_suggest(request) -> JsonResponse:
    """Typeahead suggestions for search. Returns products (and optionally categories) matching q."""
    q = (request.GET.get("q") or "").strip()[:80]
    limit = min(int(request.GET.get("limit", 5)), 10)

    if not q:
        return JsonResponse({"suggestions": []})

    base = Product.objects.filter(is_archived=False, is_published=True)
    tokens = q.lower().split()
    qs = base
    for t in tokens:
        qs = qs.filter(Q(name__icontains=t) | Q(description__icontains=t))
    products = list(qs.order_by("name")[:limit])

    suggestions = [
        {"type": "product", "slug": p.slug, "name": p.name}
        for p in products
    ]

    return JsonResponse({"suggestions": suggestions})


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

    base_qs = Product.objects.filter(is_archived=False, is_published=True).prefetch_related("stock_levels")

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
        "featured": [_product_to_dict(p, include_stock=True) for p in featured],
        "limited_drop_product": (
            _product_to_dict(limited_drop_product, include_stock=True) if limited_drop_product else None
        ),
        "highlights_new": [_product_to_dict(p, include_stock=True) for p in highlights_new],
        "highlights_limited": [_product_to_dict(p, include_stock=True) for p in highlights_limited],
        "highlights_best_sellers": [_product_to_dict(p, include_stock=True) for p in best_list],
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
    """Store configuration data (shapes, categories, shipping threshold, feature flags)."""
    threshold_cents = shipping.FREE_SHIPPING_THRESHOLD_CENTS
    resp = {
        "shapes": SHAPES,
        "categories": CATEGORIES,
        "free_shipping_threshold_cents": threshold_cents,
        "free_shipping_threshold_formatted": (
            shipping.format_cents_as_euro(threshold_cents) if threshold_cents else None
        ),
        "show_limited_drop": getattr(django_settings, "LIMITED_DROP_ENABLED", False),
        "feature_flags": {
            "pdp_variants": getattr(django_settings, "FEATURE_PDP_VARIANTS", True),
            "multi_carrier": getattr(django_settings, "FEATURE_MULTI_CARRIER", True),
            "b2b_prices": getattr(django_settings, "FEATURE_B2B_PRICES", True),
            "returns_portal": getattr(django_settings, "FEATURE_RETURNS_PORTAL", True),
            "wishlist": getattr(django_settings, "FEATURE_WISHLIST", True),
            "multi_currency": getattr(django_settings, "FEATURE_MULTI_CURRENCY", False),
        },
    }
    if getattr(django_settings, "FEATURE_MULTI_CURRENCY", False):
        from .models import CurrencyExchangeRate
        rates = {r.to_currency: float(r.rate) for r in CurrencyExchangeRate.objects.all()}
        rates["EUR"] = 1.0
        resp["supported_currencies"] = getattr(django_settings, "SUPPORTED_CURRENCIES", ["EUR", "USD", "GBP"])
        resp["default_currency"] = getattr(django_settings, "DEFAULT_CURRENCY", "EUR")
        resp["exchange_rates_eur"] = rates
    return JsonResponse(resp)


@require_GET
def api_storefront_copy(request) -> JsonResponse:
    """Public storefront copy (merged defaults + DB overrides). Optional ?area=... and ?locale=en|nl (Phase 3 i18n)."""
    from bo.storefront_copy_utils import get_merged_storefront_copy
    area = request.GET.get("area", "").strip() or None
    locale = request.GET.get("locale", "").strip() or "en"
    merged = get_merged_storefront_copy(area=area, locale=locale)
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
    ).prefetch_related("gallery_images", "variants", "tags", "stock_levels").annotate(
        matching_tag_count=Count("tags", filter=Q(tags__in=tags))
    ).filter(
        matching_tag_count=len(required_tag_slugs)  # Must have all tags
    ).distinct()
    
    # Sort by creation date (newest first)
    qs = qs.order_by("-created_at")
    
    meta, items = _paginate(qs, request)
    resp = {
        **meta,
        "results": [_product_to_dict(p, include_variants=True, include_stock=True) for p in items]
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

    profile_obj = Profile.objects.filter(user=request.user).select_related("customer_group").first()
    cg = profile_obj.customer_group if profile_obj else None
    return JsonResponse({
        "is_authenticated": True,
        "user": {
            "id": request.user.id,
            "email": request.user.email,
            "is_member": profile_obj.is_member if profile_obj else False,
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
            "customer_group": {"id": cg.id, "name": cg.name, "slug": cg.slug} if cg else None,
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
    cg = profile_obj.customer_group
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
        "customer_group": {"id": cg.id, "name": cg.name, "slug": cg.slug} if cg else None,
        "preferred_currency": (profile_obj.preferred_currency or "EUR").upper()[:3],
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

    updatable_fields = ["phone", "shipping_name", "shipping_street", "shipping_city", "shipping_state", "shipping_postcode", "shipping_country", "preferred_currency"]
    update_fields = []
    supported_currencies = getattr(django_settings, "SUPPORTED_CURRENCIES", ["EUR"])
    for field in updatable_fields:
        if field in data:
            value = (data[field] or "").strip()
            if field == "shipping_country":
                value = value.upper()[:2]
            if field == "preferred_currency":
                value = value.upper()[:3]
                if value and value not in supported_currencies:
                    value = "EUR"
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
                    "id": item.id,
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


# ---------------------------------------------------------------------------
# Returns (RMA)
# ---------------------------------------------------------------------------

def _return_can_access(request, return_obj: Return) -> bool:
    """User can only access returns for their own orders."""
    if not request.user.is_authenticated:
        return False
    return return_obj.order.user_id == request.user.id


@require_GET
def api_returns_list(request) -> JsonResponse:
    """List returns for the authenticated user."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    qs = Return.objects.filter(order__user=request.user).prefetch_related("items__order_item").order_by("-created_at")
    meta, items = _paginate(qs, request, per_page=20)

    results = []
    for r in items:
        results.append({
            "id": r.id,
            "order_id": r.order_id,
            "status": r.status,
            "reason": r.reason,
            "rma_number": r.rma_number or "",
            "created_at": r.created_at.isoformat(),
            "updated_at": r.updated_at.isoformat(),
            "items": [
                {
                    "order_item_id": ri.order_item_id,
                    "product_name": ri.order_item.product_name,
                    "quantity": ri.quantity,
                }
                for ri in r.items.all()
            ],
        })

    return JsonResponse({
        **meta,
        "returns": results,
    })


@require_POST
def api_return_create(request) -> JsonResponse:
    """Create a return request. Body: { order_id, reason, items: [{ order_item_id, quantity }] }."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    try:
        data = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    order_id = data.get("order_id")
    if not order_id:
        return JsonResponse({"error": "order_id is required"}, status=400)

    order = Order.objects.filter(id=order_id, user=request.user).prefetch_related("items").first()
    if not order:
        return JsonResponse({"error": "Order not found"}, status=404)

    if order.status != Order.Status.PAID:
        return JsonResponse({"error": "Only paid orders can be returned"}, status=400)

    reason = (data.get("reason") or "").strip()
    items_data = data.get("items") or []
    if not isinstance(items_data, list) or not items_data:
        return JsonResponse({"error": "At least one item with quantity is required"}, status=400)

    # Build (order_item_id -> quantity); validate order_item belongs to order
    order_item_ids = {item.id for item in order.items.all()}
    order_item_qty = {item.id: item.quantity for item in order.items.all()}
    return_quantities = {}
    for entry in items_data:
        oi_id = entry.get("order_item_id")
        qty = int(entry.get("quantity", 0))
        if oi_id not in order_item_ids or qty <= 0:
            continue
        return_quantities[oi_id] = min(qty, order_item_qty.get(oi_id, 0))

    if not return_quantities:
        return JsonResponse({"error": "Valid items with quantity required"}, status=400)

    # Generate RMA number
    from django.db.models import Max
    year = timezone.now().year
    prefix = f"RMA-{year}-"
    last = Return.objects.filter(rma_number__startswith=prefix).aggregate(Max("rma_number"))["rma_number__max"]
    if last:
        num = int(last.replace(prefix, "")) + 1
    else:
        num = 1
    rma_number = f"{prefix}{num:04d}"

    return_obj = Return.objects.create(
        order=order,
        user=request.user,
        status=Return.Status.REQUESTED,
        reason=reason,
        rma_number=rma_number,
    )
    for order_item_id, qty in return_quantities.items():
        ReturnItem.objects.create(
            return_request=return_obj,
            order_item_id=order_item_id,
            quantity=qty,
        )

    return JsonResponse({
        "id": return_obj.id,
        "rma_number": return_obj.rma_number,
        "status": return_obj.status,
    }, status=201)


@require_GET
def api_return_detail(request, return_id: int) -> JsonResponse:
    """Get a single return by ID (must belong to user's order)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    return_obj = Return.objects.filter(id=return_id).prefetch_related("items__order_item").first()
    if not return_obj:
        return JsonResponse({"error": "Return not found"}, status=404)
    if return_obj.order.user_id != request.user.id:
        return JsonResponse({"error": "Not found"}, status=404)

    return JsonResponse({
        "id": return_obj.id,
        "order_id": return_obj.order_id,
        "status": return_obj.status,
        "reason": return_obj.reason,
        "rma_number": return_obj.rma_number or "",
        "created_at": return_obj.created_at.isoformat(),
        "updated_at": return_obj.updated_at.isoformat(),
        "items": [
            {
                "order_item_id": ri.order_item_id,
                "product_name": ri.order_item.product_name,
                "quantity": ri.quantity,
            }
            for ri in return_obj.items.all()
        ],
    })


# ---------------------------------------------------------------------------
# Wishlist
# ---------------------------------------------------------------------------

@require_GET
def api_wishlist(request) -> JsonResponse:
    """List wishlist product IDs and product summaries (authenticated)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    items = Wishlist.objects.filter(user=request.user).select_related("product").order_by("-created_at")
    product_ids = [w.product_id for w in items]
    products = [_product_to_dict(w.product) for w in items if w.product and not w.product.is_archived and w.product.is_published]

    return JsonResponse({
        "product_ids": product_ids,
        "products": products,
    })


@require_POST
def api_wishlist_add(request, product_id: int) -> JsonResponse:
    """Add product to wishlist (authenticated)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    product = Product.objects.filter(id=product_id, is_archived=False, is_published=True).first()
    if not product:
        return JsonResponse({"error": "Product not found"}, status=404)

    Wishlist.objects.get_or_create(user=request.user, product=product)
    return JsonResponse({"success": True, "product_id": product_id})


@require_POST
def api_wishlist_remove(request, product_id: int) -> JsonResponse:
    """Remove product from wishlist (authenticated)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    Wishlist.objects.filter(user=request.user, product_id=product_id).delete()
    return JsonResponse({"success": True})


# ---------------------------------------------------------------------------
# Blog / Angler resources
# ---------------------------------------------------------------------------

@require_GET
def api_blog_list(request) -> JsonResponse:
    """List published blog posts (for /blog page)."""
    from django.utils import timezone
    now = timezone.now()
    qs = BlogPost.objects.filter(is_published=True, published_at__lte=now).order_by("-published_at")
    meta, items = _paginate(qs, request, per_page=10)
    posts = [
        {
            "id": p.id,
            "title": p.title,
            "slug": p.slug,
            "excerpt": p.excerpt,
            "published_at": p.published_at.isoformat() if p.published_at else None,
        }
        for p in items
    ]
    return JsonResponse({**meta, "posts": posts})


@require_GET
def api_blog_detail(request, slug: str) -> JsonResponse:
    """Single blog post (for /blog/[slug])."""
    post = BlogPost.objects.filter(slug=slug, is_published=True).first()
    if not post:
        return JsonResponse({"error": "Not found"}, status=404)
    from django.utils import timezone
    if post.published_at and post.published_at > timezone.now():
        return JsonResponse({"error": "Not found"}, status=404)
    return JsonResponse({
        "id": post.id,
        "title": post.title,
        "slug": post.slug,
        "excerpt": post.excerpt,
        "body": post.body,
        "published_at": post.published_at.isoformat() if post.published_at else None,
        "updated_at": post.updated_at.isoformat(),
    })


# ---------------------------------------------------------------------------
# Subscriptions (Phase 3: recurring products; wire Stripe Billing later)
# ---------------------------------------------------------------------------

@require_GET
def api_subscriptions_list(request) -> JsonResponse:
    """List current user's subscriptions (authenticated)."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)
    items = Subscription.objects.filter(user=request.user).select_related("product").order_by("-created_at")
    subs = [
        {
            "id": s.id,
            "product_id": s.product_id,
            "product_name": s.product.name,
            "product_slug": s.product.slug,
            "status": s.status,
            "quantity": s.quantity,
            "current_period_end": s.current_period_end.isoformat() if s.current_period_end else None,
            "created_at": s.created_at.isoformat(),
        }
        for s in items
    ]
    return JsonResponse({"subscriptions": subs})


@require_POST
def api_subscription_create(request) -> JsonResponse:
    """Create a subscription (authenticated). Stub: creates record; wire to Stripe Billing for payment."""
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)
    try:
        data = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    product_id = data.get("product_id")
    quantity = max(1, int(data.get("quantity", 1)))
    if not product_id:
        return JsonResponse({"error": "product_id required"}, status=400)
    product = Product.objects.filter(id=product_id, is_archived=False, is_published=True, is_subscription=True).first()
    if not product:
        return JsonResponse({"error": "Subscription product not found"}, status=404)
    sub, created = Subscription.objects.get_or_create(
        user=request.user,
        product=product,
        status=Subscription.Status.ACTIVE,
        defaults={"quantity": quantity},
    )
    if not created:
        sub.quantity = quantity
        sub.save(update_fields=["quantity", "updated_at"])
    return JsonResponse({
        "id": sub.id,
        "product_id": sub.product_id,
        "status": sub.status,
        "quantity": sub.quantity,
        "message": "Subscription created. Payment will be set up via Stripe Billing when configured.",
    }, status=201)


# ---------------------------------------------------------------------------
# Newsletter (email marketing / ESP sync)
# ---------------------------------------------------------------------------

@require_POST
def api_newsletter_subscribe(request) -> JsonResponse:
    """Subscribe email to newsletter. Can be synced to Klaviyo/ESP later."""
    try:
        data = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    email = (data.get("email") or "").strip().lower()
    if not email or "@" not in email:
        return JsonResponse({"error": "Valid email required"}, status=400)
    NewsletterSubscriber.objects.get_or_create(defaults={"email": email}, email=email)
    return JsonResponse({"success": True, "message": "Subscribed."})
