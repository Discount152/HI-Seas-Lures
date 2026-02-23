"""
P3 optional: Time/mileage (deductions) and bank transaction import.
"""
from __future__ import annotations

import csv
import io
import json
from datetime import datetime
from decimal import Decimal

from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .permissions import require_bo_perm


def _parse_json(request):
    if not request.body:
        return {}
    try:
        return json.loads(request.body)
    except Exception:
        return {}


# ---- Time entries ----

@require_GET
@require_bo_perm("bo.view_deductions")
def time_entries_list(request):
    """List time entries with optional date_from, date_to."""
    from .models import TimeEntry
    qs = TimeEntry.objects.select_related("user").order_by("-date", "-created_at")
    date_from = request.GET.get("date_from")
    date_to = request.GET.get("date_to")
    if date_from:
        try:
            qs = qs.filter(date__gte=datetime.strptime(date_from, "%Y-%m-%d").date())
        except ValueError:
            pass
    if date_to:
        try:
            qs = qs.filter(date__lte=datetime.strptime(date_to, "%Y-%m-%d").date())
        except ValueError:
            pass
    qs = qs[:500]
    results = [
        {
            "id": e.id,
            "user_id": e.user_id,
            "date": e.date.isoformat(),
            "hours": str(e.hours),
            "description": e.description or "",
            "category": e.category,
            "created_at": e.created_at.isoformat(),
        }
        for e in qs
    ]
    return JsonResponse({"results": results, "count": len(results)})


@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
@require_bo_perm("bo.view_deductions")
def time_entry_detail(request, entry_id: int):
    """Retrieve, update, or delete a time entry. Manage requires bo.manage_deductions."""
    from .models import TimeEntry
    try:
        entry = TimeEntry.objects.get(id=entry_id)
    except TimeEntry.DoesNotExist:
        return JsonResponse({"detail": "not found"}, status=404)

    if request.method == "GET":
        return JsonResponse({
            "id": entry.id,
            "user_id": entry.user_id,
            "date": entry.date.isoformat(),
            "hours": str(entry.hours),
            "description": entry.description or "",
            "category": entry.category,
            "created_at": entry.created_at.isoformat(),
            "updated_at": entry.updated_at.isoformat(),
        })

    if request.method in ("PUT", "PATCH"):
        if not request.user.has_perm("bo.manage_deductions"):
            return JsonResponse({"detail": "Forbidden"}, status=403)
        data = _parse_json(request)
        if "date" in data:
            try:
                entry.date = datetime.strptime(data["date"], "%Y-%m-%d").date()
            except (ValueError, TypeError):
                pass
        if "hours" in data:
            try:
                entry.hours = Decimal(str(data["hours"]))
            except (ValueError, TypeError):
                pass
        if "description" in data:
            entry.description = str(data["description"])[:255]
        if "category" in data and data["category"] in dict(TimeEntry.CATEGORY_CHOICES):
            entry.category = data["category"]
        entry.save()
        return JsonResponse({
            "id": entry.id,
            "user_id": entry.user_id,
            "date": entry.date.isoformat(),
            "hours": str(entry.hours),
            "description": entry.description or "",
            "category": entry.category,
            "created_at": entry.created_at.isoformat(),
            "updated_at": entry.updated_at.isoformat(),
        })
    if request.method == "DELETE":
        if not request.user.has_perm("bo.manage_deductions"):
            return JsonResponse({"detail": "Forbidden"}, status=403)
        entry.delete()
        return JsonResponse({"detail": "deleted"}, status=204)
    return JsonResponse({"detail": "method not allowed"}, status=405)


@require_POST
@require_bo_perm("bo.manage_deductions")
def time_entry_create(request):
    """Create a time entry. Body: date, hours, description?, category?."""
    from .models import TimeEntry
    data = _parse_json(request)
    date_str = data.get("date")
    hours_val = data.get("hours")
    if not date_str or hours_val is None:
        return JsonResponse({"detail": "date and hours required"}, status=400)
    try:
        entry_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return JsonResponse({"detail": "invalid date format (use YYYY-MM-DD)"}, status=400)
    try:
        hours = Decimal(str(hours_val))
    except (ValueError, TypeError):
        return JsonResponse({"detail": "invalid hours"}, status=400)
    category = data.get("category", TimeEntry.CATEGORY_OTHER)
    if category not in dict(TimeEntry.CATEGORY_CHOICES):
        category = TimeEntry.CATEGORY_OTHER
    entry = TimeEntry.objects.create(
        user=request.user,
        date=entry_date,
        hours=hours,
        description=(data.get("description") or "")[:255],
        category=category,
    )
    return JsonResponse({
        "id": entry.id,
        "user_id": entry.user_id,
        "date": entry.date.isoformat(),
        "hours": str(entry.hours),
        "description": entry.description or "",
        "category": entry.category,
        "created_at": entry.created_at.isoformat(),
        "updated_at": entry.updated_at.isoformat(),
    }, status=201)


