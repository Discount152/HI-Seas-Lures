"""
Staff-only Products CRUD API (JSON).
CSRF is enforced by Django middleware; do not @csrf_exempt these views.
"""
from __future__ import annotations

import json
import logging
import os
from django.conf import settings
from django.core.paginator import Paginator
from django.db import models, transaction
from django.db.models import Max, Q, Sum, Value
from django.db.models.functions import Coalesce
from django.http import JsonResponse, StreamingHttpResponse
from django.utils import timezone
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .views import require_staff_api

logger = logging.getLogger(__name__)


def _request_build_absolute_uri(request, path: str) -> str:
    """Build absolute URL for media path (e.g. /media/products/...)."""
    if path.startswith("http"):
        return path
    return request.build_absolute_uri(path)


def _primary_image_url(product, request) -> str:
    """
    Primary image: Product.image if set, else gallery image with is_primary=True,
    else first gallery image by sort_order.
    """
    if product.image:
        return _request_build_absolute_uri(request, product.image.url)
    primary = product.gallery_images.filter(is_primary=True).first()
    if primary:
        return _request_build_absolute_uri(request, primary.image.url)
    first = product.gallery_images.order_by("sort_order", "id").first()
    if first:
        return _request_build_absolute_uri(request, first.image.url)
    return ""


def _product_list_item(product, request, extra: dict | None = None) -> dict:
    """Build ProductListItem dict. extra can add e.g. units_sold, revenue_cents."""
    out = {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": (product.description or "")[:200] if product.description else "",
        "price_cents": product.price_cents,
        "is_active": product.is_active,
        "is_archived": product.is_archived,
        "is_published": product.is_published,
        "is_limited_drop": product.is_limited_drop,
        "limited_drop_released_at": product.limited_drop_released_at.isoformat() if product.limited_drop_released_at else None,
        "sku": product.sku or "",
        "weight_grams": product.weight_grams,
        "vat_rate": getattr(product, "vat_rate", 21),
        "updated_at": product.updated_at.isoformat(),
        "primary_image_url": _primary_image_url(product, request),
    }
    if extra:
        out.update(extra)
    return out


def _product_detail_payload(product, request) -> dict:
    """Build ProductDetail dict."""
    images = []
    for img in product.gallery_images.all():
        images.append({
            "id": img.id,
            "url": _request_build_absolute_uri(request, img.image.url),
            "alt_text": img.alt_text or "",
            "sort_order": img.sort_order,
            "is_primary": img.is_primary,
        })
    return {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": product.description or "",
        "price_cents": product.price_cents,
        "is_active": product.is_active,
        "is_archived": product.is_archived,
        "is_published": product.is_published,
        "is_limited_drop": product.is_limited_drop,
        "limited_drop_released_at": product.limited_drop_released_at.isoformat() if product.limited_drop_released_at else None,
        "sku": product.sku or "",
        "weight_grams": product.weight_grams,
        "vat_rate": getattr(product, "vat_rate", 21),
        "created_at": product.created_at.isoformat(),
        "updated_at": product.updated_at.isoformat(),
        "primary_image_url": _primary_image_url(product, request),
        "images": images,
        "tags": [
            {"id": t.id, "name": t.name, "slug": t.slug, "category": t.category}
            for t in product.tags.all()
        ],
    }


# ---------------------------------------------------------------------------
# List (GET) + Create (POST) on same URL
# ---------------------------------------------------------------------------

