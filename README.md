# AéroBillet (Next.js)

Application web **Next.js 16 (App Router)** de recherche de billets d'avion avec présentation du **montant du billet**, filtres et tri, fiche détaillée du vol, devis client imprimable et réservation multi-passagers — prête pour **Vercel** et l'**API Amadeus Self-Service**.

## Démarrage local

Prérequis : **Node.js 20.9+**.

```powershell
npm install
npm run dev
```

Ouvrir **http://localhost:3000** (ou `$env:PORT=3123; npm run dev` si le port 3000 est occupé).

Pour activer les vols réels en local :

```powershell
npm run env:init      # crée .env + génère SESSION_SECRET
# renseigner AMADEUS_CLIENT_ID et AMADEUS_CLIENT_SECRET dans .env
npm run env:check     # teste l'authentification et une recherche de vols Amadeus
npm run dev
```

`.env` est ignoré par Git : vos clés ne sont jamais versionnées. Sans clés, le site fonctionne en **mode démonstration** clairement signalé.

## Déploiement sur Vercel

Le dépôt GitHub est connecté : **https://github.com/iriefrederic52-coder/aeroport.git**

- **Depuis Vercel** : *Add New… → Project* → importer le dépôt → **Deploy** (Next.js détecté automatiquement par `vercel.json`).
- **Depuis le terminal** (authentification Vercel requise) :

```powershell
npx vercel login
npx vercel --prod
```

### Variables d'environnement Vercel

Dans **Project → Settings → Environment Variables**, puis **Redeploy** :

| Variable | Valeur | Obligatoire |
|---|---|---|
| `AMADEUS_CLIENT_ID` | Client ID Amadeus Self-Service | Pour les vols réels |
| `AMADEUS_CLIENT_SECRET` | Client Secret Amadeus | Pour les vols réels |
| `AMADEUS_HOST` | `https://test.api.amadeus.com` (test) ou `https://api.amadeus.com` (prod) | Recommandé |
| `DEFAULT_CURRENCY` | `EUR` | Recommandé |
| `SESSION_SECRET` | Chaîne aléatoire longue (ex. `openssl rand -hex 32`) | **Oui en production** |
| `DEMO_MODE` | `false` | Optionnel |

Sans clés Amadeus, l'application fonctionne en **mode démonstration** clairement signalé, pour valider l'interface immédiatement.

### Obtenir les clés Amadeus (test gratuit)

1. Créer un compte sur [Amadeus for Developers — Self-Service](https://developers.amadeus.com/self-service).
2. **My Apps → Create New App** (environnement **Test**).
3. Copier `Client ID` et `Client Secret` dans les variables Vercel ci-dessus.

## Pages (App Router)

| Route | Rôle |
|---|---|
| `/` | Accueil : hero illustré, recherche, destinations populaires, parcours |
| `/recherche` | Résultats, filtres (prix, escales, horaires, compagnies), tri |
| `/vol` | Fiche détaillée : segments, escales, terminaux, appareil, bagages, détail du tarif |
| `/devis` | Devis client numéroté avec aperçu et impression / PDF |
| `/reservation` | Réservation multi-passagers et confirmation imprimable |
| `/historique` | Devis et réservations enregistrés avec ré-impression |

L'offre choisie est conservée dans `sessionStorage` puis revalidée côté serveur via `POST /api/offers/resolve` (jeton HMAC signé, TTL 45 min).

## Routes API (Route Handlers)

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/config` | Mode actif (démo / Amadeus), devise |
| `GET` | `/api/health` | Contrôle de santé |
| `GET` | `/api/airports?q=` | Autocomplétion aéroports |
| `POST` | `/api/search` | Recherche d'offres normalisées avec prix + jeton signé |
| `POST` | `/api/offers/resolve` | Récupération d'une offre à partir de son jeton signé |
| `GET` | `/api/offers/:id` | Détail d'une offre |
| `POST` | `/api/quote` | Création d'un devis client |
| `POST` | `/api/booking` | Création d'une réservation (Amadeus ou démo) |
| `GET` | `/api/records` | Historique des devis et réservations |

## Architecture

```
app/
  layout.jsx           Mise en page globale (en-tête, pied de page, modale document)
  globals.css          Design system (responsive + impression)
  page.jsx             Accueil
  recherche/page.jsx   Résultats & filtres
  vol/page.jsx         Fiche détaillée
  devis/page.jsx       Devis client
  reservation/page.jsx Réservation
  historique/page.jsx  Historique
  api/*/route.js       Route Handlers Next.js (délèguent à lib/handler.js)
components/            Composants React réutilisables
lib/
  handler.js           Logique API partagée : validation, routes, jetons signés
  next-api.js          Adaptateur Request/Response → handleApi
  amadeus.js           Client OAuth2 + Flight Offers Search / Pricing / Orders / Locations
  token.js             Signature HMAC des offres (stateless sur Vercel)
  demo-data.js         Générateur d'offres de démonstration
  offers.js            Normalisation des offres et formatage français
  airports.js          Base locale d'aéroports IATA + géodésie
  store.js             Devis / réservations (data/records.json en local, /tmp sur Vercel)
  client/              Utilitaires et hook côté client
public/assets/img/     Illustration hero et favicon
next.config.mjs        En-têtes de sécurité
vercel.json            Détection Next.js + en-têtes
```

## Responsive & PWA

- **Mobile-first** : navigation par onglets en bas sur téléphone (`components/MobileTabBar.jsx`), filtres repliables sur la page de recherche, champs tactiles ≥ 46 px, respect des zones sûres (`env(safe-area-inset-*)`), modale d'impression en feuille plein écran, adaptation jusqu'à 320 px de large et en paysage.
- **Installable comme application** : `public/manifest.webmanifest` (`display: standalone`), icônes PNG 192/512 et masquable Android, `apple-touch-icon` et métadonnées iOS, `viewport-fit=cover`, thème navigateur.
- **Hors ligne** : `public/sw.js` met en cache l'interface et les pages (stratégie réseau prioritaire avec repli hors ligne) ; les routes `/api/*` ne sont jamais mises en cache car les offres et jetons sont dynamiques. Le service worker est enregistré uniquement en production (`npm run build && npm start` ou Vercel).
- **Invite d'installation** : `components/PwaProvider.jsx` affiche un bandeau « Installer AéroBillet » sur Android/Chrome (événement `beforeinstallprompt`) et les instructions « Partager → Sur l'écran d'accueil » sur iPhone, avec indicateur hors ligne.
- Pour régénérer les icônes après modification du logo : `node scripts/generate-icons.mjs` (nécessite `sharp`, fourni par Next.js).

## Notes de production

- **Stateless** : le prix est signé HMAC dans le jeton envoyé au navigateur, vérifié à chaque devis/réservation ; aucune falsification possible et compatibilité avec plusieurs instances serverless.
- **Historique** : sur Vercel, `/tmp` est éphémère et non partagé entre instances. Pour un historique persistant, brancher une base de données (Vercel Postgres / Supabase) dans `lib/store.js`.
- **Paiement en ligne** : aucune donnée bancaire n'est collectée. Amadeus Self-Service crée un ordre de réservation mais le **règlement et l'émission du billet** nécessitent un PSP et un accord de distribution (BSP/ARC).
