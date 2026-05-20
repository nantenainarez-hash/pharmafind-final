from django.db import models
from accounts.models import User


class Pharmacy(models.Model):
    name = models.CharField(max_length=200, verbose_name="Nom")
    address = models.CharField(max_length=300, verbose_name="Adresse")
    city = models.CharField(max_length=100, default="Antananarivo", verbose_name="Ville")
    phone = models.CharField(max_length=20, verbose_name="Téléphone")
    latitude = models.FloatField(verbose_name="Latitude")
    longitude = models.FloatField(verbose_name="Longitude")
    opening_hours = models.CharField(max_length=100, verbose_name="Horaires d'ouverture")
    verified = models.BooleanField(default=False, verbose_name="Vérifié")
    owner = models.OneToOneField(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='pharmacy', verbose_name="Propriétaire"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def total_products(self):
        return self.stock_items.count()

    class Meta:
        verbose_name = "Pharmacie"
        verbose_name_plural = "Pharmacies"
        ordering = ['name']

    def __str__(self):
        return self.name
