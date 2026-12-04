# ☕ @newera2046/litha-coffee-loader

> **Faites couler le café, pas les performances !**
> Un indicateur de chargement modal en forme de machine à café **Litha Espresso**.
> Le café coule, le verre se remplit, et quand le chargement est terminé le café
> est prêt à être dégusté.

Réalisé pour le défi **« Litha Coffee Loading »** de la **Nuit de l'Info 2026**,
proposé par [Litha Espresso Chartres](https://www.litha-espresso.fr/) (hub Lycée Fulbert).

| | |
|---|---|
| **Poids** | ~6,3 ko gzip (ESM), ~5,8 ko (UMD) |
| **Dépendances** | **aucune** |
| **Framework** | aucun — fonctionne partout (Vanilla, React, Vue, Angular, Svelte) |
| **Rendu** | SVG + CSS (pas de `<canvas>`) |
| **Accessibilité** | `role="progressbar"`, `aria-live` limité, `prefers-reduced-motion` |
| **Licence** | MIT |

---

## Installation

```bash
npm install @newera2046/litha-coffee-loader
```

Ou sans bundler, par `<script>` :

```html
<script src="https://unpkg.com/@newera2046/litha-coffee-loader"></script>
<script>
  const loader = new LithaCoffeeLoader.LithaCoffeeLoader();
  loader.start();
</script>
```

Aucun import CSS n'est nécessaire : la feuille de style est injectée une seule
fois, à la création du premier loader.

---

## Utilisation

### Chargement à durée indéterminée

```js
import { LithaCoffeeLoader } from '@newera2046/litha-coffee-loader';

const loader = new LithaCoffeeLoader();
loader.start();

await chargerLApplication();

loader.finish();   // « Votre café est prêt. Bonne dégustation ! » puis disparition
```

### Progression réelle, de 0 à 100 %

Dès le premier appel à `setProgress`, le loader bascule en mode déterminé :
le pourcentage s'affiche, la barre apparaît et le verre se remplit exactement
à ce niveau.

```js
const loader = new LithaCoffeeLoader({ drink: 'lungo' }).start();

const response = await fetch('/gros-fichier.glb');
const total = Number(response.headers.get('content-length'));
let loaded = 0;

const reader = response.body.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  loaded += value.length;
  loader.setProgress(loaded / total);
}

loader.finish();
```

### Autour d'une promesse

```js
const data = await LithaCoffeeLoader.wrap(fetch(url).then(r => r.json()));
```

### Avec un loader qui expose `onProgress` (Three.js, par exemple)

```js
const loader = new LithaCoffeeLoader().start();
const onProgress = loader.progressHandler();

gltfLoader.load(
  'models/room.glb',
  (gltf) => { scene.add(gltf.scene); loader.finish(); },
  (event) => onProgress(event.loaded, event.total),
  () => loader.finish(),          // on ferme aussi en cas d'échec
);
```

> ⚠️ **Fermez toujours le loader dans le chemin d'erreur aussi.** Un chargement
> qui échoue ne doit jamais laisser une modale ouverte indéfiniment.

---

## API

### `new LithaCoffeeLoader(options?)`

| Méthode | Effet |
|---|---|
| `start()` | Affiche la modale et lance l'écoulement (mode indéterminé). |
| `setProgress(value)` | Passe en mode déterminé et remplit à `value` (0 → 1, ou 0 → 100). |
| `finish()` | État « café prêt » : vapeur, message final, puis disparition. |
| `stop()` | Ferme immédiatement. Appelable plusieurs fois sans risque. |
| `destroy()` | Ferme, retire le nœud du DOM et détache les écouteurs. |
| `progressHandler()` | Renvoie `(loaded, total) => void`, pratique pour XHR/Three.js. |
| `LithaCoffeeLoader.wrap(promise, options?)` | *static* — enveloppe une promesse. |

Toutes les méthodes d'instance renvoient `this` et sont donc chaînables.

### Options

| Option | Type | Défaut | Description |
|---|---|---|---|
| `drink` | `'espresso' \| 'lungo' \| 'cappuccino'` | `'espresso'` | Hauteur du verre, couleur du café et épaisseur de la crema. |
| `title` | `string` | `'LITHA ESPRESSO'` | Ligne en petites capitales au-dessus de la machine. |
| `messages` | `string[]` | 6 messages | Messages qui défilent pendant le chargement. |
| `readyMessage` | `string` | « Votre café est prêt… » | Message de l'état final. |
| `dismissLabel` | `string` | `'Déguster'` | Libellé du bouton de l'état final. |
| `colors` | `object \| null` | `null` | Surcharges des variables CSS, sans le préfixe `--litha-`. |
| `container` | `HTMLElement \| null` | `document.body` | Où attacher la modale. |
| `autoFocus` | `boolean` | `false` | Donner le focus au bouton **une fois le café prêt**. |
| `dismissOnFinish` | `boolean` | `true` | Fermer automatiquement après `finish()`. |
| `closeOnBackdrop` | `boolean` | `false` | Clic sur le fond pour fermer, une fois prêt. |
| `sound` | `boolean` | `false` | Ambiance sonore. **Désactivée par défaut.** |
| `rotateMessages` | `boolean` | `true` | Faire défiler `messages`. |

---

## Personnalisation

### Par l'option `colors`

```js
new LithaCoffeeLoader({
  colors: { green: '#2b2250', 'green-dark': '#140f2c', crema: '#ffb27a' },
});
```

### Par CSS

Toutes les variables sont déclarées sur `.litha-loader` :

```css
.litha-loader {
  --litha-green: #165C2E;        /* couleur de marque Litha Espresso */
  --litha-green-dark: #0d3a1d;
  --litha-cream: #f6f1e7;
  --litha-coffee: #4a2c17;
  --litha-coffee-light: #7b4a26;
  --litha-crema: #c89a6a;
  --litha-steel: #d8d4cc;
  --litha-text: #ffffff;
  --litha-backdrop: rgba(9, 24, 15, .78);
  --litha-radius: 18px;
  --litha-font: system-ui, sans-serif;
}
```

> La couleur de marque par défaut, `#165C2E`, a été relevée sur le site officiel
> de Litha Espresso (couleur des liens, de l'en-tête et des boutons) — elle n'est
> pas inventée.

---

## Accessibilité

Le thème du défi est *« Ergonomie, expérience utilisateur »*, et
`prefers-reduced-motion` figure dans les attendus obligatoires. Le composant :

- **annonce la progression sans la marteler** — `role="progressbar"` avec
  `aria-valuenow` en mode déterminé, `aria-valuetext` en mode indéterminé, et un
  `aria-live="polite"` **limité à une annonce tous les 10 %** : un lecteur
  d'écran n'entend pas cent pourcentages ;
- **ne vole jamais le focus pendant le chargement.** Interrompre la saisie de
  quelqu'un parce qu'une requête est partie est un défaut, pas une fonction.
  Le bouton ne reçoit le focus qu'une fois le café prêt, et seulement si
  `autoFocus: true` ;
- **ne piège personne** : si le chargement n'aboutit jamais, rien ne retient le
  clavier dans la modale ;
- **cache le décoratif** : la machine, la vapeur et les grains sont
  `aria-hidden="true"` ;
- **ne code rien par la couleur seule** : la progression est aussi un
  pourcentage écrit ;
- **respecte `prefers-reduced-motion` deux fois** — dans la feuille de style
  *et* via `matchMedia` en JavaScript, parce qu'une media query CSS ne couvre
  pas ce que le JavaScript anime. En mode réduit, le verre se remplit toujours,
  mais sans animation ;
- **reste utilisable à 320 px** et à 200 % de zoom ;
- **son désactivé par défaut**.

---

## Démonstration

- Page de démonstration : [`demo/index.html`](./demo/index.html)
- **Intégration réelle** : le loader tourne dans
  [NEW ERA 2046](https://github.com/Yasser-01010-IT/NEWERA), un musée 3D en
  Three.js, où il affiche la progression réelle du téléchargement d'un modèle
  `.glb` compressé en Draco — le cas déterminé, avec de vraies données.

---

## Développement

```bash
npm install
npm run build      # produit dist/ : ESM + UMD + index.d.ts
```

Le paquet publié ne contient que `dist/`, `src/`, le README et la licence —
vérifiable avec `npm pack --dry-run`.

---

## Licence

MIT © 2026 — réalisé pendant la Nuit de l'Info 2026.
Litha Espresso et son identité visuelle appartiennent à Litha Espresso Chartres.
