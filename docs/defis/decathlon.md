# Défi « Description Produit Caméléon » (Decathlon Digital)

> Document destiné au jury Decathlon. Il couvre les cinq points demandés :
> comment lancer, les choix techniques, l'usage de l'IA, les difficultés
> rencontrées, et les liens vers la page déployée et le code source.

---

## La page

**`/collection/` — « Salle 05 · Du quotidien à l'exploit ».**
Accessible depuis le pied de page du musée (« Objets ») et depuis la roue de
recommandation de la page d'accueil.

Deux objets : la **chaussette de sport RS 100** et le **vélo gravel GRVL AF**.
Le sélecteur en haut passe de l'un à l'autre.

---

## Comment c'est « intégré de la manière la plus naturelle possible »

C'était le point difficile, et c'est là que le défi se gagne ou se perd. Une
fiche produit e-commerce lâchée dans un musée de l'humanité, sans cadrage,
c'est l'échec évident.

**Le cadrage était déjà dans le sujet national.** L'énoncé officiel cite les
« collections insolites » parmi les formes de visite suggérées. Une chaussette
à trois euros et un vélo gravel à mille euros, exposés côte à côte et traités
avec exactement les mêmes égards, **sont** une collection insolite.

La page n'est donc pas une fiche produit : c'est un **cartel d'œuvre** qui se
trouve avoir la forme d'une fiche produit. Le ton, la typographie, la palette
et la structure sont ceux du reste du musée. Il n'y a **ni panier, ni achat,
ni prix mis en avant** — le musée est gratuit, et le prix n'apparaît que comme
une donnée de cartel parmi d'autres.

La **Seconde Vie** n'est pas plaquée non plus : la salle 04 du musée
(« Environnement & énergie ») traite déjà d'économie circulaire, et la frise
2026—2036 contient déjà « Des matériaux conçus pour être réemployés ». La
section réparabilité renvoie vers cette salle.

---

## Niveau 1 — Interface à géométrie variable

**Une seule fonction de rendu, aucun `if (c'est le vélo)`.**

Le cœur est un **registre de sections**
([`src/collection/sections.js`](../../src/collection/sections.js)). Chaque
section déclare :

- `available(product)` — le produit porte-t-il les données nécessaires ?
- `kindBoost` — combien cette section compte pour un objet `everyday` vs
  `technical` ;
- `render(product, ctx)` — comment elle se dessine.

Puis `planSections()` filtre, pondère et **trie** pour le lecteur courant. Une
section dont le poids tombe sous `0.25` n'est pas affichée du tout.

**Le résultat, mesuré sur la page réelle :**

| | Chaussettes | Vélo gravel |
|---|---|---|
| Lecteur **débutant** | Mise en situation › Ce que l'objet fait › Cartel › Guide des tailles › Avis › Vitrine › … **(pas de « Caractéristiques »)** | Mise en situation › Ce que l'objet fait › Cartel › Guide des tailles › Avis › … |
| Lecteur **expert** | Ce que l'objet fait › Conception › Caractéristiques › Seconde vie › … | **Caractéristiques** › Conception › Seconde vie › … |

La section « Caractéristiques » disparaît littéralement pour un débutant qui
regarde des chaussettes (poids `0.30 − 0.10 = 0.20`), et passe **première** pour
un expert qui regarde le vélo (`0.95 + 0.20 = 1.15`). La section « Empreinte
climatique » n'existe que pour la chaussette, parce que seul ce produit publie
`climateImpactKgCO2e`.

**La densité change aussi** : espacements, taille du texte de tête et nombre de
sections visibles dépendent du niveau déclaré.

---

## Niveau 2 — Créativité UX & écosystème sportif

- **Guide des tailles intelligent** — tailles et disponibilités lues dans les
  SKU réels, plus un conseil qui dépend de la nature de l'objet (entrejambe et
  maniabilité pour le vélo ; tassement au lavage pour la chaussette).
