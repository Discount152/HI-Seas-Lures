# Generated manually for B2B: CustomerGroup, TieredPrice, Profile.customer_group

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0028_add_review"),
    ]

    operations = [
        migrations.CreateModel(
            name="CustomerGroup",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=80)),
                ("slug", models.SlugField(max_length=80, unique=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={"ordering": ["name"]},
        ),
        migrations.AddField(
            model_name="profile",
            name="customer_group",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="profiles",
                to="store.customergroup",
            ),
        ),
        migrations.CreateModel(
            name="TieredPrice",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("min_quantity", models.PositiveIntegerField(default=1, help_text="Minimum quantity for this price tier")),
                ("price_cents", models.PositiveIntegerField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("customer_group", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="tiered_prices", to="store.customergroup")),
                ("product", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="tiered_prices", to="store.product")),
            ],
            options={"ordering": ["customer_group", "min_quantity"]},
        ),
        migrations.AddConstraint(
            model_name="tieredprice",
            constraint=models.UniqueConstraint(fields=("product", "customer_group", "min_quantity"), name="uniq_tiered_product_group_minqty"),
        ),
    ]
