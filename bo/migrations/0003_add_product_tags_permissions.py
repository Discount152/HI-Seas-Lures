"""
Add view_product_tags and manage_product_tags; assign to Store Manager and Marketing Editor.
Idempotent — safe to re-run.
"""
from django.db import migrations

PERMISSIONS_TO_ADD = [
    ("view_product_tags", "Can view product tags (shop filters)"),
    ("manage_product_tags", "Can create/edit/delete product tags"),
]

# Groups that get both view and manage
GROUPS_MANAGE_TAGS = ["Store Manager", "Marketing Editor"]
# Groups that get view only (optional; add if you want e.g. Analytics Viewer to see tags)
GROUPS_VIEW_TAGS = []


def add_permissions_and_assign(apps, schema_editor):
    Permission = apps.get_model("auth", "Permission")
    Group = apps.get_model("auth", "Group")
    ContentType = apps.get_model("contenttypes", "ContentType")

    ct = ContentType.objects.get(app_label="bo", model="backofficepermission")
    for codename, name in PERMISSIONS_TO_ADD:
        Permission.objects.get_or_create(
            content_type=ct,
            codename=codename,
            defaults={"name": name},
        )

    view_perm = Permission.objects.get(content_type=ct, codename="view_product_tags")
    manage_perm = Permission.objects.get(content_type=ct, codename="manage_product_tags")

    for group_name in GROUPS_MANAGE_TAGS:
        group = Group.objects.filter(name=group_name).first()
        if group:
            group.permissions.add(view_perm, manage_perm)

    for group_name in GROUPS_VIEW_TAGS:
        group = Group.objects.filter(name=group_name).first()
        if group:
            group.permissions.add(view_perm)


def remove_assignments_and_permissions(apps, schema_editor):
    Permission = apps.get_model("auth", "Permission")
    Group = apps.get_model("auth", "Group")
    ContentType = apps.get_model("contenttypes", "ContentType")

    ct = ContentType.objects.filter(app_label="bo", model="backofficepermission").first()
    if not ct:
        return
    perms = Permission.objects.filter(
        content_type=ct,
        codename__in=[p[0] for p in PERMISSIONS_TO_ADD],
    )
    for group in Group.objects.all():
        group.permissions.remove(*perms)
    perms.delete()


class Migration(migrations.Migration):

    dependencies = [
        ("bo", "0002_create_staff_groups"),
    ]

    operations = [
        migrations.RunPython(add_permissions_and_assign, remove_assignments_and_permissions),
    ]