@require_http_methods(["GET", "POST"])
@require_staff_api
def products_list(request):
    """
    GET /bo/api/products/ — list with filters.
    POST /bo/api/products/ — create (requires CSRF).
    Query params (GET): q, is_active, archived (default false), page, page_size, ordering.
    Optional: range or date_from/date_to to include units_sold, revenue_cents per item (backward compat).
    """
    if request.method == "POST":
        return product_create(request)

    from store.models import Product
    from .views import _parse_date_range, _paginate_queryset, _order_model

    qs = Product.objects.prefetch_related("gallery_images")

    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q) | Q(sku__icontains=q))

    is_active = request.GET.get("is_active")
    if is_active == "true":
        qs = qs.filter(is_active=True)
    elif is_active == "false":
        qs = qs.filter(is_active=False)

    archived = request.GET.get("archived", "false").lower()
    if archived == "true":
        qs = qs.filter(is_archived=True)
    else:
        qs = qs.filter(is_archived=False)

    is_published = request.GET.get("is_published")
    if is_published == "true":
        qs = qs.filter(is_published=True)
    elif is_published == "false":
        qs = qs.filter(is_published=False)

    tag_id = request.GET.get("tag")
    if tag_id:
        try:
            qs = qs.filter(tags__id=int(tag_id))
        except (ValueError, TypeError):
            pass

    ordering = request.GET.get("ordering", "-updated_at")
    allowed = ["-updated_at", "updated_at", "name", "-name", "-created_at", "created_at", "price_cents", "-price_cents"]
    if ordering in allowed:
        qs = qs.order_by(ordering)
    else:
        qs = qs.order_by("-updated_at")

    # Optional: include units_sold / revenue_cents when date range is present (backward compat)
    date_from = request.GET.get("date_from")
    range_key = request.GET.get("range", "").strip()
    default_days = 30
    if range_key == "7d":
        default_days = 7
    elif range_key == "14d":
        default_days = 14
    elif range_key == "30d":
        default_days = 30
    include_metrics = bool(date_from or range_key)
    if include_metrics:
        start_dt, end_dt = _parse_date_range(request, default_days=default_days)
        Order = _order_model()
        qs = qs.annotate(
            units_sold=Coalesce(
                Sum(
                    "order_items__quantity",
                    filter=Q(
                        order_items__order__status=Order.Status.PAID,
                        order_items__order__created_at__gte=start_dt,
                        order_items__order__created_at__lte=end_dt,
                    ),
                ),
                Value(0),
                output_field=models.IntegerField(),
            ),
            revenue_cents=Coalesce(
                Sum(
                    "order_items__line_total_cents",
                    filter=Q(
                        order_items__order__status=Order.Status.PAID,
                        order_items__order__created_at__gte=start_dt,
                        order_items__order__created_at__lte=end_dt,
                    ),
                ),
                Value(0),
                output_field=models.IntegerField(),
            ),
        )

    page_size = min(int(request.GET.get("page_size", 50) or 50), 100)
    page_data = _paginate_queryset(qs, request, page_size=page_size)

    results = []
    for product in page_data["results"]:
        extra = {}
        if include_metrics and hasattr(product, "units_sold"):
            extra["units_sold"] = int(product.units_sold)
            extra["revenue_cents"] = int(product.revenue_cents)
        results.append(_product_list_item(product, request, extra if extra else None))

    return JsonResponse({
        **page_data,
        "results": results,
    })


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

