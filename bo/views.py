from __future__ import annotations

from datetime import date, datetime, time, timedelta
from functools import wraps

import csv
import json

from django.core.paginator import Paginator
from django.db import models, transaction
from django.db.models import Count, F, Q, Sum, Value
from django.db.models.functions import Coalesce, TruncDate
from django.http import JsonResponse, StreamingHttpResponse
from django.utils import timezone
from django.views.decorators.http import require_GET, require_http_methods, require_POST


def require_staff_api(view_func):
    """
    Decorator for API endpoints that require staff authentication.
    Returns 401 if unauthenticated, 403 if authenticated but not staff.
    """
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"detail": "unauthenticated", "code": "unauthenticated"}, status=401)
        if not getattr(request.user, "is_staff", False):
            return JsonResponse({"detail": "forbidden", "code": "forbidden"}, status=403)
        return view_func(request, *args, **kwargs)
    return wrapper


def _order_model():
    """
    Adjust this import if your Order model is elsewhere.
    """
    try:
        from store.models import Order
        return Order
    except ImportError:
        raise ValueError("Order model not found at store.models.Order")


def _field_names(model) -> set[str]:
    """Get all field names from a model."""
    return {f.name for f in model._meta.fields}


def _first_existing_field(field_names: set[str], candidates: list[str]) -> str | None:
    """Return the first candidate field that exists in the model."""
    for c in candidates:
        if c in field_names:
            return c
    return None


def _paid_queryset(Order):
    """Filter orders to only paid ones."""
    field_names = _field_names(Order)
    qs = Order.objects.all()

    status_field = _first_existing_field(field_names, ["status", "payment_status"])
    if not status_field:
        return qs

    paid_value = "PAID"
    if hasattr(Order, "Status") and hasattr(Order.Status, "PAID"):
        paid_value = Order.Status.PAID
    elif hasattr(Order, "PaymentStatus") and hasattr(Order.PaymentStatus, "PAID"):
        paid_value = Order.PaymentStatus.PAID

    return qs.filter(**{status_field: paid_value})


def _sum_field(qs, field: str | None) -> int:
    """Sum a field across a queryset, returning 0 if field doesn't exist."""
    if not field:
        return 0
    result = qs.aggregate(total=Sum(field)).get("total")
    return int(result) if result else 0


def _detect_order_datetime_field(Order) -> str | None:
    """Detect which datetime field to use for filtering orders by date."""
    names = _field_names(Order)
    return _first_existing_field(
        names,
        [
            "paid_at",
            "payment_completed_at",
            "created_at",
            "created",
            "created_on",
            "placed_at",
            "ordered_at",
            "updated_at",
        ],
    )


def _net_sales_cents_for_queryset(Order, qs) -> tuple[int, dict]:
    """
    Net sales = gross sales - returns - discounts - allowances - shipping costs.

    Field detection is defensive:
    - Missing fields are treated as 0
    - If explicit gross/subtotal doesn't exist, gross ≈ total + discounts (proxy)
    """
    names = _field_names(Order)

    gross_field = _first_existing_field(
        names,
        [
            "subtotal_cents",
            "gross_sales_cents",
            "gross_cents",
            "items_subtotal_cents",
            "line_subtotal_cents",
        ],
    )
    discount_field = _first_existing_field(names, ["discount_cents", "discount_total_cents"])
    returns_field = _first_existing_field(
        names,
        ["returns_cents", "refund_cents", "refunded_cents", "amount_refunded_cents"],
    )
    allowances_field = _first_existing_field(names, ["allowances_cents", "allowance_cents", "credit_cents"])
    shipping_cost_field = _first_existing_field(
        names,
        ["shipping_cents", "shipping_cost_cents", "shipping_label_cost_cents", "carrier_cost_cents"],
    )
    total_field = _first_existing_field(names, ["total_cents", "amount_total_cents", "grand_total_cents"])

    discounts_cents = _sum_field(qs, discount_field)
    returns_cents = _sum_field(qs, returns_field)
    allowances_cents = _sum_field(qs, allowances_field)
    shipping_costs_cents = _sum_field(qs, shipping_cost_field)

    gross_cents = _sum_field(qs, gross_field)
    if gross_field is None:
        total_cents = _sum_field(qs, total_field)
        gross_cents = int(total_cents + discounts_cents)

    net_cents = int(gross_cents - returns_cents - discounts_cents - allowances_cents - shipping_costs_cents)

    breakdown = {
        "gross_cents": gross_cents,
        "returns_cents": returns_cents,
        "discounts_cents": discounts_cents,
        "allowances_cents": allowances_cents,
        "shipping_costs_cents": shipping_costs_cents,
    }
    return net_cents, breakdown


def _start_of_week_sunday(dt) -> datetime:
    """
    Return the start of the calendar week (Sunday 00:00) in the current timezone.
    """
    tz = timezone.get_current_timezone()
    local = timezone.localtime(dt, tz)

    # Python weekday(): Mon=0 ... Sun=6
    # days since Sunday: Sun->0, Mon->1, ..., Sat->6
    days_since_sunday = (local.weekday() + 1) % 7

    start_date = (local - timedelta(days=days_since_sunday)).date()
    start_local = datetime.combine(start_date, time.min)

    return timezone.make_aware(start_local, tz)


def _display_name(user) -> str:
    full = (getattr(user, "get_full_name", lambda: "")() or "").strip()
    if full:
        return full
    username = getattr(user, "get_username", lambda: "")() or ""
    return (username or "").strip()


@require_GET
@require_staff_api
def api_root(request):
    """
    API root endpoint - returns available API endpoints.
    """
    return JsonResponse({
        "name": "MyShop Backoffice API",
        "version": "0.3.1",
        "endpoints": {
            "me": "/bo/api/me/",
            "metrics": {
                "net_sales": "/bo/api/metrics/net-sales/",
                "net_sales_week_compare": "/bo/api/metrics/net-sales-week-compare/",
                "orders_fulfilled_week_compare": "/bo/api/metrics/orders-fulfilled-week-compare/",
                "visitors_week_compare": "/bo/api/metrics/visitors-week-compare/",
                "revenue_analytics": "/bo/api/metrics/revenue-analytics/",
            },
            "orders": {
                "list": "/bo/api/orders/",
                "detail": "/bo/api/orders/<id>/",
                "bulk_status": "/bo/api/orders/bulk-status/",
                "export": "/bo/api/orders/export.csv",
                "summary": "/bo/api/pages/orders/summary/",
            },
            "products": {
                "list": "/bo/api/products/",
                "detail": "/bo/api/products/<id>/",
                "update": "/bo/api/products/<id>/update/",
                "summary": "/bo/api/pages/products/summary/",
            },
            "customers": {
                "list": "/bo/api/customers/",
                "detail": "/bo/api/customers/<email_key>/",
                "summary": "/bo/api/pages/customers/summary/",
            },
            "discounts": {
                "summary": "/bo/api/pages/discounts/summary/",
            },
        },
    })


