# Défi « All in sur l'expérience utilisateur » — guide du jury

> Document destiné au jury du défi (UFR de mathématique et d'informatique,
> Strasbourg). Il répond dans l'ordre aux cinq points demandés dans le brief.

---

## 1. Où se trouve la fonctionnalité et comment l'utiliser

**« La Roue des Mémoires »**, section 06 de la page d'accueil : `/#roulette`
(lien « La Roue » dans la barre de navigation).

1. Faites défiler jusqu'à la roue. Les douze parts sont les contenus réels du
   musée : 4 salles, 3 époques, 3 scénarios prospectifs, 2 objets.
2. **« Faire tourner »** tire une recommandation, puis propose un lien direct
   vers le contenu tiré.
3. **Pour miser** (facultatif) : choisissez une part dans la liste de droite,
   réglez la mise, puis faites tourner. La cote affichée est exactement
   `1 / probabilité`.
4. **« Comment ces probabilités sont calculées »** (dépliant en bas à droite)
   affiche la formule et l'état courant de votre profil.
5. Ouvrez des salles, lisez des œuvres, visitez la galerie 3D : **la roue se
   resserre**. C'est le cœur de la démonstration — il faut interagir avec le
   musée pour la voir bouger.

Dans la galerie 3D, une seconde roulette est proposée à droite dans le hall :
elle reprend la roue européenne de casino à un zéro, avec 37 numéros. Le
visiteur en choisit un avant le lancer ; il gagne un billet gratuit uniquement
si la bille s’arrête sur ce numéro (1 chance sur 37, soit 2,7 % par tour).
Aucune mise ni jeton n’est requis.

> Pour repartir d'un profil neutre : *« Réinitialiser mon profil »*, dans le
> même dépliant.

---

## 2. La mécanique casino retenue, et ce qu'elle apporte

**Une roue de la fortune — mais dont la géométrie est le modèle.**

L'arc de chaque part **est** sa probabilité de recommandation. Une part large
signifie « le musée pense que c'est ce qu'il vous faut voir ensuite ». Le
visiteur lit donc la distribution directement, et la mécanique de casino
*porte* la fonction au lieu de la décorer.

Trois usages, tous tirés des pistes du brief :

| Mécanique | Usage réel |
|---|---|
| **Roue de la fortune** | personnalise la recommandation de visite |
| **Jetons** | récompensent l'engagement : ouvrir une salle, lire une œuvre, terminer une visite guidée, démolir le musée dans *Entropie 2046* |
| **Jeu de probabilités** | la cote est `1 / p`, donc l'espérance de chaque pari est exactement nulle. Le pari enseigne l'espérance mathématique au lieu de la masquer |

**Valeur ajoutée pour l'utilisateur.** Un musée de 12 repères pose un problème
réel : par où commencer, et comment éviter de tourner en rond ? La roue répond
aux deux — elle propose, elle explique pourquoi, et elle évite ce qui a déjà
été vu.

**Aucun argent réel n'intervient, nulle part.** Pas de paiement, pas d'achat de
jetons, pas de métaphore d'achat. Et surtout : **aucun contenu n'est verrouillé
derrière les jetons.** Un visiteur sans jeton accède à exactement le même musée
— c'est une décision d'accessibilité, pas un oubli.

La roulette bonus du hall est distincte de la roue des Mémoires : elle ne
consomme ni jetons, ni recommandation, ni pari. Elle accorde au plus un billet
gratuit par session d'onglet et ne modifie pas les probabilités ou les cotes du
moteur du défi.

---

## 3. Comment l'IA intervient

**Ce que c'est, précisément : un recommandeur contextuel côté client**, écrit
dans [`src/casino/engine.js`](../../src/casino/engine.js). Pas de LLM, pas
d'appel réseau, pas de clé d'API — le site est statique (Vercel / GitHub
Pages), donc toute clé embarquée serait publique. Le brief accepte
« un modèle, une API, **ou un algorithme** » ; voici l'algorithme, en entier :

```
score(i) = affinité(i) + exploration(i) − saturation(i)
p(i)     = softmax(score(i) / T)            T = 0.55
arc(i)   = p(i) × 2π                        ← la part que vous voyez
```

| Terme | Formule | Rôle |
|---|---|---|
| **affinité** | `profil · features(i)` | produit scalaire entre le profil appris et le vecteur de thèmes/époques de la part |
| **exploration** | `0.9 · √(2·ln N / (nᵢ+1))` | le terme **UCB1** classique : ce qui a été le moins vu reçoit un bonus, qui décroît à mesure qu'on le voit |
| **saturation** | `0.45 · vues(i)` | pénalité plate par consultation, pour que la visite avance |

