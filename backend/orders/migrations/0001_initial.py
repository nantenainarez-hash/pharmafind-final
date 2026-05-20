import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('pharmacies', '0001_initial'),
        ('medicines', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Order',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('status', models.CharField(
                    choices=[
                        ('pending', 'En attente'),
                        ('confirmed', 'Confirmée'),
                        ('ready', 'Prête'),
                        ('completed', 'Complétée'),
                        ('cancelled', 'Annulée'),
                    ],
                    default='pending', max_length=20, verbose_name='Statut'
                )),
                ('prescription', models.ImageField(blank=True, null=True, upload_to='prescriptions/', verbose_name='Ordonnance')),
                ('notes', models.TextField(blank=True, verbose_name='Notes client')),
                ('pharmacy_notes', models.TextField(blank=True, verbose_name='Notes pharmacien')),
                ('total_price', models.DecimalField(decimal_places=2, default=0, max_digits=12, verbose_name='Prix total (Ar)')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('client', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='orders',
                    to=settings.AUTH_USER_MODEL,
                    verbose_name='Client'
                )),
                ('pharmacy', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='orders',
                    to='pharmacies.pharmacy',
                    verbose_name='Pharmacie'
                )),
            ],
            options={'verbose_name': 'Commande', 'verbose_name_plural': 'Commandes', 'ordering': ['-created_at']},
        ),
        migrations.CreateModel(
            name='OrderItem',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('quantity', models.PositiveIntegerField(default=1, verbose_name='Quantité')),
                ('unit_price', models.DecimalField(decimal_places=2, max_digits=10, verbose_name='Prix unitaire (Ar)')),
                ('medicine', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    to='medicines.medicine',
                    verbose_name='Médicament'
                )),
                ('order', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='items',
                    to='orders.order',
                    verbose_name='Commande'
                )),
            ],
            options={'verbose_name': 'Article de commande', 'verbose_name_plural': 'Articles de commande'},
        ),
    ]
