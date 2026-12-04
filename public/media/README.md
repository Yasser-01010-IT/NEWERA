# Médias de l'Orbital Museum 2046

Déposez ici les films (MP4, H.264, 1920×1080 conseillé). Les noms attendus sont définis dans
`orbital/src/data/media-manifest.js` :

| Fichier            | Exposition | Classification attendue                      |
|--------------------|------------|----------------------------------------------|
| intro.mp4          | Accueil    | Images officielles (ex. NASA, domaine public) |
| new-horizons.mp4   | Salle 01   | Images officielles                            |
| falcon9.mp4        | Salle 01   | Images officielles                            |
| james-webb.mp4     | Salle 03   | Images officielles                            |
| dart.mp4           | Salle 03   | Images officielles / vue d'artiste            |
| ingenuity.mp4      | Salle 03   | Images officielles                            |
| artemis-ii.mp4     | Salle 03   | Images officielles                            |
| moon-future.mp4    | Salle 04   | Visualisation d'un futur imaginé              |
| mars-future.mp4    | Salle 04   | Visualisation d'un futur imaginé              |

Tant qu'un fichier est absent, le lecteur passe en **mode aperçu** : affiche + narration
sous-titrée minutée, avec les mêmes contrôles et le même « Time Freeze ».

Si vous ajoutez une vidéo générée par IA, mettez sa `classification` à `'reconstruction'`
ou `'imagined'` dans le manifeste : le badge affiché au visiteur change automatiquement.
Ne jamais présenter une reconstitution comme une image d'archive.
