# Generated manually for Phase 3: force password change on first login

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("bo", "0004_rename_bo_auditlog_user_id_created_idx_bo_auditlog_user_id_d6f0ee_idx_and_more"),
    ]

    operations = [
        migrations.CreateModel(
            name="StaffRequirePasswordChange",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "user",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="staff_require_password_change",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "db_table": "bo_staff_require_password_change",
            },
        ),
    ]
