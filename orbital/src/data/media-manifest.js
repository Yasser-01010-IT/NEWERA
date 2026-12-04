/**
 * Manifeste central des films de l'exposition.
 *
 * src : fichier attendu dans public/media/ (voir public/media/README.md).
 * poster : affiche dans public/posters/ (images NASA du domaine public),
 *          ou null → affiche générée (futur imaginé).
 * classification :
 *   'official'       images d'archive officielles ;
 *   'reconstruction' reconstitution historique générée par IA ;
 *   'imagined'       visualisation d'un futur imaginé.
 * cues : narration minutée (secondes). Sert de sous-titres sur la vraie vidéo
 *        et de « film aperçu » tant que la vidéo n'est pas fournie.
 * freeze : moments « Time Freeze » → jeu de points d'intérêt (hotspots.js).
 */

import { asset } from '../config.js';

export const CLASSIFICATIONS = {
  official: { label: 'Images officielles', tone: 'official' },
  illustration: { label: 'Vue d’artiste officielle', tone: 'illustration' },
  reconstruction: { label: 'Reconstitution générée par IA', tone: 'reconstruction' },
  imagined: { label: 'Futur imaginé', tone: 'imagined' },
};

const film = (id, data) => ({
  id,
  src: asset(`media/${data.file ?? id}.mp4`),
  poster: data.poster === null ? null : asset(`posters/${data.poster ?? id}.jpg`),
  ...data,
});

