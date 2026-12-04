/**
 * What the wheel can recommend: the museum's own content, nothing invented.
 *
 * Every entry mirrors something that already exists in the site — the four
 * rooms of `#collections`, the three periods of the Time Explorer, the three
 * Future Lab scenarios and the two objects of the « objets » room — and
 * carries a `target` so a spin is actionable navigation rather than a prize.
 *
 * `features` is the vector the recommender scores against (see engine.js).
 * Values are 0–1 and deliberately sparse: a room scores on its own theme, a
 * period on its own era, and `history` / `future` separate the verified
 * archive from the prospective material, which the museum must never mix.
 */

const route = (page, hash = '') => ({ page, hash });

export const catalogue = [
  /* --- the four rooms --------------------------------------------------- */
  {
    id: 'room-ai',
    kind: 'salle',
    title: 'Intelligence artificielle',
    subtitle: 'Salle 01',
    blurb: 'Comment l’IA a transformé la connaissance, la communication et le travail.',
    accent: '#55d6ff',
    target: route('musee', 'ai'),
    features: { ia: 1, fondations: 0.6, acceleration: 0.3, history: 0.7, future: 0.3 },
  },
  {
    id: 'room-health',
    kind: 'salle',
    title: 'Santé & médecine',
    subtitle: 'Salle 02',
    blurb: 'Du génome séquencé aux thérapies géniques : soigner plus tôt, plus largement.',
    accent: '#80e6d3',
    target: route('musee', 'health'),
    features: { sante: 1, fondations: 0.6, acceleration: 0.4, history: 0.7, future: 0.3 },
  },
  {
    id: 'room-space',
    kind: 'salle',
    title: 'Exploration spatiale',
    subtitle: 'Salle 03',
    blurb: 'Des observatoires orbitaux aux habitats lunaires prospectifs.',
    accent: '#9e91ff',
    target: route('musee', 'space'),
    features: { espace: 1, fondations: 0.4, horizons: 0.5, history: 0.5, future: 0.5 },
  },
  {
    id: 'room-earth',
    kind: 'salle',
    title: 'Environnement & énergie',
    subtitle: 'Salle 04',
    blurb: 'Énergies renouvelables, agriculture régénérative, économie circulaire.',
    accent: '#8ee7aa',
    target: route('musee', 'earth'),
    features: { terre: 1, acceleration: 0.5, horizons: 0.4, history: 0.5, future: 0.5 },
  },

  /* --- the three periods of the Time Explorer ---------------------------- */
  {
    id: 'period-foundations',
    kind: 'époque',
    title: 'Les fondations du progrès',
    subtitle: '2006 — 2026',
    blurb: 'Huit repères vérifiés, du smartphone aux premières images du télescope Webb.',
    accent: '#55d6ff',
    target: route('landing', '#timeline:foundations'),
    features: { fondations: 1, history: 1, ia: 0.3, sante: 0.3, espace: 0.3, terre: 0.3 },
  },
  {
    id: 'period-acceleration',
    kind: 'époque',
    title: 'L’accélération de l’innovation',
    subtitle: '2026 — 2036',
    blurb: 'Six trajectoires prospectives : énergie flexible, prévention, matériaux réemployés.',
    accent: '#8b75db',
    target: route('landing', '#timeline:acceleration'),
    features: { acceleration: 1, future: 1, terre: 0.4, sante: 0.4 },
  },
  {
    id: 'period-horizons',
    kind: 'époque',
    title: 'Les horizons du futur',
    subtitle: '2036 — 2046',
    blurb: 'Villes régénératives, archive mondiale des récits, capsule pour les générations futures.',
    accent: '#8b75db',
    target: route('landing', '#timeline:horizons'),
    features: { horizons: 1, future: 1, espace: 0.4, terre: 0.4 },
  },

  /* --- the Future Lab scenarios ------------------------------------------ */
  {
    id: 'scenario-ideal',
    kind: 'scénario',
    title: 'Futur idéal',
    subtitle: 'Prospective',
    blurb: 'Les technologies réduisent les inégalités et régénèrent les écosystèmes.',
    accent: '#8ee7aa',
    target: route('landing', '#future:ideal'),
    features: { future: 1, horizons: 0.6, terre: 0.5 },
  },
  {
    id: 'scenario-realistic',
    kind: 'scénario',
    title: 'Futur réaliste',
    subtitle: 'Prospective',
    blurb: 'Le progrès arrive par étapes, avec des écarts persistants.',
    accent: '#55d6ff',
    target: route('landing', '#future:realistic'),
    features: { future: 1, acceleration: 0.6 },
  },
  {
    id: 'scenario-critical',
    kind: 'scénario',
    title: 'Futur critique',
    subtitle: 'Prospective',
    blurb: 'Automatisation mal encadrée, données concentrées, fracture numérique.',
    accent: '#ff9f7a',
    target: route('landing', '#future:critical'),
    features: { future: 1, ia: 0.6, horizons: 0.4 },
  },

  /* --- the « objets » room (défi Decathlon) ------------------------------ */
  {
    id: 'object-chaussettes',
    kind: 'objet',
    title: 'La chaussette de sport',
    subtitle: 'Objet du quotidien',
    blurb: 'L’objet le plus banal de la collection, traité comme une pièce de musée.',
    accent: '#8ee7aa',
    target: route('collection', 'chaussettes'),
    features: { objets: 1, terre: 0.4, fondations: 0.5, history: 1 },
  },
  {
    id: 'object-velo-gravel',
    kind: 'objet',
    title: 'Le vélo gravel',
    subtitle: 'Objet d’ingénierie',
    blurb: 'Géométrie, transmission, réparabilité : l’exploit technique au même rang que la chaussette.',
    accent: '#55d6ff',
    target: route('collection', 'velo-gravel'),
    features: { objets: 1, terre: 0.5, acceleration: 0.3, history: 1 },
  },
];

/** Resolve an entry's `target` into a URL that survives both base paths. */
export function href(item, base) {
  const { page, hash } = item.target;
  if (page === 'musee') return `${base}musee/?salle=${hash}`;
  if (page === 'collection') return `${base}collection/?objet=${hash}`;
  const [anchor, key] = hash.split(':');
  return `${base}${key ? `?focus=${key}` : ''}${anchor}`;
}

export const byId = Object.fromEntries(catalogue.map(item => [item.id, item]));
