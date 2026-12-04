# Défi « Casse-site » (Capgemini) — dossier et script de démonstration

> Document destiné aux examinateurs du défi Capgemini (hub UPPA, département
> informatique). Présentation orale : 5 minutes, 2 examinateurs minimum.

---

## Ce que nous cassons

**Le site lui-même.** « Entropie 2046 » est un casse-briques dont les briques
ne sont pas une grille dessinée : ce sont **les blocs réels de la page**, lus
dans le DOM vivant avec `getBoundingClientRect()`. Détruire une brique fait
réellement disparaître l'élément de la page, derrière le canvas.

La règle unique du brief — *« nous voulons casser quelque chose »* — est donc
prise au pied de la lettre : ce qui est détruit est la page que l'examinateur a
sous les yeux.

### La source choisie

Sélecteurs lus dans [`src/casse/entropie.js`](../../src/casse/entropie.js) :

```
.museum-card          les 4 cartes de salles
.timeline-event       les repères de la frise 2006—2046
.scenario             les 3 scénarios du Future Lab
.impact-grid article  les chiffres clés
.chat-message         les messages de l'AI Historian
.odds-row             les lignes de probabilité de la roue
.museum-nav .nav-link les liens de navigation
.hero-actions > *     les boutons d'appel
.museum-footer nav a  le pied de page
```

Aucune donnée n'est dupliquée : si quelqu'un ajoute une salle au musée demain,
elle devient une brique sans qu'une ligne de ce fichier change.

---

## Pourquoi c'est le bon jeu pour *ce* projet

Le sujet national demande un musée des réussites de l'humanité. Notre fil
narratif — tiré de l'énoncé officiel — est qu'**en 2046 la mémoire du présent
s'efface déjà**. Le musée passe son temps à lutter contre cet effacement.

« Entropie 2046 » met le visiteur **du côté de l'entropie**. Le compteur ne
dit pas « score », il dit « blocs effacés ». La destruction n'est pas un
mini-jeu posé à côté du sujet : c'est le sujet, pris à l'envers.

Et les fragments récupérés dans la démolition rapportent des **jetons de
mémoire** — la même monnaie que la roue du défi Strasbourg. Les deux
fonctionnalités forment une seule couche ludique, pas deux arcades sans
rapport.

---

## Mécaniques, au-delà du casse-briques classique

1. **Les briques sont le site.** Inventivité de la visualisation : il n'y a
   aucun asset, aucune grille, aucune donnée en dur.
2. **Démolition par vagues.** Une fois l'écran vidé, le jeu **fait défiler la
   page** jusqu'au prochain écran qui contient assez de blocs (`MIN_WAVE = 4`,
   pour qu'aucune vague ne soit injouable) et reconstruit les briques. On
   démolit le site **de haut en bas**, section après section.
3. **Effet de la raquette.** L'angle de renvoi dépend du point d'impact, donc
   on vise.
4. **Débris colorés** repris de la `border-color` calculée de l'élément
   détruit : chaque bloc se brise dans sa propre couleur.
5. **Restauration intégrale.** `Échap` ou « Tout restaurer » remet la page
   exactement en état. Le musée n'est jamais laissé cassé.

---

## Script de démonstration — 5 minutes

| Temps | Ce que vous faites | Ce que vous dites |
|---|---|---|
| 0:00 | Site en ligne, page d'accueil | « Un musée des réussites de l'humanité, pour le sujet national. » |
| 0:30 | Descendre à la section 07 « Entropie 2046 » | « En 2046, cette mémoire s'efface. Le visiteur peut se mettre du côté de l'effacement. » |
| 0:50 | **Lancer la démolition** | « Les briques ne sont pas dessinées. Regardez. » |
| 1:10 | Casser 3-4 blocs lentement | « Chaque brique est un vrai élément de la page. Quand elle casse, l'élément disparaît du site. » |
| 1:50 | Vider l'écran → la vague suivante défile | « On descend dans la page. On démolit le site de haut en bas. » |
| 2:40 | Jouer **au clavier** (← → Espace) | « Entièrement jouable au clavier, et `P` met en pause. » |
| 3:05 | Montrer le compteur de jetons qui monte | « Les fragments récupérés alimentent la même économie que la roue de recommandation : une seule couche ludique, pas deux jeux collés. » |
| 3:30 | **Échap** | « Et tout revient. Le musée n'est jamais laissé cassé. » |
| 3:50 | Ouvrir `src/casse/entropie.js`, montrer `BRICK_SELECTOR` | « Voilà toute la source des briques : neuf sélecteurs CSS. » |
| 4:20 | Réserve pour les questions | |

**À répéter au moins une fois avant le passage.** Le minutage ci-dessus suppose
que le site est déjà chargé dans un onglet.

---

## Accessibilité

Le brief ne la demande pas ; le sujet national si, et nous avons un second défi
dont c'est le thème. Donc :

- **Clavier** : `←` `→` déplacent, `Espace` lance, `P` met en pause, `Échap`
  sort. La souris est une option, pas une obligation.
- **Jamais de piège** : bouton « Tout restaurer » visible en permanence, en
  plus de `Échap`, et il reçoit le focus à l'ouverture.
- **Région live** : score, vies, vagues et fin de partie sont annoncés par un
  `role="status" aria-live="polite"`.
- **Pas de couleur seule** : les briques encore en jeu sont **entourées d'un
  trait**, pas simplement teintées.
- **`prefers-reduced-motion`** : balle ralentie de 38 % et débris désactivés.
  Géré **en JavaScript**, parce qu'un bloc `@media` CSS ne couvre pas ce qui
  est dessiné dans un `<canvas>`.

---

## Contraintes du brief — vérification

- [x] Quelque chose casse visiblement, et c'est le propos
- [x] Les briques viennent d'une vraie source du projet (le DOM vivant)
- [x] Intégré au projet national, atteignable depuis le musée (section 07)
- [x] Déjà hébergé — déploiement Vercel
- [x] Se réinitialise proprement
- [x] Jouable au clavier, pause, sortie
- [x] Aucun contenu inapproprié
- [x] Démontrable de bout en bout en moins de 5 minutes
