# Défi « Des designs pro dans votre appli, sans designer » (Brandak) — la note

> Note destinée au jury Brandak (2 personnes, barème sur 20). Une page :
> ce qui a été utilisé, où, pourquoi, et ce qui a été détourné.

---

## Notre principe de sélection

Le barème dit deux choses qui ont décidé de tout :

> « Utiliser beaucoup de designs ne rapporte rien en soi : **mieux vaut peu,
> mais bien choisis.** »

et

> « Les captures d'écran qui ne correspondent pas à l'appli en ligne obtiennent
> **0 en cohérence**. »

Nous avons donc pris **quatre surfaces**, pas quinze, et chacune comble un
manque réel et vérifiable du projet. Tout est visible depuis le lien de l'appli
en ligne.

**Une contrainte que nous nous sommes imposée** : notre musée est délibérément
sombre, plat et typographique — aucune image, aucune icône bitmap, uniquement
des formes CSS. Une illustration détaillée ou un pack d'icônes colorées y
aurait l'air étranger et **nous aurait coûté** des points de cohérence au lieu
d'en gagner. Nous avons donc écarté les illustrations et retenu les designs qui
survivent à une remise à notre palette : carte de partage, 404, identité,
imprimé de musée.

---

## Les quatre intégrations

### 1 · Aperçu de partage (Open Graph) — `/`, `/musee/`, `/collection/`

**État avant : aucune balise `og:` ni `twitter:` sur aucune page.** Partager un
lien du musée produisait un rectangle vide.

Deux cartes 1200 × 630 ont été produites, une par contexte (accueil et
galerie), **aux couleurs et aux typographies exactes du site** : fond
`#080f25`, cyan `#55d6ff`, violet `#8b75db`, titres en **Syne**, texte en
**DM Sans**, la grille et les anneaux orbitaux repris du décor de la page
d'accueil.

→ `public/images/share-card.jpg`, `public/images/share-card-musee.jpg`
→ générées par [`tools/share-card/card.html`](../../tools/share-card/card.html),
  donc **re-générables** si l'identité bouge.

*Pourquoi ça sert vraiment :* c'est la première chose qu'un visiteur voit du
musée quand on le lui partage, et c'était la seule surface complètement vide.

### 2 · Favicon — les trois pages

**État avant : aucun `<link rel="icon">`.** `public/images/favicon.png` existait
dans le dépôt mais n'était référencé nulle part — un reliquat du gabarit de
portfolio dont ce projet est issu.

Une marque vectorielle a été dessinée : trois anneaux concentriques autour d'un
cœur cyan, repris du `.brand-mark` de l'en-tête et de l'« orbital-ring » de la
section 01. Fournie en **SVG** (nette à toute taille, thème sombre) avec un
**PNG 512** en repli.

→ `public/images/favicon.svg`, `public/images/favicon.png`

### 3 · Page 404 thématisée — `/404.html`

**État avant : la page n'existait pas.**

« Cette salle a été perdue au tirage. » Trois **cartes face cachée** que l'on
retourne ; chacune révèle une vraie salle du musée, avec sa couleur d'accent,
et y conduit. Tirage Fisher-Yates, entièrement opérable au clavier, aucune
information portée par la couleur seule.

*Double usage assumé :* cette page remplit aussi la liste de bonus du défi
casino (« page 404 thématisée »). Un seul artefact, deux défis.

### 4 · Écran de chargement — `/`, `/musee/`

**État avant : un spinner CSS nu.**

Remplacé par une modale de chargement complète. ⚠️ **Cette surface appartient
au défi Litha Espresso**, qui demande précisément un loader modal en forme de
machine à café ; nous l'avons donc laissée à ce défi plutôt que d'y superposer
un design Brandak. C'est une décision de coordination, pas un oubli — les deux
briefs visaient la même surface.

---

## Le détournement

> *« Au moins un design détourné de son usage d'origine pour servir votre
> projet. »*

**La carte « Je participe à… » → la carte de visiteur du musée.**

Le design d'origine est une carte d'annonce : un badge que l'on publie une
fois, figé, qui ne dit rien de plus le lendemain. Un musée possède pourtant
déjà son objet équivalent, et il est meilleur : **le billet d'entrée**.

Nous avons donc gardé la forme — format carte, souche détachable, grande
typographie, deux ou trois chiffres clés — et changé la fonction : la carte
n'annonce pas une participation, elle **enregistre une visite**, et elle se
remplit pendant qu'on visite.

Ce qu'elle porte, entièrement généré depuis l'état réel du visiteur :

- un **titre évolutif** (« première entrée » → « en exploration » →
  « habitué des salles » → « archiviste » → « gardien de la mémoire ») ;
- l'**intérêt dominant relevé par le moteur de recommandation** du défi casino ;
- trois chiffres : jetons de mémoire, repères explorés sur 12, interactions ;
- les **quatre salles**, chacune dans sa propre couleur d'accent, visitée ou non ;
- une **souche perforée** avec la mention « ENTRÉE LIBRE · 2006 — 2046 ».

Elle est dessinée sur un `<canvas>` dans la palette et les polices du musée,
**téléchargeable en PNG**, et générée entièrement sur l'appareil du visiteur —
rien n'est envoyé nulle part.

→ Section 06 de la page d'accueil, sous la roue.
→ [`src/casino/pass.js`](../../src/casino/pass.js)

*Pourquoi ce détournement plutôt qu'un autre :* il rend la carte **vraie**.
Une carte « Je participe » est identique pour tout le monde ; celle-ci est
différente pour chaque visiteur, et elle n'existe que parce que le musée a
quelque chose à enregistrer. C'est la seule version de cet objet qui méritait
un bouton « télécharger ».

---

## Cohérence visuelle

Tout ce qui a été intégré est aligné sur l'identité déjà en place :

```
--navy  #080f25   --cyan #55d6ff   --violet #8b75db   --muted #aab7ca
polices : Syne (titres) · DM Sans (texte)
accents de salle : IA #55d6ff · Santé #80e6d3 · Espace #9e91ff · Terre #8ee7aa
```

Aucun design n'a été posé dans ses couleurs d'origine. Les cartes de partage et
la carte de visiteur sont **générées par du code qui lit ces mêmes valeurs**,
ce qui rend la dérive impossible.

**Toutes les captures de cette note sont prises sur le site déployé**, pas sur
une maquette ni sur un build local.

---

## Récapitulatif

| Surface | État avant | Ce qui a été fait |
|---|---|---|
| Open Graph / partage | **absent** | 2 cartes 1200×630 aux couleurs du musée |
| Favicon | **absent** (fichier orphelin) | marque SVG + PNG, sur les 3 pages |
| Page 404 | **inexistante** | 404 thématisée, 3 cartes à retourner |
| Carte de visiteur | — | **détournement** : billet d'entrée généré, téléchargeable |
| Écran de chargement | spinner nu | laissé au défi Litha Espresso (coordination) |
