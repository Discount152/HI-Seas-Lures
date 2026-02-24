# Generated manually for Return and ReturnItem models

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("store", "0025_add_promo_code"),
    ]

    operations = [
        migrations.CreateModel(
            name="Return",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("status", models.CharField(choices=[("requested", "Requested"), ("approved", "Approved"), ("received", "Received"), ("refunded", "Refunded"), ("rejected", "Rejected")], db_index=True, default="requested", max_length=20)),
                ("reason", models.TextField(blank=True)),
                ("rma_number", models.CharField(blank=True, db_index=True, max_length=32, unique=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("order", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="returns", to="store.order")),
                ("user", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="returns", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-created_at"],
                "verbose_name": "Return",
                "verbose_name_plural": "Returns",
            },
        ),
        migrations.CreateModel(
            name="ReturnItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("quantity", models.PositiveIntegerField()),
                ("order_item", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="return_items", to="store.orderitem")),
                ("return_request", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="items", to="store.return")),
            ],
            options={
                "verbose_name": "Return item",
                "verbose_name_plural": "Return items",
            },
        ),
        migrations.AddConstraint(
            model_name="returnitem",
            constraint=models.UniqueConstraint(fields=("return_request", "order_item"), name="uniq_returnitem_return_orderitem"),
        ),
    ]
