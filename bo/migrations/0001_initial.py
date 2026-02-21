import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="BackofficePermission",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
            ],
            options={
                "managed": False,
                "default_permissions": (),
                "permissions": [
                    ("view_dashboard", "Can view dashboard & analytics"),
                    ("manage_dashboard", "Can manage dashboard"),
                    ("view_orders", "Can view orders"),
                    ("manage_orders", "Can create/edit/update orders"),
                    ("view_products", "Can view products"),
                    ("manage_products", "Can create/edit/delete products"),
                    ("view_inventory", "Can view inventory & stock levels"),
                    ("manage_inventory", "Can adjust stock & movements"),
                    ("view_customers", "Can view customers"),
                    ("manage_customers", "Can edit customer info"),
                    ("view_discounts", "Can view discount analytics"),
                    ("manage_discounts", "Can manage discounts"),
                    ("manage_settings", "Can manage backoffice settings"),
                    ("view_product_tags", "Can view product tags (shop filters)"),
                    ("manage_product_tags", "Can create/edit/delete product tags"),
                ],
            },
        ),
        migrations.CreateModel(
            name="AuditLog",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("action", models.CharField(max_length=80)),
                ("target_type", models.CharField(blank=True, max_length=50)),
                ("target_id", models.CharField(blank=True, max_length=80)),
                ("detail", models.JSONField(blank=True, default=dict)),
                ("ip_address", models.GenericIPAddressField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                (
                    "user",
                    models.ForeignKey(
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="audit_logs",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ["-created_at"],
                "indexes": [
                    models.Index(
                        fields=["user", "-created_at"],
                        name="bo_auditlog_user_id_created_idx",
                    ),
                    models.Index(
                        fields=["action", "-created_at"],
                        name="bo_auditlog_action_created_idx",
                    ),
                    models.Index(
                        fields=["target_type", "target_id"],
                        name="bo_auditlog_target_idx",
                    ),
                ],
            },
        ),
    ]
