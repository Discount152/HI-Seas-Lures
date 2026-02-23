# Generated for Tax Compliance P1: tax calendar

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("bo", "0008_purchase_and_document_kinds"),
    ]

    operations = [
        migrations.CreateModel(
            name="TaxDeadline",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "deadline_type",
                    models.CharField(
                        choices=[
                            ("vat_quarterly", "VAT return (quarterly)"),
                            ("vat_monthly", "VAT return (monthly)"),
                            ("income_tax_annual", "Income tax (annual)"),
                            ("payroll_monthly", "Payroll (monthly)"),
                        ],
                        db_index=True,
                        max_length=32,
                    ),
                ),
                ("due_date", models.DateField(db_index=True)),
                ("reminder_days", models.PositiveSmallIntegerField(default=7, help_text="Remind this many days before due")),
                ("label", models.CharField(blank=True, max_length=128)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "db_table": "bo_tax_deadline",
                "ordering": ["due_date"],
            },
        ),
    ]
