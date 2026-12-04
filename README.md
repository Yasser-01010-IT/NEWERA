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
