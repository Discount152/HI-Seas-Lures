# Generated manually for multi-currency: CurrencyExchangeRate, Profile.preferred_currency

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0031_blog_post"),
    ]

    operations = [
        migrations.CreateModel(
            name="CurrencyExchangeRate",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("to_currency", models.CharField(db_index=True, max_length=3, unique=True)),
                ("rate", models.DecimalField(decimal_places=6, help_text="1 EUR = rate units of to_currency", max_digits=12)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "verbose_name": "Currency exchange rate",
                "verbose_name_plural": "Currency exchange rates",
            },
        ),
        migrations.AddField(
            model_name="profile",
            name="preferred_currency",
            field=models.CharField(blank=True, default="EUR", max_length=3),
        ),
    ]
