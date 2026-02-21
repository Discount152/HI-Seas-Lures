"""Context processors for config project."""
from django.conf import settings


def backoffice_url(request):
    """Expose back office base URL for staff auth templates (e.g. "Back to back office" link)."""
    return {"backoffice_base_url": getattr(settings, "BACKOFFICE_BASE_URL", "http://localhost:3000")}