@require_GET
@require_staff_api
def me(request):
    """
    Staff-gated identity endpoint for Next.js backoffice.

    - 401: not authenticated
    - 403: authenticated but not staff
    - 200: staff

    can_emergency_admin is true only when the user can access Django admin.
    Django admin requires is_staff (and is_active); superuser implies full access.
    """
    user = request.user

    if not user.is_authenticated:
        return JsonResponse(
            {
                "is_authenticated": False,
                "is_staff": False,
                "is_superuser": False,
                "can_emergency_admin": False,
                "email": "",
                "name": "",
            },
            status=401,
        )

    is_staff = bool(getattr(user, "is_staff", False))
    is_superuser = bool(getattr(user, "is_superuser", False))
    is_active = bool(getattr(user, "is_active", True))

    can_emergency_admin = bool(is_active and is_staff and is_superuser)

    payload = {
        "is_authenticated": True,
        "is_staff": is_staff,
        "is_superuser": is_superuser,
        "can_emergency_admin": can_emergency_admin,
        "email": getattr(user, "email", "") or "",
        "name": _display_name(user),
    }

    if not is_staff:
        return JsonResponse(payload, status=403)

    return JsonResponse(payload, status=200)


@require_GET
@require_staff_api
def net_sales(request):
    """
    Net sales = gross sales - returns - discounts - allowances - shipping costs.

    Based on actual Order model structure:
    - gross = subtotal_cents (pre-discount, pre-shipping)
    - net = subtotal_cents - discount_cents - shipping_cents
    - returns and allowances are 0 (fields don't exist in Order model)
    """

    try:
        Order = _order_model()
    except ValueError as e:
        return JsonResponse({"detail": str(e)}, status=500)

    qs = _paid_queryset(Order)
    names = _field_names(Order)

    # Use subtotal_cents as gross (it's pre-discount, pre-shipping)
    gross_field = _first_existing_field(names, ["subtotal_cents", "gross_sales_cents", "gross_cents"])
    discount_field = _first_existing_field(names, ["discount_cents", "discount_total_cents"])
    shipping_cost_field = _first_existing_field(
        names,
        ["shipping_cents", "shipping_cost_cents", "shipping_label_cost_cents", "carrier_cost_cents"],
    )
    returns_field = _first_existing_field(
        names,
        ["returns_cents", "refund_cents", "refunded_cents", "amount_refunded_cents"],
    )
    allowances_field = _first_existing_field(names, ["allowances_cents", "allowance_cents", "credit_cents"])

    gross_cents = _sum_field(qs, gross_field)
    discounts_cents = _sum_field(qs, discount_field)
    shipping_costs_cents = _sum_field(qs, shipping_cost_field)
    returns_cents = _sum_field(qs, returns_field)
    allowances_cents = _sum_field(qs, allowances_field)

    net_cents = int(gross_cents - returns_cents - discounts_cents - allowances_cents - shipping_costs_cents)

    # Optional breakdown (can be disabled via query param in future)
    include_breakdown = request.GET.get("breakdown", "false").lower() == "true"

    response_data = {
        "net_sales_cents": net_cents,
        "currency": "EUR",  # store-truth currency (NL store)
    }

    if include_breakdown:
        response_data["breakdown"] = {
            "gross_cents": gross_cents,
            "returns_cents": returns_cents,
            "discounts_cents": discounts_cents,
            "allowances_cents": allowances_cents,
            "shipping_costs_cents": shipping_costs_cents,
        }

    return JsonResponse(response_data)


@require_GET
@require_staff_api
def net_sales_week_compare(request):
    """
    Calendar week comparison (Sunday → Saturday).

    Returns current-week vs previous-week net sales (staff-only).

    - current week: [start_of_current_week, now)
    - previous week: [start_of_previous_week, start_of_current_week)
    """

    try:
        Order = _order_model()
    except ValueError as e:
        return JsonResponse({"detail": str(e)}, status=500)

    paid = _paid_queryset(Order)

    dt_field = _detect_order_datetime_field(Order)
    if not dt_field:
        return JsonResponse(
            {
                "currency": "EUR",
                "net_sales_cents": 0,
                "previous_week_net_sales_cents": 0,
                "breakdown": {"current": {}, "previous": {}},
                "warning": "Order datetime field not found; cannot compute weekly comparison.",
            },
            status=200,
        )

    now = timezone.now()
    current_start = _start_of_week_sunday(now)
    prev_start = current_start - timedelta(days=7)
    prev_end = current_start

    current_qs = paid.filter(**{f"{dt_field}__gte": current_start, f"{dt_field}__lt": now})
    prev_qs = paid.filter(**{f"{dt_field}__gte": prev_start, f"{dt_field}__lt": prev_end})

    current_net, current_breakdown = _net_sales_cents_for_queryset(Order, current_qs)
    prev_net, prev_breakdown = _net_sales_cents_for_queryset(Order, prev_qs)

    return JsonResponse(
        {
            "currency": "EUR",
            "net_sales_cents": current_net,
            "previous_week_net_sales_cents": prev_net,
            "breakdown": {"current": current_breakdown, "previous": prev_breakdown},
        }
    )


def _detect_fulfilled_datetime_field(Order) -> str | None:
    """Detect which datetime field to use for filtering fulfilled orders by date."""
    names = _field_names(Order)
    return _first_existing_field(
        names,
        [
            "fulfilled_at",
            "shipped_at",
            "delivered_at",
            "completed_at",
            # fallback candidates if fulfillment timestamps don't exist yet:
            "paid_at",
            "created_at",
            "created",
            "created_on",
            "placed_at",
            "ordered_at",
        ],
    )


def _fulfilled_queryset(Order, qs):
    """
    Returns (fulfilled_qs, warning_or_none).
    
    Tries multiple methods to detect fulfilled orders:
    1) Explicit boolean field (is_fulfilled, fulfilled)
    2) Explicit fulfillment timestamp (fulfilled_at, shipped_at, etc.)
    3) Status field with fulfillment values
    4) Fallback: treat paid orders as fulfilled (with warning)
    """
    names = _field_names(Order)

    # 1) explicit boolean
    for bool_field in ("is_fulfilled", "fulfilled"):
        if bool_field in names:
            return qs.filter(**{bool_field: True}), None

    # 2) explicit fulfillment timestamp
    for dt_field in ("fulfilled_at", "shipped_at", "delivered_at", "completed_at"):
        if dt_field in names:
            return qs.exclude(**{f"{dt_field}__isnull": True}), None

    # 3) status / fulfillment_status
    status_field = _first_existing_field(names, ["fulfillment_status", "status", "order_status"])
    if status_field:
        candidates = ["FULFILLED", "SHIPPED", "DELIVERED", "COMPLETED"]

        enum_values = []
        for enum_name in ("Status", "FulfillmentStatus"):
            enum = getattr(Order, enum_name, None)
            if enum:
                for key in ("FULFILLED", "SHIPPED", "DELIVERED", "COMPLETED"):
                    if hasattr(enum, key):
                        enum_values.append(getattr(enum, key))

        values = enum_values or candidates
        return qs.filter(**{f"{status_field}__in": values}), None

    # 4) last resort: treat paid as "fulfilled" (warning)
    return qs, "No fulfillment field detected; falling back to paid orders."