@require_http_methods(["POST"])
@require_staff_api
def product_create(request):
    """POST /bo/api/products/ — create product. Requires CSRF."""
    from store.models import Product

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)

    name = data.get("name")
    if not name or not str(name).strip():
        return JsonResponse({"detail": "name is required", "code": "invalid_name"}, status=400)

    slug = (data.get("slug") or "").strip()
    if not slug:
        from django.utils.text import slugify
        slug = slugify(name)
    if Product.objects.filter(slug=slug).exists():
        return JsonResponse({"detail": "slug already exists", "code": "duplicate_slug", "field": "slug"}, status=400)

    try:
        price_cents = int(data.get("price_cents", 0))
        if price_cents < 0:
            return JsonResponse({"detail": "price_cents must be >= 0", "code": "invalid_price"}, status=400)
    except (ValueError, TypeError):
        return JsonResponse({"detail": "price_cents must be an integer", "code": "invalid_price"}, status=400)

    weight_grams = data.get("weight_grams")
    if weight_grams is not None:
        try:
            weight_grams = int(weight_grams)
            if weight_grams < 0:
                return JsonResponse({"detail": "weight_grams must be >= 0", "code": "invalid_weight"}, status=400)
        except (ValueError, TypeError):
            return JsonResponse({"detail": "weight_grams must be an integer", "code": "invalid_weight"}, status=400)
    else:
        weight_grams = 500

    sku = data.get("sku")
    if sku is not None:
        sku = (str(sku).strip().upper() if str(sku).strip() else None) or None
        if sku and Product.objects.filter(sku=sku).exists():
            return JsonResponse({"detail": "SKU already exists", "code": "duplicate_sku", "field": "sku"}, status=400)

    vat_rate = 21
    if "vat_rate" in data and data["vat_rate"] in (0, 9, 21):
        vat_rate = int(data["vat_rate"])
    product = Product(
        name=name.strip(),
        slug=slug,
        description=(data.get("description") or "").strip(),
        price_cents=price_cents,
        weight_grams=weight_grams,
        sku=sku,
        vat_rate=vat_rate,
        is_active=bool(data.get("is_active", True)),
        is_published=bool(data.get("is_published", False)),
        is_limited_drop=bool(data.get("is_limited_drop", False)),
    )
    try:
        product.full_clean()
    except Exception as e:
        if hasattr(e, "message_dict"):
            return JsonResponse({"detail": str(e.message_dict), "code": "validation_error"}, status=400)
        return JsonResponse({"detail": str(e), "code": "validation_error"}, status=400)

    product.save()

    initial_stock = data.get("initial_stock_quantity")
    if initial_stock is not None:
        try:
            qty = int(initial_stock)
            if qty > 0:
                from store.inventory import create_stock_movement
                loc = (data.get("location_id") or "").strip() or "main"
                create_stock_movement(
                    product=product,
                    movement_type="receipt",
                    quantity_delta=qty,
                    location_id=loc,
                    user=request.user if request.user.is_authenticated else None,
                    notes="Initial stock (product create)",
                )
        except (ValueError, TypeError):
            pass

    tag_ids_raw = data.get("tag_ids")
    if isinstance(tag_ids_raw, list):
        try:
            from store.models import ProductTag
            tag_ids = [int(tid) for tid in tag_ids_raw]
            valid_ids = list(ProductTag.objects.filter(id__in=tag_ids).values_list("id", flat=True))
            product.tags.set(valid_ids)
        except (ValueError, TypeError):
            pass

    return JsonResponse(_product_detail_payload(product, request), status=201)


# ---------------------------------------------------------------------------
# Detail + PATCH
# ---------------------------------------------------------------------------

@require_http_methods(["GET", "PATCH"])
@require_staff_api
def product_detail(request, product_id: int):
    """GET /bo/api/products/<id>/ — detail. PATCH — partial update (requires CSRF)."""
    if request.method == "PATCH":
        return product_patch(request, product_id)

    from store.models import Product

    try:
        product = Product.objects.prefetch_related("gallery_images", "tags").get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    return JsonResponse(_product_detail_payload(product, request))


