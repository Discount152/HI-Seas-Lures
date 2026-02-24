# Generated manually for PromoCode model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0024_order_simplified_invoice"),
    ]

    operations = [
        migrations.CreateModel(
            name="PromoCode",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("code", models.CharField(db_index=True, max_length=64, unique=True)),
                ("discount_type", models.CharField(choices=[("percent", "Percentage"), ("fixed", "Fixed amount (cents)")], default="percent", max_length=20)),
                ("amount", models.PositiveIntegerField(help_text="Percent (1-100) or fixed amount in cents")),
                ("valid_from", models.DateTimeField(blank=True, null=True)),
                ("valid_until", models.DateTimeField(blank=True, null=True)),
                ("is_active", models.BooleanField(db_index=True, default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ["-created_at"],
                "verbose_name": "Promo code",
                "verbose_name_plural": "Promo codes",
            },
        ),
    ]
