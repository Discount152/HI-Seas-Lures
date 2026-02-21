from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('store', '0019_add_order_composite_indexes'),
    ]

    operations = [
        migrations.AddField(
            model_name='order',
            name='shipping_state',
            field=models.CharField(blank=True, max_length=100),
        ),
    ]