def product_patch(request, product_id: int):
    """PATCH /bo/api/products/<id>/ — partial update. Requires CSRF."""
    from store.models import Product, ProductSkuAlias

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)

    updated_fields = []
    old_sku_for_alias = None

    if "name" in data:
        name = (data["name"] or "").strip()
        if not name:
            return JsonResponse({"detail": "name cannot be empty", "code": "invalid_name"}, status=400)
        product.name = name
        updated_fields.append("name")

    if "slug" in data:
        slug = (data["slug"] or "").strip()
        if not slug:
            return JsonResponse({"detail": "slug cannot be empty", "code": "invalid_slug"}, status=400)
        if Product.objects.filter(slug=slug).exclude(id=product.id).exists():
            return JsonResponse({"detail": "slug already exists", "code": "duplicate_slug", "field": "slug"}, status=400)
        product.slug = slug
        updated_fields.append("slug")

    if "description" in data:
        product.description = str(data["description"])
        updated_fields.append("description")

    if "price_cents" in data:
        try:
            price_cents = int(data["price_cents"])
            if price_cents < 0:
                return JsonResponse({"detail": "price_cents must be >= 0", "code": "invalid_price"}, status=400)
            product.price_cents = price_cents
            updated_fields.append("price_cents")
        except (ValueError, TypeError):
            return JsonResponse({"detail": "price_cents must be an integer", "code": "invalid_price"}, status=400)

    if "weight_grams" in data:
        try:
            weight_grams = int(data["weight_grams"])
            if weight_grams < 0:
                return JsonResponse({"detail": "weight_grams must be >= 0", "code": "invalid_weight"}, status=400)
            product.weight_grams = weight_grams
            updated_fields.append("weight_grams")
        except (ValueError, TypeError):
            return JsonResponse({"detail": "weight_grams must be an integer", "code": "invalid_weight"}, status=400)

    if "sku" in data:
        raw = data["sku"]
        new_sku = (raw.strip().upper() if raw is not None and str(raw).strip() else None) or None
        if product.sku != new_sku:
            if product.sku:
                old_sku_for_alias = product.sku
            if new_sku and Product.objects.filter(sku=new_sku).exclude(id=product.id).exists():
                return JsonResponse({"detail": "SKU already exists", "code": "duplicate_sku", "field": "sku"}, status=400)
            product.sku = new_sku
            updated_fields.append("sku")

    if "is_active" in data:
        product.is_active = bool(data["is_active"])
        updated_fields.append("is_active")

    if "is_published" in data:
        new_val = bool(data["is_published"])
        if new_val and product.is_archived:
            return JsonResponse({"error": "archived", "detail": "Unarchive first."}, status=400)
        product.is_published = new_val
        updated_fields.append("is_published")

    if "is_limited_drop" in data:
        product.is_limited_drop = bool(data["is_limited_drop"])
        updated_fields.append("is_limited_drop")

    if "vat_rate" in data:
        v = data["vat_rate"]
        if v in (0, 9, 21):
            product.vat_rate = int(v)
            updated_fields.append("vat_rate")
        else:
            return JsonResponse({"detail": "vat_rate must be 0, 9, or 21", "code": "invalid_vat_rate"}, status=400)

    # Tag assignment (M2M, handled separately from scalar fields)
    tag_ids_raw = data.get("tag_ids")
    tag_ids_to_set = None
    if tag_ids_raw is not None:
        if not isinstance(tag_ids_raw, list):
            return JsonResponse({"detail": "tag_ids must be a list", "code": "invalid_tag_ids"}, status=400)
        try:
            tag_ids_to_set = [int(tid) for tid in tag_ids_raw]
        except (ValueError, TypeError):
            return JsonResponse({"detail": "tag_ids must be a list of integers", "code": "invalid_tag_ids"}, status=400)
        from store.models import ProductTag
        valid_ids = set(ProductTag.objects.filter(id__in=tag_ids_to_set).values_list("id", flat=True))
        invalid = [tid for tid in tag_ids_to_set if tid not in valid_ids]
        if invalid:
            return JsonResponse({"detail": f"Unknown tag ids: {invalid}", "code": "invalid_tag_ids"}, status=400)

    if not updated_fields and tag_ids_to_set is None:
        return JsonResponse({"detail": "no fields to update", "code": "no_fields"}, status=400)

    if "sku" in updated_fields:
        try:
            product.full_clean()
        except Exception as e:
            if hasattr(e, "message_dict"):
                return JsonResponse({"detail": str(e.message_dict), "code": "invalid_sku"}, status=400)
            return JsonResponse({"detail": str(e), "code": "invalid_sku"}, status=400)

    with transaction.atomic():
        if updated_fields:
            if "is_published" in updated_fields or "is_limited_drop" in updated_fields:
                product.save()
            else:
                product.save(update_fields=updated_fields)
        if old_sku_for_alias:
            ProductSkuAlias.objects.get_or_create(
                sku=old_sku_for_alias,
                defaults={"product": product, "is_active": True},
            )
        if tag_ids_to_set is not None:
            product.tags.set(tag_ids_to_set)

    return JsonResponse(_product_detail_payload(product, request))


# ---------------------------------------------------------------------------
# Archive / Unarchive
# ---------------------------------------------------------------------------

@require_POST
@require_staff_api
def product_archive(request, product_id: int):
    """POST /bo/api/products/<id>/archive/ — set is_archived=True. Requires CSRF."""
    from store.models import Product

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    product.is_archived = True
    product.is_published = False
    product.save(update_fields=["is_archived", "is_published"])
    return JsonResponse(_product_detail_payload(product, request))


@require_POST
@require_staff_api
def product_unarchive(request, product_id: int):
    """POST /bo/api/products/<id>/unarchive/ — set is_archived=False. Requires CSRF."""
    from store.models import Product

    try:
        product = Product.objects.prefetch_related("gallery_images").get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    product.is_archived = False
    product.save(update_fields=["is_archived"])
    return JsonResponse(_product_detail_payload(product, request))


