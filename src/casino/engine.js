/**
 * « Le Croupier des Mémoires » — the recommendation engine behind the wheel.
 *
 * WHAT IT IS, PRECISELY. This is not an LLM and there is no API call. It is a
 * client-side contextual recommender with three terms, and the wheel is its
 * output distribution drawn to scale:
 *
 *   score(i) = affinity(i) + exploration(i) − saturation(i)
 *   p(i)     = softmax(score(i) / TEMPERATURE)
 *   arc(i)   = p(i) × 2π            ← the segment you see on the wheel
 *
 *   affinity    profile · features(i)     — a dot product between the visitor
 *                                           profile learnt online and the item
 *   exploration √(2 ln N / (n_i + 1))     — the UCB1 term: things the visitor
 *                                           has seen least get a bonus that
 *                                           decays as they are seen
 *   saturation  SATURATION × seen(i)      — a flat penalty per prior view, so
 *                                           the wheel keeps moving forward
 *
 * Because the arc IS the probability, the visitor can read the model directly:
 * a wide segment is a confident recommendation. That is also what makes the
 * betting side honest — the payout is exactly 1/p, so every bet has an
 * expected value of zero and nothing here pretends to be a winnable game.
 *
 * The profile is updated online from real interactions (opening a room,
 * listening to a guide, reading an exhibit), so the wheel narrows as the visit
 * goes on. State lives in localStorage; there is no backend and no account.
 *
 * No real money is involved anywhere, and no content is ever locked behind
 * chips — see `docs/defis/casino.md`.
 */

const STORAGE_KEY = 'newera.memoire.v1';
const TEMPERATURE = 0.55;     // softmax temperature: lower = more decisive
const EXPLORATION = 0.9;      // weight of the UCB1 novelty term
const SATURATION = 0.45;      // penalty per previous view of the same item
const LEARNING_RATE = 0.22;   // how fast the profile moves per interaction
const PROFILE_DECAY = 0.985;  // keeps the profile from saturating over a visit

/** Chips awarded per kind of engagement. Earned by exploring, never bought. */
export const CHIP_REWARDS = {
  room: 2,        // opening a room for the first time
  exhibit: 1,     // reading an exhibit label
  listen: 1,      // listening to the guide explain one
  tour: 5,        // finishing a full guided tour
  collection: 2,  // reading an object in the « objets » room
  demolition: 1,  // per 10 bricks in « Entropie 2046 »
};

export const STARTING_CHIPS = 12;

/* The themes and eras a visitor profile is expressed in. Both come from the
   museum's own taxonomy — the four rooms and the three timeline periods. */
export const THEMES = ['ia', 'sante', 'espace', 'terre', 'objets'];
export const ERAS = ['fondations', 'acceleration', 'horizons'];

const zeroVector = () => ({
  ...Object.fromEntries(THEMES.map(theme => [theme, 0])),
  ...Object.fromEntries(ERAS.map(era => [era, 0])),
  history: 0,
  future: 0,
});

function emptyState() {
  return {
    chips: STARTING_CHIPS,
    profile: zeroVector(),
    seen: {},         // itemId -> number of views
    interactions: 0,  // N in the UCB term
    wagers: 0,
    wagersWon: 0,
    log: [],          // the last few events, for the "pourquoi ?" panel
  };
}

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    // merge rather than trust: an older or hand-edited payload must not throw
    return { ...emptyState(), ...parsed, profile: { ...zeroVector(), ...parsed.profile } };
  } catch {
    return emptyState();
  }
}

function writeState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private browsing, quota, or storage disabled — the visit still works,
       it simply does not persist between pages. */
  }
}

let state = typeof localStorage === 'undefined' ? emptyState() : readState();
const listeners = new Set();

function publish() {
  writeState(state);
  for (const listener of listeners) listener(snapshot());
}

/** Subscribe to chip/profile changes. Returns an unsubscribe function. */
export function onChange(listener) {
  listeners.add(listener);
  listener(snapshot());
  return () => listeners.delete(listener);
}

export function snapshot() {
  return {
    chips: state.chips,
    profile: { ...state.profile },
    seen: { ...state.seen },
    interactions: state.interactions,
    wagers: state.wagers,
    wagersWon: state.wagersWon,
    log: [...state.log],
  };
}

export function reset() {
  state = emptyState();
  publish();
}

/* ---------------------------------------------------------------------------
   Learning
--------------------------------------------------------------------------- */

/**
 * Record that the visitor engaged with an item, move the profile towards its
 * features, and award chips.
 *
 * @param {object} item   an entry from the catalogue (see catalogue.js)
 * @param {string} reward a key of CHIP_REWARDS, or null for no award
 */
