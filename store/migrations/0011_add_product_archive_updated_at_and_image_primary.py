# Generated migration: Product is_archived, updated_at; ProductImage is_primary, sort_order db_index

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0010_add_product_sku_alias"),
    ]

    operations = [
        migrations.AddField(
            model_name="product",
            name="is_archived",
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name="product",
            name="updated_at",
            field=models.DateTimeField(auto_now=True),
        ),
        migrations.AddField(
            model_name="productimage",
            name="is_primary",
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AlterField(
            model_name="productimage",
            name="sort_order",
            field=models.PositiveIntegerField(db_index=True, default=0),
        ),
    ]
