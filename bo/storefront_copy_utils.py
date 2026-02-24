"""
Shared logic for storefront copy: merge defaults + DB overrides.
Used by BO API (read/write) and store public API (read-only).
"""


def get_merged_storefront_copy(area=None, locale="en"):
    """Return dict of key -> value (defaults + DB overrides). Optionally filter by area prefix. Locale for i18n (Phase 3)."""
    from .models import StorefrontCopy
    from .storefront_copy_defaults import get_all_defaults

    merged = dict(get_all_defaults(locale=locale))
    qs = StorefrontCopy.objects.all()
    if area:
        qs = qs.filter(key__startswith=f"{area}.")
    for row in qs:
        merged[row.key] = row.value
    return merged
