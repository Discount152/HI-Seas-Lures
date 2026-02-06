# Generated migration for adding SKU field to Product model

from django.db import migrations, models
import django.core.validators


class Migration(migrations.Migration):

    dependencies = [
        ('store', '0007_add_order_indexes'),
    ]

    operations = [
        migrations.AddField(
            model_name='product',
            name='sku',
            field=models.CharField(
                blank=True,
                help_text='Stock Keeping Unit (SKU) - uppercase alphanumeric, dashes, underscores only',
                max_length=50,
                null=True,
                unique=True,
                validators=[
                    django.core.validators.RegexValidator(
                        r'^[A-Z0-9_-]+$',
                        message='SKU must contain only uppercase letters, numbers, dashes, and underscores.'
                    )
                ],
                verbose_name='SKU'
            ),
        ),
    ]
