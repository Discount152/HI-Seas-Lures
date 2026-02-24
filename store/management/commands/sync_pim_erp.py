"""
Phase 3: PIM/ERP sync stub. Sync products, inventory, and/or orders to NetSuite, QuickBooks, or PIM when configured.
Run via cron or backoffice. Requires PIM_ERP_ENABLED and PIM_ERP_PROVIDER in settings.
"""
from django.conf import settings
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Sync catalog, inventory, and orders to PIM/ERP (NetSuite, QuickBooks, etc.). Stub until configured."

    def add_arguments(self, parser):
        parser.add_argument("--products", action="store_true", help="Sync product catalog")
        parser.add_argument("--inventory", action="store_true", help="Sync stock levels")
        parser.add_argument("--orders", action="store_true", help="Sync orders")

    def handle(self, *args, **options):
        enabled = getattr(settings, "PIM_ERP_ENABLED", False)
        provider = getattr(settings, "PIM_ERP_PROVIDER", "") or "none"
        if not enabled or not provider:
            self.stdout.write("PIM/ERP sync disabled. Set PIM_ERP_ENABLED=True and PIM_ERP_PROVIDER (e.g. netsuite, quickbooks).")
            return
        for flag in ["products", "inventory", "orders"]:
            if options.get(flag):
                self.stdout.write(f"  {provider}: {flag} sync not implemented (add API client).")
        if not any(options.get(k) for k in ["products", "inventory", "orders"]):
            self.stdout.write("Specify --products, --inventory, and/or --orders.")
        self.stdout.write(self.style.SUCCESS("Done (stub)."))
