# AéroBillet

Application web de **recherche de billets d'avion** avec présentation du **montant du billet**, filtres et tri, fiche détaillée du vol, devis client imprimable et parcours de réservation — prête pour **Vercel** (Node.js serverless, zéro dépendance npm).

## Déploiement sur Vercel

### 1. Préparer le dépôt Git

```powershell
git init
git add .
git commit -m "Application AeroBillet"
```

> `.env`, `.vercel/` et `data/` sont ignorés par `.gitignore` : ne jamais committer vos clés API.

### 2. Déployer

Deux options :
- **Depuis le site Vercel** : *Add New… → Project* → importer le dépôt GitHub/GitLab/Bitbucket → **Deploy**. Vercel détecte automatiquement `vercel.json`, sert `public/` à la racine et déploie les fonctions de `api/`.
- **Depuis le terminal** (Internet + compte Vercel requis) :

```powershell
npx vercel          # preview
npx vercel --prod   # production
```

### 3. Configurer les variables d'environnement Vercel

Dans **Project → Settings → Environment Variables**, ajouter :

| Variable | Valeur | Obligatoire |
|---|---|---|
| `AMADEUS_CLIENT_ID` | Client ID Amadeus Self-Service | Pour les vols réels |
| `AMADEUS_CLIENT_SECRET` | Client Secret Amadeus | Pour les vols réels |
| `AMADEUS_HOST` | `https://test.api.amadeus.com` (test) ou `https://api.amadeus.com` (prod) | Recommandé |
| `DEFAULT_CURRENCY` | `EUR` | Recommandé |
| `SESSION_SECRET` | Chaîne aléatoire longue (ex. générée avec `openssl rand -hex 32`) | **Oui en production** |
| `DEMO_MODE` | `false` | Optionnel |

Puis **Redeploy** pour appliquer les variables.

> Sans clés Amadeus, le site déployé fonctionne en **mode démonstration** (offres fictives clairement signalées), ce qui permet de valider l'interface immédiatement.

### 4. Obtenir les clés Amadeus (test gratuit)

1. Créer un compte sur [Amadeus for Developers — Self-Service](https://developers.amadeus.com/self-service).
2. **My Apps → Create New App** (environnement **Test**).
3. Copier `Client ID` et `Client Secret` dans les variables Vercel ci-dessus.

## Fonctionnalités

| Fonctionnalité | Détail |
|---|---|
| Recherche | Départ / destination avec autocomplétion IATA, aller simple ou aller-retour, passagers, classe, devise, vol direct |
| Prix | **Montant total affiché en évidence** sur chaque offre, décomposition tarif de base + taxes |
| Filtres & tri | Prix maximum, escales, fenêtre horaire, compagnies ; tri par prix, durée, départ ou arrivée |
| Fiche détaillée | Chronologie des segments, escales, terminaux, appareil, bagages inclus, détail des taxes |
| Devis client | Formulaire client → aperçu du devis numéroté (`DEV-…`), impression / PDF |
| Réservation | Formulaire **multi-passagers** adapté à la recherche → `Flight Offers Pricing` puis `Flight Orders` Amadeus (ou simulation en mode démo), confirmation avec référence et PNR |
| Historique | Devis et réservations enregistrés avec ré-impression à tout moment |

### Dimensionnement Vercel

- **Stateless** : le serveur ne conserve pas les offres en mémoire entre instances ; chaque offre est renvoyée au navigateur avec un **jeton signé HMAC** (valable 45 min) vérifié lors du devis ou de la réservation. Le prix ne peut donc pas être falsifié côté client, et un devis fonctionne même si la requête change d'instance.
- **Historique** : sur Vercel, le système de fichiers est en lecture seule ; les devis et réservations sont écrits dans `/tmp` (éphémère, non partagé entre instances). Pour un historique persistant, brancher une base de données (par ex. Vercel Postgres / Supabase) sur `lib/store.js`.
- **Paiement en ligne** : aucune donnée bancaire n'est collectée. Amadeus Self-Service crée un ordre de réservation, mais le **règlement et l'émission du billet** nécessitent un prestataire de paiement (PSP) et un accord de distribution (BSP/ARC).

## Développement local

Prérequis : **Node.js 18+**, aucune installation npm.

```powershell
node server.js
```

Ouvrir **http://localhost:3000** (ou définir `PORT=3123` si le 3000 est occupé : `$env:PORT=3123; node server.js`).

Pour activer les vols réels en local, copier `.env.example` vers `.env` et renseigner les clés Amadeus + `SESSION_SECRET`.

## Structure

```
vercel.json          Configuration Vercel (runtime nodejs22.x + en-têtes de sécurité)
api/*.js             Fonctions serverless Vercel (une par route /api/…)
server.js            Serveur local autonome (réutilise lib/handler.js)
lib/handler.js       Logique HTTP partagée : validation, routes API, fichiers statiques
lib/amadeus.js       Client OAuth2 + Flight Offers Search / Pricing / Orders / Locations
lib/token.js         Signature HMAC des offres (fonctionnement stateless sur Vercel)
lib/demo-data.js     Générateur d'offres de démonstration déterministes
lib/offers.js        Normalisation des offres et formatage français
lib/airports.js      Base locale d'aéroports IATA + géodésie
lib/store.js         Enregistrement des devis / réservations (data/records.json ou /tmp sur Vercel)
public/              Site multi-pages : index.html, recherche.html, vol.html, devis.html,
                     reservation.html, historique.html + assets/ (css, js, img)
```

## Pages du site

| Page | Rôle |
|---|---|
| `index.html` | Accueil : recherche, destinations populaires, présentation du parcours |
| `recherche.html` | Résultats, filtres (prix, escales, horaires, compagnies), tri |
| `vol.html` | Fiche détaillée : segments, escales, terminaux, appareil, bagages, détail du tarif |
| `devis.html` | Devis client numéroté avec aperçu et impression / PDF |
| `reservation.html` | Réservation multi-passagers et confirmation imprimable |
| `historique.html` | Liste des devis et réservations avec ré-impression |

La sélection d'une offre est conservée dans `sessionStorage` puis revalidée côté serveur via `/api/offers/resolve` (jeton HMAC signé).

## Routes API

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/config` | Mode actif (démo / Amadeus), devise |
| `GET` | `/api/health` | Contrôle de santé |
| `GET` | `/api/airports?q=` | Autocomplétion aéroports |
| `POST` | `/api/search` | Recherche d'offres normalisées avec prix + jeton signé |
| `POST` | `/api/offers/resolve` | Récupération d'une offre à partir de son jeton signé (entre pages) |
| `GET` | `/api/offers/:id` | Détail d'une offre |
| `POST` | `/api/quote` | Création d'un devis client |
| `POST` | `/api/booking` | Création d'une réservation (Amadeus ou démo) |
| `GET` | `/api/records` | Historique des devis et réservations |