# ---------------------------------------------------------------------------
# Images
# ---------------------------------------------------------------------------

@require_POST
@require_staff_api
def product_images_upload(request, product_id: int):
    """
    POST /bo/api/products/<id>/images/ — multipart upload.
    Field name: "files" (multiple) or "file" (single). Returns updated images + primary_image_url.
    """
    from store.models import Product, ProductImage

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    # Support "files" (getlist) or "file" (single)
    upload_files = request.FILES.getlist("files") or ([request.FILES.get("file")] if request.FILES.get("file") else [])
    upload_files = [f for f in upload_files if f]

    if not upload_files:
        return JsonResponse({"detail": "no files provided", "code": "no_files"}, status=400)

    media_root = os.path.normpath(str(settings.MEDIA_ROOT))
    os.makedirs(media_root, exist_ok=True)
    os.makedirs(os.path.join(media_root, "products", "gallery"), exist_ok=True)

    try:
        max_order = product.gallery_images.aggregate(m=Max("sort_order"))["m"]
        next_order = (max_order or -1) + 1
        set_primary = not product.gallery_images.exists()
        for f in upload_files:
            img = ProductImage(
                product=product,
                image=f,
                sort_order=next_order,
                is_primary=set_primary,
            )
            img.save()
            next_order += 1
            set_primary = False
        product.refresh_from_db()
        return JsonResponse({
            "images": [
                {
                    "id": img.id,
                    "url": _request_build_absolute_uri(request, img.image.url),
                    "alt_text": img.alt_text or "",
                    "sort_order": img.sort_order,
                    "is_primary": img.is_primary,
                }
                for img in product.gallery_images.order_by("sort_order", "id")
            ],
            "primary_image_url": _primary_image_url(product, request),
        }, status=201)
    except Exception as e:
        logger.exception("Product image upload failed")
        return JsonResponse({"detail": str(e), "code": "upload_failed"}, status=500)


@require_http_methods(["PATCH", "DELETE"])
@require_staff_api
def product_image_patch(request, product_id: int, image_id: int):
    """
    PATCH /bo/api/products/<id>/images/<image_id>/ — partial update (sort_order, is_primary).
    DELETE — remove image. Setting is_primary=True clears is_primary on other images for this product.
    """
    if request.method == "DELETE":
        return product_image_delete(request, product_id, image_id)
    from store.models import Product, ProductImage

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    try:
        image = product.gallery_images.get(id=image_id)
    except ProductImage.DoesNotExist:
        return JsonResponse({"detail": "image not found", "code": "not_found"}, status=404)

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)

    updated = []
    if "sort_order" in data:
        try:
            sort_order = int(data["sort_order"])
            if sort_order < 0:
                return JsonResponse({"detail": "sort_order must be >= 0", "code": "invalid_sort_order"}, status=400)
            image.sort_order = sort_order
            updated.append("sort_order")
        except (ValueError, TypeError):
            return JsonResponse({"detail": "sort_order must be an integer", "code": "invalid_sort_order"}, status=400)

    if "is_primary" in data and data["is_primary"]:
        product.gallery_images.exclude(id=image_id).update(is_primary=False)
        image.is_primary = True
        updated.append("is_primary")

    if updated:
        image.save(update_fields=updated)

    return JsonResponse({
        "id": image.id,
        "url": _request_build_absolute_uri(request, image.image.url),
        "alt_text": image.alt_text or "",
        "sort_order": image.sort_order,
        "is_primary": image.is_primary,
    })


@require_http_methods(["DELETE"])
@require_staff_api
def product_image_delete(request, product_id: int, image_id: int):
    """DELETE /bo/api/products/<id>/images/<image_id>/"""
    from store.models import Product, ProductImage

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)

    try:
        image = product.gallery_images.get(id=image_id)
    except ProductImage.DoesNotExist:
        return JsonResponse({"detail": "image not found", "code": "not_found"}, status=404)

    was_primary = image.is_primary
    image.delete()
    if was_primary:
        first_remaining = product.gallery_images.order_by("sort_order", "id").first()
        if first_remaining:
            first_remaining.is_primary = True
            first_remaining.save(update_fields=["is_primary"])

    return JsonResponse({"status": "deleted"}, status=200)