@require_GET
@require_staff_api
def fulfilled_orders_week_compare(request):
    """
    Calendar week comparison (Sunday → Saturday) for fulfilled orders.
    
    Returns current-week vs previous-week fulfilled order counts (staff-only).
    
    - current week: [start_of_current_week, now)
    - previous week: [start_of_previous_week, start_of_current_week)
    """

    try:
        Order = _order_model()
    except ValueError as e:
        return JsonResponse({"detail": str(e)}, status=500)

    paid = _paid_queryset(Order)
    fulfilled, warn_fulfilled = _fulfilled_queryset(Order, paid)

    dt_field = _detect_fulfilled_datetime_field(Order)
    if not dt_field:
        return JsonResponse(
            {
                "current_week_fulfilled_orders": 0,
                "previous_week_fulfilled_orders": 0,
                "warning": "No datetime field detected; cannot compute weekly windows.",
            },
            status=200,
        )

    now = timezone.now()
    current_start = _start_of_week_sunday(now)
    prev_start = current_start - timedelta(days=7)
    prev_end = current_start

    current_qs = fulfilled.filter(**{f"{dt_field}__gte": current_start, f"{dt_field}__lt": now})
    prev_qs = fulfilled.filter(**{f"{dt_field}__gte": prev_start, f"{dt_field}__lt": prev_end})

    payload = {
        "current_week_fulfilled_orders": int(current_qs.count()),
        "previous_week_fulfilled_orders": int(prev_qs.count()),
    }
    if warn_fulfilled:
        payload["warning"] = warn_fulfilled

    return JsonResponse(payload)


@require_GET
def visitors_week_compare(request):
    """
    Unique visitors:
    - current: Sunday 00:00 -> now (week-to-date)
    - previous: previous Sunday 00:00 -> current Sunday 00:00 (full prior week)
    """
    if not request.user.is_authenticated:
        return JsonResponse({"detail": "unauthenticated"}, status=401)
    if not request.user.is_staff:
        return JsonResponse({"detail": "forbidden"}, status=403)

    from store.models import VisitorDay

    now = timezone.now()
    current_start_dt = _start_of_week_sunday(now)
    current_start_day = timezone.localdate(current_start_dt)
    today = timezone.localdate(now)

    prev_start_day = current_start_day - timedelta(days=7)
    prev_end_day = current_start_day - timedelta(days=1)

    current_week_visitors = (
        VisitorDay.objects.filter(day__gte=current_start_day, day__lte=today)
        .values("visitor_id")
        .distinct()
        .count()
    )

    previous_week_visitors = (
        VisitorDay.objects.filter(day__gte=prev_start_day, day__lte=prev_end_day)
        .values("visitor_id")
        .distinct()
        .count()
    )

    return JsonResponse(
        {
            "current_week_visitors": int(current_week_visitors),
            "previous_week_visitors": int(previous_week_visitors),
        }
    )


def _month_add(d: date, months: int) -> date:
    """Add months to a date, handling month-end edge cases."""
    y = d.year + (d.month - 1 + months) // 12
    m = (d.month - 1 + months) % 12 + 1
    last_day = (date(y, m, 1) + timedelta(days=32)).replace(day=1) - timedelta(days=1)
    return date(y, m, min(d.day, last_day.day))


def _start_of_local_day(d: date) -> datetime:
    """Convert a local date to datetime at 00:00:00 in the current timezone."""
    tz = timezone.get_current_timezone()
    return timezone.make_aware(datetime.combine(d, time.min), tz)


def _parse_revenue_range(today_local: date, range_key: str) -> tuple[date, date]:
    """Returns (start_date, end_date_inclusive) as local dates."""
    if range_key == "7d":
        return today_local - timedelta(days=6), today_local
    if range_key == "14d":
        return today_local - timedelta(days=13), today_local
    if range_key == "this_month":
        return today_local.replace(day=1), today_local
    if range_key in {"3m", "6m", "12m"}:
        months = int(range_key.replace("m", ""))
        start_month = _month_add(today_local.replace(day=1), -(months - 1))
        return start_month, today_local
    raise ValueError("invalid_range")


def _detect_total_cents_field(Order) -> str | None:
    """Detect which field contains the order total in cents."""
    names = _field_names(Order)
    return _first_existing_field(
        names,
        (
            "total_cents",
            "amount_total_cents",
            "grand_total_cents",
            "order_total_cents",
            "total_amount_cents",
        ),
    )


@require_GET
@require_staff_api
def revenue_analytics(request):
    """
    Card [4] data:
    - Two lines: Revenue (sum of total cents) and Orders (count)
    - Range controlled by ?range=
      7d (default), 14d, this_month, 3m, 6m, 12m
    - End is "now" (refresh-only behavior).
    """

    range_key = (request.GET.get("range") or "7d").strip()
    now = timezone.now()
    today_local = timezone.localtime(now).date()

    try:
        start_date, end_date = _parse_revenue_range(today_local, range_key)
    except ValueError:
        return JsonResponse({"detail": "invalid range"}, status=400)

    Order = _order_model()
    paid_qs = _paid_queryset(Order)

    dt_field = _detect_order_datetime_field(Order)
    total_field = _detect_total_cents_field(Order)

    if not dt_field or not total_field:
        return JsonResponse(
            {
                "range": range_key,
                "points": [],
                "warning": "Missing required Order fields for analytics.",
            },
            status=200,
        )

    start_dt = _start_of_local_day(start_date)
    end_dt = now  # up to "now"

    qs = paid_qs.filter(**{f"{dt_field}__gte": start_dt, f"{dt_field}__lt": end_dt})

    tz = timezone.get_current_timezone()
    rows = (
        qs.annotate(day=TruncDate(F(dt_field), tzinfo=tz))
        .values("day")
        .annotate(revenue_cents=Sum(F(total_field)), orders=Count("id"))
        .order_by("day")
    )

    by_day: dict[date, dict[str, int]] = {}
    for r in rows:
        d = r.get("day")
        if not d:
            continue
        by_day[d] = {
            "revenue_cents": int(r.get("revenue_cents") or 0),
            "orders": int(r.get("orders") or 0),
        }

    points: list[dict[str, object]] = []
    d = start_date
    while d <= end_date:
        v = by_day.get(d, {"revenue_cents": 0, "orders": 0})
        points.append({"day": d.isoformat(), "revenue_cents": v["revenue_cents"], "orders": v["orders"]})
        d += timedelta(days=1)

    return JsonResponse({"range": range_key, "points": points})


# =====================================================
# UTILITIES: Date parsing, pagination, filtering
# =====================================================

def _parse_date_range(request, default_days: int = 30) -> tuple[datetime | None, datetime | None]:
    """
    Parse date_from and date_to query params (ISO date format YYYY-MM-DD).
    Returns (start_dt, end_dt) in local timezone.
    - date_from: start of day (00:00:00)
    - date_to: end of day (23:59:59.999) inclusive
    """
    tz = timezone.get_current_timezone()
    today = timezone.localtime(timezone.now(), tz).date()
    
    date_from_str = request.GET.get("date_from")
    date_to_str = request.GET.get("date_to")
    
    start_dt = None
    end_dt = None
    
    if date_from_str:
        try:
            d = datetime.strptime(date_from_str, "%Y-%m-%d").date()
            start_dt = timezone.make_aware(datetime.combine(d, time.min), tz)
        except ValueError:
            pass
    
    if date_to_str:
        try:
            d = datetime.strptime(date_to_str, "%Y-%m-%d").date()
            end_dt = timezone.make_aware(datetime.combine(d, time.max), tz)
        except ValueError:
            pass
    
    if not start_dt and not end_dt:
        start_dt = timezone.make_aware(datetime.combine(today - timedelta(days=default_days), time.min), tz)
        end_dt = timezone.make_aware(datetime.combine(today, time.max), tz)
    elif not start_dt:
        start_dt = timezone.make_aware(datetime.combine(today - timedelta(days=default_days), time.min), tz)
    elif not end_dt:
        end_dt = timezone.make_aware(datetime.combine(today, time.max), tz)
    
    return start_dt, end_dt


