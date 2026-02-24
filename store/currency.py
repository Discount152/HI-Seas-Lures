"""
Multi-currency: convert EUR cents to other currencies and format.
Base currency is EUR; all stored amounts are in EUR cents.
"""
from decimal import Decimal
from typing import Optional

from django.conf import settings


def get_rate(to_currency: str) -> Optional[Decimal]:
    """Return exchange rate 1 EUR -> to_currency, or None if EUR or unknown."""
    to_currency = (to_currency or "").strip().upper()[:3]
    if to_currency == "EUR" or not to_currency:
        return Decimal("1")
    from .models import CurrencyExchangeRate
    row = CurrencyExchangeRate.objects.filter(to_currency=to_currency).first()
    return Decimal(str(row.rate)) if row else None


def convert_cents_eur_to(cents_eur: int, to_currency: str) -> Optional[int]:
    """Convert amount in EUR cents to target currency's smallest unit (cents). Round to int."""
    rate = get_rate(to_currency)
    if rate is None:
        return None
    return int(Decimal(cents_eur) * rate)


def format_price(cents_eur: int, currency: str) -> str:
    """Format amount (in EUR cents) in requested currency for display."""
    currency = (currency or "EUR").strip().upper()[:3]
    if currency == "EUR":
        return f"€{cents_eur / 100:.2f}"
    amount_cents = convert_cents_eur_to(cents_eur, currency)
    if amount_cents is None:
        return f"€{cents_eur / 100:.2f}"
    symbols = {"USD": "$", "GBP": "£"}
    sym = symbols.get(currency, currency + " ")
    return f"{sym}{amount_cents / 100:.2f}"


def get_request_currency(request) -> str:
    """Resolve display currency: query param, then profile preferred_currency, then default."""
    from django.conf import settings as django_settings
    if not getattr(django_settings, "FEATURE_MULTI_CURRENCY", False):
        return getattr(django_settings, "DEFAULT_CURRENCY", "EUR")
    currency = (request.GET.get("currency") or "").strip().upper()[:3]
    if currency:
        supported = getattr(django_settings, "SUPPORTED_CURRENCIES", ["EUR"])
        if currency in supported:
            return currency
    if getattr(request, "user", None) and getattr(request.user, "is_authenticated", False):
        from .models import Profile
        profile = Profile.objects.filter(user=request.user).first()
        if profile and profile.preferred_currency:
            return profile.preferred_currency.upper()[:3]
    return getattr(django_settings, "DEFAULT_CURRENCY", "EUR")
