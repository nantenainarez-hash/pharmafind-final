from django.core.management.base import BaseCommand
from accounts.models import User
from pharmacies.models import Pharmacy
from medicines.models import Medicine, StockItem
from rest_framework.authtoken.models import Token
import random


class Command(BaseCommand):
    help = "Popule la base avec les données de démonstration"

    def handle(self, *args, **options):
        self.stdout.write("Création des données de démonstration...")

        admin, _ = User.objects.get_or_create(username='admin', defaults={
            'email': 'admin@pharmafind.mg', 'role': 'admin', 'is_staff': True, 'is_superuser': True
        })
        admin.set_password('admin1234')
        admin.save()
        Token.objects.get_or_create(user=admin)

        pharmacies_data = [
            dict(name='Pharmacie Centrale', address='Analakely, Antananarivo', city='Antananarivo', phone='+261 20 22 123 45', latitude=-18.9101, longitude=47.5362, opening_hours='07:00-19:00', verified=True),
            dict(name='Pharmacie Isoraka', address='Isoraka, Antananarivo', city='Antananarivo', phone='+261 20 22 456 78', latitude=-18.9050, longitude=47.5280, opening_hours='07:30-18:30', verified=True),
            dict(name='Pharmacie Tana City', address='Andavamamba, Antananarivo', city='Antananarivo', phone='+261 20 22 789 01', latitude=-18.9200, longitude=47.5400, opening_hours='08:00-20:00', verified=True),
            dict(name='Pharmacie Zoom Santé', address='67 Ha, Antananarivo', city='Antananarivo', phone='+261 20 22 234 56', latitude=-18.9310, longitude=47.5180, opening_hours='07:00-21:00', verified=False),
            dict(name='Pharmacie Behoririka', address='Behoririka, Antananarivo', city='Antananarivo', phone='+261 34 12 345 67', latitude=-18.8990, longitude=47.5410, opening_hours='08:00-18:00', verified=True),
            dict(name='Pharmacie Express', address='Mahamasina, Antananarivo', city='Antananarivo', phone='+261 34 56 789 01', latitude=-18.9220, longitude=47.5330, opening_hours='24h/24', verified=True),
        ]
        pharmacies = []
        for data in pharmacies_data:
            p, created = Pharmacy.objects.get_or_create(name=data['name'], defaults=data)
            pharmacies.append(p)
            if created:
                self.stdout.write(f"  + Pharmacie: {p.name}")

        medicines_data = [
            dict(name='Paracétamol 500mg', category='Analgésique', description='Antidouleur et antipyrétique', requires_prescription=False),
            dict(name='Amoxicilline 500mg', category='Antibiotique', description='Antibiotique à large spectre', requires_prescription=True),
            dict(name='Ibuprofène 400mg', category='Anti-inflammatoire', description='Anti-inflammatoire non stéroïdien', requires_prescription=False),
            dict(name='Metformine 850mg', category='Antidiabétique', description='Traitement du diabète de type 2', requires_prescription=True),
            dict(name='Oméprazole 20mg', category='Gastro-entérologie', description='Inhibiteur de la pompe à protons', requires_prescription=False),
            dict(name='Vitamine C 1000mg', category='Vitamines', description='Complément vitaminique', requires_prescription=False),
            dict(name='Loratadine 10mg', category='Antihistaminique', description='Antihistaminique non sédatif', requires_prescription=False),
            dict(name='Metronidazole 250mg', category='Antibiotique', description='Antibiotique antiparasitaire', requires_prescription=True),
            dict(name='Aspégic 100mg', category='Analgésique', description='Acide acétylsalicylique', requires_prescription=False),
            dict(name='Doliprane 1000mg', category='Analgésique', description='Paracétamol haute dose', requires_prescription=False),
            dict(name='Salbutamol 100mcg', category='Autre', description='Bronchodilatateur pour asthme', requires_prescription=True),
        ]
        medicines = []
        for data in medicines_data:
            m, created = Medicine.objects.get_or_create(name=data['name'], defaults=data)
            medicines.append(m)
            if created:
                self.stdout.write(f"  + Médicament: {m.name}")

        for pharmacy in pharmacies:
            for medicine in medicines:
                if random.random() > 0.3:
                    StockItem.objects.get_or_create(
                        pharmacy=pharmacy, medicine=medicine,
                        defaults={'quantity': random.randint(5, 100), 'price': random.choice([1800, 2200, 2500, 2900, 3200, 3500, 4200, 5000, 8500])}
                    )

        self.stdout.write("\nDonnees de demonstration creees !")
        self.stdout.write(f"Admin: admin / admin1234")
        self.stdout.write(f"Pharmacies: {Pharmacy.objects.count()}")
        self.stdout.write(f"Medicaments: {Medicine.objects.count()}")
        self.stdout.write(f"Stocks: {StockItem.objects.count()}")
