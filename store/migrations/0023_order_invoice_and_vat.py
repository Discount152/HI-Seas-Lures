# Generated for Tax Compliance P0: order invoice fields and VAT

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0022_product_vat_rate"),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="total_vat_cents",
            field=models.PositiveIntegerField(default=0, help_text="Total VAT amount for the order (sum of line VAT)"),
        ),
        migrations.AddField(
            model_name="order",
            name="invoice_number",
            field=models.CharField(blank=True, db_index=True, max_length=32, null=True, unique=True),
        ),
        migrations.AddField(
            model_name="order",
            name="invoice_date",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="order",
            name="supply_date",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="order",
            name="customer_vat_id",
            field=models.CharField(blank=True, max_length=32),
        ),
        migrations.AddField(
            model_name="orderitem",
            name="vat_rate_percent",
            field=models.PositiveSmallIntegerField(default=21),
        ),
        migrations.AddField(
            model_name="orderitem",
            name="vat_cents",
            field=models.PositiveIntegerField(default=0),
        ),
    ]
