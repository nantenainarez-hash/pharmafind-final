# PharmaFind Madagascar — Next.js

Migration complète du projet PHP vers **Next.js 16** avec TypeScript et Tailwind CSS.

## 🚀 Structure des routes

| Route | Description |
|-------|-------------|
| `/` | Page d'accueil avec hero, pharmacies proches, fonctionnalités |
| `/recherche?q=...` | Recherche de médicaments avec autocomplétion |
| `/pharmacie/[id]` | Page détail d'une pharmacie + stock |
| `/pharmacie/tableau-de-bord` | Dashboard pharmacie (gestion stock) |
| `/pharmacie/inscription` | Inscription d'une nouvelle pharmacie (multi-étapes) |
| `/connexion` | Connexion utilisateur |
| `/inscription` | Inscription client |
| `/carte` | Carte interactive (prêt pour Leaflet) |

## 📡 API Routes

| Endpoint | Description |
|----------|-------------|
| `GET /api/autocomplete?q=text` | Autocomplétion médicaments |
| `GET /api/nearby?lat=X&lng=Y&radius=5` | Pharmacies proches |
| `GET /api/stock?pharmacy_id=N` | Stock d'une pharmacie |

## ⚙️ Installation

```bash
npm install
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000)

## 🗄️ Connexion à la base de données

Actuellement le projet utilise des données de démonstration (`lib/data.ts`).

Pour connecter une vraie base MySQL :

1. Installez Prisma : `npm install prisma @prisma/client`
2. Copiez le schéma depuis `database.sql`
3. Remplacez les fonctions dans `lib/data.ts` par des appels Prisma

## 📦 Dépendances

- **Next.js 16** — Framework React
- **TypeScript** — Typage statique
- **Tailwind CSS v4** — Styles utilitaires
- **Lucide React** — Icônes (optionnel)
- **Font Awesome 6** — Icônes médicales (CDN)

## 🗺️ Intégration de la carte

Pour activer la vraie carte Leaflet :

```bash
npm install leaflet react-leaflet @types/leaflet
```

Puis remplacez le placeholder dans `/app/carte/page.tsx` par un composant `MapContainer`.

## 🔒 Authentification

Pour une vraie authentification, utilisez **NextAuth.js** :

```bash
npm install next-auth
```

## 🚀 Déploiement

Le projet est prêt pour **Vercel** :

```bash
vercel deploy
```
