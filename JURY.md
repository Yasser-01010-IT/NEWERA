# NEW ERA 2046 — Défi CGI : « Le Bluff de l'Historien »

Musée numérique en 3D de l'héritage humain (2006 → 2046). On franchit une porte, puis un **guide holographique** fait visiter la salle, zone par zone. Notre fonctionnalité casino transforme ces guides en **croupiers qui bluffent** : pour gagner, il faut vraiment connaître l'histoire des innovations qu'on vient de visiter.

**Les 4 salles :** 01 Intelligence artificielle (guide ADA), 02 Santé & médecine (HYGIE), 03 Exploration spatiale, qui ouvre sur l'**Orbital Museum 2046** (guide NOVA), 04 Environnement & énergie (GAÏA).

---

## 1. Où trouver la fonctionnalité et comment l'utiliser

**Accès le plus rapide :** `/musee/?room=ai&table=1`, qui ouvre directement la salle 01 et la table.

Autres entrées :
- **Accueil → section « AI Historian »** : bouton *« Défier l'Historien à la Table du Bluff »*.
- **Accueil → compteur de jetons ◈** (en-tête) : il mène à la table.
- **Dans une salle** (porte → *« Entrer dans la salle »*, puis les flèches ← → pour passer d'une zone à l'autre) : bouton *« Défier [guide] au Bluff »* sur la fiche de chaque zone. L'hologramme de la salle devient alors le croupier.
- **Musée 3D → clic sur une porte** : dans le panneau du guide, bouton *« S'asseoir à la Table du Bluff »*.
  - **Salle 01 (Intelligence artificielle) : table centrale.** L'IA choisit les cartes dans les 4 domaines selon vos points faibles.
  - **Salles 02, 03 et 04 : le guide de la salle** joue surtout avec les cartes de son domaine.
- **Orbital Museum (porte 03)** : chaque badge gagné (salles, films, Time Freeze, missions, quiz…) rapporte **+20 jetons Chronos**, à miser ensuite à la table.

**Déroulement d'une manche :**
1. Le guide (qui porte alors un nœud papillon et une visière de croupier) retourne une **carte Innovation** et énonce un fait, à voix haute et à l'écran.
2. Vous choisissez une **mise** en jetons Chronos (10, 25, 50 ou *Tapis*).
3. Vous répondez **« Je te crois »** ou **« Tu bluffes ! »**.
4. La carte se retourne : *VRAI* ou *BLUFF*, avec le fait exact et son contexte.
5. Toutes les 5 manches, l'IA fait un **bilan personnalisé** et propose un bouton *« Aller à la salle X »* qui vous fait entrer dans la salle conseillée, pour y apprendre ce qui vous manque.

**Options :**
- *« Lire le croupier » (5 jetons)* : l'IA révèle sa probabilité de bluff et l'espérance de gain de chaque réponse.
- *« Pourquoi cette carte ? »* : l'IA explique son choix (domaine visé, taux de bluff, niveau de difficulté).
- *« Réinitialiser mon profil »* : remet à zéro ce que l'IA sait de vous.

## 2. Mécanique casino retenue et valeur apportée

| Mécanique | Ce qu'elle devient chez nous |
|---|---|
| **Bluff (poker)** | Le guide ment parfois. Il faut détecter le faux fait historique. |
| **Mise de jetons** | Le visiteur mise selon sa confiance : il doit se demander s'il est vraiment sûr. |
| **Cartes à retourner** | Chaque carte retournée révèle le vrai récit, avec sources et dates. |
| **Tapis / gain doublé** | Démasquer un *bluff subtil* rapporte le double de la mise. |
| **Lire le croupier** | Une leçon de probabilités : la fréquence de bluff et l'espérance de gain sont affichées. |

**Valeur pour le visiteur :** la visite passive devient un apprentissage actif. Les jetons se gagnent en **découvrant les salles** (+30 par nouvelle salle) et se misent à la table. Le bilan renvoie ensuite vers la salle la plus utile au visiteur. Le casino fait donc partie du parcours du musée.

**Aucun argent réel.** Les jetons Chronos sont fictifs, stockés dans le navigateur, et ne s'achètent pas. Si votre caisse est vide, la « Banque du Temps » vous prête 40 jetons.

