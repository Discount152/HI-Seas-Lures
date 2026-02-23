# Generated for Tax Compliance P0: outgoing invoice document storage

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("contenttypes", "0002_remove_content_type_name"),
        ("bo", "0006_company_settings"),
    ]

    operations = [
        migrations.CreateModel(
            name="Document",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("object_id", models.PositiveIntegerField()),
                ("kind", models.CharField(choices=[("outgoing_invoice", "Outgoing invoice")], db_index=True, max_length=32)),
                ("file", models.FileField(max_length=255, upload_to="bo/documents/")),
                ("uploaded_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("content_type", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="contenttypes.contenttype")),
            ],
            options={
                "db_table": "bo_document",
                "ordering": ["-uploaded_at"],
            },
        ),
        migrations.AddIndex(
            model_name="document",
            index=models.Index(fields=["content_type", "object_id"], name="bo_document_content_6a0f0d_idx"),
        ),
    ]
