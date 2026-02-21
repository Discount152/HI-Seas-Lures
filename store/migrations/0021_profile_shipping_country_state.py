from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('store', '0020_order_shipping_state'),
    ]

    operations = [
        migrations.AddField(
            model_name='profile',
            name='shipping_country',
            field=models.CharField(blank=True, default='', max_length=2),
        ),
        migrations.AddField(
            model_name='profile',
            name='shipping_state',
            field=models.CharField(blank=True, max_length=100),
        ),
    ]
