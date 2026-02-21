"""
Custom allauth account adapter to allow login/logout redirects to backoffice and storefront (Next.js) origins.
"""
from urllib.parse import urlparse

from allauth.account.adapter import DefaultAccountAdapter
from django.conf import settings


class CustomAccountAdapter(DefaultAccountAdapter):
    """
    Allow redirect URLs whose origin is in REDIRECT_ALLOWED_ORIGINS (backoffice + storefront).
    Default login redirect → back office dashboard; default logout redirect → storefront.
    """

    def is_safe_url(self, url: str) -> bool:
        if not url:
            return False
        allowed_origins = getattr(
            settings,
            "REDIRECT_ALLOWED_ORIGINS",
            ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001"],
        )
        try:
            parsed = urlparse(url)
            origin = f"{parsed.scheme}://{parsed.netloc}" if parsed.scheme and parsed.netloc else ""
            if origin and origin.rstrip("/") in [o.rstrip("/") for o in allowed_origins]:
                return True
        except Exception:
            pass
        return super().is_safe_url(url)

    def get_login_redirect_url(self, request):
        """Send staff to back office dashboard when no explicit ?next= is provided."""
        return getattr(settings, "LOGIN_REDIRECT_URL", None) or (
            getattr(settings, "BACKOFFICE_BASE_URL", "http://localhost:3000").rstrip("/") + "/dashboard"
        )

    def get_logout_redirect_url(self, request):
        """Send staff to storefront (e.g. localhost:3001) after sign out."""
        return getattr(settings, "LOGOUT_REDIRECT_URL", None) or (
            getattr(settings, "STOREFRONT_BASE_URL", "http://localhost:3001").rstrip("/")
        )