def _paginate_queryset(qs, request, page_size: int = 50):
    """Paginate queryset and return page data."""
    page_num = int(request.GET.get("page", 1))
    paginator = Paginator(qs, page_size)
    page = paginator.get_page(page_num)
    
    return {
        "results": list(page.object_list),
        "count": paginator.count,
        "page": page_num,
        "page_size": page_size,
        "num_pages": paginator.num_pages,
        "has_next": page.has_next(),
        "has_previous": page.has_previous(),
        "next": page.next_page_number() if page.has_next() else None,
        "previous": page.previous_page_number() if page.has_previous() else None,
    }


def _normalize_email(email: str) -> str:
    """Normalize email for use as a key (lowercase, strip)."""
    return email.lower().strip()


# =====================================================
# ORDERS ENDPOINTS
# =====================================================

@require_GET
@require_staff_api
def orders_list(request):
    """List orders with filtering, pagination, sorting."""
    
    Order = _order_model()
    qs = Order.objects.all()
    
    # Date range filter
    start_dt, end_dt = _parse_date_range(request, default_days=30)
    dt_field = _detect_order_datetime_field(Order)
    if dt_field:
        qs = qs.filter(**{f"{dt_field}__gte": start_dt, f"{dt_field}__lte": end_dt})
    
    # Status filter
    status = request.GET.get("status", "").strip().upper()
    if status in ["PENDING", "PAID", "FAILED"]:
        qs = qs.filter(status=status)
    
    # Search (order id, email, name, postcode)
    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(
            Q(id__icontains=q)
            | Q(email__icontains=q)
            | Q(shipping_name__icontains=q)
            | Q(shipping_postcode__icontains=q)
        )
    
    # Amount range
    min_total = request.GET.get("min_total")
    max_total = request.GET.get("max_total")
    if min_total:
        try:
            qs = qs.filter(total_cents__gte=int(float(min_total) * 100))
        except (ValueError, TypeError):
            pass
    if max_total:
        try:
            qs = qs.filter(total_cents__lte=int(float(max_total) * 100))
        except (ValueError, TypeError):
            pass
    
    # Country filter
    country = request.GET.get("country", "").strip().upper()
    if country:
        qs = qs.filter(shipping_country=country)
    
    # Guest vs Registered
    user_type = request.GET.get("user_type", "").strip().lower()
    if user_type == "guest":
        qs = qs.filter(user__isnull=True)
    elif user_type == "registered":
        qs = qs.filter(user__isnull=False)
    
    # Annotate items_count to avoid N+1
    # Sum on reverse FK automatically groups by Order.id
    # Coalesce handles None (when order has no items)
    qs = qs.annotate(
        items_count=Coalesce(Sum("items__quantity"), Value(0), output_field=models.IntegerField())
    )
    
    # Sorting (after annotation)
    ordering = request.GET.get("ordering", "-created_at")
    allowed_orders = ["created_at", "-created_at", "total_cents", "-total_cents", "status", "-status", "items_count", "-items_count"]
    if ordering in allowed_orders:
        qs = qs.order_by(ordering)
    else:
        qs = qs.order_by("-created_at")
    
    # Paginate
    page_data = _paginate_queryset(qs, request, page_size=50)
    
    # Serialize results
    results = []
    for order in page_data["results"]:
        results.append({
            "id": order.id,
            "created_at": order.created_at.isoformat(),
            "status": order.status,
            "email": order.email,
            "shipping_name": order.shipping_name,
            "shipping_postcode": order.shipping_postcode,
            "shipping_country": order.shipping_country,
            "items_count": int(order.items_count),
            "subtotal_cents": order.subtotal_cents,
            "discount_cents": order.discount_cents,
            "shipping_cents": order.shipping_cents,
            "total_cents": order.total_cents,
            "stripe_payment_intent_id": order.stripe_payment_intent_id,
            "user_id": order.user_id,
        })
    
    return JsonResponse({
        **page_data,
        "results": results,
    })


@require_GET
@require_staff_api
def order_detail(request, order_id: int):
    """Get single order detail."""
    
    Order = _order_model()
    try:
        order = Order.objects.prefetch_related("items", "items__product").get(id=order_id)
    except Order.DoesNotExist:
        return JsonResponse({"detail": "not found"}, status=404)
    
    items = []
    for item in order.items.all():
        items.append({
            "id": item.id,
            "product_id": item.product_id,
            "product_name": item.product_name,
            "unit_price_cents": item.unit_price_cents,
            "quantity": item.quantity,
            "line_total_cents": item.line_total_cents,
            "weight_grams": item.weight_grams,
        })
    
    return JsonResponse({
        "id": order.id,
        "created_at": order.created_at.isoformat(),
        "updated_at": order.updated_at.isoformat(),
        "status": order.status,
        "email": order.email,
        "phone": order.phone,
        "shipping_name": order.shipping_name,
        "shipping_street": order.shipping_street,
        "shipping_city": order.shipping_city,
        "shipping_postcode": order.shipping_postcode,
        "shipping_country": order.shipping_country,
        "subtotal_cents": order.subtotal_cents,
        "discount_cents": order.discount_cents,
        "shipping_cents": order.shipping_cents,
        "total_cents": order.total_cents,
        "currency": order.currency,
        "stripe_payment_intent_id": order.stripe_payment_intent_id,
        "user_id": order.user_id,
        "items": items,
    })


