from django.conf import settings

from .categories import CATEGORIES


def categories(request):
    return {"nav_categories": CATEGORIES}


def docs_url(request):
    """Expose docs/wiki URL for templates (e.g. footer link)."""
    return {"docs_url": getattr(settings, "DOCS_URL", "http://localhost:3001")}