export function observe(item, reward = 'exhibit') {
  if (!item) return 0;
  state.seen[item.id] = (state.seen[item.id] ?? 0) + 1;
  state.interactions += 1;

  for (const key of Object.keys(state.profile)) {
    const target = item.features?.[key] ?? 0;
    state.profile[key] = state.profile[key] * PROFILE_DECAY + LEARNING_RATE * target;
  }

  let awarded = 0;
  // chips are only awarded the first time, so re-reading is never farmable
  if (reward && CHIP_REWARDS[reward] && state.seen[item.id] === 1) {
    awarded = CHIP_REWARDS[reward];
    state.chips += awarded;
  }

  state.log.unshift({ id: item.id, title: item.title, reward: awarded, at: Date.now() });
  state.log = state.log.slice(0, 12);
  publish();
  return awarded;
}

/** Award chips for an activity that is not tied to one catalogue item. */
export function award(amount, label) {
  const value = Math.max(0, Math.round(amount));
  if (!value) return 0;
  state.chips += value;
  state.log.unshift({ id: null, title: label, reward: value, at: Date.now() });
  state.log = state.log.slice(0, 12);
  publish();
  return value;
}

export function spend(amount) {
  if (state.chips < amount) return false;
  state.chips -= amount;
  publish();
  return true;
}

/* ---------------------------------------------------------------------------
   Scoring
--------------------------------------------------------------------------- */

function affinity(item) {
  let total = 0;
  for (const [key, weight] of Object.entries(state.profile)) {
    total += weight * (item.features?.[key] ?? 0);
  }
  return total;
}

function exploration(item) {
  const seen = state.seen[item.id] ?? 0;
  const total = Math.max(state.interactions, 1);
  return EXPLORATION * Math.sqrt((2 * Math.log(total + 1)) / (seen + 1));
}

/**
 * Score every candidate and turn the scores into a probability distribution.
 * Returns the items sorted by probability, each carrying the three terms that
 * produced it so the UI can explain itself.
 */
export function recommend(catalogue) {
  const scored = catalogue.map(item => {
    const affinityTerm = affinity(item);
    const explorationTerm = exploration(item);
    const saturationTerm = SATURATION * (state.seen[item.id] ?? 0);
    return {
      item,
      affinity: affinityTerm,
      exploration: explorationTerm,
      saturation: saturationTerm,
      score: affinityTerm + explorationTerm - saturationTerm,
    };
  });

  // softmax, shifted by the max for numerical stability
  const highest = Math.max(...scored.map(entry => entry.score));
  const exponentials = scored.map(entry => Math.exp((entry.score - highest) / TEMPERATURE));
  const sum = exponentials.reduce((total, value) => total + value, 0);

  return scored
    .map((entry, index) => ({ ...entry, probability: exponentials[index] / sum }))
    .sort((a, b) => b.probability - a.probability);
}

/** Draw one item from the distribution `recommend` returned. */
export function draw(ranked, random = Math.random) {
  let threshold = random();
  for (const entry of ranked) {
    threshold -= entry.probability;
    if (threshold <= 0) return entry;
  }
  return ranked[ranked.length - 1];
}

/**
 * Fair odds: staking `amount` on an outcome of probability `p` pays
 * `amount / p`, so the expected value of every bet is exactly the stake.
 * The house has no edge, because there is no house and no money.
 */
export function payout(amount, probability) {
  return Math.max(1, Math.round(amount / Math.max(probability, 0.01)));
}

export function settleWager({ won, stake, probability }) {
  state.wagers += 1;
  if (won) {
    state.wagersWon += 1;
    state.chips += payout(stake, probability);
  }
  publish();
  return won ? payout(stake, probability) : 0;
}

/**
 * Human-readable reasons behind one recommendation, strongest first. Used by
 * the "pourquoi cette suggestion ?" panel — the brief asks for an AI that is
 * useful rather than decorative, and an unexplained score is decorative.
 */
export function explain(entry) {
  const reasons = [];
  const seen = state.seen[entry.item.id] ?? 0;

  const strongest = Object.entries(state.profile)
    .map(([key, weight]) => ({ key, contribution: weight * (entry.item.features?.[key] ?? 0) }))
    .filter(part => part.contribution > 0.01)
    .sort((a, b) => b.contribution - a.contribution)[0];

  if (strongest) reasons.push({ sign: '+', text: `correspond à votre intérêt pour « ${LABELS[strongest.key] ?? strongest.key} »` });
  if (seen === 0) reasons.push({ sign: '+', text: 'vous ne l’avez pas encore vu' });
  if (entry.exploration > 0.8) reasons.push({ sign: '+', text: 'peu exploré pour l’instant' });
  if (seen > 0) reasons.push({ sign: '−', text: `déjà consulté ${seen} fois` });
  if (!reasons.length) reasons.push({ sign: '=', text: 'aucun signal fort : la part est neutre' });
  return reasons.slice(0, 3);
}

export const LABELS = {
  ia: 'intelligence artificielle',
  sante: 'santé & médecine',
  espace: 'exploration spatiale',
  terre: 'environnement & énergie',
  objets: 'objets du quotidien',
  fondations: 'les fondations (2006—2026)',
  acceleration: 'l’accélération (2026—2036)',
  horizons: 'les horizons (2036—2046)',
  history: 'les faits vérifiés',
  future: 'les scénarios prospectifs',
};
