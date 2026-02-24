"""
Phase 3: Marketplace sync stub. Wire to Amazon/eBay/Etsy APIs when configured.
Run via cron or backoffice "Sync" actions.
"""
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Sync catalog and/or orders to marketplace channels (Amazon, eBay, Etsy). Stub until APIs configured."

    def add_arguments(self, parser):
        parser.add_argument("--channel", type=str, default="", help="Channel: amazon, ebay, etsy (empty = all)")
        parser.add_argument("--catalog-only", action="store_true", help="Sync product catalog only")
        parser.add_argument("--orders-only", action="store_true", help="Sync orders only")

    def handle(self, *args, **options):
        channel = (options.get("channel") or "").strip().lower()
        catalog_only = options.get("catalog_only", False)
        orders_only = options.get("orders_only", False)
        channels = ["amazon", "ebay", "etsy"] if not channel else [channel]
        if not catalog_only and not orders_only:
            self.stdout.write("Marketplace sync: no sync type specified. Use --catalog-only and/or --orders-only.")
            return
        for ch in channels:
            self.stdout.write(f"  {ch}: sync not configured (add API credentials and implement sync).")
        self.stdout.write(self.style.SUCCESS("Done (stub)."))
