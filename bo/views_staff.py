"""
Staff management API endpoints (superuser-only).

Provides: list staff, invite (create), change role, deactivate.
Also: staff change own password (for first-login flow).
"""
from __future__ import annotations

import json

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.models import Group
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .audit import log_action
from .models import StaffRequirePasswordChange
from .permissions import require_bo_perm

User = get_user_model()

PREDEFINED_GROUPS = [
    "Store Manager",
    "Customer Service Rep",
    "Warehouse Staff",
    "Marketing Editor",
    "Analytics Viewer",
]


def _require_superuser(view_func):
    """Decorator: require_bo_perm() + is_superuser."""
    from functools import wraps

    @wraps(view_func)
    @require_bo_perm()
    def wrapper(request, *args, **kwargs):
        if not request.user.is_superuser:
            return JsonResponse(
                {"detail": "superuser_required", "code": "superuser_required"},
                status=403,
            )
        return view_func(request, *args, **kwargs)

    return wrapper


def _staff_to_dict(user) -> dict:
    groups = sorted(g.name for g in user.groups.all())
    return {
        "id": user.id,
        "email": user.email,
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "is_active": user.is_active,
        "is_superuser": user.is_superuser,
        "groups": groups,
        "date_joined": user.date_joined.isoformat(),
        "last_login": user.last_login.isoformat() if user.last_login else None,
    }


@require_GET
@_require_superuser
def staff_list(request):
    """GET /bo/api/staff/ — list all staff users."""
    users = (
        User.objects.filter(is_staff=True)
        .prefetch_related("groups")
        .order_by("-date_joined")
    )

    q = request.GET.get("q", "").strip()
    if q:
        from django.db.models import Q

        users = users.filter(
            Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q)
        )

    return JsonResponse({
        "results": [_staff_to_dict(u) for u in users],
        "count": users.count(),
        "available_groups": PREDEFINED_GROUPS,
    })


@require_POST
@_require_superuser
def staff_invite(request):
    """
    POST /bo/api/staff/invite/ — create a new staff user.

    Body: {
        "email": "new@example.com",
        "first_name": "Jane",
        "last_name": "Doe",
        "group": "Customer Service Rep",
        "password": "temp-password-123",
        "force_password_change": true   // optional, default true
    }
    """
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)

    email = (data.get("email") or "").strip().lower()
    if not email:
        return JsonResponse({"detail": "email is required", "code": "missing_email"}, status=400)

    if User.objects.filter(email=email).exists():
        return JsonResponse(
            {"detail": "A user with this email already exists", "code": "duplicate_email"},
            status=400,
        )

    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    group_name = (data.get("group") or "").strip()
    password = data.get("password", "").strip()
    force_password_change = data.get("force_password_change", True)

    if not password:
        return JsonResponse({"detail": "password is required", "code": "missing_password"}, status=400)

    if group_name and group_name not in PREDEFINED_GROUPS:
        return JsonResponse(
            {"detail": f"Invalid group. Must be one of: {', '.join(PREDEFINED_GROUPS)}",
             "code": "invalid_group"},
            status=400,
        )

    username = email.split("@")[0]
    suffix = 1
    base = username
    while User.objects.filter(username=username).exists():
        username = f"{base}{suffix}"
        suffix += 1

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        is_staff=True,
    )

    if group_name:
        group = Group.objects.get(name=group_name)
        user.groups.add(group)

    if force_password_change:
        StaffRequirePasswordChange.objects.get_or_create(user=user)

    log_action(
        request,
        "staff.invite",
        "User",
        str(user.id),
        {"email": email, "group": group_name, "force_password_change": force_password_change},
    )

    return JsonResponse(_staff_to_dict(user), status=201)


@require_http_methods(["PATCH"])
@_require_superuser
def staff_update(request, user_id: int):
    """
    PATCH /bo/api/staff/<id>/ — change role, deactivate, or promote to superuser.

    Body: {
        "group": "Warehouse Staff",   // optional — replaces current groups
        "is_active": false,            // optional — deactivate/reactivate
        "is_superuser": true           // optional — promote to superuser (only True allowed)
    }
    """
    try:
        target = User.objects.prefetch_related("groups").get(id=user_id, is_staff=True)
    except User.DoesNotExist:
        return JsonResponse({"detail": "staff user not found", "code": "not_found"}, status=404)

    if target.is_superuser and target.id != request.user.id:
        return JsonResponse(
            {"detail": "Cannot modify another superuser", "code": "cannot_modify_superuser"},
            status=403,
        )

    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)

    changes = {}

    if "group" in data:
        group_name = (data["group"] or "").strip()
        if group_name and group_name not in PREDEFINED_GROUPS:
            return JsonResponse(
                {"detail": f"Invalid group. Must be one of: {', '.join(PREDEFINED_GROUPS)}",
                 "code": "invalid_group"},
                status=400,
            )
        old_groups = sorted(g.name for g in target.groups.all())
        target.groups.clear()
        if group_name:
            group = Group.objects.get(name=group_name)
            target.groups.add(group)
        changes["group"] = {"old": old_groups, "new": [group_name] if group_name else []}

    if "is_active" in data:
        new_active = bool(data["is_active"])
        if new_active != target.is_active:
            changes["is_active"] = {"old": target.is_active, "new": new_active}
            target.is_active = new_active
            target.save(update_fields=["is_active"])

    if "is_superuser" in data and data["is_superuser"] is True and not target.is_superuser:
        changes["is_superuser"] = {"old": False, "new": True}
        target.is_superuser = True
        target.save(update_fields=["is_superuser"])

    if not changes:
        return JsonResponse({"detail": "no changes", "code": "no_changes"}, status=400)

    if changes.get("is_superuser"):
        action = "staff.promote_superuser"
    elif changes.get("is_active", {}).get("new") is False:
        action = "staff.deactivate"
    else:
        action = "staff.role_change"
    log_action(request, action, "User", str(target.id), changes)

    return JsonResponse(_staff_to_dict(target))


@require_POST
@require_bo_perm()
def staff_change_own_password(request):
    """
    POST /bo/api/staff/change-password/ — set new password (for first-login or anytime).

    Body: { "current_password": "...", "new_password": "..." }
    If user has StaffRequirePasswordChange, it is cleared after success.
    """
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)

    current = (data.get("current_password") or "").strip()
    new_password = (data.get("new_password") or "").strip()

    if not current:
        return JsonResponse({"detail": "current_password is required", "code": "missing_current"}, status=400)
    if not new_password:
        return JsonResponse({"detail": "new_password is required", "code": "missing_new"}, status=400)
    if len(new_password) < 8:
        return JsonResponse(
            {"detail": "New password must be at least 8 characters", "code": "password_too_short"},
            status=400,
        )

    user = request.user
    if not authenticate(request, username=user.username, password=current):
        return JsonResponse(
            {"detail": "Current password is incorrect", "code": "wrong_password"},
            status=400,
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])

    StaffRequirePasswordChange.objects.filter(user=user).delete()

    return JsonResponse({"detail": "Password updated"})