- **Recommandation contextuelle d'accessoires** — chaque suggestion **affiche
  la donnée produit qui l'a déclenchée** (« parce que la fiche cite
  explicitement vos premières aventures en bikepacking »). Pas d'assertion sans
  justification.
- **Seconde Vie / réparabilité** — garantie réelle (garantie à vie du cadre
  pour le vélo), présence ou absence de pièces détachées référencées, notice
  constructeur, conseils de stockage. Et le constat honnête pour la
  chaussette : **elle ne se répare pas**, le textile est le point faible du
  réemploi.
- **Mise en situation terrain** — une phrase de contexte écrite par le musée,
  plus le `designedFor` d'origine et la liste des sports concernés.
- **Empreinte climatique** — décomposition production / transport / usage / fin
  de vie, en barres **et** en chiffres.

---

## Niveau 3 — Accessibilité augmentée

- **Mode « lecture épurée »** — ne garde que les cinq sections les plus
  pertinentes pour le lecteur et aère la mise en page. Préférence persistée.
- **Ajustement typographique** — curseur 90 % → 150 %, appliqué par une
  variable CSS sur toute la page, persisté.
- **Lecture audio du cartel** — synthèse ElevenLabs en français via la fonction
  serveur `/api/voice`, avec repli vers Web Speech API lorsque le service n'est
  pas configuré ou disponible. Le texte du cartel reste toujours affiché et
  l'état de lecture est annoncé.
- **Sémantique** — `<main>`, `<section aria-labelledby>`, `<dl>` pour les
  caractéristiques, `<ol>` pour les avis, lien d'évitement vers le contenu.
- **Jamais de couleur seule** — les barres d'empreinte climatique portent leur
  valeur **et** leur pourcentage en texte ; les tailles indisponibles sont
  barrées et étiquetées, pas seulement grisées.
- **Contrastes** mesurés sur la palette du musée, focus visibles partout,
  `prefers-reduced-motion` respecté.

---

## Niveau 4 — Personnalisation & IA contextuelle

**Ce que c'est, précisément.** Aucun LLM n'est utilisé pour personnaliser la
fiche : le moteur est déterministe et inspectable. La voix ElevenLabs est un
service audio distinct, appelé côté serveur afin que sa clé ne soit jamais
envoyée au navigateur. Les hébergements statiques sans fonction serveur
conservent le repli Web Speech. Le brief autorise « une API LLM **ou un moteur
intelligent** ». Le moteur est dans
[`src/collection/adapt.js`](../../src/collection/adapt.js), et il fait quatre
choses :

1. **Pondération des sections** — matrice d'affinité section × niveau, croisée
   avec la nature de l'objet. C'est ce qui produit le tableau du Niveau 1.
2. **Vulgarisation lexicale** — pour le niveau débutant seulement, les termes
   techniques trouvés dans le **vrai texte Decathlon** (« tubeless »,
   « cassette », « mono plateau », « bouclette », « rendement »…) sont annotés
   sur place depuis un glossaire. Le mot d'origine n'est **jamais remplacé**,
   seulement expliqué : on ne réécrit pas la copie du fabricant.
3. **Recadrage des bénéfices** — le même `productBenefit` est introduit comme
   « Ce que ça change » pour un débutant et comme « Caractéristique » pour un
   expert.
4. **Tri intelligent des avis** — score sur quatre composantes :

   ```
   score = 0.45 · correspondance de sujet au profil du lecteur
         + 0.20 · fraîcheur (1 / (1 + ancienneté))
         + 0.20 · signal (écart à la note moyenne — un avis qui diverge informe plus)
         + 0.15 · substance (longueur, à rendements décroissants)
   ```

   Chaque avis affiche **pourquoi il a été remonté**, et son score.

Les quatre sont déterministes et inspectables — c'est le but : la page peut
montrer au lecteur exactement pourquoi elle a cette forme. Le **poids calculé**
de chaque section est d'ailleurs affiché à droite de son titre.

