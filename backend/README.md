# PharmaFind — Backend Django

API REST Django pour le frontend Next.js PharmaFind Madagascar.

## Installation rapide

```bash
cd pharmafind-backend
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data      # données de démo
python manage.py runserver
```

API disponible sur : http://localhost:8000

## Endpoints API

### Authentification
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/register/` | Inscription utilisateur |
| POST | `/api/auth/login/` | Connexion → token |
| POST | `/api/auth/logout/` | Déconnexion |
| GET/PUT | `/api/auth/me/` | Profil utilisateur |

### Pharmacies
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/pharmacies/` | Liste des pharmacies |
| GET | `/api/pharmacies/{id}/` | Détail d'une pharmacie |
| GET | `/api/pharmacies/nearby/?lat=X&lng=Y&radius=5` | Pharmacies proches |
| GET | `/api/pharmacies/stats/` | Statistiques globales |
| POST | `/api/pharmacies/register/` | Inscription pharmacie (auth requise) |
| GET/PUT | `/api/pharmacies/dashboard/` | Dashboard pharmacie (auth requise) |

### Médicaments & Stock
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/medicines/` | Liste des médicaments |
| GET | `/api/medicines/autocomplete/?q=para` | Autocomplétion |
| GET | `/api/medicines/search/?q=para&lat=X&lng=Y` | Recherche avec stock |
| GET | `/api/medicines/pharmacies/{id}/stock/` | Stock d'une pharmacie |
| POST | `/api/medicines/stock/` | Ajouter stock (auth pharmacie) |
| PUT/DELETE | `/api/medicines/stock/{id}/` | Modifier/supprimer stock |

## Admin Django

```
http://localhost:8000/admin/
admin / admin1234
```

## Authentification Token

```
Authorization: Token <votre_token>
```

## Connecter le frontend Next.js

Dans `pharmafind-next/.env.local` :
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Puis remplacer dans les routes Next.js les données de démo par des appels API :

```ts
// Avant (données statiques)
import { DEMO_PHARMACIES } from '@/lib/data';

// Après (API Django)
const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/pharmacies/nearby/?lat=${lat}&lng=${lng}`);
const data = await res.json();
```
