# Limited Drops: is_published, is_limited_drop, limited_drop_released_at

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0011_add_product_archive_updated_at_and_image_primary"),
    ]

    operations = [
        migrations.AddField(
            model_name="product",
            name="is_published",
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name="product",
            name="is_limited_drop",
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name="product",
            name="limited_drop_released_at",
            field=models.DateTimeField(blank=True, db_index=True, null=True),
        ),
    ]
