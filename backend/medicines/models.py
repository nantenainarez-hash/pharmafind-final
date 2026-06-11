from django.db import models


class Medicine(models.Model):
    CATEGORY_CHOICES = [
        ('Analgésique',        'Analgésique'),
        ('Antibiotique',       'Antibiotique'),
        ('Anti-inflammatoire', 'Anti-inflammatoire'),
        ('Antidiabétique',     'Antidiabétique'),
        ('Gastro-entérologie', 'Gastro-entérologie'),
        ('Vitamines',          'Vitamines'),
        ('Antihistaminique',   'Antihistaminique'),
        ('Cardiovasculaire',   'Cardiovasculaire'),
        ('Dermatologie',       'Dermatologie'),
        ('Autre',              'Autre'),
    ]

    # ── Informations de base
    name                  = models.CharField(max_length=200, verbose_name="Nom")
    generic_name          = models.CharField(max_length=200, blank=True, verbose_name="Nom générique / DCI")
    category              = models.CharField(max_length=100, choices=CATEGORY_CHOICES, verbose_name="Catégorie")
    description           = models.TextField(blank=True, verbose_name="Description")
    composition           = models.TextField(blank=True, verbose_name="Composition / Principes actifs")
    indications           = models.TextField(blank=True, verbose_name="Indications thérapeutiques")
    contraindications     = models.TextField(blank=True, verbose_name="Contre-indications")
    side_effects          = models.TextField(blank=True, verbose_name="Effets indésirables")
    dosage                = models.TextField(blank=True, verbose_name="Posologie et mode d'emploi")
    storage               = models.CharField(max_length=200, blank=True, verbose_name="Conditions de conservation")

    # ── Classification
    requires_prescription = models.BooleanField(default=False, verbose_name="Ordonnance requise")
    form                  = models.CharField(max_length=100, blank=True,
                                             verbose_name="Forme pharmaceutique",
                                             help_text="Ex: Comprimé, Sirop, Injectable, Crème")
    dosage_strength       = models.CharField(max_length=100, blank=True,
                                             verbose_name="Dosage",
                                             help_text="Ex: 500mg, 250mg/5ml")
    laboratory            = models.CharField(max_length=200, blank=True, verbose_name="Laboratoire fabricant")
    amm_number            = models.CharField(max_length=100, blank=True, verbose_name="Numéro AMM")

    # ── Image principale
    image                 = models.ImageField(upload_to='medicines/', blank=True, null=True, verbose_name="Photo principale")
    image_url             = models.URLField(blank=True, verbose_name="URL image externe")

    # ── Timestamps
    created_at            = models.DateTimeField(auto_now_add=True)
    updated_at            = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Médicament"
        verbose_name_plural = "Médicaments"
        ordering            = ['name']

    def __str__(self):
        return self.name

    @property
    def photo(self):
        """Retourne l'URL de la photo (upload ou URL externe)."""
        if self.image:
            return self.image.url
        if self.image_url:
            return self.image_url
        return None


class StockItem(models.Model):
    pharmacy   = models.ForeignKey('pharmacies.Pharmacy', on_delete=models.CASCADE, related_name='stocks')
    medicine   = models.ForeignKey(Medicine, on_delete=models.CASCADE, related_name='stocks')
    quantity   = models.PositiveIntegerField(default=0, verbose_name="Quantité")
    price      = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Prix (Ar)")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('pharmacy', 'medicine')
        verbose_name        = "Stock"
        verbose_name_plural = "Stocks"

    def __str__(self):
        return f"{self.medicine.name} @ {self.pharmacy.name}"
