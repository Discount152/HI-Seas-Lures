# Data migration: set is_published=True for existing products so storefront doesn't go empty

from django.db import migrations


def publish_existing_products(apps, schema_editor):
    Product = apps.get_model("store", "Product")
    Product.objects.all().update(is_published=True)


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0012_add_product_published_limited_drop"),
    ]

    operations = [
        migrations.RunPython(publish_existing_products, noop_reverse),
    ]