## 3. Comment l'IA intervient

Une IA **algorithmique**, exécutée entièrement dans le navigateur (aucune clé API, aucune donnée envoyée). Code : `casino/historian-ai.js`.

1. **Modèle bayésien de l'apprenant.** Pour chaque domaine (IA, Santé, Espace, Planète), la maîtrise du visiteur suit une **loi Bêta(a, b)**, mise à jour à chaque réponse. Un bluff subtil démasqué compte 1,5 fois.
2. **Choix des cartes par Thompson sampling.** L'IA tire une maîtrise plausible dans chaque loi Bêta et vise le domaine le plus faible. Elle cible ainsi les lacunes tout en continuant d'explorer. Une **répétition espacée** ressert une carte ratée 3 manches plus tard.
3. **Stratégie de bluff adaptative (théorie des jeux).** L'IA mesure la *crédulité* du visiteur (sa part de « Je te crois ») et règle son taux de bluff entre 25 % et 75 %. Contre un visiteur qui croit tout, elle bluffe plus. Contre un visiteur qui crie au bluff, elle dit plus souvent la vérité. **La seule stratégie gagnante est de connaître la réponse.**
4. **Difficulté adaptative.** Sur un domaine bien maîtrisé, le bluff devient *subtil* (une date ou un détail proche). Sinon il reste *grossier*.
5. **Répliques et bilan générés par règles.** Les phrases du croupier dépendent de la situation (série de victoires, profil méfiant ou confiant). Le bilan désigne le point fort, le point faible et la salle conseillée. Tout est lu par synthèse vocale (Web Speech API) et le guide 3D anime sa bouche.

La « Lecture de l'IA » (barres de maîtrise et taux de crédulité) est **affichée en direct** : le visiteur voit ce que l'IA pense de lui.

**Contenu :** 26 cartes, dont 7 sur l'exploration spatiale, **uniquement des faits historiques vérifiables** (jusqu'en 2025), chacune avec une variante bluffée grossière et une subtile (`casino/cards.js`). Les visions du futur du musée restent présentées comme imaginaires : on ne bluffe pas sur l'avenir.

## 4. Références casino supplémentaires (bonus)

1. **Tenue de croupier du guide 3D** : nœud papillon doré et visière verte apparaissent quand on s'assoit à la table.
2. **Mode aléatoire « Salle au hasard »** : une roulette parcourt les salles, avec le son de la bille, et s'arrête sur l'une d'elles (bouton de l'écran d'accueil du musée, et lien *Salle au hasard ◎* sur l'accueil du site).
3. **Page 404 thématisée** : « Mauvaise mise. Le zéro est sorti », avec une roulette animée (`/n-importe-quoi`).
4. **Easter egg 777** : taper `7 7 7` au clavier dans le musée, ou écrire `777` à l'AI Historian de l'accueil, déclenche un jackpot animé, un son de machine à sous et +77 jetons (une seule fois).
5. **Sons de casino synthétisés** (Web Audio, aucun fichier) : jetons, carte retournée, gain, perte, jackpot, roulette. Désactivés par défaut, à activer avec le bouton *Son*.
6. **Compteur de jetons Chronos** dans l'en-tête des deux pages, animé à chaque gain ou perte et synchronisé entre les onglets.
7. **Tapis vert de casino** et **cartes à jouer** marquées ♠ au dos.
8. **Jetons de casino** cliquables (10 / 25 / 50 / Tapis) aux couleurs classiques.
9. **« La Banque du Temps »** : un prêt de jetons quand la caisse est vide.
10. **Réponses de l'AI Historian** sur le thème : demandez-lui « C'est quoi la Table du Bluff ? » ou parlez-lui de « jetons ».

