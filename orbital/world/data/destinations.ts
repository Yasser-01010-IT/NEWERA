/**
 * Destinations of the 3D universe and their exhibitions.
 *
 * Each innovation is defined declaratively for the visual information engine:
 * key date, three visual facts, interactive components (with their animated
 * infographic), narrated chapters, optional film and sources.
 *
 * Stylized positions: neither distances nor sizes are to scale.
 */

export type Kind = 'history' | 'projection' | 'imagined';
export type Vec3 = [number, number, number];

export type Infographic =
  | { type: 'stat'; value: number; decimals?: number; suffix?: string; caption: string }
  | { type: 'ring'; value: number; max: number; suffix?: string; caption: string }
  | { type: 'compare'; items: { label: string; value: number; display: string; tone?: 'hot' | 'cold' | 'accent' }[]; caption: string }
  | { type: 'steps'; items: string[]; caption: string }
  | { type: 'light'; caption: string };

export interface Fact { value: number; decimals?: number; prefix?: string; suffix?: string; label: string; icon: string }
export interface Part { id: string; label: string; anchor: Vec3; info: Infographic }
export interface Chapter { id: string; label: string; duration: number; narration: string }
export interface Source { label: string; url: string }

export interface Destination {
  id: string;
  title: string;
  subtitle: string;
  kind: Kind;
  year: number;
  years: number[];
  color: string;
  position: Vec3;
  /** Rayon visuel de l'objet céleste autour duquel se trouve la destination. */
  radius: number;
  /** Direction depuis laquelle la caméra arrive (normalisée à l'usage). */
  approach: Vec3;
  exhibit: 'jwst' | 'newHorizons' | 'falcon9' | 'ingenuity' | 'artemis' | 'earth2006' | 'moonSites' | 'comet' | 'dart' | 'futureMoon' | 'futureMars';
  facts: Fact[];
  parts: Part[];
  chapters: Chapter[];
  film?: string;
  filmNote?: string;
  sources: Source[];
}