@require_GET
@require_staff_api
def orders_summary(request):
    """Orders page summary: KPIs, charts, breakdowns."""
    
    Order = _order_model()
    range_key = request.GET.get("range", "7d").strip()
    compare = request.GET.get("compare", "").strip() == "1"
    status_filter = request.GET.get("status", "paid").strip().lower()
    
    now = timezone.now()
    today_local = timezone.localtime(now).date()
    
    # Parse range
    if range_key == "7d":
        start_date = today_local - timedelta(days=6)
    elif range_key == "14d":
        start_date = today_local - timedelta(days=13)
    elif range_key == "30d":
        start_date = today_local - timedelta(days=29)
    else:
        start_date = today_local - timedelta(days=6)
    
    end_date = today_local
    start_dt = timezone.make_aware(datetime.combine(start_date, time.min))
    end_dt = timezone.make_aware(datetime.combine(end_date, time.max))
    
    # Base queryset
    qs = Order.objects.all()
    if status_filter == "paid":
        qs = qs.filter(status=Order.Status.PAID)
    elif status_filter == "pending":
        qs = qs.filter(status=Order.Status.PENDING)
    elif status_filter == "failed":
        qs = qs.filter(status=Order.Status.FAILED)
    
    dt_field = _detect_order_datetime_field(Order)
    if dt_field:
        current_qs = qs.filter(**{f"{dt_field}__gte": start_dt, f"{dt_field}__lte": end_dt})
    else:
        current_qs = qs.filter(created_at__gte=start_dt, created_at__lte=end_dt)
    
    # KPIs (for paid orders only)
    paid_qs = current_qs.filter(status=Order.Status.PAID)
    
    # Calculate KPIs using aggregation
    subtotal_sum = paid_qs.aggregate(total=Sum("subtotal_cents")).get("total") or 0
    discount_sum = paid_qs.aggregate(total=Sum("discount_cents")).get("total") or 0
    shipping_sum = paid_qs.aggregate(total=Sum("shipping_cents")).get("total") or 0
    orders_paid = paid_qs.count()
    
    net_merch_sales = int(subtotal_sum - discount_sum)
    aov_cents = int(net_merch_sales / orders_paid) if orders_paid > 0 else 0
    discount_rate = (discount_sum / subtotal_sum) if subtotal_sum > 0 else 0.0
    pending = current_qs.filter(status=Order.Status.PENDING).count()
    failed = current_qs.filter(status=Order.Status.FAILED).count()
    
    # Daily series
    tz = timezone.get_current_timezone()
    daily_rows = (
        paid_qs.annotate(day=TruncDate(F(dt_field or "created_at"), tzinfo=tz))
        .values("day")
        .annotate(
            subtotal_sum=Sum("subtotal_cents"),
            discount_sum=Sum("discount_cents"),
            orders_paid=Count("id"),
        )
        .order_by("day")
    )
    
    series_daily = []
    d = start_date
    by_day = {r["day"]: r for r in daily_rows if r.get("day")}
    while d <= end_date:
        v = by_day.get(d, {"subtotal_sum": 0, "discount_sum": 0, "orders_paid": 0})
        net_merch = int((v.get("subtotal_sum") or 0) - (v.get("discount_sum") or 0))
        series_daily.append({
            "date": d.isoformat(),
            "net_merch_sales_cents": net_merch,
            "orders_paid": int(v.get("orders_paid", 0) or 0),
        })
        d += timedelta(days=1)
    
    # Status breakdown
    status_breakdown = {
        "paid": current_qs.filter(status=Order.Status.PAID).count(),
        "pending": current_qs.filter(status=Order.Status.PENDING).count(),
        "failed": current_qs.filter(status=Order.Status.FAILED).count(),
    }
    
    # Top shipping countries
    country_rows = (
        paid_qs.values("shipping_country")
        .annotate(orders=Count("id"))
        .order_by("-orders")[:10]
    )
    top_shipping_countries = [{"country": r["shipping_country"], "orders": r["orders"]} for r in country_rows]
    
    payload = {
        "kpis": {
            "net_merch_sales_cents": net_merch_sales,
            "orders_paid": orders_paid,
            "aov_cents": aov_cents,
            "discount_cents": int(discount_sum),
            "discount_rate_bps": int(round(discount_rate * 10000)),  # basis points (825 = 8.25%)
            "shipping_cents": int(shipping_sum),
            "pending": pending,
            "failed": failed,
        },
        "series_daily": series_daily,
        "status_breakdown": status_breakdown,
        "top_shipping_countries": top_shipping_countries,
    }
    
    # Compare period
    if compare:
        prev_start_date = start_date - timedelta(days=(end_date - start_date).days + 1)
        prev_end_date = start_date - timedelta(days=1)
        prev_start_dt = timezone.make_aware(datetime.combine(prev_start_date, time.min))
        prev_end_dt = timezone.make_aware(datetime.combine(prev_end_date, time.max))
        
        prev_qs = qs.filter(**{f"{dt_field or 'created_at'}__gte": prev_start_dt, f"{dt_field or 'created_at'}__lte": prev_end_dt})
        prev_paid_qs = prev_qs.filter(status=Order.Status.PAID)
        prev_subtotal = prev_paid_qs.aggregate(total=Sum("subtotal_cents")).get("total") or 0
        prev_discount = prev_paid_qs.aggregate(total=Sum("discount_cents")).get("total") or 0
        prev_net_merch = int(prev_subtotal - prev_discount)
        prev_orders = prev_paid_qs.count()
        
        payload["compare"] = {
            "net_merch_sales_cents": prev_net_merch,
            "orders_paid": prev_orders,
        }
    
    return JsonResponse(payload)


# =====================================================
# PRODUCTS ENDPOINTS
# =====================================================

@require_GET
@require_staff_api
def products_list(request):
    """List products with filtering, pagination, sorting."""
    
    from store.models import Product
    
    qs = Product.objects.all()
    
    # Search
    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q))
    
    # Active filter
    is_active = request.GET.get("is_active")
    if is_active == "true":
        qs = qs.filter(is_active=True)
    elif is_active == "false":
        qs = qs.filter(is_active=False)
    
    # Sorting
    ordering = request.GET.get("ordering", "-created_at")
    allowed_orders = ["name", "-name", "price_cents", "-price_cents", "created_at", "-created_at"]
    if ordering in allowed_orders:
        qs = qs.order_by(ordering)
    else:
        qs = qs.order_by("-created_at")
    
    # Get performance metrics for date range
    start_dt, end_dt = _parse_date_range(request, default_days=30)
    Order = _order_model()
    OrderItem = Order.items.rel.model
    
    # Annotate products with aggregated values to avoid N+1
    # OrderItem.product has related_name="order_items"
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
    
    # Paginate after annotation
    page_data = _paginate_queryset(qs, request, page_size=50)
    
    results = []
    for product in page_data["results"]:
        results.append({
            "id": product.id,
            "name": product.name,
            "slug": product.slug,
            "price_cents": product.price_cents,
            "weight_grams": product.weight_grams,
            "is_active": product.is_active,
            "image_url": product.image.url if product.image else "",
            "created_at": product.created_at.isoformat(),
            "units_sold": int(product.units_sold),
            "revenue_cents": int(product.revenue_cents),
        })
    
    return JsonResponse({
        **page_data,
        "results": results,
    })


@require_GET
@require_staff_api
def product_detail(request, product_id: int):
    """Get single product detail."""
    
    from store.models import Product
    
    try:
        product = Product.objects.prefetch_related("gallery_images").get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found"}, status=404)
    
    gallery_images = [
        {"id": img.id, "image_url": img.image.url, "alt_text": img.alt_text, "sort_order": img.sort_order}
        for img in product.gallery_images.all()
    ]
    
    return JsonResponse({
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": product.description,
        "price_cents": product.price_cents,
        "weight_grams": product.weight_grams,
        "is_active": product.is_active,
        "image_url": product.image.url if product.image else "",
        "created_at": product.created_at.isoformat(),
        "gallery_images": gallery_images,
    })


