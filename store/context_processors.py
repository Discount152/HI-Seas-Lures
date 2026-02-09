from django.conf import settings

from .categories import CATEGORIES
from .shapes import SHAPES
from . import shipping


def categories(request):
    return {"nav_categories": CATEGORIES}


def docs_url(request):
    """Expose docs/wiki URL for templates (e.g. footer link). Empty string if not configured."""
    return {"docs_url": getattr(settings, "DOCS_URL", "")}


def store_ux(request):
    """Shapes, limited drop flag, and formatted free-shipping threshold for storefront UX."""
    show_limited_drop = getattr(settings, "LIMITED_DROP_ENABLED", False)
    threshold_cents = shipping.FREE_SHIPPING_THRESHOLD_CENTS
    free_shipping_threshold_formatted = (
        shipping.format_cents_as_euro(threshold_cents) if threshold_cents else None
    )
    return {
        "shapes": SHAPES,
        "show_limited_drop": show_limited_drop,
        "free_shipping_threshold_formatted": free_shipping_threshold_formatted,
    }
