# Generated manually for NewsletterSubscriber

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0029_b2b_customer_group_tiered_price"),
    ]

    operations = [
        migrations.CreateModel(
            name="NewsletterSubscriber",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("email", models.EmailField(db_index=True, max_length=254, unique=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ["-created_at"],
                "verbose_name": "Newsletter subscriber",
                "verbose_name_plural": "Newsletter subscribers",
            },
        ),
    ]
