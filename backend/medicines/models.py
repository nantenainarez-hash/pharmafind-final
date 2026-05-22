from django.db import models
from pharmacies.models import Pharmacy


class Medicine(models.Model):
    CATEGORY_CHOICES = [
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
    ]
    name                  = models.CharField(max_length=200, verbose_name="Nom")
    category              = models.CharField(max_length=100, choices=CATEGORY_CHOICES, verbose_name="Catégorie")
    description           = models.TextField(blank=True, verbose_name="Description")
    requires_prescription = models.BooleanField(default=False, verbose_name="Ordonnance requise")
    image                 = models.ImageField(upload_to='medicines/', null=True, blank=True, verbose_name="Photo")
    created_at            = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Médicament"
        verbose_name_plural = "Médicaments"
        ordering = ['name']

    def __str__(self):
        return self.name


class StockItem(models.Model):
    pharmacy  = models.ForeignKey(Pharmacy, on_delete=models.CASCADE, related_name='stock_items', verbose_name="Pharmacie")
    medicine  = models.ForeignKey(Medicine, on_delete=models.CASCADE, related_name='stock_items', verbose_name="Médicament")
    quantity  = models.PositiveIntegerField(default=0, verbose_name="Quantité")
    price     = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Prix (Ar)")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Stock"
        verbose_name_plural = "Stocks"
        unique_together = ('pharmacy', 'medicine')
        ordering = ['medicine__name']

    def __str__(self):
        return f"{self.medicine.name} @ {self.pharmacy.name}"