// Positions des astres (repère stylisé)
export const BODIES = {
  sun: { position: [0, 0, 0] as Vec3, radius: 7 },
  earth: { position: [26, 0, 8] as Vec3, radius: 2.2 },
  moon: { position: [31.2, 1.2, 6.5] as Vec3, radius: 0.6 },
  mars: { position: [-28, 0, 28] as Vec3, radius: 1.3 },
  jupiter: { position: [-55, 0, -32] as Vec3, radius: 5 },
  pluto: { position: [-89, 4, 33] as Vec3, radius: 0.8 },
  comet: { position: [40, 6, -22] as Vec3, radius: 0.5 },
  asteroids: { position: [23, 1.5, -38] as Vec3, radius: 0.7 },
  l2: { position: [33.2, 0.6, 10.2] as Vec3, radius: 0.4 },
};

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const DESTINATIONS: Destination[] = [
  {
    id: 'earth', title: 'Terre', subtitle: 'Le voyage commence', kind: 'history', year: 2006, years: [2006, 2008, 2016],
    color: '#4fe3ff', position: BODIES.earth.position, radius: BODIES.earth.radius, approach: [0.9, 0.35, 0.6], exhibit: 'earth2006',
    facts: [
      { value: 2006, label: 'New Horizons part vers Pluton', icon: '🚀' },
      { value: 2008, label: 'Falcon 1, 1re fusée privée en orbite', icon: '🛰' },
      { value: 2016, label: 'Galileo : la navigation européenne', icon: '📡' },
    ],
    parts: [
      { id: 'galileo', label: 'Galileo', anchor: [2.2, 0.9, 0.4], info: { type: 'stat', value: 23222, suffix: ' km', caption: 'Altitude des satellites Galileo' } },
      { id: 'falcon1', label: 'Falcon 1', anchor: [-0.5, 1.95, 0.5], info: { type: 'steps', items: ['2006 : échec', '2007 : échec', '2008 : échec', '28/09/2008 : orbite !'], caption: 'Le 4e lancement est le bon' } },
    ],
    chapters: [
      { id: 'intro', label: '2006', duration: 7, narration: 'Deux mille six. Depuis la Terre, une nouvelle ère d’exploration commence.' },
      { id: 'newspace', label: 'New Space', duration: 7, narration: 'En deux mille huit, une petite fusée privée, Falcon 1, atteint l’orbite au quatrième essai.' },
      { id: 'galileo', label: 'Galileo', duration: 7, narration: 'En deux mille seize, les satellites européens Galileo commencent à guider nos téléphones.' },
    ],
    film: 'intro',
    sources: [
      { label: 'NASA — New Horizons', url: 'https://science.nasa.gov/mission/new-horizons/' },
      { label: 'ESA — Galileo', url: 'https://www.esa.int/Applications/Satellite_navigation/Galileo' },
    ],
  },
  {
    id: 'falcon9', title: 'Falcon 9', subtitle: 'La fusée qui revient se poser', kind: 'history', year: 2015, years: [2010, 2012, 2015, 2017, 2018, 2020],
    color: '#f3f6fb', position: add(BODIES.earth.position, [-1.2, 2.9, 1.6]), radius: 0.4, approach: [0.6, 0.25, 0.75], exhibit: 'falcon9',
    facts: [
      { value: 2015, label: '1er retour réussi d’un 1er étage', icon: '🎯' },
      { value: 9, label: 'moteurs Merlin', icon: '🔥' },
      { value: 70, suffix: ' m', label: 'de hauteur environ', icon: '📏' },
    ],
    parts: [
      { id: 'engines', label: '9 moteurs Merlin', anchor: [0, -0.2, 0], info: { type: 'stat', value: 9, caption: 'Huit en cercle autour d’un moteur central (« octaweb »)' } },
      { id: 'fins', label: 'Ailerons en grille', anchor: [0.34, 4.35, 0], info: { type: 'steps', items: ['Séparation', 'Retournement', 'Freinage', 'Guidage par ailerons', 'Atterrissage'], caption: 'Retour du premier étage' } },
      { id: 'legs', label: 'Jambes d’atterrissage', anchor: [0.55, 0.4, 0], info: { type: 'stat', value: 4, caption: 'Quatre jambes se déploient juste avant le contact' } },
      { id: 'dragon', label: 'Capsule Dragon', anchor: [0, 6.4, 0], info: { type: 'steps', items: ['2010 : 1er retour d’orbite', '2012 : amarrage à l’ISS', '2020 : astronautes à bord'], caption: 'Dragon, vaisseau de SpaceX' } },
    ],
    chapters: [
      { id: 'ignition', label: 'Allumage', duration: 4, narration: 'Allumage des neuf moteurs Merlin.' },
      { id: 'liftoff', label: 'Décollage', duration: 5, narration: 'Décollage. Le premier étage pousse la fusée pendant environ deux minutes et demie.' },
      { id: 'separation', label: 'Séparation', duration: 5, narration: 'Séparation : le second étage continue vers l’orbite, le premier étage se retourne.' },
      { id: 'return', label: 'Retour', duration: 6, narration: 'Il rallume ses moteurs pour freiner et se guide avec ses ailerons en grille.' },
      { id: 'landing', label: 'Atterrissage', duration: 6, narration: 'Les jambes se déploient : atterrissage vertical. La première fois, c’était le vingt et un décembre deux mille quinze.' },
    ],
    film: 'falcon9',
    sources: [
      { label: 'SpaceX — Falcon 9', url: 'https://www.spacex.com/vehicles/falcon-9/' },
      { label: 'NASA — Commercial Crew', url: 'https://www.nasa.gov/humans-in-space/commercial-space/commercial-crew-program/' },
    ],
  },
  {
    id: 'moon', title: 'Lune', subtitle: 'Chang’e 6 · Blue Ghost', kind: 'history', year: 2024, years: [2019, 2023, 2024, 2025],
    color: '#cfd3dc', position: BODIES.moon.position, radius: BODIES.moon.radius, approach: [0.7, 0.4, 0.6], exhibit: 'moonSites',
    facts: [
      { value: 1.9, decimals: 1, suffix: ' kg', label: 'échantillons de la face cachée (Chang’e 6)', icon: '🪨' },
      { value: 2025, label: 'Blue Ghost se pose, Mare Crisium', icon: '🛬' },
      { value: 2023, label: 'Chandrayaan-3 près du pôle Sud', icon: '🇮🇳' },
    ],
    parts: [
      { id: 'change6', label: 'Chang’e 6', anchor: [-1.35, -1.1, 0.2], info: { type: 'steps', items: ['Juin 2024 : alunissage', 'Forage et collecte', 'Décollage lunaire', 'Retour sur Terre'], caption: 'Face cachée, bassin Pôle Sud–Aitken' } },
      { id: 'blueghost', label: 'Blue Ghost', anchor: [1.3, 0.9, 1.2], info: { type: 'stat', value: 2, suffix: ' mars 2025', caption: 'Atterrissage réussi (Firefly, programme CLPS)' } },
      { id: 'chandrayaan', label: 'Chandrayaan-3', anchor: [0.2, -1.8, 0.8], info: { type: 'stat', value: 4, suffix: 'e pays', caption: 'L’Inde, 4e nation à se poser en douceur sur la Lune' } },
    ],
    chapters: [
      { id: 'sites', label: 'Les sites', duration: 7, narration: 'Depuis deux mille dix-neuf, la Lune redevient une destination.' },
      { id: 'farside', label: 'Face cachée', duration: 7, narration: 'En deux mille vingt-quatre, Chang’e 6 rapporte les premiers échantillons de la face cachée.' },
      { id: 'commercial', label: 'Commercial', duration: 7, narration: 'En deux mille vingt-cinq, Blue Ghost, un atterrisseur privé, se pose en douceur.' },
    ],
    sources: [
      { label: 'CNSA — Chang’e 6', url: 'https://www.cnsa.gov.cn/english/' },
      { label: 'NASA — Blue Ghost Mission 1', url: 'https://www.nasa.gov/commercial-lunar-payload-services/' },
      { label: 'ISRO — Chandrayaan-3', url: 'https://www.isro.gov.in/Chandrayaan3.html' },
    ],
  },
  {
    id: 'artemis', title: 'Artemis II', subtitle: 'Survol habité de la Lune', kind: 'history', year: 2026, years: [2026],
    color: '#ff8f6b', position: add(BODIES.earth.position, [2.7, 1.9, -0.7]), radius: 0.3, approach: [0.35, 0.55, 0.75], exhibit: 'artemis',
    facts: [
      { value: 4, label: 'astronautes', icon: '👩‍🚀' },
      { value: 10, label: 'jours de mission (1er → 10 avril 2026)', icon: '📅' },
      { value: 1972, label: 'dernière fois que des humains allaient vers la Lune', icon: '🕰' },
    ],
    parts: [
      { id: 'orion', label: 'Vaisseau Orion', anchor: [0.32, -0.75, 1.2], info: { type: 'steps', items: ['Reid Wiseman', 'Victor Glover', 'Christina Koch', 'Jeremy Hansen (CSA)'], caption: 'L’équipage' } },
      { id: 'flyby', label: 'Survol, pas d’alunissage', anchor: [4.15, 1.6, 0.4], info: { type: 'compare', items: [{ label: 'Artemis II · survol', value: 1, display: '2026', tone: 'accent' }, { label: 'Alunissage habité · mission suivante', value: 0.6, display: 'à venir' }], caption: 'Artemis II contourne la Lune sans s’y poser' } },
      { id: 'esm', label: 'Module européen', anchor: [0.4, -1.5, 1.2], info: { type: 'steps', items: ['Propulsion', 'Électricité', 'Eau', 'Oxygène'], caption: 'Fourni par l’ESA' } },
    ],
    chapters: [
      { id: 'launch', label: 'Lancement', duration: 6, narration: 'Premier avril deux mille vingt-six : la fusée SLS lance Orion avec quatre astronautes.' },
      { id: 'transit', label: 'Vers la Lune', duration: 6, narration: 'Orion quitte l’orbite terrestre et file vers la Lune.' },
      { id: 'flyby', label: 'Survol', duration: 6, narration: 'Attention : c’est un survol. Orion contourne la Lune sans s’y poser.' },
      { id: 'return', label: 'Retour', duration: 6, narration: 'La gravité lunaire renvoie Orion vers la Terre. Amerrissage le dix avril.' },
    ],
    film: 'artemis-ii',
    sources: [
      { label: 'NASA — Artemis II', url: 'https://www.nasa.gov/mission/artemis-ii/' },
      { label: 'ESA — European Service Module', url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Orion' },
    ],
  },
  {
    id: 'jwst', title: 'James Webb', subtitle: 'Voir les premières galaxies', kind: 'history', year: 2021, years: [2021, 2022],
    color: '#ffd27a', position: BODIES.l2.position, radius: 0.4, approach: [0.55, 0.3, 0.78], exhibit: 'jwst',
    facts: [
      { value: 6.5, decimals: 1, suffix: ' m', label: 'miroir primaire', icon: '🪞' },
      { value: 1.5, decimals: 1, suffix: ' M km', label: 'de la Terre, au point L2', icon: '📍' },
      { value: -233, suffix: ' °C', label: 'côté froid', icon: '❄' },
    ],
    parts: [
      { id: 'mirror', label: 'Miroir primaire', anchor: [0, 2.4, 0.3], info: { type: 'ring', value: 18, max: 18, caption: '18 segments hexagonaux en béryllium doré' } },
      { id: 'sunshield', label: 'Pare-soleil', anchor: [1.25, 0.45, 0.45], info: { type: 'compare', items: [{ label: 'Face soleil', value: 1, display: '≈ +85 °C', tone: 'hot' }, { label: 'Face froide', value: 0.15, display: '≈ −233 °C', tone: 'cold' }], caption: '5 couches, grandes comme un court de tennis' } },
      { id: 'instruments', label: 'Instruments', anchor: [0, 0.5, -0.6], info: { type: 'steps', items: ['NIRCam', 'NIRSpec', 'MIRI', 'NIRISS / FGS'], caption: 'Caméras et spectrographes infrarouges' } },
      { id: 'infrared', label: 'Lumière infrarouge', anchor: [-1.3, 3.4, 1.0], info: { type: 'light', caption: 'La lumière des galaxies lointaines arrive étirée en infrarouge' } },
    ],
    chapters: [
      { id: 'folded', label: 'Plié', duration: 4, narration: 'Pour tenir dans la coiffe d’Ariane 5, Webb a été plié comme un origami.' },
      { id: 'sunshield', label: 'Pare-soleil', duration: 6, narration: 'Le pare-soleil se déploie : cinq couches qui le protègent de la chaleur du Soleil.' },
      { id: 'mirror', label: '18 segments', duration: 7, narration: 'Puis les dix-huit segments du miroir s’assemblent en un miroir de six mètres cinquante.' },
      { id: 'light', label: 'Infrarouge', duration: 7, narration: 'La lumière infrarouge est collectée par le miroir primaire, renvoyée par le miroir secondaire, puis analysée par les instruments.' },
    ],
    film: 'james-webb',
    filmNote: 'Contient un Time Freeze',
    sources: [
      { label: 'NASA — Webb Mirrors', url: 'https://science.nasa.gov/mission/webb/mirrors/' },
      { label: 'NASA — Webb Sunshield', url: 'https://science.nasa.gov/mission/webb/sunshield/' },
      { label: 'ESA — Webb', url: 'https://esawebb.org/' },
    ],
  },
  {
    id: 'mars', title: 'Mars', subtitle: 'Ingenuity & Perseverance', kind: 'history', year: 2021, years: [2012, 2021, 2024],
    color: '#ff7a4f', position: BODIES.mars.position, radius: BODIES.mars.radius, approach: [0.75, 0.35, -0.55], exhibit: 'ingenuity',
    facts: [
      { value: 72, label: 'vols (5 étaient prévus)', icon: '🚁' },
      { value: 2400, label: 'tours par minute', icon: '🌀' },
      { value: 1.8, decimals: 1, suffix: ' kg', label: 'seulement', icon: '⚖' },
    ],
    parts: [
      { id: 'rotors', label: 'Rotors contrarotatifs', anchor: [0.5, 0.95, 0], info: { type: 'compare', items: [{ label: 'Air sur Terre', value: 1, display: '100 %' }, { label: 'Air sur Mars', value: 0.012, display: '≈ 1 %', tone: 'accent' }], caption: 'Il faut des pales qui tournent très vite' } },
      { id: 'solar', label: 'Panneau solaire', anchor: [0, 1.42, 0], info: { type: 'steps', items: ['Recharge le jour', 'Chauffe la nuit (−90 °C)', 'Vols de 39 s à près de 3 min'], caption: 'Une journée d’Ingenuity' } },
      { id: 'perseverance', label: 'Perseverance', anchor: [2.6, 0.7, -1.2], info: { type: 'stat', value: 2021, caption: 'Le rover a transporté Ingenuity sous son ventre' } },
    ],
    chapters: [
      { id: 'takeoff', label: 'Décollage', duration: 5, narration: 'Dix-neuf avril deux mille vingt et un. Les pales tournent à deux mille quatre cents tours par minute.' },
      { id: 'flight', label: 'Vol', duration: 6, narration: 'Premier vol motorisé et contrôlé sur une autre planète.' },
      { id: 'landing', label: 'Atterrissage', duration: 5, narration: 'Prévu pour cinq vols, Ingenuity en a réalisé soixante-douze. À vous de piloter !' },
    ],
    film: 'ingenuity',
    sources: [
      { label: 'NASA — Ingenuity', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/' },
    ],
  },
  {
    id: 'comet', title: 'Comète 67P', subtitle: 'Rosetta & Philae', kind: 'history', year: 2014, years: [2014],
    color: '#a7f0ff', position: BODIES.comet.position, radius: BODIES.comet.radius, approach: [0.6, 0.4, 0.7], exhibit: 'comet',
    facts: [
      { value: 10, label: 'ans de voyage (2004 → 2014)', icon: '⏳' },
      { value: 4, suffix: ' km', label: 'environ : la taille de la comète', icon: '☄' },
      { value: 2, label: 'rebonds de Philae avant de s’arrêter', icon: '↯' },
    ],
    parts: [
      { id: 'rosetta', label: 'Rosetta', anchor: [1.9, 1.1, 0], info: { type: 'steps', items: ['2004 : lancement', '2014 : arrivée', '2016 : fin sur la comète'], caption: 'La sonde de l’ESA' } },
      { id: 'philae', label: 'Philae', anchor: [-0.85, 0.85, 0.62], info: { type: 'stat', value: 12, suffix: ' nov. 2014', caption: 'Premier atterrissage sur une comète' } },
    ],
    chapters: [
      { id: 'approach', label: 'Approche', duration: 6, narration: 'Après dix ans de voyage, Rosetta rejoint la comète soixante-sept P.' },
      { id: 'landing', label: 'Philae', duration: 7, narration: 'Douze novembre deux mille quatorze : l’atterrisseur Philae touche la comète, rebondit deux fois, puis s’arrête.' },
    ],
    sources: [{ label: 'ESA — Rosetta', url: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta' }],
  },
  {
    id: 'dart', title: 'DART', subtitle: 'Dévier un astéroïde', kind: 'history', year: 2022, years: [2022],
    color: '#7dffb2', position: BODIES.asteroids.position, radius: BODIES.asteroids.radius, approach: [0.5, 0.35, 0.8], exhibit: 'dart',
    facts: [
      { value: 32, suffix: ' min', label: 'd’orbite en moins pour Dimorphos', icon: '⏱' },
      { value: 22000, suffix: ' km/h', label: 'vitesse d’impact environ', icon: '💥' },
      { value: 2022, label: '26 septembre : impact', icon: '🎯' },
    ],
    parts: [
      { id: 'orbit', label: 'Orbite de Dimorphos', anchor: [0, 0.25, 2.1], info: { type: 'compare', items: [{ label: 'Avant', value: 1, display: '11 h 55' }, { label: 'Après', value: 0.955, display: '11 h 23', tone: 'accent' }], caption: 'Période orbitale autour de Didymos' } },
      { id: 'probe', label: 'Sonde DART', anchor: [2.3, 0.45, 0.2], info: { type: 'steps', items: ['Lancée en 2021', 'Guidage autonome', 'Impact volontaire'], caption: 'Un test de défense planétaire' } },
    ],
    chapters: [
      { id: 'approach', label: 'Approche', duration: 6, narration: 'DART fonce vers Dimorphos, une petite lune d’astéroïde. Aucun danger pour la Terre : c’est un test.' },
      { id: 'impact', label: 'Impact', duration: 5, narration: 'Impact ! Vingt-six septembre deux mille vingt-deux.' },
      { id: 'result', label: 'Résultat', duration: 6, narration: 'L’orbite de Dimorphos raccourcit de trente-deux minutes. On sait désormais dévier un astéroïde.' },
    ],
    film: 'dart',
    sources: [{ label: 'NASA — DART', url: 'https://science.nasa.gov/mission/dart/' }],
  },
  {
    id: 'pluto', title: 'Pluton', subtitle: 'New Horizons', kind: 'history', year: 2015, years: [2006, 2007, 2015, 2019],
    color: '#9e91ff', position: BODIES.pluto.position, radius: BODIES.pluto.radius, approach: [0.8, 0.3, -0.5], exhibit: 'newHorizons',
    facts: [
      { value: 58000, suffix: ' km/h', label: 'au départ, record', icon: '🚀' },
      { value: 9.5, decimals: 1, suffix: ' ans', label: 'de voyage', icon: '⏳' },
      { value: 12500, suffix: ' km', label: 'de Pluton au plus près', icon: '📍' },
    ],
    parts: [
      { id: 'probe', label: 'Sonde New Horizons', anchor: [4.03, 1.26, 0.5], info: { type: 'steps', items: ['Caméra LORRI', 'Antenne de 2,1 m', 'Générateur à radio-isotopes'], caption: 'De la taille d’un piano' } },
      { id: 'jupiter', label: 'Assistance de Jupiter', anchor: [-1.47, 0.34, 0.54], info: { type: 'stat', value: 2007, caption: 'Jupiter accélère la sonde et raccourcit le voyage' } },
      { id: 'heart', label: 'Le « cœur » de Pluton', anchor: [2.55, -0.45, 0.75], info: { type: 'stat', value: 1000, suffix: ' km', caption: 'Largeur approximative de Sputnik Planitia, plaine de glace' } },
    ],
    chapters: [
      { id: 'launch', label: '2006 · départ', duration: 5, narration: 'Dix-neuf janvier deux mille six : New Horizons quitte la Terre, plus vite que toute sonde avant elle.' },
      { id: 'jupiter', label: '2007 · Jupiter', duration: 5, narration: 'En deux mille sept, Jupiter lui donne un coup d’accélérateur.' },
      { id: 'cruise', label: 'Voyage', duration: 6, narration: 'Puis neuf années et demie de voyage, en partie en hibernation.' },
      { id: 'flyby', label: '2015 · Pluton', duration: 7, narration: 'Quatorze juillet deux mille quinze : survol de Pluton, et découverte d’un immense cœur de glace.' },
    ],
    film: 'new-horizons',
    sources: [{ label: 'NASA — New Horizons', url: 'https://science.nasa.gov/mission/new-horizons/' }],
  },
  {
    id: 'future-moon', title: 'Lune du futur', subtitle: 'Habitats 2030–2040', kind: 'projection', year: 2030, years: [2027, 2028, 2030, 2033, 2035, 2038],
    color: '#d9b45a', position: add(BODIES.moon.position, [0.4, -0.95, -0.7]), radius: 0.3, approach: [0.5, -0.2, 0.85], exhibit: 'futureMoon',
    facts: [
      { value: 2028, label: 'Alunissage Artemis visé (projection)', icon: '📅' },
      { value: 2035, label: 'station lunaire ILRS annoncée (projection)', icon: '🏗' },
      { value: 2038, label: 'habitats permanents (fiction)', icon: '🔮' },
    ],
    parts: [
      { id: 'habitat', label: 'Habitat protégé', anchor: [0, 0.9, 0], info: { type: 'steps', items: ['Coque gonflable', 'Régolithe par-dessus', 'Glace des cratères → eau'], caption: 'Scénario imaginé par le musée' } },
      { id: 'ice', label: 'Glace polaire', anchor: [1.6, 0.2, 0.4], info: { type: 'stat', value: 2018, caption: 'Glace d’eau confirmée dans les cratères polaires (fait)' } },
    ],
    chapters: [
      { id: 'projection', label: 'Projection', duration: 6, narration: 'Ceci est une projection. Des agences prévoient de retourner sur la Lune avant deux mille trente-cinq.' },
      { id: 'fiction', label: 'Fiction', duration: 7, narration: 'Et ceci est une fiction : des habitats protégés par le sol lunaire, imaginés pour les années deux mille quarante.' },
    ],
    film: 'moon-future',
    sources: [
      { label: 'NASA — Artemis', url: 'https://www.nasa.gov/artemis/' },
      { label: 'CNSA — ILRS', url: 'https://www.cnsa.gov.cn/english/' },
    ],
  },
  {
    id: 'future-mars', title: 'Mars 2046', subtitle: 'Colonie imaginée', kind: 'imagined', year: 2046, years: [2040, 2042, 2044, 2046],
    color: '#ff8f6b', position: add(BODIES.mars.position, [1.4, 1.3, -1.1]), radius: 0.3, approach: [0.7, 0.25, -0.65], exhibit: 'futureMars',
    facts: [
      { value: 9, prefix: '6 à ', suffix: ' mois', label: 'de voyage Terre → Mars aujourd’hui', icon: '🧭' },
      { value: 1, prefix: '≈ ', suffix: ' %', label: 'de la pression de l’air terrestre', icon: '🌫' },
      { value: 2046, label: 'colonie imaginée (fiction)', icon: '🔮' },
    ],
    parts: [
      { id: 'dome', label: 'Serre en dôme', anchor: [0, 1.1, 0], info: { type: 'steps', items: ['Eau extraite de la glace', 'Oxygène par électrolyse', 'Cultures sous LED'], caption: 'Fiction inspirée de recherches réelles' } },
      { id: 'radiation', label: 'Radiations', anchor: [-1.5, 0.8, 0.5], info: { type: 'compare', items: [{ label: 'Terre (protégée)', value: 0.1, display: 'faible' }, { label: 'Surface de Mars', value: 1, display: 'élevée', tone: 'hot' }], caption: 'Mars n’a ni champ magnétique global ni atmosphère épaisse' } },
    ],
    chapters: [
      { id: 'fiction', label: 'Fiction 2046', duration: 7, narration: 'Ceci est un futur imaginé : aucun calendrier crédible ne prévoit encore une colonie martienne.' },
      { id: 'challenges', label: 'Les défis', duration: 7, narration: 'Radiations, eau, énergie et oxygène : voilà les défis d’une présence humaine durable sur Mars.' },
    ],
    film: 'mars-future',
    sources: [{ label: 'NASA — Moon to Mars', url: 'https://www.nasa.gov/moontomarsarchitecture/' }],
  },
];

export const destinationById = (id: string | null) => DESTINATIONS.find(d => d.id === id) ?? null;

export const KIND_LABEL: Record<Kind, string> = {
  history: 'Histoire vérifiée',
  projection: 'Projection',
  imagined: 'Futur imaginé',
};

export const kindOfYear = (year: number): Kind => (year <= 2026 ? 'history' : year <= 2035 ? 'projection' : 'imagined');
