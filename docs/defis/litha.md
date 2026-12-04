# Défi « Litha Coffee Loading » (Litha Espresso Chartres)

> Document de rendu. Le paquet lui-même est documenté dans son propre
> [README](../../packages/litha-coffee-loader/README.md), qui est le livrable
> noté ; cette note couvre l'état du rendu et ce qui reste à faire côté compte.

---

## Le livrable

`packages/litha-coffee-loader/` — **`@newera2046/litha-coffee-loader`**

| Attendu du brief | État |
|---|---|
| Modale avec une machine à café aux couleurs de Litha Espresso | ✅ `#165C2E` |
| Animation d'écoulement + remplissage progressif du verre | ✅ SVG + CSS |
| Déclenchement et arrêt depuis JavaScript | ✅ `start()` / `stop()` |
| Durée indéterminée **et** progression réelle 0 → 100 % | ✅ les deux modes |
| Composant autonome, indépendant de tout framework | ✅ zéro dépendance |
| Paquet npm installable et publié | ⚠️ **construit, pas encore publié** — voir plus bas |
| Documentation installation / utilisation / personnalisation | ✅ README du paquet |
| Page de démonstration en ligne | ⚠️ `demo/index.html` écrite, à héberger |
| Responsive et `prefers-reduced-motion` | ✅ CSS **et** JS |
| Vidéo ≤ 60 s | ❌ **à tourner** |

### Bonus réalisés

- **Trois boissons** : espresso, café long, cappuccino — hauteur de verre,
  couleur et épaisseur de crema différentes.
- **Couleurs et messages personnalisables** (option `colors`, variables CSS,
  option `messages`).
- **Effets visuels** : vapeur une fois le café prêt, goutte qui tombe, grains
  de café, LED qui clignote, crema distincte du café.
- **Messages humoristiques** pendant le chargement, qui défilent.
- **Ambiance sonore facultative, désactivée par défaut** (Web Audio, aucun
  fichier audio à télécharger).
- **Déclarations TypeScript** (`index.d.ts`) livrées.
- **Poids optimisé** : 6,5 ko gzip en ESM, 6,0 ko en UMD, zéro dépendance
  d'exécution.

---

## La couleur de marque n'est pas inventée

Le brief demande une machine « aux couleurs de Litha Espresso ». Plutôt que de
deviner, nous avons relevé la couleur sur **le site officiel de l'entreprise**
(`litha-espresso.fr`) : `#165C2E` y est la couleur des liens, du fond
d'en-tête et des boutons d'appel à l'action. C'est la valeur par défaut du
composant.

Tout est malgré tout exposé en variables CSS, donc un changement de charte est
une ligne.

---

## L'intégration réelle — ce qui distingue ce rendu

Le composant ne tourne pas que sur une page de démonstration : **il tourne dans
une vraie application**, le musée 3D NEW ERA 2046, et il y couvre **les deux
modes** demandés par le brief.

| Page | Mode | Source réelle |
|---|---|---|
| `/` (accueil) | **déterminé, 0 → 100 %** | `GLTFLoader` téléchargeant `room.glb`, un modèle compressé en Draco de ~336 ko. `event.loaded / event.total` alimente `setProgress()` |
| `/musee/` (galerie) | **indéterminé** | la galerie est procédurale : rien à télécharger, donc rien à mesurer |
| `/musee/` (machine à café de l'accueil) | **déterminé, 0 → 100 %** | une vraie machine Litha Espresso est posée dans le hall, avant les portes des salles. La toucher lance une extraction de 4,2 s : le composant sert ici d'écran de préparation, pas d'écran de chargement |

Le musée consomme le paquet **comme n'importe quelle dépendance**, par son nom :

```js
import { LithaCoffeeLoader } from '@newera2046/litha-coffee-loader';
```

Le dépôt consomme actuellement le paquet via `file:packages/litha-coffee-loader`.
Ses fichiers `dist/` sont générés et ignorés par Git ; la commande racine
`npm run build` lance donc d’abord `npm run build:loader`, puis Vite. Conserver
cette étape garantit que les points d’entrée du paquet existent aussi sur un
déploiement Vercel depuis un clone propre.

La machine du hall est la mise en scène la plus littérale du brief : le
composant montre un café en train de couler pendant qu'un café coule. Elle est
accessible au clavier par le bouton « Pause café » de l'en-tête, parce que la
scène 3D ne prend pas le focus (voir `museum-accessibility`).

Et le chemin d'erreur est traité : le loader est fermé dans le callback de
succès **et** dans celui d'échec, donc un modèle qui ne charge pas ne laisse
jamais une modale ouverte.

---

## ⚠️ Ce qui reste à faire, et qui demande un compte

Trois éléments du rendu ne peuvent pas être produits depuis le dépôt seul :

1. **Publier sur npm.**
   ```bash
   cd packages/litha-coffee-loader
   npm whoami                 # vérifier la session
   npm publish --access public
   ```
   Le paquet est **scopé** (`@newera2046/`), donc `--access public` est
   obligatoire — c'est l'échec classique de dernière minute. `npm pack --dry-run`
   a déjà été vérifié : 10 fichiers, 16,2 ko, aucune fuite du dépôt.

   Une fois publié, remplacer dans le `package.json` **racine** :
   ```diff
   - "@newera2046/litha-coffee-loader": "file:packages/litha-coffee-loader"
   + "@newera2046/litha-coffee-loader": "^1.0.0"
   ```
   puis `npm install` et `npm run build`. L'intégration devient alors une vraie
   consommation depuis le registre, ce que le brief exige.

2. **Héberger la page de démonstration.** `demo/index.html` fonctionne en
   ouvrant le fichier après `npm run build` dans le paquet. Le plus simple est
   un dépôt Git public dédié + Vercel ou GitHub Pages.

3. **Tourner la vidéo de 60 secondes.** Scénario suggéré, qui tient largement :
   - 0:00–0:12 le loader sur la page d'accueil du musée, **progression réelle**
     du `.glb` — dire que c'est un vrai téléchargement, pas une barre simulée ;
   - 0:12–0:25 la page de démo : les trois boissons, le mode indéterminé ;
   - 0:25–0:40 personnalisation : couleurs et messages changés en direct ;
   - 0:40–0:52 `prefers-reduced-motion` activé dans le système : le verre se
     remplit toujours, sans animation ;
   - 0:52–1:00 `npm install @newera2046/litha-coffee-loader` + les trois lignes
     d'utilisation.

> **Le dépôt Git du composant doit être séparé** de celui du musée : le brief
> demande un paquet indépendant. Le dossier `packages/litha-coffee-loader/` est
> autonome (son propre `package.json`, sa propre config Vite, sa licence, son
> README) et peut être extrait tel quel.
