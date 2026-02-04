# Generated manually for VisitorDay (anonymous visitor tracking)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0005_productimage"),
    ]

    operations = [
        migrations.CreateModel(
            name="VisitorDay",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("visitor_id", models.UUIDField(db_index=True)),
                ("day", models.DateField(db_index=True)),
                ("hits", models.PositiveIntegerField(default=1)),
                ("first_seen_at", models.DateTimeField(auto_now_add=True)),
                ("last_seen_at", models.DateTimeField(auto_now=True)),
            ],
            options={},
        ),
        migrations.AddConstraint(
            model_name="visitorday",
            constraint=models.UniqueConstraint(fields=("visitor_id", "day"), name="uniq_visitorday_visitor_day"),
        ),
    ]