@require_http_methods(["PATCH"])
@require_staff_api
def product_update(request, product_id: int):
    """
    Update product fields: price_cents, weight_grams, description, is_active.
    
    Body: {
        "price_cents": 1999,  # optional
        "weight_grams": 500,  # optional
        "description": "...",  # optional
        "is_active": true,    # optional
    }
    """
    from store.models import Product
    
    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({"detail": "not found", "code": "not_found"}, status=404)
    
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"detail": "invalid JSON", "code": "invalid_json"}, status=400)
    
    # Update allowed fields
    updated_fields = []
    
    if "price_cents" in data:
        try:
            price_cents = int(data["price_cents"])
            if price_cents < 0:
                return JsonResponse({"detail": "price_cents must be non-negative", "code": "invalid_price"}, status=400)
            product.price_cents = price_cents
            updated_fields.append("price_cents")
        except (ValueError, TypeError):
            return JsonResponse({"detail": "price_cents must be an integer", "code": "invalid_price"}, status=400)
    
    if "weight_grams" in data:
        try:
            weight_grams = int(data["weight_grams"])
            if weight_grams < 0:
                return JsonResponse({"detail": "weight_grams must be non-negative", "code": "invalid_weight"}, status=400)
            product.weight_grams = weight_grams
            updated_fields.append("weight_grams")
        except (ValueError, TypeError):
            return JsonResponse({"detail": "weight_grams must be an integer", "code": "invalid_weight"}, status=400)
    
    if "description" in data:
        product.description = str(data["description"])
        updated_fields.append("description")
    
    if "is_active" in data:
        product.is_active = bool(data["is_active"])
        updated_fields.append("is_active")
    
    if not updated_fields:
        return JsonResponse({"detail": "no fields to update", "code": "no_fields"}, status=400)
    
    # Save with only updated fields
    product.save(update_fields=updated_fields)
    
    # Log the change (audit trail)
    # In future, you might want to create a ProductChange model
    
    return JsonResponse({
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": product.description,
        "price_cents": product.price_cents,
        "weight_grams": product.weight_grams,
        "is_active": product.is_active,
        "updated_fields": updated_fields,
    })


@require_GET
@require_staff_api
def products_summary(request):
    """Products page summary: KPIs, charts, top products."""
    
    from store.models import Product
    
    range_key = request.GET.get("range", "30d").strip()
    now = timezone.now()
    today_local = timezone.localtime(now).date()
    
    if range_key == "7d":
        start_date = today_local - timedelta(days=6)
    elif range_key == "14d":
        start_date = today_local - timedelta(days=13)
    elif range_key == "30d":
        start_date = today_local - timedelta(days=29)
    else:
        start_date = today_local - timedelta(days=29)
    
    end_date = today_local
    start_dt = timezone.make_aware(datetime.combine(start_date, time.min))
    end_dt = timezone.make_aware(datetime.combine(end_date, time.max))
    
    Order = _order_model()
    OrderItem = Order.items.rel.model
    
    # KPIs
    active_products = Product.objects.filter(is_active=True).count()
    out_of_stock = Product.objects.filter(is_active=False).count()
    
    # Products sold (distinct products in paid orders)
    products_sold = (
        OrderItem.objects.filter(
            order__status=Order.Status.PAID,
            order__created_at__gte=start_dt,
            order__created_at__lte=end_dt,
        )
        .values("product_id")
        .distinct()
        .count()
    )
    
    # Units sold and revenue (aggregated, not N+1)
    items_agg = OrderItem.objects.filter(
        order__status=Order.Status.PAID,
        order__created_at__gte=start_dt,
        order__created_at__lte=end_dt,
    ).aggregate(
        units_sold=Sum("quantity"),
        revenue_cents=Sum("line_total_cents"),
    )
    units_sold = int(items_agg["units_sold"] or 0)
    revenue_cents = int(items_agg["revenue_cents"] or 0)
    
    # Top products by revenue
    top_revenue = (
        OrderItem.objects.filter(
            order__status=Order.Status.PAID,
            order__created_at__gte=start_dt,
            order__created_at__lte=end_dt,
        )
        .values("product_id", "product_name")
        .annotate(revenue_cents=Sum("line_total_cents"), units=Sum("quantity"))
        .order_by("-revenue_cents")[:10]
    )
    
    # Top products by units
    top_units = (
        OrderItem.objects.filter(
            order__status=Order.Status.PAID,
            order__created_at__gte=start_dt,
            order__created_at__lte=end_dt,
        )
        .values("product_id", "product_name")
        .annotate(units=Sum("quantity"), revenue_cents=Sum("line_total_cents"))
        .order_by("-units")[:10]
    )
    
    # New products over time
    tz = timezone.get_current_timezone()
    new_products = (
        Product.objects.filter(created_at__gte=start_dt, created_at__lte=end_dt)
        .annotate(day=TruncDate("created_at", tzinfo=tz))
        .values("day")
        .annotate(count=Count("id"))
        .order_by("day")
    )
    
    series_new_products = []
    d = start_date
    by_day = {r["day"]: r["count"] for r in new_products if r.get("day")}
    while d <= end_date:
        series_new_products.append({
            "date": d.isoformat(),
            "count": by_day.get(d, 0),
        })
        d += timedelta(days=1)
    
    return JsonResponse({
        "kpis": {
            "active_products": active_products,
            "out_of_stock": out_of_stock,
            "products_sold": products_sold,
            "units_sold": units_sold,
            "revenue_cents": revenue_cents,
        },
        "top_by_revenue": [
            {
                "product_id": r["product_id"],
                "product_name": r["product_name"],
                "revenue_cents": int(r["revenue_cents"]),
                "units": int(r["units"]),
            }
            for r in top_revenue
        ],
        "top_by_units": [
            {
                "product_id": r["product_id"],
                "product_name": r["product_name"],
                "units": int(r["units"]),
                "revenue_cents": int(r["revenue_cents"]),
            }
            for r in top_units
        ],
        "series_new_products": series_new_products,
    })


# =====================================================
# CUSTOMERS ENDPOINTS
# =====================================================

@require_GET
@require_staff_api
def customers_list(request):
    """List customers (grouped by email) with filtering, pagination."""
    
    Order = _order_model()
    start_dt, end_dt = _parse_date_range(request, default_days=30)
    
    # Base: orders in date range
    qs = Order.objects.filter(
        created_at__gte=start_dt,
        created_at__lte=end_dt,
        status=Order.Status.PAID,
    )
    
    # Search
    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(Q(email__icontains=q) | Q(shipping_name__icontains=q))
    
    # Registered vs Guest
    user_type = request.GET.get("user_type", "").strip().lower()
    if user_type == "guest":
        qs = qs.filter(user__isnull=True)
    elif user_type == "registered":
        qs = qs.filter(user__isnull=False)
    
    # Member filter (for registered users)
    is_member = request.GET.get("is_member", "").strip().lower()
    if is_member == "true":
        qs = qs.filter(user__profile__is_member=True)
    elif is_member == "false":
        qs = qs.filter(user__profile__is_member=False)
    
    # Group by email and aggregate
    customer_data = {}
    for order in qs.select_related("user", "user__profile"):
        email_key = _normalize_email(order.email)
        if email_key not in customer_data:
            customer_data[email_key] = {
                "email": order.email,
                "email_key": email_key,
                "lifetime_orders_count": 0,
                "lifetime_spend_cents": 0,
                "last_order_date": None,
                "user_id": order.user_id,
                "is_member": order.user.profile.is_member if order.user and hasattr(order.user, "profile") else False,
            }
    
    # Get lifetime totals (all paid orders, not just date range)
    # Note: Date range filters which customers appear, but totals shown are lifetime
    all_paid = Order.objects.filter(status=Order.Status.PAID)
    for email_key, data in customer_data.items():
        lifetime_orders = all_paid.filter(email__iexact=data["email"])
        data["lifetime_spend_cents"] = sum(o.total_cents for o in lifetime_orders)
        data["lifetime_orders_count"] = lifetime_orders.count()
        last_order = lifetime_orders.order_by("-created_at").first()
        if last_order:
            data["last_order_date"] = last_order.created_at.isoformat()
        data["aov_cents"] = int(data["lifetime_spend_cents"] / data["lifetime_orders_count"]) if data["lifetime_orders_count"] > 0 else 0
    
    # Convert to list and sort
    customers = list(customer_data.values())
    customers.sort(key=lambda x: x["lifetime_spend_cents"], reverse=True)
    
    # Paginate manually
    page_num = int(request.GET.get("page", 1))
    page_size = 50
    paginator = Paginator(customers, page_size)
    page = paginator.get_page(page_num)
    
    return JsonResponse({
        "results": list(page.object_list),
        "count": paginator.count,
        "page": page_num,
        "page_size": page_size,
        "num_pages": paginator.num_pages,
        "has_next": page.has_next(),
        "has_previous": page.has_previous(),
        "next": page.next_page_number() if page.has_next() else None,
        "previous": page.previous_page_number() if page.has_previous() else None,
    })


