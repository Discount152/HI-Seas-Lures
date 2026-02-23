# Generated for Tax Compliance P1: payroll record-keeping

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("bo", "0009_tax_deadline"),
    ]

    operations = [
        migrations.CreateModel(
            name="PayrollEmployee",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=200)),
                ("identifier", models.CharField(blank=True, help_text="Optional employee ID or reference", max_length=64)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "db_table": "bo_payroll_employee",
                "ordering": ["name"],
            },
        ),
        migrations.CreateModel(
            name="PayrollPayment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("payment_date", models.DateField(db_index=True)),
                ("gross_amount_cents", models.PositiveIntegerField(default=0)),
                ("note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("employee", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="payments", to="bo.payrollemployee")),
            ],
            options={
                "db_table": "bo_payroll_payment",
                "ordering": ["-payment_date", "-created_at"],
            },
        ),
        migrations.AddIndex(
            model_name="payrollpayment",
            index=models.Index(fields=["employee", "payment_date"], name="bo_payroll__employe_2c8f1a_idx"),
        ),
    ]
