/**
 * The adaptation engine — Niveau 4 of the Decathlon brief, « Personnalisation
 * & IA Contextuelle ».
 *
 * WHAT IT IS, PRECISELY. No LLM, no API key, no network call: this site is
 * static (see the museum-build-deploy skill), so a hosted model would mean
 * shipping a public key. The brief allows « API LLM **ou moteur intelligent** »,
 * and this is the engine:
 *
 *   1. SECTION WEIGHTING — every section declares an audience profile; the
 *      reader's declared level re-ranks and re-densifies the page, so a
 *      beginner and an expert get a different page from the same data.
 *   2. LEXICAL VULGARISATION — jargon found in the real Decathlon copy is
 *      annotated in place from a glossary, for the beginner level only. The
 *      original wording is never replaced, only explained.
 *   3. BENEFIT REFRAMING — the same `productBenefits` entry is introduced as a
 *      consequence for a beginner ("ce que ça change pour vous") and as a
 *      specification for an expert.
 *   4. REVIEW RANKING — reviews are scored on topic match to the reader's
 *      level, recency, rating distance from the mean, and length, then sorted.
 *      This is « le tri intelligent des avis » asked for by Niveau 4.
 *
 * All four are deterministic and inspectable, which is the point: the page can
 * show the reader exactly why it looks the way it does.
 */
import { glossary } from './curation.js';

export const LEVELS = {
  debutant: {
    id: 'debutant',
    label: 'Débutant',
    hint: 'Le musée explique le vocabulaire et met en avant ce que l’objet change concrètement.',
    topics: ['débutant', 'confort', 'taille', 'maintien'],
    vulgarise: true,
    density: 'airy',
  },
  pratiquant: {
    id: 'pratiquant',
    label: 'Pratiquant',
    hint: 'Équilibre entre bénéfices concrets et caractéristiques techniques.',
    topics: ['confort', 'durabilité', 'maintien', 'réparabilité'],
    vulgarise: false,
    density: 'normal',
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    hint: 'Les caractéristiques, les composants et la réparabilité passent en premier.',
    topics: ['expert', 'composants', 'durabilité', 'réparabilité', 'poids'],
    vulgarise: false,
    density: 'dense',
  },
};

/** How much each section matters to each level. 0 hides it entirely. */
const SECTION_AFFINITY = {
  // section id      débutant  pratiquant  expert
  situation:        [1.00,     0.80,       0.45],
  benefits:         [0.95,     0.95,       0.85],
  essentials:       [0.90,     0.85,       0.70],
  sizes:            [0.85,     0.75,       0.60],
  specs:            [0.30,     0.70,       1.00],
  functionalities:  [0.40,     0.75,       0.95],
  secondLife:       [0.70,     0.85,       0.90],
  care:             [0.55,     0.70,       0.80],
  climate:          [0.65,     0.75,       0.85],
  reviews:          [0.80,     0.80,       0.80],
  accessories:      [0.75,     0.70,       0.55],
  source:           [0.35,     0.45,       0.75],
};

const LEVEL_INDEX = { debutant: 0, pratiquant: 1, expert: 2 };

export function sectionWeight(sectionId, levelId) {
  return SECTION_AFFINITY[sectionId]?.[LEVEL_INDEX[levelId] ?? 1] ?? 0.5;
}

/**
 * Annotate the glossary terms found in `value`.
 *
 * Returns HTML, so the caller must pass text it has already escaped. Longest
 * terms first, and each term is annotated once, so "freins à disque
 * hydrauliques" is not shredded by the shorter entries inside it.
 */
export function vulgarise(value, enabled) {
  if (!enabled || !value) return value;
  const terms = Object.keys(glossary).sort((a, b) => b.length - a.length);
  let output = value;
  const used = new Set();
  for (const term of terms) {
    if (used.has(term)) continue;
    const pattern = new RegExp(`(?<![\\w-])(${term.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')})(?![\\w-])`, 'i');
    if (!pattern.test(output)) continue;
    output = output.replace(pattern, (match) =>
      `<abbr class="gloss" title="${glossary[term].replace(/"/g, '&quot;')}">${match}</abbr>`);
    used.add(term);
  }
  return output;
}

/** The same benefit, introduced differently depending on who is reading. */
export function frameBenefit(benefit, levelId) {
  if (levelId === 'debutant') return { lead: 'Ce que ça change', label: benefit.label, value: benefit.value };
  if (levelId === 'expert') return { lead: 'Caractéristique', label: benefit.label, value: benefit.value };
  return { lead: 'Bénéfice', label: benefit.label, value: benefit.value };
}

/**
 * Score and sort reviews for one reader.
 *
 *   topic      how many of the review's topics the level cares about
 *   recency    newer experience is weighted up, with a long tail
 *   signal     reviews that disagree with the average carry more information
 *   substance  a longer review says more, with diminishing returns
 */
export function rankReviews(reviews, levelId, averageRating) {
  const level = LEVELS[levelId] ?? LEVELS.pratiquant;
  return reviews
    .map(review => {
      const topic = review.topics.filter(topic => level.topics.includes(topic)).length / level.topics.length;
      const recency = 1 / (1 + review.years);
      const signal = Math.min(Math.abs(review.rating - averageRating) / 2, 1);
      const substance = Math.min(review.text.length / 180, 1);
      const score = 0.45 * topic + 0.2 * recency + 0.2 * signal + 0.15 * substance;
      return {
        ...review,
        score,
        why: topic > 0
          ? `pertinent pour un profil « ${level.label.toLowerCase()} »`
          : (signal > 0.4 ? 'avis qui s’écarte de la moyenne' : 'retour d’usage récent'),
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Pick the sections that apply to a product, order them for the reader, and
 * drop the ones with no data behind them. This is the Niveau 1 requirement —
 * the page structure itself is produced from the data, not chosen by an `if`.
 */
export function planSections(product, levelId, registry) {
  return registry
    .filter(section => section.available(product))
    .map(section => {
      const base = sectionWeight(section.id, levelId);
      // `kind` is the product's own declared nature: everyday vs technical
      const kindBoost = section.kindBoost?.[product.kind] ?? 0;
      return { ...section, weight: base + kindBoost };
    })
    .filter(section => section.weight > 0.25)
    .sort((a, b) => b.weight - a.weight);
}
