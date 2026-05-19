# ✈ RouteLibre — Voyages Accessibles pour Tous

> **Plateforme communautaire pour voyageurs en situation de handicap**

![Version](https://img.shields.io/badge/version-1.2.0-0F766E?style=flat-square)
![Statut](https://img.shields.io/badge/statut-stable-16A34A?style=flat-square)
![Lighthouse](https://img.shields.io/badge/Lighthouse-100%25-F59E0B?style=flat-square&logo=lighthouse)
![WCAG](https://img.shields.io/badge/WCAG_2.2-AAA-0F766E?style=flat-square)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.0-7952B3?style=flat-square&logo=bootstrap)
![Vanilla JS](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=flat-square&logo=javascript&logoColor=000)
![Licence](https://img.shields.io/badge/licence-pédagogique-DC2626?style=flat-square)

```
## 📸 Aperçu

### Page d'accueil
![Accueil RouteLibre](docs/screenshots/home.png)

### Publications
![Publications](docs/screenshots/publications.png)

### Administration
![Panneau admin](docs/screenshots/admin.png)

```

Projet fil rouge DWWM — Titre Professionnel Niveau 5 (RNCP 37674)
MODE 83 · Centre de Formation Numérique · Draguignan (Var, 83)
Formateur : Jean-Claude Lugo · ljc832016@gmail.com
GitHub    : https://github.com/pythonman83
```

---

## Sommaire

- [Présentation](#-présentation)
- [Démarrage rapide](#-démarrage-rapide)
- [Comptes de démonstration](#-comptes-de-démonstration)
- [Stack technique](#-stack-technique)
- [Structure du projet](#-structure-du-projet)
- [Routage SPA](#-routage-spa-hash-routing)
- [Fonctionnalités par rôle](#-fonctionnalités-par-rôle)
- [Architecture données](#-architecture-données-localstorage)
- [Design system](#-design-system)
- [Accessibilité WCAG 2.2](#-accessibilité-wcag-22)
- [Traduction FR ↔ EN](#-traduction-fr--en)
- [Administration](#-panneau-dadministration)
- [Sécurité](#-sécurité)
- [Performances Lighthouse](#-performances-lighthouse)
- [Compatibilité navigateurs](#-compatibilité-navigateurs)
- [Évolutions futures](#-évolutions-futures)
- [Objectifs pédagogiques DWWM](#-objectifs-pédagogiques-dwwm)
- [Licence](#-licence)

---

## 📋 Présentation

**RouteLibre** est une **SPA (Single Page Application) 100 % côté client**, sans serveur, sans base de données distante. 
Elle simule une plateforme communautaire permettant aux voyageurs en situation de handicap de partager leurs expériences, 
découvrir des hébergements accessibles et s'entraider.

### Public cible

| Utilisateurs principaux | Utilisateurs secondaires |
|---|---|
| Personnes en situation de handicap moteur | Médiateurs numériques |
| Personnes malvoyantes ou non-voyantes | Associations d'accompagnement |
| Personnes malentendantes | Offices de tourisme |
| Personnes avec troubles cognitifs ou Dys | Collectivités territoriales |
| Personnes âgées et aidants | Structures d'accueil spécialisées |

### Fonctionnalités principales

- Partage de **publications et récits de voyage** (texte, photos, vidéos YouTube / Vimeo / MP4)
- Consultation et évaluation d'**hôtels accessibles** filtrés par type de handicap et équipements
- Système de **likes, commentaires et réponses** imbriquées
- **Galerie médias** par lieu (photos et vidéos, visionneuse plein écran)
- Gestion de **profil personnel** (bio, initiales avatar, mot de passe)
- **Messagerie communauté → administration** avec suivi des réponses
- **Panneau d'administration complet** avec graphiques statistiques temps réel (SVG natif)
- **Widget météo géolocalisé** dans le hero (OpenWeatherMap, fallback IP, fallback statique)
- **Horloge temps réel** avec date dynamique
- **Traduction FR ↔ EN** en temps réel sans rechargement (MutationObserver)
- **Thème clair / sombre** et échelle de texte ×1 / ×1,125 / ×1,25
- **Ascenseur premium** animé pour le retour haut de page (SVG + anneau de progression)

> Toutes les données sont persistées dans le `localStorage` du navigateur.  
> **Aucun serveur, aucun hébergement, aucune connexion Internet requis pour fonctionner** (hormis les ressources CDN externes au premier chargement).

---

## 🚀 Démarrage rapide

### Prérequis

Aucune installation requise. Aucun `npm install`. Aucun bundler.  
Un navigateur moderne suffit (Chrome ≥ 100 recommandé).

### Structure des fichiers

```
RouteLibre/
├── index.html                  ← Point d'entrée unique (SPA)
├── css/
│   └── styles.css              ← Design system complet (~1 500 lignes)
├── js/
│   ├── storage.js              ← Couche données : DB object + seeds localStorage
│   ├── auth.js                 ← Authentification, sessions, gestion des rôles
│   ├── app.js                  ← Contrôleur SPA principal (routeur hash + toutes les vues)
│   ├── admin.js                ← Panneau d'administration + graphiques statistiques SVG
│   └── translate.js            ← Module de traduction FR ↔ EN (MutationObserver)
├── assets/
│   └── images/                 ← Logo, favicon, photos de démonstration
└── ressources/
    ├── comptes-demo.txt
    └── role-application.txt
```

### Lancement

#### Option A — VS Code + Live Server ✅ (recommandé)

```
1. Ouvrir le dossier RouteLibre/ dans VS Code
2. Clic droit sur index.html → « Open with Live Server »
3. L'application s'ouvre sur http://localhost:5500
```

Avantages : rechargement automatique, géolocalisation GPS active, iframes vidéo fonctionnelles,
 `localStorage` isolé par origine.

#### Option B — Double-clic sur `index.html`

Ouverture via le protocole `file://`. Navigation et `localStorage` fonctionnels.

Limitations en `file://` :
- Géolocalisation GPS bloquée par Chrome → fallback automatique sur géolocalisation IP (`ip-api.com`) 
puis coordonnées statiques Draguignan (43,55°N / 6,38°E)
- Iframes YouTube / Vimeo remplacées par miniatures cliquables (lien externe)

> ⚠️ Les données `localStorage` sont **cloisonnées par origine**. 
Les comptes créés sur `localhost:5500` ne sont pas visibles en `file://`, et vice-versa.

### Réinitialisation des données de démonstration

```
DevTools (F12) → Application → Storage → Local Storage
→ Sélectionner l'origine → bouton « Clear all »
→ Recharger la page (F5) : le seed se relance automatiquement
```

---

## 🔑 Comptes de démonstration

| Email | Mot de passe | Rôle | Accès |
|---|---|---|---|
| `admin@accessvoyage.fr` | `Admin2026!` | Administrateur | Tout |
| `marie@demo.fr` | `Demo2026!` | Modérateur | Admin partiel |
| `sophie@demo.fr` | `Demo2026!` | Membre | Espace personnel |
| `thomas@demo.fr` | `Demo2026!` | Membre | Espace personnel |

> Les boutons de connexion rapide sont disponibles directement sur la page `#login` — aucune saisie manuelle nécessaire.

---

## 🛠 Stack technique

| Technologie | Version | Rôle |
|---|---|---|
| HTML5 sémantique | — | Structure, ARIA complet, JSON-LD structured data |
| CSS3 | — | Design system, variables CSS, animations, glassmorphism, scrollbar custom |
| JavaScript | ES2022 | SPA vanilla, pattern DB, routeur hash, Web Audio API |
| Bootstrap | **5.3.0** | Grille responsive, dropdown, modales, accordéons, utilitaires |
| Bootstrap Icons | **1.11.3** | Iconographie complète |
| Google Fonts | — | Playfair Display (titres) · Nunito (corps) |
| OpenWeatherMap API | 2.5 | Météo géolocalisée (clé API intégrée, TTL 10 min) |
| ip-api.com | — | Géolocalisation IP (fallback si GPS refusé) |
| SVG natif | — | Graphiques barres + anneau, ascenseur premium |

**Aucun framework JS. Aucune dépendance npm. Aucun bundler. Aucun fichier de configuration.**

---

## 🗺 Routage SPA (hash routing)

L'application écoute `window.location.hash` et l'événement `hashchange`.  
Aucun serveur de routage n'est nécessaire : tout fonctionne en `file://`.

| Route | Vue rendue | Accès |
|---|---|---|
| `#home` | Accueil : hero + météo + horloge + stats + publications récentes + hôtels vedettes | Public |
| `#publications` | Liste des publications avec filtres (catégorie, note, recherche texte) | Public |
| `#pub/[id]` | Détail d'une publication : corps, galerie médias, vidéos, commentaires | Public |
| `#hotels` | Liste des hôtels accessibles avec filtres (type de handicap, équipements, ville) | Public |
| `#hotel/[id]` | Détail d'un hôtel : équipements, notes, avis communauté | Public |
| `#videos` | Bibliothèque vidéos communautaires | Public |
| `#community` | FAQ accordéon + messagerie Q&A | Public |
| `#login` | Formulaire de connexion (boutons démo intégrés) | Public |
| `#register` | Formulaire d'inscription complet avec validation | Public |
| `#profile` | Profil utilisateur, statistiques personnelles, mes publications | Connecté |
| `#new-publication` | Formulaire de création de publication (photos + vidéos) | Connecté |
| `#admin` | Panneau d'administration complet | Admin / Modérateur |
| `#tab/[slug]` | Onglets de navigation personnalisés par l'administrateur | Public |
| `#*` | Page 404 personnalisée avec suggestions de navigation | — |

### Mécanique du routeur (extrait `app.js`)

```javascript
// Écoute les changements d'URL hash
window.addEventListener('hashchange', () => App.route());

// Parse : #pub/pub-001 → { view: 'pub', params: ['pub-001'] }
// La vue est injectée dans #app-root via innerHTML
App.route(); // appelé au DOMContentLoaded
```

La navbar active (`aria-current="page"`) est mise à jour à chaque changement de route.  
L'annonceur lecteur d'écran (`#sr-announcer`, `aria-live="polite"`) notifie les changements de page.

---

## 👥 Fonctionnalités par rôle

### Visiteur (non connecté)

- Navigation complète : accueil, publications, hôtels, vidéos, communauté
- Lecture des publications, détails hôtels, galeries médias
- Consultation de la FAQ et envoi de questions à l'administration
- Accès à la météo géolocalisée et à l'horloge temps réel
- Changement de thème (clair/sombre), taille de texte, langue

### Membre (connecté)

Toutes les fonctions visiteur, plus :

- ✍️ Créer, modifier, supprimer ses propres publications (texte, photos, vidéos, score d'accessibilité, tags, localisation)
- ❤️ Liker / unliker des publications
- 💬 Commenter des publications et des hôtels
- ↩️ Répondre à des commentaires (imbrication 1 niveau)
- 📷 Ajouter des photos et vidéos à ses publications
- 👤 Gérer son profil (prénom, nom, pseudo, bio, mot de passe)
- ✉️ Envoyer des questions à l'administration et consulter les réponses
- 🔔 Accéder à ses notifications

### Modérateur (`subadmin`)

Toutes les fonctions membre, plus :

- Accès au panneau d'administration (sauf gestion des rôles)
- Modération des publications (activer / désactiver)
- Réponse aux messages communauté
- Gestion des médias (validation, désactivation)

### Administrateur

Accès complet à toutes les fonctions, plus :

- **Tableau de bord** : KPIs en temps réel + graphiques SVG (publications/mois, répartition catégories)
- **Utilisateurs** : CRUD, promotion/rétrogradation de rôle, activation/désactivation
- **Publications** : modération, suppression définitive
- **Hôtels** : CRUD complet (nom, description, adresse, étoiles, score, équipements, types de handicap, prix)
- **Messages** : lecture, réponse, archivage, suppression
- **FAQ** : CRUD complet des questions/réponses
- **Vidéos** : gestion de la bibliothèque communautaire (YouTube / Vimeo / MP4 direct)
- **Onglets Nav** : personnalisation dynamique des liens de la barre de navigation (label, icône, ordre, slug)

---

## 🗄 Architecture données (localStorage)

Toutes les collections sont gérées par l'objet global `DB` exposé par `storage.js`.  
Ce pattern est inspiré d'un ORM minimaliste.

### Collections

| Clé localStorage | Type | Contenu |
|---|---|---|
| `av_users` | Array | Profils utilisateurs, rôle, mot de passe hashé (djb2+salt) |
| `av_session` | Object | Utilisateur actuellement connecté (données non sensibles) |
| `av_publications` | Array | Publications actives et inactives + médias associés |
| `av_hotels` | Array | Hôtels avec équipements (15 critères) et types de handicap |
| `av_comments` | Array | Commentaires liés aux publications et hôtels, avec réponses |
| `av_messages` | Array | Messages communauté → administration (avec statut) |
| `av_settings` | Object | Paramètres globaux (darkMode, textScale, version) |
| `av_faq` | Array | Questions/réponses de la FAQ (ordonnées, CRUD admin) |
| `av_categories` | Array | Catégories publications (id, nom, icône, couleur hex) |
| `av_reports` | Array | Signalements de contenus |
| `av_favorites` | Array | Favoris par utilisateur |
| `av_notifications` | Array | Notifications utilisateurs |
| `av_navtabs` | Array | Configuration dynamique des onglets de navigation |
| `av_videos` | Array | Bibliothèque vidéos communautaires |
| `av_weather` | Object | Cache météo (TTL : 10 min) |
| `av_geo` | Object | Cache coordonnées GPS (TTL : 4 h) |
| `rl-lang` | String | Préférence de langue (`fr` / `en`) |

### API de l'objet DB

```javascript
// Lecture
DB.get(DB.C.PUBLICATIONS)              // Toute la collection
DB.byId(DB.C.USERS, 'user-001')        // Un enregistrement par ID
DB.where(DB.C.MESSAGES, {status:'pending'}) // Filtre par propriétés
DB.count(DB.C.COMMENTS)               // Comptage

// Écriture
DB.insert(DB.C.COMMENTS, {...})        // Insérer (génère UUID + timestamps)
DB.update(DB.C.HOTELS, id, {...})      // Mise à jour partielle (merge)
DB.delete(DB.C.PUBLICATIONS, id)       // Suppression (soft delete : active:false)

// Cache / TTL
DB.getOne(DB.C.WEATHER)               // Lire un singleton
DB.setOne(DB.C.WEATHER, {...})         // Écrire un singleton
DB.isFresh(DB.C.WEATHER, 10 * 60000)  // Vérifier la fraîcheur du cache

// Paramètres
DB.getSetting('darkMode')              // Lire un paramètre persistant
DB.setSetting('textScale', 1.25)       // Écrire un paramètre persistant

// Utilitaires
DB.uid()                               // Générer un UUID v4-like
DB.hashPwd('monMotDePasse')            // Hasher un mot de passe (djb2 + salt statique)
DB.checkPwd('motDePasse', hash)        // Vérifier un mot de passe
```

### Versioning et migrations

L'objet `DB` intègre un mécanisme de migration automatique.  
À chaque initialisation, la version stockée (`av_settings.version`) est comparée à la version courante (`1.2.0`).  
Si une migration est nécessaire, elle s'exécute silencieusement.

```javascript
// Migrations connues
// v1.0.0 → v1.1.0 : ajout du champ bio aux utilisateurs
// v1.1.0 → v1.2.0 : ajout de la collection av_navtabs + av_videos
```

### Données de démonstration (seed)

Au premier chargement, `DB.init()` injecte automatiquement :

- **4 utilisateurs** (1 admin, 1 modérateur, 2 membres)
- **6 publications** avec photos, tags et score d'accessibilité
- **6 hôtels accessibles** dans des grandes villes françaises
- **8 catégories** de publications (Hôtel, Restaurant, Transport, Activité, Musée, Nature, Plage, Shopping)
- **6 entrées FAQ**
- **1 vidéo communautaire** de démonstration
- **Messages, commentaires et notifications** d'exemple

---

## 🎨 Design system

Le design system est défini dans `css/styles.css` via des **variables CSS** centralisées.

### Palette principale

| Token | Mode clair | Mode sombre | Usage |
|---|---|---|---|
| `--color-primary` | `#0F766E` | `#14B8A6` | Teal principal (boutons, liens, accents) |
| `--color-primary-dark` | `#0D5F59` | `#0F766E` | Survols, emphases |
| `--color-accent` | `#F59E0B` | `#F59E0B` | Amber (CTA secondaires, étoiles) |
| `--bg-body` | `#F0FDF8` | `#0D1B2A` | Fond page |
| `--bg-surface` | `#FFFFFF` | `#152535` | Fond cartes / modales |
| `--text-primary` | `#0C1A18` | `#E2F8F5` | Texte principal |
| `--text-secondary` | `#334155` | `#A8D8D2` | Texte secondaire |
| `--text-muted` | `#475569` | `#6B9EA0` | Texte atténué (≥ 6,6:1 sur blanc ✓) |

### Typographie

| Famille | Rôle | Graisses |
|---|---|---|
| Playfair Display | Titres (`--font-heading`) | 600, 700, 800 |
| Nunito | Corps (`--font-body`) | 400, 500, 600, 700 |

Taille de base : `1,05 rem` (≈ 16,8 px). Échelle multiplicative : ×1 / ×1,125 / ×1,25 via `--text-scale`.

### Composants CSS inclus

Le fichier `styles.css` organise les composants en **33 sections numérotées** :

- Variables et reset · Navbar · Section héros · Barre de recherche
- Cartes (publications, hôtels) · Badges et tags · Étoiles de notation
- Boutons (primaire, accent, outline, ghost, like) · Formulaires
- Conteneur d'authentification · Drop zone médias · Commentaires
- Profil · Panneau d'administration (sidebar, KPIs, tables, status/role badges)
- Sections communes · Toasts · Modales · FAQ accordéon · Filtres
- Pagination · Skeleton loader · Empty states · Testimonials · CTA · Footer
- Bouton retour en haut · Utilitaires · Responsive · Dark mode overrides Bootstrap
- Print · Galerie médias (strip, modal, visionneuse) · Scrollbar personnalisée
- **Ascenseur premium** (SVG + animations, tokens teal/amber, correctifs contraste WCAG)

### Ascenseur premium (retour haut de page)

Bouton retour haut de page unique avec :

- Anneau SVG de progression (`stroke-dashoffset`) synchronisé au scroll
- Portes animées (ouverture/fermeture) via CSS `transform`
- Indicateur d'étage dynamique (`01`→`12`→`RDC`)
- Halo ambiant pulsant
- Balayage lumineux au survol
- Anneau de confirmation `ding` à l'arrivée
- Tooltip accessible (`aria-hidden="true"`)
- Navigation clavier complète (`tabindex="0"`, `Enter`, `Espace`)

---

## ♿ Accessibilité WCAG 2.2

Ce projet cible la conformité **WCAG 2.2 niveau AAA** avec audit Lighthouse **100 / 100**.

### Critères d'accessibilité implémentés

| Critère WCAG | Implémentation |
|---|---|
| 1.1.1 Contenu non textuel | `alt`, `aria-label`, `aria-hidden="true"` sur tous les visuels |
| 1.3.1 Information et relations | HTML5 sémantique (`main`, `nav`, `article`, `section`, `aside`, `footer`) |
| 1.3.5 Identifier l'objet | Attribut `autocomplete` sur tous les champs de formulaire |
| 1.4.1 Utilisation de la couleur | Information jamais transmise par la couleur seule |
| 1.4.3 Contraste (minimum) | Ratio ≥ 4,5:1 sur tous les textes (≥ 3:1 texte large) |
| 1.4.6 Contraste (amélioré) | Ratio ≥ 7:1 sur tous les textes courants (AAA) |
| 1.4.10 Reflow | Layout fluide sans défilement horizontal à 320 px |
| 1.4.11 Contraste non textuel | Composants interactifs ≥ 3:1 sur fond adjacent |
| 1.4.12 Espacement du texte | CSS `line-height`, `letter-spacing`, `word-spacing` conformes |
| 2.1.1 Clavier | Navigation complète : `Tab`, `Entrée`, `Espace`, `Échap` |
| 2.4.1 Contournement de blocs | Skip link `#skip-link` → `#main-content` |
| 2.4.3 Ordre de focus | Ordre logique de tabulation dans tout le document |
| 2.4.7 Focus visible | `focus-visible` visible sur tous les éléments interactifs (3 px, `--color-primary`) |
| 2.4.11 Focus apparence (AAA) | Anneau de focus ≥ 3 px, décalé de 2 px, contraste ≥ 3:1 |
| 2.5.3 Étiquette dans le nom | `aria-label` cohérent avec le texte visible |
| 3.1.1 Langue de la page | `<html lang="fr">` |
| 3.3.1 Identification des erreurs | Messages d'erreur `aria-live="assertive"` sur les formulaires |
| 4.1.2 Nom, rôle, valeur | `role`, `aria-expanded`, `aria-current`, `aria-pressed` sur tout le dynamique |
| 4.1.3 Messages de statut | Annonceur `#sr-announcer` avec `aria-live="polite"` pour les changements SPA |

### Raccourcis clavier

| Touche | Action |
|---|---|
| `Tab` | Navigation vers l'élément suivant |
| `Shift+Tab` | Navigation vers l'élément précédent |
| `Entrée` / `Espace` | Activation des boutons et liens |
| `Échap` | Fermeture des modales et dropdowns |
| `Alt+1` | Accès direct au contenu principal (`#main-content`) |

### Préférences système respectées

```css
@media (prefers-reduced-motion: reduce) {
  /* Toutes les transitions et animations réduites à 0,01 ms */
}
```

---

## 🌍 Traduction FR ↔ EN

Le module `translate.js` est **entièrement autonome** (aucune API externe, aucun fichier JSON) :

- **Dictionnaire intégré** : plus de 200 entrées couvrant toutes les vues et le panneau admin
- **MutationObserver** sur `#app-root` : détecte les injections dynamiques du routeur et applique la traduction en temps réel, 
  sans rechargement de page
- **Persistance** de la préférence en `localStorage` (clé `rl-lang`)
- Bouton `FR / EN` dans la navbar : bascule instantanée
- Compatible avec tous les éléments générés dynamiquement (`innerHTML` du routeur SPA)

```javascript
// Fonctionnement interne
// 1. L'observateur surveille #app-root pour les mutations childList/subtree
// 2. À chaque injection de vue, translate() parcourt les nœuds texte
// 3. Le dictionnaire mappe les chaînes source → cibles (bidirectionnel)
```

---

## 🖥 Panneau d'administration

Accessible via `#admin` pour les rôles `admin` et `subadmin`.

### Sidebar de navigation (7 onglets)

| Onglet | Icône | Contenu |
|---|---|---|
| Tableau de bord | 📊 | KPIs + graphiques temps réel |
| Utilisateurs | 👥 | CRUD + gestion des rôles |
| Publications | 📝 | Modération + suppression |
| Hôtels | 🏨 | CRUD + équipements + handicap |
| Messages | ✉️ | Q&A communauté + réponses |
| FAQ | ❓ | CRUD questions/réponses |
| Vidéos | 🎬 | Bibliothèque communautaire |
| Onglets Nav | 🔗 | Personnalisation navbar *(admin uniquement)* |

### Tableau de bord — Graphiques SVG natifs

Les deux graphiques lisent directement les données du `localStorage` via l'objet `DB` :

**Histogramme « Publications / mois »**
- 7 derniers mois glissants calculés dynamiquement à partir de `pub.createdAt`
- Barres teal `#0F766E` pour les mois passés · barre amber `#F59E0B` pour le mois en cours
- Valeur numérique au-dessus de chaque barre · coins supérieurs arrondis
- Animation d'entrée en stagger (70 ms par barre)

**Anneau « Répartition catégories »**
- Segments proportionnels aux publications actives par catégorie
- Couleurs issues des données réelles `DB.C.CATEGORIES` (c.color)
- Total des publications affiché au centre · légende avec icônes et pourcentages
- Se recalcule automatiquement à chaque navigation vers le tableau de bord

### Critères d'équipement hôtels (15 booléens)

```
elevator         ascenseur                 ramp             rampe d'accès
adaptedRoom      chambre PMR               accessibleShower  douche adaptée
tactileGuidance  guidage tactile au sol    trainedStaff     personnel formé
hearingLoop      boucle magnétique         wheelchairAccess  accès fauteuil
parkingPMR       parking PMR               poolAccess       piscine accessible
```

### Types de handicap pris en charge

`moteur` · `visuel` · `auditif` · `cognitif`

---

## 🔒 Sécurité

| Mécanisme | Implémentation |
|---|---|
| Hashage des mots de passe | Algorithme djb2 + salt statique, stockage exclusivement hashé |
| Vérification à la connexion | `DB.checkPwd()` : comparaison hash vs hash, jamais en clair |
| Contrôle d'accès par rôle | `Auth.isLoggedIn()`, `Auth.isAdmin()`, `Auth.canModerate()` vérifiés côté JS avant rendu |
| Isolation des sessions | Session stockée en `localStorage` sans token JWT (contexte pédagogique) |
| Injection HTML | `this.esc()` appliqué sur toutes les données utilisateur avant insertion DOM |
| Routes protégées | Redirection vers `#login` si accès à une route nécessitant une connexion |

> **Note pédagogique** : 
  cette implémentation est adaptée à un contexte de démonstration 100 % client. 
  En production, l'authentification devrait être gérée côté serveur 
  (sessions HTTP sécurisées, JWT, bcrypt, HTTPS obligatoire).

---

## 📊 Performances Lighthouse

Scores cibles mesurés en mode **desktop, incognito, réseau simulé 4G** :

| Catégorie | Score |
|---|---|
| ⚡ Performance | **100 / 100** |
| ♿ Accessibility | **100 / 100** |
| ✅ Best Practices | **100 / 100** |
| 🔍 SEO | **100 / 100** |

### Optimisations mises en œuvre

- **Favicon SVG inline** (data URI) : zéro requête réseau
- **JSON-LD Structured Data** (`WebSite` + `SearchAction`) pour le SEO
- **Open Graph** et **Twitter Card** complets
- **Balise canonique** `<link rel="canonical">`
- **Fonts en preconnect** (`fonts.googleapis.com`, `fonts.gstatic.com`)
- Bootstrap chargé depuis CDN avec **SRI** (`integrity` + `crossorigin`)
- **Bootstrap Icons** en CSS CDN (pas de sprite local)
- Aucun JavaScript bloquant : tous les scripts chargés en fin de `<body>`
- `aria-hidden="true"` sur tous les éléments décoratifs
- `role="status"` sur le conteneur de chargement initial
- Contraste des couleurs validé WCAG AAA sur tous les textes (voir section Accessibilité)

---

## 📱 Responsivité

Interface conçue *mobile-first* avec la grille Bootstrap 5.3 :

| Breakpoint | Comportement principal |
|---|---|
| `< 576 px` | Navigation hamburger, colonnes empilées, cartes pleine largeur |
| `576 – 768 px` | Grille 2 colonnes pour les cartes de publication et d'hôtel |
| `768 – 992 px` | Sidebar admin visible, grille 3 colonnes, navbar complète |
| `≥ 992 px` | Mise en page desktop complète, sidebar admin rétrécie sur tablette |

La sidebar d'administration se transforme en **barre de navigation horizontale** sur mobile (flex-wrap).

---

## 🌐 Compatibilité navigateurs

| Navigateur | Version minimale | Notes |
|---|---|---|
| **Chrome / Chromium** | 100+ | ✅ Recommandé. Toutes les fonctionnalités actives |
| **Firefox** | 100+ | ✅ Complet. Scrollbar custom ignorée (standard `scrollbar-width`) |
| **Edge** | 100+ | ✅ Complet (moteur Chromium) |
| **Safari** | 15.4+ | ✅ Fonctionnel. Géolocalisation requiert HTTPS |
| **iOS Safari** | 15.4+ | ✅ Responsive complet |
| **Android Chrome** | 100+ | ✅ Responsive complet |

### Systèmes d'exploitation compatibles

Windows 10/11 · macOS 12+ · Linux (distributions courantes) · Android 10+ · iOS 15+

---

## 🔮 Évolutions futures

Évolutions envisageables pour une version de production :

| Priorité | Évolution |
|---|---|
| 🔴 Haute | Authentification backend (PHP/Node.js + JWT + sessions HTTPS) |
| 🔴 Haute | Base de données MySQL / MariaDB (migration depuis localStorage) |
| 🟡 Moyenne | Mode hors connexion (Service Worker + Cache API) |
| 🟡 Moyenne | Carte interactive Leaflet.js avec points d'intérêt accessibles |
| 🟡 Moyenne | Application mobile (PWA installable) |
| 🟢 Basse | Traduction multilingue étendue (ES, DE, EN complet) |
| 🟢 Basse | Assistant IA d'accessibilité (chatbot) |
| 🟢 Basse | Intégration transports publics en temps réel (SNCF API) |
| 🟢 Basse | Guidage vocal avancé (Web Speech API) |
| 🟢 Basse | Notifications push (Service Worker + Push API) |

---

## 🎓 Objectifs pédagogiques DWWM

Ce projet couvre les compétences professionnelles du **Titre Professionnel DWWM — RNCP 37674 — Niveau 5**.

| Bloc | Code CP | Compétence |
|---|---|---|
| AT1 | CP1 | Maquetter des interfaces web accessibles |
| AT1 | CP2 | Réaliser des interfaces web statiques et adaptables |
| AT1 | CP3 | Développer des interfaces web dynamiques (SPA, routeur, DOM) |
| AT1 | CP4 | Réaliser une interface utilisateur avec une solution de gestion de contenu |
| AT2 | CP5 | Créer une base de données (modélisation + requêtes → localStorage ici) |
| AT2 | CP6 | Développer les composants d'accès aux données (objet DB, pattern CRUD) |
| AT2 | CP7 | Développer la partie back-end (logique auth, contrôle accès, sessions) |
| AT2 | CP8 | Intégrer des composants web et mettre en place une mesure de la qualité (Lighthouse) |

### Technologies couvertes en formation

- **HTML5 / CSS3 / JavaScript ES2022** (fondamentaux jusqu'aux patterns avancés)
- **Bootstrap 5.3** (grille, composants, utilitaires, surcharge de variables CSS)
- **SPA sans framework** (routeur hash, rendu dynamique, gestion d'état localStorage)
- **Accessibilité web** (WCAG 2.2, ARIA, Lighthouse, outils d'audit)
- **Git / GitHub** (versioning, documentation, README professionnel)

---

## 📦 Métriques du projet

| Fichier | Lignes | Taille |
|---|---|---|
| `index.html` | ~350 | 20 Ko |
| `css/styles.css` | ~1 500 | 74 Ko |
| `js/app.js` | 3 240 | 155 Ko |
| `js/admin.js` | 2 113 | 103 Ko |
| `js/storage.js` | 658 | 30 Ko |
| `js/translate.js` | 852 | 54 Ko |
| `js/auth.js` | 145 | 6 Ko |
| **Total JS** | **7 008** | **348 Ko** |

**Total projet** : ~9 000 lignes de code · 0 dépendance locale · 1 fichier HTML d'entrée.

---

## 📄 Licence

Application pédagogique — usage strictement non commercial.

```
MODE 83 · Centre de Formation Numérique
Draguignan (Var, 83) — France

Formateur : Jean-Claude Lugo
Email     : ljc832016@gmail.com
GitHub    : https://github.com/pythonman83

© 2026 — Tous droits réservés · Usage pédagogique uniquement
```

---

*RouteLibre — « Parce que chaque aventure mérite d'être partagée. »*
