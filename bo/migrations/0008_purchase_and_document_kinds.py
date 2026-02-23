# Generated for Tax Compliance P1: Purchase model and Document kind choices

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("bo", "0007_document_model"),
    ]

    operations = [
        migrations.AlterField(
            model_name="document",
            name="kind",
            field=models.CharField(
                choices=[
                    ("outgoing_invoice", "Outgoing invoice"),
                    ("incoming_invoice", "Incoming invoice"),
                    ("receipt", "Receipt"),
                    ("payslip", "Payslip"),
                ],
                db_index=True,
                max_length=32,
            ),
        ),
        migrations.CreateModel(
            name="Purchase",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("supplier_name", models.CharField(max_length=200)),
                ("supplier_vat_id", models.CharField(blank=True, max_length=32)),
                ("invoice_number", models.CharField(blank=True, max_length=64)),
                ("invoice_date", models.DateField(blank=True, null=True)),
                ("supply_date", models.DateField(blank=True, null=True)),
                ("description", models.TextField(blank=True)),
                ("amount_ex_vat_cents", models.PositiveIntegerField(default=0)),
                ("vat_rate_percent", models.PositiveSmallIntegerField(default=21)),
                ("vat_cents", models.PositiveIntegerField(default=0)),
                ("amount_incl_vat_cents", models.PositiveIntegerField(default=0)),
                (
                    "category",
                    models.CharField(
                        choices=[
                            ("stock", "Stock"),
                            ("marketing", "Marketing"),
                            ("shipping", "Shipping"),
                            ("professional_fees", "Professional fees"),
                            ("other", "Other"),
                        ],
                        db_index=True,
                        default="other",
                        max_length=32,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "db_table": "bo_purchase",
                "ordering": ["-invoice_date", "-created_at"],
            },
        ),
        migrations.AddIndex(
            model_name="purchase",
            index=models.Index(fields=["invoice_date"], name="bo_purchase_invoice_8b2c2a_idx"),
        ),
        migrations.AddIndex(
            model_name="purchase",
            index=models.Index(fields=["category"], name="bo_purchase_categor_1a8f3d_idx"),
        ),
    ]
