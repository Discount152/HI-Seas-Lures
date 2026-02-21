"""
Staff-only ProductTag CRUD API (JSON).
Used by the backoffice so staff can manage shop filter tags without Django admin.
CSRF required for writes.
"""
from __future__ import annotations

import json

from django.db.models import Count
from django.http import JsonResponse
from django.utils.text import slugify
from django.views.decorators.http import require_http_methods

from .audit import log_action
from .permissions import require_bo_perm


def _parse_json_body(request):
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode("utf-8"))
    except (ValueError, TypeError):
        return None


def _tag_to_dict(tag) -> dict:
    return {
        "id": tag.id,
        "name": tag.name,
        "slug": tag.slug,
        "category": tag.category,
        "created_at": tag.created_at.isoformat(),
        "product_count": getattr(tag, "product_count", 0),
    }


@require_http_methods(["GET", "POST"])
@require_bo_perm("bo.view_product_tags")
def tags_list_or_create(request):
    """
    GET /bo/api/tags/ — list all ProductTags, optionally filtered by category.
    POST /bo/api/tags/ — create (requires manage_product_tags + CSRF).
    """
    from store.models import ProductTag

    if request.method == "POST":
        if not request.user.has_perm("bo.manage_product_tags"):
            return JsonResponse(
                {"detail": "insufficient_permissions", "code": "insufficient_permissions"},
                status=403,
            )
        return _tag_create(request)

    category = request.GET.get("category", "").strip()
    qs = ProductTag.objects.annotate(product_count=Count("products")).order_by("category", "name")
    if category and category in dict(ProductTag.Category.choices):
        qs = qs.filter(category=category)
    results = [_tag_to_dict(t) for t in qs]
    return JsonResponse({"results": results, "count": len(results)})


def _tag_create(request):
    """
    POST /bo/api/tags/ — create a ProductTag.
    Body: { "name": "...", "slug": "... (optional)", "category": "water_type" | "species" | "depth_current" | "color" }.
    """
    from store.models import ProductTag

    body = _parse_json_body(request)
    if body is None:
        return JsonResponse(
            {"detail": "Invalid JSON body", "code": "invalid_json"},
            status=400,
        )
    body = body or {}

    name = (body.get("name") or "").strip()
    category = (body.get("category") or "").strip()
    slug = (body.get("slug") or "").strip() or slugify(name)

    if not name:
        return JsonResponse(
            {"detail": "name is required", "code": "validation_error"},
            status=400,
        )
    if not category or category not in dict(ProductTag.Category.choices):
        return JsonResponse(
            {"detail": "category must be one of: water_type, species, depth_current, color", "code": "validation_error"},
            status=400,
        )

    slug = slug or slugify(name)
    if not slug:
        return JsonResponse(
            {"detail": "slug could not be derived from name", "code": "validation_error"},
            status=400,
        )

    if ProductTag.objects.filter(slug=slug).exists():
        return JsonResponse(
            {"detail": "A tag with this slug already exists", "code": "duplicate_slug"},
            status=400,
        )
    if ProductTag.objects.filter(name=name).exists():
        return JsonResponse(
            {"detail": "A tag with this name already exists", "code": "duplicate_name"},
            status=400,
        )

    tag = ProductTag.objects.create(name=name, slug=slug, category=category)
    log_action(
        request,
        action="product_tag.create",
        target_type="product_tag",
        target_id=str(tag.id),
        detail={"name": tag.name, "slug": tag.slug, "category": tag.category},
    )
    return JsonResponse(_tag_to_dict(tag), status=201)


@require_http_methods(["GET", "PATCH", "DELETE"])
@require_bo_perm("bo.view_product_tags")
def tag_detail(request, tag_id: int):
    """
    GET /bo/api/tags/<id>/ — retrieve one tag.
    PATCH — update (requires manage_product_tags).
    DELETE — delete (requires manage_product_tags).
    """
    from store.models import ProductTag

    tag = ProductTag.objects.annotate(product_count=Count("products")).filter(id=tag_id).first()
    if not tag:
        return JsonResponse(
            {"detail": "Product tag not found", "code": "not_found"},
            status=404,
        )

    if request.method == "GET":
        return JsonResponse(_tag_to_dict(tag))

    if request.method == "PATCH":
        if not request.user.has_perm("bo.manage_product_tags"):
            return JsonResponse(
                {"detail": "insufficient_permissions", "code": "insufficient_permissions"},
                status=403,
            )
        body = _parse_json_body(request)
        if body is None:
            return JsonResponse(
                {"detail": "Invalid JSON body", "code": "invalid_json"},
                status=400,
            )
        body = body or {}

        name = body.get("name")
        slug = body.get("slug")
        category = body.get("category")

        if name is not None:
            name = str(name).strip()
            if name:
                tag.name = name
        if slug is not None:
            slug = str(slug).strip() or slugify(tag.name)
            if slug and slug != tag.slug and ProductTag.objects.filter(slug=slug).exists():
                return JsonResponse(
                    {"detail": "A tag with this slug already exists", "code": "duplicate_slug"},
                    status=400,
                )
            if slug:
                tag.slug = slug
        if category is not None and category in dict(ProductTag.Category.choices):
            tag.category = category

        tag.save()
        log_action(
            request,
            action="product_tag.update",
            target_type="product_tag",
            target_id=str(tag.id),
            detail={"name": tag.name, "slug": tag.slug, "category": tag.category},
        )
        return JsonResponse(_tag_to_dict(tag))

    if request.method == "DELETE":
        if not request.user.has_perm("bo.manage_product_tags"):
            return JsonResponse(
                {"detail": "insufficient_permissions", "code": "insufficient_permissions"},
                status=403,
            )
        tag_name, tag_slug = tag.name, tag.slug
        tag.delete()
        log_action(
            request,
            action="product_tag.delete",
            target_type="product_tag",
            target_id=str(tag_id),
            detail={"name": tag_name, "slug": tag_slug},
        )
        return JsonResponse({"ok": True}, status=204)

    return JsonResponse({"detail": "Method not allowed"}, status=405)
