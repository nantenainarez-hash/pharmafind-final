from django.db import models
from django.utils import timezone
from accounts.models import User
from pharmacies.models import Pharmacy
from medicines.models import Medicine, StockItem


class Order(models.Model):
    STATUS_CHOICES = [
        ('pending',    'En attente'),
        ('confirmed',  'Confirmée'),
        ('ready',      'Prête à retirer'),
        ('completed',  'Complétée'),
        ('cancelled',  'Annulée'),
    ]

    client      = models.ForeignKey(User,     on_delete=models.CASCADE,  related_name='orders',          verbose_name='Client')
    pharmacy    = models.ForeignKey(Pharmacy, on_delete=models.CASCADE,  related_name='orders',          verbose_name='Pharmacie')
    status      = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending', verbose_name='Statut')
    note        = models.TextField(blank=True, verbose_name='Note du client')
    total_price = models.DecimalField(max_digits=12, decimal_places=2, default=0, verbose_name='Total (Ar)')
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name         = 'Commande'
        verbose_name_plural  = 'Commandes'
        ordering             = ['-created_at']

    def __str__(self):
        return f'CMD-{self.id:04d} · {self.client.username} → {self.pharmacy.name}'

    def recalculate_total(self):
        self.total_price = sum(item.subtotal for item in self.items.all())
        self.save(update_fields=['total_price'])


class OrderItem(models.Model):
    order       = models.ForeignKey(Order,    on_delete=models.CASCADE, related_name='items',    verbose_name='Commande')
    medicine    = models.ForeignKey(Medicine, on_delete=models.PROTECT, related_name='order_items', verbose_name='Médicament')
    quantity    = models.PositiveIntegerField(default=1,  verbose_name='Quantité')
    unit_price  = models.DecimalField(max_digits=10, decimal_places=2,  verbose_name='Prix unitaire (Ar)')

    class Meta:
        verbose_name        = 'Ligne de commande'
        verbose_name_plural = 'Lignes de commande'

    @property
    def subtotal(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f'{self.quantity}× {self.medicine.name}'


def prescription_upload_path(instance, filename):
    import os
    ext  = os.path.splitext(filename)[1].lower()
    name = f'ordonnance_{instance.order.id}_{timezone.now().strftime("%Y%m%d_%H%M%S")}{ext}'
    return f'prescriptions/{instance.order.client.id}/{name}'


class Prescription(models.Model):
    order    = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='prescription', verbose_name='Commande')
    image    = models.ImageField(upload_to=prescription_upload_path, verbose_name="Image de l'ordonnance")
    note     = models.TextField(blank=True, verbose_name='Note')
    verified = models.BooleanField(default=False, verbose_name='Vérifiée par le pharmacien')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = 'Ordonnance'
        verbose_name_plural = 'Ordonnances'

    def __str__(self):
        return f'Ordonnance CMD-{self.order.id:04d}'