@require_GET
@require_bo_perm("bo.view_deductions")
def time_entries_export_csv(request):
    """Export time entries as CSV (date_from, date_to query params)."""
    from .models import TimeEntry
    qs = TimeEntry.objects.select_related("user").order_by("date", "created_at")
    date_from = request.GET.get("date_from")
    date_to = request.GET.get("date_to")
    if date_from:
        try:
            qs = qs.filter(date__gte=datetime.strptime(date_from, "%Y-%m-%d").date())
        except ValueError:
            pass
    if date_to:
        try:
            qs = qs.filter(date__lte=datetime.strptime(date_to, "%Y-%m-%d").date())
        except ValueError:
            pass
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Date", "Hours", "Category", "Description", "User"])
    for e in qs:
        w.writerow([e.date.isoformat(), e.hours, e.get_category_display(), e.description or "", e.user.email if e.user_id else ""])
    response = HttpResponse(buf.getvalue(), content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = 'attachment; filename="time-entries.csv"'
    return response


# ---- Mileage entries ----

@require_GET
@require_bo_perm("bo.view_deductions")
def mileage_entries_list(request):
    """List mileage entries with optional date_from, date_to."""
    from .models import MileageEntry
    qs = MileageEntry.objects.select_related("user").order_by("-date", "-created_at")
    date_from = request.GET.get("date_from")
    date_to = request.GET.get("date_to")
    if date_from:
        try:
            qs = qs.filter(date__gte=datetime.strptime(date_from, "%Y-%m-%d").date())
        except ValueError:
            pass
    if date_to:
        try:
            qs = qs.filter(date__lte=datetime.strptime(date_to, "%Y-%m-%d").date())
        except ValueError:
            pass
    qs = qs[:500]
    results = [
        {
            "id": e.id,
            "user_id": e.user_id,
            "date": e.date.isoformat(),
            "km": str(e.km),
            "description": e.description or "",
            "purpose": e.purpose,
            "created_at": e.created_at.isoformat(),
        }
        for e in qs
    ]
    return JsonResponse({"results": results, "count": len(results)})


@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
@require_bo_perm("bo.view_deductions")
def mileage_entry_detail(request, entry_id: int):
    """Retrieve, update, or delete a mileage entry."""
    from .models import MileageEntry
    try:
        entry = MileageEntry.objects.get(id=entry_id)
    except MileageEntry.DoesNotExist:
        return JsonResponse({"detail": "not found"}, status=404)

    if request.method == "GET":
        return JsonResponse({
            "id": entry.id,
            "user_id": entry.user_id,
            "date": entry.date.isoformat(),
            "km": str(entry.km),
            "description": entry.description or "",
            "purpose": entry.purpose,
            "created_at": entry.created_at.isoformat(),
            "updated_at": entry.updated_at.isoformat(),
        })

    if request.method in ("PUT", "PATCH"):
        if not request.user.has_perm("bo.manage_deductions"):
            return JsonResponse({"detail": "Forbidden"}, status=403)
        data = _parse_json(request)
        if "date" in data:
            try:
                entry.date = datetime.strptime(data["date"], "%Y-%m-%d").date()
            except (ValueError, TypeError):
                pass
        if "km" in data:
            try:
                entry.km = Decimal(str(data["km"]))
            except (ValueError, TypeError):
                pass
        if "description" in data:
            entry.description = str(data["description"])[:255]
        if "purpose" in data and data["purpose"] in dict(MileageEntry.PURPOSE_CHOICES):
            entry.purpose = data["purpose"]
        entry.save()
        return JsonResponse({
            "id": entry.id,
            "user_id": entry.user_id,
            "date": entry.date.isoformat(),
            "km": str(entry.km),
            "description": entry.description or "",
            "purpose": entry.purpose,
            "created_at": entry.created_at.isoformat(),
            "updated_at": entry.updated_at.isoformat(),
        })
    if request.method == "DELETE":
        if not request.user.has_perm("bo.manage_deductions"):
            return JsonResponse({"detail": "Forbidden"}, status=403)
        entry.delete()
        return JsonResponse({"detail": "deleted"}, status=204)
    return JsonResponse({"detail": "method not allowed"}, status=405)


@require_POST
@require_bo_perm("bo.manage_deductions")
def mileage_entry_create(request):
    """Create a mileage entry. Body: date, km, description?, purpose?."""
    from .models import MileageEntry
    data = _parse_json(request)
    date_str = data.get("date")
    km_val = data.get("km")
    if not date_str or km_val is None:
        return JsonResponse({"detail": "date and km required"}, status=400)
    try:
        entry_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return JsonResponse({"detail": "invalid date format (use YYYY-MM-DD)"}, status=400)
    try:
        km = Decimal(str(km_val))
    except (ValueError, TypeError):
        return JsonResponse({"detail": "invalid km"}, status=400)
    purpose = data.get("purpose", MileageEntry.PURPOSE_BUSINESS)
    if purpose not in dict(MileageEntry.PURPOSE_CHOICES):
        purpose = MileageEntry.PURPOSE_BUSINESS
    entry = MileageEntry.objects.create(
        user=request.user,
        date=entry_date,
        km=km,
        description=(data.get("description") or "")[:255],
        purpose=purpose,
    )
    return JsonResponse({
        "id": entry.id,
        "user_id": entry.user_id,
        "date": entry.date.isoformat(),
        "km": str(entry.km),
        "description": entry.description or "",
        "purpose": entry.purpose,
        "created_at": entry.created_at.isoformat(),
        "updated_at": entry.updated_at.isoformat(),
    }, status=201)


@require_GET
@require_bo_perm("bo.view_deductions")
def mileage_entries_export_csv(request):
    """Export mileage entries as CSV."""
    from .models import MileageEntry
    qs = MileageEntry.objects.select_related("user").order_by("date", "created_at")
    date_from = request.GET.get("date_from")
    date_to = request.GET.get("date_to")
    if date_from:
        try:
            qs = qs.filter(date__gte=datetime.strptime(date_from, "%Y-%m-%d").date())
        except ValueError:
            pass
    if date_to:
        try:
            qs = qs.filter(date__lte=datetime.strptime(date_to, "%Y-%m-%d").date())
        except ValueError:
            pass
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Date", "Km", "Purpose", "Description", "User"])
    for e in qs:
        w.writerow([e.date.isoformat(), e.km, e.get_purpose_display(), e.description or "", e.user.email if e.user_id else ""])
    response = HttpResponse(buf.getvalue(), content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = 'attachment; filename="mileage-entries.csv"'
    return response


# ---- Bank transactions ----

@require_GET
@require_bo_perm("bo.view_bank_transactions")
def bank_transactions_list(request):
    """List imported bank transactions. Filters: date_from, date_to, has_order, has_purchase."""
    from .models import BankTransaction
    qs = BankTransaction.objects.order_by("-date", "-imported_at")
    date_from = request.GET.get("date_from")
    date_to = request.GET.get("date_to")
    if date_from:
        try:
            qs = qs.filter(date__gte=datetime.strptime(date_from, "%Y-%m-%d").date())
        except ValueError:
            pass
    if date_to:
        try:
            qs = qs.filter(date__lte=datetime.strptime(date_to, "%Y-%m-%d").date())
        except ValueError:
            pass
    if request.GET.get("has_order") == "true":
        qs = qs.filter(order_id__isnull=False)
    elif request.GET.get("has_order") == "false":
        qs = qs.filter(order_id__isnull=True)
    if request.GET.get("has_purchase") == "true":
        qs = qs.filter(purchase_id__isnull=False)
    elif request.GET.get("has_purchase") == "false":
        qs = qs.filter(purchase_id__isnull=True)
    qs = qs[:500]
    results = []
    for t in qs:
        results.append({
            "id": t.id,
            "date": t.date.isoformat(),
            "amount_cents": t.amount_cents,
            "currency": t.currency,
            "counterparty_name": t.counterparty_name or "",
            "counterparty_iban": t.counterparty_iban or "",
            "reference": t.reference or "",
            "imported_at": t.imported_at.isoformat(),
            "source_file": t.source_file or "",
            "order_id": t.order_id,
            "purchase_id": t.purchase_id,
        })
    return JsonResponse({"results": results, "count": len(results)})


@require_POST
@require_bo_perm("bo.manage_bank_transactions")
def bank_transactions_import_csv(request):
    """
    Import bank transactions from CSV.
    CSV columns (by header): date (YYYY-MM-DD), amount (decimal e.g. 10.50; negative = debit), currency (optional, default EUR),
    counterparty_name, reference (optional).
    Optional: counterparty_iban.
    """
    from .models import BankTransaction
    file_obj = request.FILES.get("file")
    if not file_obj:
        return JsonResponse({"detail": "No file provided"}, status=400)
    try:
        content = file_obj.read().decode("utf-8-sig")
    except Exception:
        return JsonResponse({"detail": "File must be UTF-8 text"}, status=400)
    source_name = (file_obj.name or "upload.csv")[:255]
    reader = csv.DictReader(io.StringIO(content))
    created = 0
    errors = []
    for i, row in enumerate(reader):
        if i >= 1000:
            errors.append(f"Stopped after 1000 rows")
            break
        date_str = (row.get("date") or row.get("Date") or "").strip()
        amount_str = (row.get("amount") or row.get("Amount") or "").strip()
        if not date_str or not amount_str:
            continue
        try:
            trans_date = datetime.strptime(date_str[:10], "%Y-%m-%d").date()
        except (ValueError, TypeError):
            try:
                trans_date = datetime.strptime(date_str[:10], "%d-%m-%Y").date()
            except (ValueError, TypeError):
                errors.append(f"Row {i + 2}: invalid date {date_str[:20]}")
                continue
        try:
            amount_float = float(amount_str.replace(",", "."))
            amount_cents = int(round(amount_float * 100))
        except (ValueError, TypeError):
            errors.append(f"Row {i + 2}: invalid amount {amount_str[:20]}")
            continue
        currency = (row.get("currency") or row.get("Currency") or "EUR").strip()[:3] or "EUR"
        counterparty = (row.get("counterparty_name") or row.get("counterparty") or row.get("Counterparty") or row.get("name") or "").strip()[:200]
        reference = (row.get("reference") or row.get("Reference") or row.get("description") or "").strip()[:500]
        counterparty_iban = (row.get("counterparty_iban") or row.get("iban") or "").strip()[:34]
        BankTransaction.objects.create(
            date=trans_date,
            amount_cents=amount_cents,
            currency=currency,
            counterparty_name=counterparty,
            counterparty_iban=counterparty_iban,
            reference=reference,
            source_file=source_name,
        )
        created += 1
    return JsonResponse({"created": created, "errors": errors[:50]})


@require_http_methods(["GET", "PATCH"])
@require_bo_perm("bo.view_bank_transactions")
def bank_transaction_detail(request, transaction_id: int):
    """Get one transaction or link it to order/purchase (PATCH, manage_bank_transactions)."""
    from .models import BankTransaction
    try:
        t = BankTransaction.objects.get(id=transaction_id)
    except BankTransaction.DoesNotExist:
        return JsonResponse({"detail": "not found"}, status=404)

    if request.method == "GET":
        return JsonResponse({
            "id": t.id,
            "date": t.date.isoformat(),
            "amount_cents": t.amount_cents,
            "currency": t.currency,
            "counterparty_name": t.counterparty_name or "",
            "counterparty_iban": t.counterparty_iban or "",
            "reference": t.reference or "",
            "imported_at": t.imported_at.isoformat(),
            "source_file": t.source_file or "",
            "order_id": t.order_id,
            "purchase_id": t.purchase_id,
        })

    if request.method == "PATCH":
        if not request.user.has_perm("bo.manage_bank_transactions"):
            return JsonResponse({"detail": "Forbidden"}, status=403)
        data = _parse_json(request)
        if "order_id" in data:
            t.order_id = data["order_id"] if data["order_id"] else None
        if "purchase_id" in data:
            t.purchase_id = data["purchase_id"] if data["purchase_id"] else None
        t.save()
        return JsonResponse({
            "id": t.id,
            "date": t.date.isoformat(),
            "amount_cents": t.amount_cents,
            "currency": t.currency,
            "counterparty_name": t.counterparty_name or "",
            "reference": t.reference or "",
            "order_id": t.order_id,
            "purchase_id": t.purchase_id,
        })
    return JsonResponse({"detail": "method not allowed"}, status=405)
