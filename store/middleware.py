from __future__ import annotations

import uuid
from typing import Callable

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import F
from django.http import HttpRequest, HttpResponse
from django.utils import timezone

from .models import VisitorDay


_COOKIE_NAME = "ms_vid"
_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365 * 2  # 2 years


def _should_track(request: HttpRequest) -> bool:
    if request.method not in ("GET", "HEAD"):
        return False

    # Exclude staff sessions (admin/backoffice users browsing storefront)
    user = getattr(request, "user", None)
    if user is not None and getattr(user, "is_authenticated", False) and getattr(user, "is_staff", False):
        return False

    path = request.path or "/"

    excluded_prefixes = (
        "/admin/",
        "/bo/",
        "/static/",
        "/media/",
        "/stripe/",
        "/cart/",
        "/checkout/",
    )
    if path.startswith(excluded_prefixes):
        return False

    excluded_exact = ("/favicon.ico", "/robots.txt")
    if path in excluded_exact:
        return False

    return True


def _parse_or_new_uuid(raw: str | None) -> uuid.UUID:
    if not raw:
        return uuid.uuid4()
    try:
        return uuid.UUID(str(raw))
    except Exception:
        return uuid.uuid4()


def _record_visit(visitor_id: uuid.UUID) -> None:
    day = timezone.localdate()
    now = timezone.now()

    try:
        with transaction.atomic():
            obj, created = VisitorDay.objects.get_or_create(
                visitor_id=visitor_id,
                day=day,
                defaults={"hits": 1},
            )
            if not created:
                VisitorDay.objects.filter(pk=obj.pk).update(hits=F("hits") + 1, last_seen_at=now)
    except IntegrityError:
        VisitorDay.objects.filter(visitor_id=visitor_id, day=day).update(hits=F("hits") + 1, last_seen_at=now)


class VisitorTrackingMiddleware:
    """
    First-party anonymous visitor tracking:
    - assigns ms_vid cookie
    - records a VisitorDay row per visitor per day
    """

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        if not _should_track(request):
            return self.get_response(request)

        visitor_id = _parse_or_new_uuid(request.COOKIES.get(_COOKIE_NAME))
        _record_visit(visitor_id)

        response = self.get_response(request)

        if request.COOKIES.get(_COOKIE_NAME) != str(visitor_id):
            response.set_cookie(
                _COOKIE_NAME,
                str(visitor_id),
                max_age=_COOKIE_MAX_AGE_SECONDS,
                httponly=True,
                samesite="Lax",
                secure=bool(getattr(settings, "SESSION_COOKIE_SECURE", False)),
            )
        return response
