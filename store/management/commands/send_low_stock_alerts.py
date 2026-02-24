"""
Send one summary email listing products at or below reorder point.
Configure LOW_STOCK_ALERT_EMAIL in settings (comma-separated). Run via cron, e.g. daily.
"""
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import F

from store.models import StockLevel


class Command(BaseCommand):
    help = "Email low-stock reorder alert to LOW_STOCK_ALERT_EMAIL if set."

    def handle(self, *args, **options):
        to = getattr(settings, "LOW_STOCK_ALERT_EMAIL", "") or ""
        if not to:
            self.stdout.write("LOW_STOCK_ALERT_EMAIL not set; skipping.")
            return
        addresses = [a.strip() for a in to.split(",") if a.strip()]
        if not addresses:
            self.stdout.write("No recipient addresses; skipping.")
            return

        levels = (
            StockLevel.objects.filter(location_id="main", reorder_point__isnull=False)
            .filter(quantity__lte=F("reorder_point"))
            .select_related("product")
            .order_by("quantity")
        )
        if not levels:
            self.stdout.write("No low-stock items.")
            return

        lines = []
        for level in levels:
            lines.append(
                f"  • {level.product.name} (SKU: {level.product.sku or '—'}): "
                f"quantity={level.quantity}, reorder at {level.reorder_point}"
                f"{f', order qty {level.reorder_quantity}' if level.reorder_quantity else ''}"
            )
        body = "Products at or below reorder point:\n\n" + "\n".join(lines)
        subject = f"Low stock alert: {len(levels)} product(s) need reorder"

        from django.core.mail import send_mail
        send_mail(
            subject=subject,
            message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=addresses,
            fail_silently=False,
        )
        self.stdout.write(self.style.SUCCESS(f"Sent low-stock email to {len(addresses)} recipient(s)."))
