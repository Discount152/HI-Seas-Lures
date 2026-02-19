from __future__ import annotations

from functools import wraps

from django.http import JsonResponse


def require_bo_perm(*perms: str):
    """
    Decorator that checks is_staff AND one or more specific permissions.

    Superusers bypass permission checks (Django built-in behaviour).

    Usage:
        @require_bo_perm("bo.view_orders")
        @require_bo_perm("bo.manage_orders")
        @require_bo_perm("bo.view_orders", "bo.view_customers")  # requires ALL listed
    """

    def decorator(view_func):
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            if not request.user.is_authenticated:
                return JsonResponse(
                    {"detail": "unauthenticated", "code": "unauthenticated"},
                    status=401,
                )
            if not getattr(request.user, "is_staff", False):
                return JsonResponse(
                    {"detail": "forbidden", "code": "forbidden"},
                    status=403,
                )
            if perms and not request.user.has_perms(perms):
                return JsonResponse(
                    {"detail": "insufficient_permissions", "code": "insufficient_permissions"},
                    status=403,
                )
            return view_func(request, *args, **kwargs)

        return wrapper

    return decorator


def require_staff_api(view_func):
    """
    Backward-compatible alias: checks is_staff only (no granular perms).
    Kept so un-migrated views continue to work during the transition.
    """
    return require_bo_perm()(view_func)


def get_client_ip(request) -> str | None:
    """Extract client IP from request, respecting X-Forwarded-For."""
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")
