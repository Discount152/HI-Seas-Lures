"""
Custom allauth account adapter to allow login redirects to the backoffice (Next.js) origin.
"""
from urllib.parse import urlparse

from allauth.account.adapter import DefaultAccountAdapter
from django.conf import settings


class CustomAccountAdapter(DefaultAccountAdapter):
    """
    Allow redirect URLs whose origin is in REDIRECT_ALLOWED_ORIGINS (e.g. backoffice).
    Other URLs are validated by the default adapter (same-host).
    """

    def is_safe_url(self, url: str) -> bool:
        if not url:
            return False
        allowed_origins = getattr(
            settings,
            "REDIRECT_ALLOWED_ORIGINS",
            ["http://localhost:3000", "http://127.0.0.1:3000"],
        )
        try:
            parsed = urlparse(url)
            origin = f"{parsed.scheme}://{parsed.netloc}" if parsed.scheme and parsed.netloc else ""
            if origin and origin.rstrip("/") in [o.rstrip("/") for o in allowed_origins]:
                return True
        except Exception:
            pass
        return super().is_safe_url(url)
