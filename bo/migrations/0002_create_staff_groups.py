"""
Data migration: create the five predefined staff groups and assign
the correct backoffice permissions to each.

Idempotent — safe to re-run.
"""
from django.db import migrations

# Must match bo.models.BackofficePermission.Meta.permissions
PERMISSIONS = [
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
]

GROUPS = {
    "Store Manager": [
        "view_dashboard", "manage_dashboard",
        "view_orders", "manage_orders",
        "view_products", "manage_products",
        "view_inventory", "manage_inventory",
        "view_customers", "manage_customers",
        "view_discounts", "manage_discounts",
        "manage_settings",
    ],
    "Customer Service Rep": [
        "view_dashboard",
        "view_orders", "manage_orders",
        "view_customers", "manage_customers",
        "view_discounts",
    ],
    "Warehouse Staff": [
        "view_dashboard",
        "view_orders",
        "view_products",
        "view_inventory", "manage_inventory",
    ],
    "Marketing Editor": [
        "view_dashboard",
        "view_products", "manage_products",
        "view_customers",
        "view_discounts",
    ],
    "Analytics Viewer": [
        "view_dashboard",
        "view_orders",
        "view_products",
        "view_inventory",
        "view_customers",
        "view_discounts",
    ],
}


def create_groups(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")
    ContentType = apps.get_model("contenttypes", "ContentType")

    # ContentType and Permissions for unmanaged BackofficePermission are not created
    # by post_migrate until after all migrations run. Ensure they exist here.
    ct, _ = ContentType.objects.get_or_create(
        app_label="bo",
        model="backofficepermission",
    )
    for codename, name in PERMISSIONS:
        Permission.objects.get_or_create(
            content_type=ct,
            codename=codename,
            defaults={"name": name},
        )

    for group_name, codenames in GROUPS.items():
        group, _ = Group.objects.get_or_create(name=group_name)
        perms = Permission.objects.filter(content_type=ct, codename__in=codenames)
        group.permissions.set(perms)


def remove_groups(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Group.objects.filter(name__in=GROUPS.keys()).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("bo", "0001_initial"),
        ("auth", "0012_alter_user_first_name_max_length"),
        ("contenttypes", "0002_remove_content_type_name"),
    ]

    operations = [
        migrations.RunPython(create_groups, remove_groups),
    ]
