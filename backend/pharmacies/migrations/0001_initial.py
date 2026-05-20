import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Pharmacy',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=200, verbose_name='Nom')),
                ('address', models.CharField(max_length=300, verbose_name='Adresse')),
                ('city', models.CharField(default='Antananarivo', max_length=100, verbose_name='Ville')),
                ('phone', models.CharField(max_length=20, verbose_name='Téléphone')),
                ('latitude', models.FloatField(verbose_name='Latitude')),
                ('longitude', models.FloatField(verbose_name='Longitude')),
                ('opening_hours', models.CharField(max_length=100, verbose_name="Horaires d'ouverture")),
                ('verified', models.BooleanField(default=False, verbose_name='Vérifié')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('owner', models.OneToOneField(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='pharmacy',
                    to=settings.AUTH_USER_MODEL,
                    verbose_name='Propriétaire'
                )),
            ],
            options={'verbose_name': 'Pharmacie', 'verbose_name_plural': 'Pharmacies', 'ordering': ['name']},
        ),
    ]
