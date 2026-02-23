# Generated for Tax Compliance P0: company settings (name, address, VAT number, invoice sequence)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("bo", "0005_staff_require_password_change"),
    ]

    operations = [
        migrations.CreateModel(
            name="CompanySettings",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("company_name", models.CharField(blank=True, max_length=200)),
                ("company_address", models.TextField(blank=True)),
                ("vat_number", models.CharField(blank=True, max_length=32)),
                ("next_invoice_number", models.PositiveIntegerField(default=1)),
            ],
            options={
                "db_table": "bo_company_settings",
                "verbose_name": "Company settings",
                "verbose_name_plural": "Company settings",
            },
        ),
    ]
