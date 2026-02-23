# Generated for Tax Compliance P0: product VAT rate (0, 9, 21%)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0021_profile_shipping_country_state"),
    ]

    operations = [
        migrations.AddField(
            model_name="product",
            name="vat_rate",
            field=models.PositiveSmallIntegerField(
                choices=[(0, "0%"), (9, "9%"), (21, "21%")],
                default=21,
                help_text="VAT rate for this product (Dutch BTW: 0, 9, 21%)",
            ),
        ),
    ]