# ---------------------------------------------------------------------------
# Bulk operations
# ---------------------------------------------------------------------------

@require_POST
@require_staff_api
def products_bulk_action(request):
    """
    POST /bo/api/products/bulk/ — bulk publish, unpublish, or archive.

    Body: {
        "product_ids": [1, 2, 3],
        "action": "publish" | "unpublish" | "archive"
    }

    Returns: { "updated": N, "skipped": N, "errors": [...] }
    """
    from store.models import Product

    try:
        data = json.loads(request.body)
        product_ids = data.get("product_ids", [])
        action = data.get("action", "").strip().lower()
    except (json.JSONDecodeError, KeyError, ValueError):
        return JsonResponse({"detail": "invalid request body", "code": "invalid_body"}, status=400)

    if not isinstance(product_ids, list) or not product_ids:
        return JsonResponse({"detail": "product_ids must be a non-empty list", "code": "invalid_ids"}, status=400)

    valid_actions = ("publish", "unpublish", "archive")
    if action not in valid_actions:
        return JsonResponse(
            {"detail": f"action must be one of: {', '.join(valid_actions)}", "code": "invalid_action"},
            status=400,
        )

    products = list(Product.objects.filter(id__in=product_ids))
    found_ids = {p.id for p in products}
    missing = [pid for pid in product_ids if pid not in found_ids]

    updated = 0
    skipped = 0
    errors = []

    with transaction.atomic():
        for p in products:
            if action == "publish":
                if p.is_archived:
                    skipped += 1
                    errors.append(f"{p.name}: cannot publish an archived product")
                    continue
                if not p.is_published:
                    p.is_published = True
                    p.save(update_fields=["is_published"])
                    updated += 1
                else:
                    skipped += 1
            elif action == "unpublish":
                if p.is_published:
                    p.is_published = False
                    p.save(update_fields=["is_published"])
                    updated += 1
                else:
                    skipped += 1
            elif action == "archive":
                if not p.is_archived:
                    p.is_archived = True
                    p.is_published = False
                    p.save(update_fields=["is_archived", "is_published"])
                    updated += 1
                else:
                    skipped += 1

    if missing:
        errors.append(f"Product IDs not found: {missing}")

    return JsonResponse({"updated": updated, "skipped": skipped, "errors": errors})


# ---------------------------------------------------------------------------
# CSV Export
# ---------------------------------------------------------------------------

@require_GET
@require_staff_api
def products_export_csv(request):
    """GET /bo/api/products/export.csv — streamed CSV with same filters as list."""
    from store.models import Product

    qs = Product.objects.all()

    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q) | Q(sku__icontains=q))

    is_active = request.GET.get("is_active")
    if is_active == "true":
        qs = qs.filter(is_active=True)
    elif is_active == "false":
        qs = qs.filter(is_active=False)

    archived = request.GET.get("archived", "false").lower()
    if archived == "true":
        qs = qs.filter(is_archived=True)
    else:
        qs = qs.filter(is_archived=False)

    is_published = request.GET.get("is_published")
    if is_published == "true":
        qs = qs.filter(is_published=True)
    elif is_published == "false":
        qs = qs.filter(is_published=False)

    ordering = request.GET.get("ordering", "-updated_at")
    allowed = ["-updated_at", "updated_at", "name", "-name", "-created_at", "created_at", "price_cents", "-price_cents"]
    qs = qs.order_by(ordering if ordering in allowed else "-updated_at")

    def generate():
        yield "Name,SKU,Slug,Price,Weight (g),Active,Published,Limited Drop,Archived,Created,Updated\n"
        for p in qs.iterator(chunk_size=200):
            yield (
                f'"{p.name}",'
                f'"{p.sku or ""}",'
                f'"{p.slug}",'
                f"{p.price_cents},"
                f"{p.weight_grams},"
                f"{p.is_active},"
                f"{p.is_published},"
                f"{p.is_limited_drop},"
                f"{p.is_archived},"
                f"{p.created_at.isoformat()},"
                f"{p.updated_at.isoformat()}\n"
            )

    response = StreamingHttpResponse(generate(), content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="products_export.csv"'
    return response