> ⚠️ Pour être clair : l'« AI Historian » de la page d'accueil du musée n'est
> **pas** une IA (c'est une recherche de sous-chaîne dans une liste de
> réponses, héritée de la maquette). Nous ne la présentons pas comme la
> composante IA de ce défi.

---

## Données : ce qui vient de vous, ce qui vient de nous

**Tout ce qui est factuel vient du jeu fourni.** Les deux fichiers d'origine
sont conservés tels quels dans [`data/decathlon/`](../../data/decathlon/)
(370 ko), et [`tools/build-collection-data.mjs`](../../tools/build-collection-data.mjs)
les distille en **14,3 ko** de données réellement utilisées
(`src/collection/products.js`). Relancer : `npm run data:collection`.

**Ce que le musée ajoute est signalé.** Le cartel, le glossaire, les
suggestions d'accessoires et **les avis individuels** sont écrits par nous et
portent un badge visible « donnée de démonstration ».

Pourquoi des avis écrits ? Le jeu fourni contient la note agrégée
(`reviews.notation`, `reviews.count`) mais **aucun texte d'avis**. Le Niveau 4
demande un tri intelligent des avis : il fallait donc des avis à trier. Nous
avons préféré les écrire et le dire, plutôt que de les faire passer pour des
données Decathlon. C'est la règle que le musée s'applique déjà à son propre
contenu prospectif.

Une section « Provenance des données » en bas de chaque fiche redit tout cela
au visiteur.

---

## Choix techniques

- **Vanilla JS, pas React.** `package.json` liste React et consorts : ce sont
  des reliquats inutilisés du gabarit dont ce projet est issu. Tout est DOM.
- **Vite multi-pages.** La route est déclarée dans `vite.config.js` sous
  `rollupOptions.input` — une page absente de cette liste fonctionne en `dev`
  et **n'existe pas** dans le build. Piège classique, évité.
- **Deux bases différentes.** `/` sur Vercel, `/3d-portfolio/` ailleurs. Tous
  les liens internes passent par `import.meta.env.BASE_URL`.
- **Distillation hors ligne** plutôt qu'un `fetch` du JSON brut : 370 ko de
  plomberie commerciale n'ont rien à faire dans le navigateur.
- **Images servies depuis le CDN Decathlon**, telles que publiées dans le jeu
  de données.

---

## Difficultés rencontrées

1. **Faire que ce soit naturel.** De loin la plus grosse. Nous avons démarré
   sur une fiche produit classique, et elle ne ressemblait à rien dans un
   musée. La bascule a été de considérer la page comme un **cartel d'œuvre**,
   et de relire l'énoncé national : les « collections insolites » y sont
   suggérées, ce qui légitime la juxtaposition chaussette / vélo.
2. **Un seul moteur, pas deux pages.** La tentation était d'écrire deux
   gabarits et de les commuter. Le registre de sections a coûté plus cher à
   écrire mais c'est ce que le brief note.
3. **Le schéma du jeu fourni.** Les deux fichiers ne partagent pas exactement
   les mêmes clés (`climateImpactKgCO2e` et `sportActivities` côté chaussettes ;
   `notice`, `storageAdv`, `usageRestriction` côté vélo). C'est une bonne
   nouvelle : cette asymétrie **est** la géométrie variable, et nous nous en
   servons au lieu de la normaliser.
4. **Les avis manquants**, traités plus haut.
5. **Vulgariser sans massacrer.** Une simple substitution découpait
   « freins à disque hydrauliques » en morceaux à cause des entrées plus
   courtes. Corrigé en traitant les termes du plus long au plus court, une
   seule annotation par terme.

---

## Lancer le projet

```bash
npm install
npm run dev              # http://localhost:5173/collection/
npm run build            # sortie statique dans build/
npm run data:collection  # régénère les données depuis data/decathlon/
```

- **Page déployée** : lien déposé sur le site de la Nuit de l'Info (Vercel).
- **Code source** : dépôt Git public du projet NEW ERA 2046.
- **Fichiers à lire** : `src/collection/{sections,adapt,render,curation}.js` et
  `tools/build-collection-data.mjs`.