export const FILMS = {
  intro: film('intro', {
    title: 'L’odyssée commence', classification: 'official', duration: 30,
    credit: 'Affiche : NASA, Blue Marble 2012 (domaine public)',
    cues: [
      [0, 6, 'Depuis 2006, l’humanité a envoyé des sondes aux confins du Système solaire.'],
      [6, 12, 'Elle a appris à faire revenir ses fusées, à voler sur Mars, à dévier un astéroïde.'],
      [12, 19, 'En 2026, des astronautes sont repartis vers la Lune pour la première fois depuis 1972.'],
      [19, 25, 'Ce musée raconte ces quarante années : ce qui a été accompli, ce qui est prévu, et ce que nous imaginons.'],
      [25, 30, 'Bienvenue à l’Orbital Museum.'],
    ],
  }),
  'new-horizons': film('new-horizons', {
    title: 'New Horizons : rendez-vous avec Pluton', classification: 'official', duration: 36,
    credit: 'Affiche : NASA/JHUAPL/SwRI, « Pluto in Extended Color » (domaine public)',
    cues: [
      [0, 7, '19 janvier 2006 : New Horizons quitte la Terre à environ 58 000 km/h.'],
      [7, 14, 'En 2007, elle frôle Jupiter, qui l’accélère encore grâce à une assistance gravitationnelle.'],
      [14, 22, 'Après neuf ans et demi de voyage, le 14 juillet 2015, elle passe à 12 500 km de Pluton.'],
      [22, 30, 'Surprise : une plaine de glace en forme de cœur et des montagnes de glace d’eau.'],
      [30, 36, 'Le 1er janvier 2019, la sonde survole Arrokoth, l’objet le plus lointain jamais exploré.'],
    ],
  }),
  falcon9: film('falcon9', {
    title: 'Falcon 9 : la fusée qui revient', classification: 'official', duration: 32, poster: 'falcon9-landing',
    credit: 'Affiche : NASA, atterrissage d’un premier étage Falcon 9 (mission GOES-U, 2024)',
    cues: [
      [0, 7, 'Pendant soixante ans, les premiers étages de fusée étaient perdus après chaque lancement.'],
      [7, 15, 'Le 21 décembre 2015, un premier étage de Falcon 9 revient se poser à Cap Canaveral.'],
      [15, 23, 'Il rallume ses moteurs, se guide avec des ailerons en grille et déploie quatre jambes.'],
      [23, 32, 'Réutiliser les fusées a fortement réduit le coût d’accès à l’orbite.'],
    ],
    freeze: [{ time: 16, set: 'falcon9', label: 'La descente du premier étage' }],
  }),
  'james-webb': film('james-webb', {
    title: 'James Webb : remonter le temps', classification: 'official', duration: 40,
    credit: 'Affiche : NASA/Chris Gunn, révélation du miroir de Webb (domaine public)',
    cues: [
      [0, 8, '25 décembre 2021 : une Ariane 5 lance le télescope James Webb depuis Kourou.'],
      [8, 16, 'Son miroir de 6,5 mètres, plié pour tenir dans la coiffe, se déploie dans l’espace.'],
      [16, 24, 'Un pare-soleil grand comme un court de tennis le protège de la chaleur du Soleil.'],
      [24, 32, 'À 1,5 million de kilomètres, au point L2, il observe le cosmos en infrarouge.'],
      [32, 40, 'Il voit des galaxies formées quelques centaines de millions d’années après le Big Bang.'],
    ],
    freeze: [{ time: 12, set: 'jwst', label: 'Le télescope déployé' }],
  }),
  ingenuity: film('ingenuity', {
    title: 'Ingenuity : voler sur Mars', classification: 'official', duration: 30,
    credit: 'Affiche : NASA/JPL-Caltech/ASU/MSSS, Ingenuity vu par Mastcam-Z le 6 avril 2021 (domaine public)',
    cues: [
      [0, 7, 'L’atmosphère de Mars est environ cent fois moins dense que celle de la Terre.'],
      [7, 14, 'Pour voler, les pales d’Ingenuity tournent à environ 2 400 tours par minute.'],
      [14, 22, '19 avril 2021 : premier vol motorisé et contrôlé sur une autre planète.'],
      [22, 30, 'Prévu pour cinq vols, l’hélicoptère en a réalisé soixante-douze.'],
    ],
  }),
  dart: film('dart', {
    title: 'DART : défendre la planète', classification: 'illustration', duration: 30,
    credit: 'Affiche : NASA/Johns Hopkins APL, vue d’artiste (domaine public)',
    cues: [
      [0, 7, 'Pour se protéger d’un astéroïde menaçant, peut-on le pousser ?'],
      [7, 15, 'Le 26 septembre 2022, la sonde DART percute Dimorphos à plus de 22 000 km/h.'],
      [15, 23, 'L’orbite de Dimorphos autour de Didymos est raccourcie de 32 minutes.'],
      [23, 30, 'Ces astéroïdes ne menaçaient pas la Terre : c’était un test grandeur nature.'],
    ],
  }),
  'artemis-ii': film('artemis-ii', {
    title: 'Artemis II : le retour vers la Lune', classification: 'official', duration: 36,
    credit: 'Affiche : NASA, lancement d’Artemis II le 1er avril 2026 (domaine public)',
    cues: [
      [0, 8, '1er avril 2026, 18 h 35 heure de Floride : la fusée SLS décolle avec quatre astronautes.'],
      [8, 15, 'À bord d’Orion : Reid Wiseman, Victor Glover, Christina Koch et Jeremy Hansen.'],
      [15, 23, 'Ce sont les premiers humains à voyager vers la Lune depuis Apollo 17, en 1972.'],
      [23, 30, 'Le module de service européen fournit la propulsion, l’électricité, l’eau et l’oxygène.'],
      [30, 36, '10 avril 2026 : Orion amerrit dans le Pacifique, au large de San Diego.'],
    ],
    freeze: [{ time: 25, set: 'orion', label: 'Le vaisseau Orion' }],
  }),
  'moon-future': film('moon-future', {
    title: 'Vision : une base au pôle Sud lunaire', classification: 'imagined', duration: 28, poster: null,
    credit: 'Visualisation générée par le musée — futur imaginé',
    cues: [
      [0, 7, 'Ceci est une fiction prospective, pas une prévision.'],
      [7, 15, 'Imaginons des habitats protégés par le régolithe, près des cratères glacés du pôle Sud.'],
      [15, 22, 'Des robots y prépareraient le terrain avant l’arrivée des équipages.'],
      [22, 28, 'Quelles règles devrions-nous adopter pour partager la Lune ?'],
    ],
  }),
  'mars-future': film('mars-future', {
    title: 'Vision : premiers pas sur Mars', classification: 'imagined', duration: 28, poster: null,
    credit: 'Visualisation générée par le musée — futur imaginé',
    cues: [
      [0, 7, 'Ceci est une fiction prospective : aucun calendrier crédible n’est confirmé.'],
      [7, 15, 'Un aller vers Mars dure environ six à neuf mois avec les technologies actuelles.'],
      [15, 22, 'Les radiations, l’eau et l’énergie sont les grands défis d’une présence durable.'],
      [22, 28, 'Construisez votre propre habitat dans la mission C pour mesurer ces défis.'],
    ],
  }),
};

export const filmById = id => FILMS[id];
