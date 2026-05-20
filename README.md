# PharmaFind - Guide d'installation

## Prérequis
- Python 3.10+
- Node.js 18+
- MySQL Workbench (MariaDB 10.4)
- Git

---

## ÉTAPE 1 — Créer la base de données MySQL

Ouvrez MySQL Workbench, créez un nouvel onglet SQL (Ctrl+T) et exécutez :

```sql
DROP DATABASE IF EXISTS pharmafind;
CREATE DATABASE pharmafind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Ou utilisez le fichier `backend/setup_database.sql` fourni.

---

## ÉTAPE 2 — Configurer le mot de passe MySQL

Si vous avez un mot de passe MySQL, ouvrez `backend/config/settings.py`
et modifiez la ligne :

```python
'PASSWORD': '',   # <- mettez votre mot de passe ici
```

---

## ÉTAPE 3 — Installer et démarrer le Backend

```bash
cd backend

# Créer l'environnement virtuel (si pas déjà fait)
python -m venv venv

# Activer
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

# Installer les dépendances
pip install -r requirements.txt

# Migrer la base de données
python manage.py migrate

# Créer un superutilisateur admin
python manage.py createsuperuser

# Démarrer le serveur
python manage.py runserver
```

Backend disponible sur : http://localhost:8000

---

## ÉTAPE 4 — Démarrer le Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend disponible sur : http://localhost:3000

---

## ÉTAPE 5 — Ajouter des données de test

Allez sur http://localhost:8000/admin et connectez-vous avec votre superutilisateur.

Ajoutez :
1. Des médicaments (Medicines)
2. Des pharmacies (Pharmacies)
3. Des stocks (Stock Items) pour lier médicaments et pharmacies

---

## Structure du projet

```
pharmafind-final/
├── backend/
│   ├── accounts/        # Authentification utilisateurs
│   ├── pharmacies/      # Gestion des pharmacies
│   ├── medicines/       # Médicaments et stocks
│   ├── orders/          # Commandes et ordonnances ← NOUVEAU
│   ├── config/          # Settings, URLs
│   ├── requirements.txt
│   └── setup_database.sql
├── frontend/
│   ├── app/
│   │   ├── commande/         # Page commande client ← NOUVEAU
│   │   ├── pharmacie/
│   │   │   └── commandes/    # Gestion commandes pharmacien ← NOUVEAU
│   │   ├── recherche/
│   │   └── ...
│   └── lib/
│       ├── api.ts       # Fonctions API
│       └── types.ts     # Types TypeScript
└── DEMARRER.bat         # Démarrage rapide Windows
```

---

## API Endpoints principaux

| Méthode | URL | Description |
|---------|-----|-------------|
| POST | /api/auth/register/ | Inscription |
| POST | /api/auth/login/ | Connexion |
| GET | /api/medicines/search/?q=paracetamol | Recherche médicament |
| GET | /api/orders/ | Mes commandes |
| POST | /api/orders/ | Créer une commande |
| GET | /api/orders/pharmacy/ | Commandes reçues (pharmacien) |
| PATCH | /api/orders/{id}/ | Mettre à jour statut |
