import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('pharmacies', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Medicine',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=200, verbose_name='Nom')),
                ('category', models.CharField(
                    choices=[
                        ('Analgésique', 'Analgésique'),
                        ('Antibiotique', 'Antibiotique'),
                        ('Anti-inflammatoire', 'Anti-inflammatoire'),
                        ('Antidiabétique', 'Antidiabétique'),
                        ('Gastro-entérologie', 'Gastro-entérologie'),
                        ('Vitamines', 'Vitamines'),
                        ('Antihistaminique', 'Antihistaminique'),
                        ('Cardiovasculaire', 'Cardiovasculaire'),
                        ('Dermatologie', 'Dermatologie'),
                        ('Autre', 'Autre'),
                    ],
                    max_length=100, verbose_name='Catégorie'
                )),
                ('description', models.TextField(blank=True, verbose_name='Description')),
                ('requires_prescription', models.BooleanField(default=False, verbose_name='Ordonnance requise')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'verbose_name': 'Médicament', 'verbose_name_plural': 'Médicaments', 'ordering': ['name']},
        ),
        migrations.CreateModel(
            name='StockItem',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('quantity', models.PositiveIntegerField(default=0, verbose_name='Quantité')),
                ('price', models.DecimalField(decimal_places=2, max_digits=10, verbose_name='Prix (Ar)')),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('medicine', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='stock_items',
                    to='medicines.medicine',
                    verbose_name='Médicament'
                )),
                ('pharmacy', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='stock_items',
                    to='pharmacies.pharmacy',
                    verbose_name='Pharmacie'
                )),
            ],
            options={
                'verbose_name': 'Stock',
                'verbose_name_plural': 'Stocks',
                'ordering': ['medicine__name'],
                'unique_together': {('pharmacy', 'medicine')},
            },
        ),
    ]
