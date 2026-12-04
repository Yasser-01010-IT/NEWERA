# NEW ERA 2046 — The Human Legacy

Musée numérique en 3D (Three.js + Vite) consacré à 40 ans d'innovations humaines.

**Défi CGI (Nuit de l'Info) :** *Le Bluff de l'Historien*, une table de jeu intégrée au musée où les guides IA bluffent sur l'histoire des innovations et où le visiteur mise des jetons fictifs. Voir [JURY.md](JURY.md).

```bash
npm install
npm run dev      # serveur de développement
npm run build    # build de production dans build/
```

## Porte 03 — Orbital Museum 2046

Derrière la porte « Exploration spatiale » : le **monde 3D immersif** `orbital/index.html` (en local : `/3d-portfolio/orbital/`). Chaque exposition a un lien direct : `#jwst`, `#pluto`, `#falcon9`, `#mars`, `#artemis`, `#earth`, `#moon`, `#comet`, `#dart`, `#future-moon`, `#future-mars`.

**Monde 3D (`orbital/world/`, React + TypeScript)**
- **Pile technique** : React Three Fiber, drei (caméra, étoiles, textures), Zustand (état), three.js 0.164, bloom via `EffectComposer` de three.
  - Choix assumé : **Vite plutôt que Next.js**, pour garder un seul build multi-pages avec le reste de NEW ERA.
  - three a été mis à jour en 0.164 pour R3F. `musee.js` et `main.js` restent identiques à l'œil grâce à `ColorManagement` désactivé, `useLegacyLights` et une passe ACES.
- **Modèles** : procéduraux, sans GLB à télécharger. Cela allège le chargement, et chaque pièce peut s'animer et se sélectionner.
- **Fichiers** :
  - `data/destinations.ts` : destinations, chiffres, points d'intérêt, chapitres, narration et sources ;
  - `exhibits/` : une scène par exposition, pilotée par l'horloge `state/sequence.ts` ;
  - `scene/` : univers, caméra, marqueurs ;
  - `hud/` : interface, frise, infographies.
- **Ajouter une exposition** : une entrée dans `destinations.ts`, un composant dans `exhibits/`, un cadrage dans `exhibits/framing.ts`.
- **Visite guidée** : `data/tour.ts` (ordre chronologique et phrases de NOVA), `hud/Tour.tsx` (accueil, bulle de consignes, fil des étapes, enchaînement automatique).
- **Accessibilité** : mouvement réduit, voix et sous-titres désactivables, clavier (Échap, R), mobile. Sans WebGL, un message explique comment activer la 3D.

**Moteur partagé** (`orbital/src/`) : lecteur de films avec Time Freeze, progression et jetons Chronos, styles.

- **Données** : contenus et sources des expositions dans `orbital/world/data/destinations.ts` ; films et points du Time Freeze dans `orbital/src/data/`.
- **Vidéos** : déposer les MP4 dans `public/media/` (noms et règles de classification : `public/media/README.md`). Tant qu’un fichier manque, le lecteur joue un « film aperçu » : affiche animée, narration minutée, mêmes sous-titres et mêmes moments Time Freeze.
- **Affiches** : images NASA du domaine public dans `public/posters/` (crédits : `orbital/src/data/poster-credits.json`). Les films du « futur imaginé » utilisent des affiches générées et marquées comme telles.
- **Vie privée** : progression et préférences restent dans le `localStorage` ; rien n’est envoyé à un serveur.
# NEW ERA 2046 — The Human Legacy

**Le musée numérique des réussites de l'humanité, de 2006 à 2046.**
Projet de la **Nuit de l'Info 2026** — sujet national, plus cinq défis.

Un musée en deux temps : les quarante dernières années de découvertes
**réelles et vérifiables**, et une aile prospective **explicitement imaginaire**
qui demande à quoi pourrait ressembler 2046. Les deux ne sont jamais mélangés :
chaque repère porte son badge, `ARCHIVE` ou `PROSPECTIVE`.

---

## Lancer le projet

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # sortie statique dans build/
npm run preview   # servir le build
```

Scripts utilitaires :

```bash
npm run data:collection   # régénère les données produit depuis data/decathlon/
npm run build:loader      # reconstruit le paquet npm du loader café
```

---

## Les routes

| Route | Ce que c'est |
|---|---|
| `/` | la page d'accueil : hero 3D, frise 2006—2046, les 4 collections, Future Lab, **la roue des mémoires**, **Entropie 2046** |
| `/musee/` | la **galerie 3D** : 4 portes, billetterie, visite guidée commentée par un guide holographique qui marche d'une œuvre à l'autre |
| `/collection/` | **Salle 05 · Du quotidien à l'exploit** : la fiche-cartel à géométrie variable |
| `/404.html` | page d'erreur thématisée, trois cartes à retourner |

---

## La pile

**Vanilla JS + Three.js 0.149 + Vite 4.** Pas de framework.

> ⚠️ `package.json` déclare `react`, `framer-motion`, `recharts` et quelques
> autres : ce sont des **reliquats inutilisés** du gabarit `3d-portfolio` dont
> ce dépôt est issu. Rien dans le code n'en dépend.

Trois contraintes qui mordent tout de suite :

1. **Three.js 0.149**, API ancienne : `renderer.outputEncoding`,
   `THREE.sRGBEncoding`, intensités lumineuses héritées. Pas
   `outputColorSpace` / `SRGBColorSpace`, et pas de
   `BufferAttribute.getComponent()`.
2. **`style.css` et `musee.css` sont minifiés à la main**, une ligne par groupe
   de règles. Une édition ligne à ligne les casse.
3. **Deux bases différentes** : `/` sur Vercel, `/3d-portfolio/` ailleurs. Tout
   lien interne passe par `import.meta.env.BASE_URL`.

---

## Les cinq défis

Chacun a sa note de rendu dans [`docs/defis/`](./docs/defis/).

| Défi | Où c'est | Note |
|---|---|---|
| **All in sur l'expérience utilisateur** (UFR Strasbourg) | `/#roulette` | [casino.md](./docs/defis/casino.md) |
| **Casse-site** (Capgemini · UPPA) | `/#entropie` | [casse-site.md](./docs/defis/casse-site.md) |
| **Description Produit Caméléon** (Decathlon Digital) | `/collection/` | [decathlon.md](./docs/defis/decathlon.md) |
| **Litha Coffee Loading** (Litha Espresso Chartres) | `packages/litha-coffee-loader/` | [litha.md](./docs/defis/litha.md) |
| **Des designs pro sans designer** (Brandak) | partagé | [brandak.md](./docs/defis/brandak.md) |

Les cinq partagent délibérément la même couche : un seul moteur de profil, une
seule économie de jetons, une seule identité visuelle. Deux des briefs
pénalisent explicitement une fonctionnalité « posée à côté » du projet.

---

## Organisation du dépôt

```
index.html · main.js · style.css        la page d'accueil
musee/index.html · musee.js · musee.css la galerie 3D
collection/                             la salle des objets (défi Decathlon)
404.html                                la page d'erreur thématisée

src/casino/     moteur de recommandation, roue, carte de visiteur
src/casse/      Entropie 2046, le casse-briques sur le DOM réel
src/collection/ le moteur de fiche à géométrie variable

data/decathlon/ les deux JSON fournis par Decathlon, bruts
tools/          distillation des données, génération des cartes de partage
packages/       @newera2046/litha-coffee-loader, paquet npm autonome
docs/defis/     une note de rendu par défi
public/         modèles .glb, Draco, images, favicon
```

---

## Accessibilité

Le sujet national demande un musée « ouvert à toutes et tous, accessible au
plus grand nombre », et le thème de l'un des défis est précisément
*Ergonomie et accessibilité*. Ce qui est en place :

- navigation clavier complète sur la roue, le casse-briques et la salle 05 ;
- régions `aria-live` pour tout ce qui change sans action de l'utilisateur ;
- **aucune information portée par la couleur seule** — les probabilités, les
  pourcentages d'empreinte climatique et les disponibilités de taille sont
  toujours écrits ;
- `prefers-reduced-motion` respecté **en CSS et en JavaScript**, parce qu'une
  media query CSS ne couvre ni le `<canvas>` ni les animations pilotées par JS ;
- voix ElevenLabs en français pour le guide de la galerie et les cartels, avec
  une synthèse vocale du navigateur en relais ;
- mode « lecture épurée » et réglage typographique sur la salle 05 ;
- aucun compte à rebours, aucun contenu verrouillé derrière une mécanique de
  jeu.

Limites connues : la scène 3D reste inatteignable au clavier, et le focus n'est
pas piégé dans la modale de la page d'accueil.

---

### Configurer la voix ElevenLabs

La clé ElevenLabs reste côté serveur. Pour le développement local, copiez
`.env.example` vers `.env.local`, puis renseignez `ELEVENLABS_API_KEY` et
`ELEVENLABS_VOICE_ID` (l’identifiant d’une voix féminine compatible avec le français).
Sur Vercel, ajoutez ces deux variables dans les paramètres du projet. Ne
préfixez jamais la clé par `VITE_`.

La voix utilise le modèle `eleven_multilingual_v2`. La page reste utilisable
sans identifiants : si l’API n’est pas configurée ou indisponible, la voix
française du navigateur prend le relais. Les hébergements statiques sans
fonction serveur, comme GitHub Pages, utilisent ce relais. Surveillez aussi
les limites de consommation du compte ElevenLabs.

## Licence

Code du projet : usage pédagogique, Nuit de l'Info 2026.
`packages/litha-coffee-loader` est publié séparément sous licence MIT.
Les données produit de `data/decathlon/` appartiennent à Decathlon et sont
fournies par le sponsor pour le défi.