@require_GET
@require_staff_api
def customer_detail(request, email_key: str):
    """Get customer detail by normalized email key."""
    
    Order = _order_model()
    
    # URL decode and normalize email key
    from urllib.parse import unquote
    normalized = _normalize_email(unquote(email_key))
    
    # Find orders by normalized email (case-insensitive)
    orders = Order.objects.filter(email__iexact=normalized).order_by("-created_at")
    
    if not orders.exists():
        return JsonResponse({"detail": "not found"}, status=404)
    
    # Get customer info
    first_order = orders.first()
    user = first_order.user
    
    # Order history
    order_history = []
    for order in orders:
        order_history.append({
            "id": order.id,
            "created_at": order.created_at.isoformat(),
            "status": order.status,
            "total_cents": order.total_cents,
            "shipping_name": order.shipping_name,
            "shipping_postcode": order.shipping_postcode,
            "shipping_country": order.shipping_country,
        })
    
    # Unique shipping addresses
    addresses = {}
    for order in orders:
        addr_key = f"{order.shipping_street}|{order.shipping_city}|{order.shipping_postcode}"
        if addr_key not in addresses:
            addresses[addr_key] = {
                "name": order.shipping_name,
                "street": order.shipping_street,
                "city": order.shipping_city,
                "postcode": order.shipping_postcode,
                "country": order.shipping_country,
            }
    
    paid_orders = orders.filter(status=Order.Status.PAID)
    
    return JsonResponse({
        "email": first_order.email,
        "phone": first_order.phone or (user.profile.phone if user and hasattr(user, "profile") else ""),
        "user_id": user.id if user else None,
        "is_member": user.profile.is_member if user and hasattr(user, "profile") else False,
        "lifetime_orders_count": paid_orders.count(),
        "lifetime_spend_cents": sum(o.total_cents for o in paid_orders),
        "aov_cents": int(sum(o.total_cents for o in paid_orders) / paid_orders.count()) if paid_orders.count() > 0 else 0,
        "first_order_date": orders.last().created_at.isoformat() if orders.exists() else None,
        "last_order_date": orders.first().created_at.isoformat() if orders.exists() else None,
        "order_history": order_history,
        "shipping_addresses": list(addresses.values()),
    })


@require_GET
@require_staff_api
def customers_summary(request):
    """Customers page summary: KPIs."""
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({"detail": "forbidden"}, status=403)
    
    Order = _order_model()
    start_dt, end_dt = _parse_date_range(request, default_days=30)
    
    # Orders in range
    range_orders = Order.objects.filter(
        created_at__gte=start_dt,
        created_at__lte=end_dt,
        status=Order.Status.PAID,
    )
    
    # Unique customers in range
    unique_emails = set(_normalize_email(o.email) for o in range_orders)
    
    # New customers (first order in range)
    all_orders = Order.objects.filter(status=Order.Status.PAID).order_by("created_at")
    first_orders_by_email = {}
    for order in all_orders:
        email_key = _normalize_email(order.email)
        if email_key not in first_orders_by_email:
            first_orders_by_email[email_key] = order.created_at
    
    new_customers = sum(
        1 for email_key in unique_emails
        if start_dt <= first_orders_by_email.get(email_key, timezone.now()) <= end_dt
    )
    
    # Returning customers
    returning_customers = len(unique_emails) - new_customers
    
    # Repeat purchase rate (customers with ≥2 paid orders total)
    all_paid = Order.objects.filter(status=Order.Status.PAID)
    customer_order_counts = {}
    for order in all_paid:
        email_key = _normalize_email(order.email)
        customer_order_counts[email_key] = customer_order_counts.get(email_key, 0) + 1
    
    repeat_customers = sum(1 for count in customer_order_counts.values() if count >= 2)
    total_customers_all_time = len(customer_order_counts)
    repeat_rate = (repeat_customers / total_customers_all_time) if total_customers_all_time > 0 else 0.0
    
    # Avg orders per customer (in range)
    avg_orders = (range_orders.count() / len(unique_emails)) if unique_emails else 0.0
    
    return JsonResponse({
        "kpis": {
            "unique_customers": len(unique_emails),
            "new_customers": new_customers,
            "returning_customers": returning_customers,
            "repeat_purchase_rate": round(repeat_rate, 4),
            "avg_orders_per_customer": round(avg_orders, 2),
        },
    })


# =====================================================
# DISCOUNTS ENDPOINTS
# =====================================================

