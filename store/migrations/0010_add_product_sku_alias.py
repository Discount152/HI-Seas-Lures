# Generated migration for ProductSkuAlias model

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('store', '0009_add_inventory_models'),
    ]

    operations = [
        migrations.CreateModel(
            name='ProductSkuAlias',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('sku', models.CharField(db_index=True, max_length=50, unique=True)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('product', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='sku_aliases', to='store.product')),
            ],
            options={
                'verbose_name': 'Product SKU Alias',
                'verbose_name_plural': 'Product SKU Aliases',
            },
        ),
    ]