**Le profil s'apprend en ligne.** À chaque interaction réelle — ouvrir une
salle, lire une œuvre, écouter le guide, terminer une visite, lire un objet de
la salle 05 — le profil est déplacé vers le vecteur de l'élément :

```
profil ← profil × 0.985 + 0.22 × features(item)
```

Le facteur `0.985` empêche la saturation sur une longue visite.

**Elle s'explique.** Chaque part affiche ses deux ou trois raisons dominantes
(« correspond à votre intérêt pour santé & médecine », « vous ne l'avez pas
encore vu », « déjà consulté 2 fois »). Une recommandation non expliquée serait
décorative, et le brief demande explicitement le contraire.

> ⚠️ **Honnêteté affichée.** L'« AI Historian » de la page d'accueil n'est
> **pas** une IA : c'est une liste de paires `[mot-clé, réponse]` avec une
> recherche de sous-chaîne, héritée de la maquette. Nous ne la présentons pas
> comme la composante IA de ce défi, et nous ne l'avons pas renommée pour
> faire illusion.

---

## 4. Nos références Casino supplémentaires

Pour que le jury n'en manque aucune :

1. **Page 404 thématisée** — `/404.html` : « cette salle a été perdue au
   tirage », avec **trois cartes face cachée** à retourner ; chacune révèle une
   salle réelle du musée et y conduit. Tirage Fisher-Yates, jouable au clavier.
2. **Les jetons de mémoire**, visibles en permanence dans l'en-tête de la
   section, gagnés dans **quatre** endroits différents du site (salles, œuvres,
   visite guidée, *Entropie 2046*).
3. **La carte de visiteur** (section 06) reprend la découpe d'un **billet
   d'entrée perforé**, souche comprise — l'objet de référence du casino comme
   du musée. Téléchargeable en PNG.
4. **Le pari à cote exacte** : `1 / p`, affichée avant la mise. Une table de
   casino honnête, ce qui n'existe pas.
5. **Mode aléatoire** : le lien « Y aller directement » de chaque part, et le
   tirage pondéré de la roue, donnent un parcours de visite aléatoire mais
   informé.
6. **Le croupier** : le moteur s'appelle « Le Croupier des Mémoires » dans le
   code et dans la documentation.
7. **La roulette bonus du hall 3D** : roue européenne à un zéro ; le visiteur
   choisit un numéro parmi 37 et gagne un billet si le numéro choisi sort
   (2,7 % par tour), sans mise. Elle est indépendante de la roue des Mémoires
   et de son économie de jetons.

---

## 5. Comment lancer le projet

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # sortie statique dans build/
```

**Site en ligne** : voir le lien déposé sur le site de la Nuit de l'Info
(déploiement Vercel). Utiliser **l'URL Vercel**, pas le chemin GitHub Pages :
les deux n'ont pas la même base.

**Le code à lire en priorité**, dans l'ordre :

| Fichier | Rôle |
|---|---|
| [`src/casino/engine.js`](../../src/casino/engine.js) | le recommandeur, l'économie de jetons, les cotes |
| [`src/casino/catalogue.js`](../../src/casino/catalogue.js) | les 12 contenus et leurs vecteurs de features |
| [`src/casino/wheel.js`](../../src/casino/wheel.js) | la roue, les paris, l'accessibilité |
| [`src/casino/pass.js`](../../src/casino/pass.js) | la carte de visiteur |

---

## Accessibilité — le thème du défi

L'interface de casino a trois dangers d'accessibilité bien connus. Les trois
sont traités :

| Danger | Traitement |
|---|---|
| Animation et clignotement | `prefers-reduced-motion` supprime **entièrement** la rotation : le résultat est résolu instantanément et annoncé. Vérifié en CSS *et* en JavaScript, car une media query CSS ne couvre pas ce que le JS anime |
| Pression temporelle | aucun compte à rebours nulle part, sur aucun contenu |
| Information portée par la couleur seule | **toutes** les probabilités sont écrites en toutes lettres dans la liste à droite ; la roue n'est qu'une redite graphique |

Et aussi : tout est opérable au clavier (la liste est le vrai contrôle, la roue
n'est qu'un raccourci à la souris) ; les résultats passent par une région
`role="status" aria-live="polite"` ; le SVG porte un `<title>` qui renvoie à la
liste textuelle ; les focus sont visibles.
