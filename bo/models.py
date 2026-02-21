from django.conf import settings
from django.db import models


class BackofficePermission(models.Model):
    """
    Proxy model that exists solely to register custom backoffice permissions
    with Django's auth framework. No database table is created.
    """

    class Meta:
        managed = False
        default_permissions = ()
        permissions = [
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
            ("view_finance", "Can view finance & accounting"),
            ("manage_settings", "Can manage backoffice settings"),
            ("view_product_tags", "Can view product tags (shop filters)"),
            ("manage_product_tags", "Can create/edit/delete product tags"),
        ]


class AuditLog(models.Model):
    """Tracks all staff actions in the backoffice for accountability."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=80)
    target_type = models.CharField(max_length=50, blank=True)
    target_id = models.CharField(max_length=80, blank=True)
    detail = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),
            models.Index(fields=["action", "-created_at"]),
            models.Index(fields=["target_type", "target_id"]),
        ]

    def __str__(self):
        return f"[{self.created_at:%Y-%m-%d %H:%M}] {self.user} → {self.action}"


class StaffRequirePasswordChange(models.Model):
    """
    One record per staff user who must change their password on next login.
    Created when inviting with "force password change"; removed after they set a new password.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_require_password_change",
    )

    class Meta:
        db_table = "bo_staff_require_password_change"
