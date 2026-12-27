# Acolyte

> Plus jamais de « vu » à 23 h.

**Démo en ligne : https://acolyte-app.onrender.com**

Acolyte est un site web complet (landing, tunnel de quiz, espace membre, guides, pages légales) inspiré de [komplice.app](https://komplice.app) : l'utilisateur colle une conversation ou dépose des captures, Acolyte estime l'intérêt de l'autre personne, décode son humeur et propose une réponse prête à copier, adaptée au style de l'utilisateur.

Marque, textes, visuels et interface sont originaux. Le projet n'est affilié ni à komplice.app ni aux applications tierces citées (Snapchat, Instagram, TikTok, WhatsApp, Tinder, Hinge, Bumble, SMS).

## Démarrage

Prérequis : **Node.js 24+** (aucune dépendance npm à installer, le serveur n'utilise que la bibliothèque standard).

```bash
cd komplice
npm start            # node server/server.mjs → http://localhost:3000
# ou en développement (redémarrage auto) :
npm run dev
```

Variables d'environnement utiles :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `PORT` | `3000` | Port d'écoute |
| `HOST` | `0.0.0.0` | Interface d'écoute |
| `COOKIE_SECURE` | — | Mettre `1` derrière HTTPS pour ajouter `Secure` au cookie de session |
| `OPENAI_API_KEY` / `OPENROUTER_API_KEY` / `GROQ_API_KEY` | — | Active l'analyse par LLM (sinon moteur heuristique local) |
| `LLM_BASE_URL` | selon la clé | Endpoint compatible OpenAI (`…/v1`) |
| `LLM_MODEL` | `gpt-4o-mini` / `llama-3.3-70b-versatile` | Modèle utilisé |

Sans clé LLM, l'analyse fonctionne avec le moteur heuristique local (intérêt, humeur, signaux, réponse, alternatives, plan). La lecture des **captures d'écran** nécessite en revanche un modèle de vision configuré (`OPENAI_API_KEY` ou équivalent compatible) ; sinon le serveur renvoie un message clair invitant à copier-coller le texte de la conversation.

## Ce que contient le site

- `/` — landing page (hero animé « Inès », compteur en direct, démo en 3 secondes, Vox, témoignages, FAQ).
- `/quiz` — tunnel en 12 étapes : prénoms, appli, timing, problème, objectif, test de réflexes, import (copier-coller ou captures), analyse, aperçu verrouillé, paywall, écran de fin.
- `/app` — espace membre : liste des dossiers, détail (intérêt, humeur, signaux, réponse copiable, deux alternatives, « Autre réponse », plan, conversation), réécriture de brouillon, nouvelle analyse, réglages (abonnement, résiliation, suppression des données).
- `/login`, `/signup`, `/forgot-password` — authentification (cookie de session `HttpOnly`), import automatique des dossiers créés en invité.
- `/histoires`, `/histoires/:slug` — 3 histoires interactives originales (personnages fictifs, 4 paliers chacune) : jauge d'intérêt, 3 choix par palier, réaction du personnage, feedback + règle à retenir, fin selon le score. Progression en `localStorage` (`kp.histoires.v1`).
- `/guides`, `/guides/:slug` — 5 guides/outils dont un test « Faut-il la relancer ? » et des listes de messages copiables.
- `/legal/:slug` — CGU, CGV, confidentialité, mentions légales.
- `/aide` — formulaire de contact + FAQ.

Comportement invité : les dossiers et l'abonnement sont stockés dans `localStorage` (`kp.quiz.v1`, `kp.dossiers.v1`, `kp.subscription.v1`), puis synchronisés vers le compte à la connexion ou à la création de compte.

## Démo : paiement simulé

Le paiement est **simulé** : `POST /api/subscribe` enregistre un abonnement sans aucun débit réel, et aucun e-mail n'est envoyé (mot de passe oublié, contact). Les tarifs affichés : 5,99 €/semaine, 19,99 €/mois, et + Vox (coach vocal) 7,99 €/semaine ou 24,99 €/mois. Les CGV et l'interface le mentionnent explicitement.

Avant une mise en production réelle, il faudra : brancher un vrai prestataire de paiement, envoyer de vrais e-mails (vérification, réinitialisation), compléter les mentions légales (éditeur, hébergeur) et une vraie politique de rétention.

## Données & sécurité

- Stockage : fichier JSON `data/db.json` (créé au démarrage, écriture atomique, permissions `600`). Supprimer ce fichier remet la démo à zéro.
- Mots de passe : `scrypt` avec sel aléatoire, comparaison à temps constant. Sessions : jeton aléatoire 32 octets, cookie `HttpOnly`, `SameSite=Lax`, 30 jours.
- En-têtes : CSP stricte (`script-src 'self'`, aucun script inline), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Taille maximale du corps de `/api/analyze` : 9 Mo (jusqu'à 5 captures compressées côté client). `/api/dossiers/import` : 1 Mo.
- `DELETE /api/me` supprime le compte, les dossiers, les sessions et l'abonnement.

## API

| Méthode | Route | Description |
| --- | --- | --- |
| `GET` | `/api/health`, `/api/stats` | État du service et compteurs |
| `GET` | `/api/auth/me` | Utilisateur courant |
| `POST` | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/forgot` | Authentification |
| `POST` | `/api/analyze` | Analyse une conversation (`raw`, `messages` ou `images` + contexte) |
| `GET` | `/api/dossiers` | Liste des dossiers de l'utilisateur connecté |
| `POST` | `/api/dossiers/import` | Importe les dossiers créés en invité |
| `DELETE` | `/api/dossiers/:id` | Supprime un dossier |
| `POST` | `/api/dossiers/:id/reply` | Régénère la réponse principale (compte connecté) |
| `POST` | `/api/dossiers/:id/rewrite` | Réécrit un brouillon (compte connecté) |
| `POST` | `/api/reply` | Régénère une réponse sans compte (invité) |
| `POST` | `/api/rewrite` | Réécrit un brouillon sans compte (invité) |
| `POST` | `/api/subscribe`, `/api/subscription/cancel` | Abonnement simulé / résiliation |
| `DELETE` | `/api/me` | Supprime toutes les données du compte |
| `POST` | `/api/contact` | Enregistre un message d'aide |

## Structure

```
komplice/
├── server/
│   ├── server.mjs      # serveur HTTP, routage, en-têtes de sécurité, API
│   ├── analyzer.mjs    # moteur local + LLM optionnel + transcription des captures
│   ├── content.mjs     # guides, pages légales, aide, 404 (rendu serveur)
│   ├── histoires.mjs   # histoires interactives : données + rendu serveur
│   └── store.mjs       # persistance JSON, comptes, sessions, dossiers
├── public/
│   ├── index.html, quiz.html, app.html, login.html
│   ├── css/            # base, landing, quiz, app, pages, histoires
│   ├── js/             # common, landing, quiz, app, auth, pages, histoires
│   ├── fonts/          # polices woff2 auto-hébergées
│   ├── img/            # avatars SVG
│   ├── icon.svg, og.svg, manifest.webmanifest, sw.js
├── data/db.json        # créé à l'exécution
├── render.yaml         # blueprint de déploiement Render (plan gratuit)
└── package.json
```

## Déploiement (Render, gratuit)

Le site est déployé sur **Render** (service web Node, plan gratuit) via le blueprint [`render.yaml`](render.yaml) : **https://acolyte-app.onrender.com** (déploiement automatique à chaque push sur `main`).

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Prince1974/acolyte)

1. Se connecter à Render avec GitHub et autoriser le dépôt `Prince1974/acolyte`.
2. Render lit `render.yaml` et déploie automatiquement (région Francfort, Node 24, `COOKIE_SECURE=1`, health check `/api/health`).
3. Ajouter éventuellement une clé LLM (`OPENAI_API_KEY`, `OPENROUTER_API_KEY` ou `GROQ_API_KEY`) dans *Environment* pour activer les réponses IA et la lecture des captures (sans clé, le moteur heuristique local répond déjà).

> **Stockage éphémère** : sur le plan gratuit de Render, le système de fichiers (donc `data/db.json`) est réinitialisé à chaque redéploiement, redémarrage ou mise en veille. C'est acceptable pour une démo (les comptes et dossiers peuvent disparaître). Pour une vraie production, brancher un disque persistant (plan payant) ou une base externe, puis un vrai paiement et de vrais e-mails.

Le site est aussi déployable sur toute plateforme Node (Railway, Fly.io, Koyeb, VPS) : `npm install && npm start`, avec `PORT` fourni par l'hébergeur et `COOKIE_SECURE=1` derrière HTTPS.

## Notes

- Les textes et tarifs sont en français, pensés pour un public francophone ; la voix éditoriale est cash, drôle et respectueuse (Acolyte refuse d'aider à insister après un non).
- Le service worker (`public/sw.js`) et le manifest permettent l'installation en PWA sur localhost/HTTPS ; les pages membres et l'API restent exclues du cache.
- Polices : Archivo, Plus Jakarta Sans, JetBrains Mono, Outfit (Google Fonts, licence SIL OFL), auto-hébergées dans `public/fonts`.