@require_GET
@require_staff_api
def discounts_summary(request):
    """Discounts page summary: discount impact analytics."""
    
    Order = _order_model()
    range_key = request.GET.get("range", "30d").strip()
    
    now = timezone.now()
    today_local = timezone.localtime(now).date()
    
    if range_key == "7d":
        start_date = today_local - timedelta(days=6)
    elif range_key == "14d":
        start_date = today_local - timedelta(days=13)
    elif range_key == "30d":
        start_date = today_local - timedelta(days=29)
    else:
        start_date = today_local - timedelta(days=29)
    
    end_date = today_local
    start_dt = timezone.make_aware(datetime.combine(start_date, time.min))
    end_dt = timezone.make_aware(datetime.combine(end_date, time.max))
    
    paid_orders = Order.objects.filter(
        status=Order.Status.PAID,
        created_at__gte=start_dt,
        created_at__lte=end_dt,
    )
    
    # KPIs
    discounted_orders = paid_orders.filter(discount_cents__gt=0)
    discounted_count = discounted_orders.count()
    discounted_revenue = sum(o.total_cents for o in discounted_orders)
    total_discount = sum(o.discount_cents for o in paid_orders)
    avg_discount_per_discounted = int(total_discount / discounted_count) if discounted_count > 0 else 0
    
    # AOV comparison
    non_discounted = paid_orders.filter(discount_cents=0)
    aov_discounted = int(discounted_revenue / discounted_count) if discounted_count > 0 else 0
    aov_non_discounted = int(sum(o.total_cents for o in non_discounted) / non_discounted.count()) if non_discounted.count() > 0 else 0
    
    # Daily series
    tz = timezone.get_current_timezone()
    daily_rows = (
        paid_orders.annotate(day=TruncDate("created_at", tzinfo=tz))
        .values("day")
        .annotate(
            discount_cents=Sum("discount_cents"),
            discounted_count=Count("id", filter=Q(discount_cents__gt=0)),
            total_count=Count("id"),
        )
        .order_by("day")
    )
    
    series_daily = []
    d = start_date
    by_day = {r["day"]: r for r in daily_rows if r.get("day")}
    while d <= end_date:
        v = by_day.get(d, {"discount_cents": 0, "discounted_count": 0, "total_count": 0})
        series_daily.append({
            "date": d.isoformat(),
            "discount_cents": int(v.get("discount_cents", 0) or 0),
            "discounted_orders": int(v.get("discounted_count", 0) or 0),
            "total_orders": int(v.get("total_count", 0) or 0),
            "discounted_share": round((v.get("discounted_count", 0) / v.get("total_count", 1)) * 100, 2) if v.get("total_count", 0) > 0 else 0.0,
        })
        d += timedelta(days=1)
    
    return JsonResponse({
        "kpis": {
            "discounted_orders_count": discounted_count,
            "discounted_revenue_cents": discounted_revenue,
            "total_discount_cents": total_discount,
            "avg_discount_per_discounted_cents": avg_discount_per_discounted,
            "aov_discounted_cents": aov_discounted,
            "aov_non_discounted_cents": aov_non_discounted,
        },
        "series_daily": series_daily,
    })


# =====================================================
# BULK ACTIONS & EXPORT
# =====================================================

@require_POST
@require_staff_api
def orders_bulk_status(request):
    """
    Bulk update order statuses.
    
    Body: {
        "order_ids": [1, 2, 3],
        "status": "paid" | "pending" | "failed"
    }
    
    Returns: {
        "updated": 3,
        "failed": 0,
        "errors": []
    }
    """
    try:
        data = json.loads(request.body)
        order_ids = data.get("order_ids", [])
        status = data.get("status", "").strip().upper()
    except (json.JSONDecodeError, KeyError, ValueError):
        return JsonResponse({"detail": "invalid request body", "code": "invalid_body"}, status=400)
    
    if not isinstance(order_ids, list) or not order_ids:
        return JsonResponse({"detail": "order_ids must be a non-empty list", "code": "invalid_order_ids"}, status=400)
    
    if status not in ["PAID", "PENDING", "FAILED"]:
        return JsonResponse({"detail": "status must be one of: paid, pending, failed", "code": "invalid_status"}, status=400)
    
    Order = _order_model()
    
    # Validate status transitions (FAILED -> PAID needs review, but allow for now)
    # In future, you might want to restrict: FAILED -> PAID requires manual review
    
    updated = 0
    failed = 0
    errors = []
    
    with transaction.atomic():
        # Get orders that exist and are in the provided IDs
        orders = Order.objects.filter(id__in=order_ids)
        existing_ids = set(orders.values_list("id", flat=True))
        
        # Track missing IDs
        missing_ids = set(order_ids) - existing_ids
        for missing_id in missing_ids:
            errors.append({"order_id": missing_id, "reason": "order not found"})
            failed += 1
        
        # Update existing orders
        for order in orders:
            try:
                old_status = order.status
                order.status = status
                order.save(update_fields=["status"])
                updated += 1
                
                # Log the change (audit trail)
                # In future, you might want to create an OrderStatusChange model
                # For now, we'll rely on updated_at timestamp
                
            except Exception as e:
                errors.append({"order_id": order.id, "reason": str(e)})
                failed += 1
    
    return JsonResponse({
        "updated": updated,
        "failed": failed,
        "errors": errors,
    })


@require_GET
@require_staff_api
def orders_export_csv(request):
    """
    Export orders as CSV with exact same filters as orders_list.
    
    Reuses orders_list filter logic to ensure consistency.
    """
    Order = _order_model()
    qs = Order.objects.all()
    
    # Date range filter (same as orders_list)
    start_dt, end_dt = _parse_date_range(request, default_days=30)
    dt_field = _detect_order_datetime_field(Order)
    if dt_field:
        qs = qs.filter(**{f"{dt_field}__gte": start_dt, f"{dt_field}__lte": end_dt})
    
    # Status filter (same as orders_list)
    status = request.GET.get("status", "").strip().upper()
    if status in ["PENDING", "PAID", "FAILED"]:
        qs = qs.filter(status=status)
    
    # Search (same as orders_list)
    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(
            Q(id__icontains=q)
            | Q(email__icontains=q)
            | Q(shipping_name__icontains=q)
            | Q(shipping_postcode__icontains=q)
        )
    
    # Amount range (same as orders_list)
    min_total = request.GET.get("min_total")
    max_total = request.GET.get("max_total")
    if min_total:
        try:
            qs = qs.filter(total_cents__gte=int(float(min_total) * 100))
        except (ValueError, TypeError):
            pass
    if max_total:
        try:
            qs = qs.filter(total_cents__lte=int(float(max_total) * 100))
        except (ValueError, TypeError):
            pass
    
    # Country filter (same as orders_list)
    country = request.GET.get("country", "").strip().upper()
    if country:
        qs = qs.filter(shipping_country=country)
    
    # Guest vs Registered (same as orders_list)
    user_type = request.GET.get("user_type", "").strip().lower()
    if user_type == "guest":
        qs = qs.filter(user__isnull=True)
    elif user_type == "registered":
        qs = qs.filter(user__isnull=False)
    
    # Sorting (same as orders_list)
    ordering = request.GET.get("ordering", "-created_at")
    allowed_orders = ["created_at", "-created_at", "total_cents", "-total_cents", "status", "-status"]
    if ordering in allowed_orders:
        qs = qs.order_by(ordering)
    else:
        qs = qs.order_by("-created_at")
    
    # Annotate items_count (same as orders_list)
    qs = qs.annotate(
        items_count=Coalesce(Sum("items__quantity"), Value(0), output_field=models.IntegerField())
    )
    
    # Generate CSV
    def generate_csv():
        yield "Order ID,Created At,Status,Email,Shipping Name,Shipping Postcode,Shipping Country,Items Count,Subtotal (€),Discount (€),Shipping (€),Total (€),Stripe Payment Intent ID,User ID\n"
        
        for order in qs.iterator(chunk_size=100):
            yield (
                f"{order.id},"
                f"{order.created_at.isoformat()},"
                f"{order.status},"
                f'"{order.email}",'
                f'"{order.shipping_name}",'
                f'"{order.shipping_postcode}",'
                f"{order.shipping_country},"
                f"{int(order.items_count)},"
                f"{order.subtotal_cents / 100:.2f},"
                f"{order.discount_cents / 100:.2f},"
                f"{order.shipping_cents / 100:.2f},"
                f"{order.total_cents / 100:.2f},"
                f'"{order.stripe_payment_intent_id}",'
                f"{order.user_id or ''}\n"
            )
    
    response = StreamingHttpResponse(generate_csv(), content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="orders_export.csv"'
    return response