**Orbital Museum 2046 (porte 03) : un monde spatial immersif.** La porte spatiale ouvre sur une **carte 3D plein écran du système solaire** (`/orbital/`), pas sur un site.
- On y voit le Soleil, la Terre, la Lune, Mars, Jupiter, Pluton, une ceinture d'astéroïdes, une comète, des nébuleuses et des vaisseaux en mouvement.
- Les orbites artistiques (pointillés) sont distinguées des trajectoires de mission (lignes lumineuses), avec la mention « échelle non réaliste ».
- **Navigation** : glisser pour tourner, molette ou pincement pour zoomer, clic pour s'approcher, double-clic pour entrer, bouton RECENTRER.
- **11 destinations**, dont **5 expositions complètes** animées en 3D : James Webb, New Horizons, Falcon 9, Ingenuity et Artemis II.
  - James Webb : 18 segments qui se déplient, pare-soleil, trajet de la lumière infrarouge.
  - New Horizons : de la Terre à Jupiter puis Pluton, avec le « cœur » de Pluton.
  - Falcon 9 : allumage, décollage, séparation, retour, atterrissage, puis vue assemblée.
  - Ingenuity : vol automatique, puis **le visiteur pilote** au clavier ou avec les boutons.
  - Artemis II : la boucle Terre–Lune affiche clairement « SURVOL, pas d'alunissage ».
- **Aucune carte de texte.** L'information passe par des chiffres qui s'animent, des schémas et des points numérotés sur l'objet, avec une narration vocale en français sous-titrée.
- **Frise flottante 2006 → 2046** : choisir une année allume les destinations concernées et éteint les autres. Le futur est toujours étiqueté projection ou fiction.
- Un film peut s'ouvrir par-dessus l'univers puis se refermer à la même position.
- Chaque exposition a un lien direct (`/orbital/#jwst`, `#falcon9`…).
- **Visite guidée automatique par NOVA** (proposée à l'arrivée, démarrage automatique) : les 11 étapes défilent dans l'ordre chronologique (histoire 2006 → 2026, puis projections, puis futur imaginé). Pour chaque étape : vol vers la destination, séquence animée, une consigne à la fois (« touchez ① »), puis passage automatique à la suite. Pendant la visite, les autres balises s'effacent pour ne pas distraire.
- 100 % 3D : si WebGL est absent, un message explique comment l'activer.


**Rendu 3D :** post-traitement bloom (halo des néons et hologrammes), tonalité cinéma ACES, reflets réalistes (environnement de studio précalculé), vitrines de verre, faisceaux lumineux et projecteurs. Le guide humain est réaliste derrière les portes et devient un hologramme dans les salles (shader : bord lumineux, lignes de balayage, scintillement).

## 5. Lancer le projet

**En ligne :** _[lien Vercel à compléter]_

**En local** (Node 18 ou plus) :

```bash
npm install
npm run dev
# puis ouvrir l'URL affichée, par exemple http://localhost:5173/3d-portfolio/
# accès direct à la table : http://localhost:5173/3d-portfolio/musee/?room=ai&table=1
```

**Organisation du code :**

```
casino/
  cards.js          Données : 26 cartes Innovation (vérité + bluffs grossier et subtil)
  historian-ai.js   IA : modèle bayésien, Thompson sampling, stratégie de bluff, bilan
  table.js          Interface de la Table du Bluff (rendu, mises, déroulement des manches)
  wallet.js         Portefeuille de jetons Chronos (localStorage, partagé entre les pages)
  sound.js          Sons de casino synthétisés (Web Audio)
  casino.css        Styles : tapis, cartes, jetons, roulette, jackpot
salles/
  zones.js          Contenu des salles : zones, textes du guide, faits (histoire ou vision)
  interior.js       Construction des salles, navigation par flèches, transitions
  hologram.js       Shader holographique (Fresnel, balayage) et guide-hologramme animé
  artifacts.js      Modèles 3D procéduraux des salles intérieures
  human.js          Guides humains animés : modèle « Michelle » + animations « Xbot » (Mixamo,
                    exemples three.js), recopiées d'un squelette à l'autre (retargeting en espace monde)
  salles.css        Interface des salles
musee.js            Intégration 3D : portes, guides, salles, croupier, récompenses, roulette, 777, liens profonds
main.js             Accueil : compteur de jetons, accès à la table, easter egg 777
orbital/            Orbital Museum 2046 (porte 03)
  world/            Monde 3D immersif (React Three Fiber + TypeScript) : univers, 11 expositions, frise
  src/              Moteur partagé : lecteur de films + Time Freeze, progression/jetons, styles
404.html            Page 404 thématisée
```
