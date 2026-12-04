/**
 * L'IA de l'Historien — un adversaire de bluff qui apprend du visiteur.
 *
 * Trois briques, toutes exécutées dans le navigateur (sans clé API) :
 *
 * 1. Modèle de l'apprenant (bayésien)
 *    Pour chaque domaine, la maîtrise du visiteur est une loi Bêta(a, b).
 *    Bonne réponse → a += poids, mauvaise réponse → b += poids.
 *
 * 2. Choix de la carte (Thompson sampling + répétition espacée)
 *    On tire une maîtrise plausible dans chaque Bêta et on cible le domaine
 *    le plus faible : l'IA concentre la partie là où le visiteur a le plus à
 *    apprendre, tout en continuant d'explorer. Une carte ratée revient
 *    quelques manches plus tard.
 *
 * 3. Stratégie de bluff (théorie des jeux)
 *    L'IA mesure la « crédulité » du visiteur (part de « Je te crois »).
 *    Plus il croit tout, plus elle bluffe ; plus il crie au bluff, plus elle
 *    dit la vérité. La seule stratégie gagnante est donc de connaître
 *    réellement l'histoire, pas de deviner. La finesse du bluff (grossier ou
 *    subtil) suit la maîtrise estimée du domaine.
 */

import { CARDS, DOMAINS } from './cards.js';

const STORAGE_KEY = 'newera.historian.v1';
const DOMAIN_IDS = Object.keys(DOMAINS);
const RECENT_WINDOW = 4;
const RETRY_AFTER = 3;

// ── Outils statistiques ────────────────────────────────────────────────

/** Tirage Gamma(k, 1) — méthode de Marsaglia & Tsang. */
function sampleGamma(k) {
  if (k < 1) return sampleGamma(k + 1) * Math.random() ** (1 / k);
  const d = k - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x;
    let v;
    do {
      // Box-Muller pour une normale centrée réduite
      x = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
      v = 1 + c * x;
    } while (v <= 0);
    v = v ** 3;
    const u = Math.random();
    if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}

function sampleBeta(a, b) {
  const x = sampleGamma(a);
  return x / (x + sampleGamma(b));
}

const betaMean = ({ a, b }) => a / (a + b);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const pick = list => list[Math.floor(Math.random() * list.length)];
const percent = value => `${Math.round(value * 100)} %`;

// ── Profil persistant ──────────────────────────────────────────────────

function freshProfile() {
  return {
    round: 0,
    mastery: Object.fromEntries(DOMAIN_IDS.map(id => [id, { a: 1, b: 1 }])),
    credulity: { a: 1, b: 1 },
    cards: {},
    correct: 0,
    answered: 0,
    streak: 0,
  };
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshProfile();
    const saved = JSON.parse(raw);
    const base = freshProfile();
    return { ...base, ...saved, mastery: { ...base.mastery, ...saved.mastery } };
  } catch {
    return freshProfile();
  }
}

export class HistorianAI {
  constructor() {
    this.profile = loadProfile();
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile)); } catch { /* ignore */ }
  }

  reset() {
    this.profile = freshProfile();
    this.save();
  }

  /** Maîtrise moyenne estimée par domaine (0 → 1), et nombre d'observations. */
  masteryReport() {
    return DOMAIN_IDS.map(id => {
      const beta = this.profile.mastery[id];
      return { id, ...DOMAINS[id], mean: betaMean(beta), evidence: beta.a + beta.b - 2 };
    });
  }

  /** Probabilité (0 → 1) que le visiteur réponde « Je te crois ». */
  credulity() {
    return betaMean(this.profile.credulity);
  }

  /** Probabilité de bluff que l'IA appliquera à la prochaine carte. */
  bluffRate() {
    return clamp(0.2 + 0.6 * this.credulity(), 0.25, 0.75);
  }

  // ── Préparation d'une manche ─────────────────────────────────────────

  chooseDomain(preferredDomain) {
    if (preferredDomain && DOMAINS[preferredDomain] && Math.random() < 0.7) {
      return { domain: preferredDomain, why: `vous êtes dans la salle ${DOMAINS[preferredDomain].room}` };
    }
    const draws = DOMAIN_IDS.map(id => {
      const { a, b } = this.profile.mastery[id];
      return { id, draw: sampleBeta(a, b) };
    });
    draws.sort((x, y) => x.draw - y.draw);
    const target = draws[0].id;
    const mean = betaMean(this.profile.mastery[target]);
    const evidence = this.profile.mastery[target].a + this.profile.mastery[target].b - 2;
    const why = evidence === 0
      ? `je n’ai encore aucune donnée sur vous en ${DOMAINS[target].short}`
      : `votre maîtrise estimée en ${DOMAINS[target].short} est de ${percent(mean)}, c’est là que vous avez le plus à apprendre`;
    return { domain: target, why };
  }

  chooseCard(domain) {
    const { round, cards } = this.profile;
    const scored = CARDS.filter(card => card.domain === domain).map(card => {
      const stats = cards[card.id];
      let score = Math.random();
      if (!stats) score += 2;
      else {
        if (round - stats.lastRound < RECENT_WINDOW) score -= 10;
        if (stats.missed > 0 && round - stats.lastRound >= RETRY_AFTER) score += 3;
      }
      return { card, score, retry: Boolean(stats?.missed) };
    });
    scored.sort((x, y) => y.score - x.score);
    return scored[0];
  }

  /** Prépare la prochaine manche : carte, vérité ou bluff, et justification. */
  nextRound(preferredDomain) {
    const { domain, why } = this.chooseDomain(preferredDomain);
    const { card, retry } = this.chooseCard(domain);
    const mastery = betaMean(this.profile.mastery[domain]);
    const bluffRate = this.bluffRate();
    const isBluff = Math.random() < bluffRate;

    // Bluff subtil si le visiteur maîtrise déjà le domaine
    const level = mastery > 0.6 || (mastery > 0.45 && Math.random() < 0.5) ? 2 : 1;
    const bluff = card.bluffs.find(item => item.level === level) ?? card.bluffs[0];

    return {
      card,
      domain,
      isBluff,
      level: isBluff ? bluff.level : 0,
      claim: isBluff ? bluff.claim : card.truth,
      bluffRate,
      reasoning: [
        `Domaine choisi : ${DOMAINS[domain].label}, car ${why}.`,
        retry ? 'Cette carte vous avait piégé : je vous la ressers pour ancrer le souvenir.' : null,
        `Votre taux de « Je te crois » : ${percent(this.credulity())}. Je règle donc mon taux de bluff à ${percent(bluffRate)}.`,
        `Niveau de bluff prévu : ${level === 2 ? 'subtil (vous connaissez le sujet)' : 'grossier (le sujet est encore nouveau pour vous)'}.`,
      ].filter(Boolean),
    };
  }

  // ── Résolution ───────────────────────────────────────────────────────

  /** Met à jour le modèle après la réponse du visiteur. */
  resolve(round, userBelieves) {
    const profile = this.profile;
    const correct = userBelieves === !round.isBluff;
    // Démasquer un bluff subtil prouve davantage de connaissances
    const weight = round.level === 2 ? 1.5 : 1;
    const beta = profile.mastery[round.domain];
    if (correct) beta.a += weight; else beta.b += weight;

    if (userBelieves) profile.credulity.a += 1; else profile.credulity.b += 1;

    profile.round += 1;
    profile.answered += 1;
    profile.correct += correct ? 1 : 0;
    profile.streak = correct ? profile.streak + 1 : 0;
    const stats = profile.cards[round.card.id] ?? { seen: 0, missed: 0, lastRound: 0 };
    stats.seen += 1;
    stats.missed = correct ? Math.max(0, stats.missed - 1) : stats.missed + 1;
    stats.lastRound = profile.round;
    profile.cards[round.card.id] = stats;
    this.save();

    return { correct, streak: profile.streak, line: this.reaction(round, correct) };
  }

  // ── Personnalité (génération de répliques à base de règles) ──────────

  opening(round) {
    const tableTalk = [
      'Je retourne une carte. Croyez-vous ce que je vais dire ?',
      'Écoutez bien, et regardez-moi dans les yeux.',
      'Faites vos jeux. Rien ne va plus… sauf l’histoire.',
      'Nouvelle carte. Mon visage ne trahira rien.',
    ];
    const pressure = this.credulity() > 0.65
      ? ' Vous me croyez souvent… peut-être trop.'
      : this.credulity() < 0.35 && this.profile.answered > 2
        ? ' Vous criez souvent au bluff. Et si cette fois je disais vrai ?'
        : '';
    return `${pick(tableTalk)}${pressure} ${round.claim}`;
  }

  reaction(round, correct) {
    const { streak } = this.profile;
    if (correct && round.isBluff && round.level === 2) return 'Démasqué sur un bluff subtil ! Je dois revoir ma stratégie.';
    if (correct && round.isBluff) return pick(['Bien vu, je bluffais.', 'Vous lisez en moi comme dans une archive.', 'Hmm… vous ne vous laissez pas faire.']);
    if (correct && streak >= 3) return `Série de ${streak} ! Je vais devoir être plus rusé.`;
    if (correct) return pick(['Exact, je disais la vérité.', 'Juste. La vérité était sur la table.', 'Vous connaissez vos classiques.']);
    if (round.isBluff) return pick(['Je bluffais ! Retenez bien la vraie version.', 'Piégé. Mon visage de croupier ne trahit rien.', 'Raté : c’était un bluff.']);
    return pick(['Et pourtant, c’était vrai !', 'Méfiance excessive : je disais la vérité.', 'La vérité semble parfois incroyable.']);
  }

  /** Bilan personnalisé : forces, faiblesses, profil de joueur, salle conseillée. */
  debrief() {
    const report = this.masteryReport();
    const played = report.filter(item => item.evidence > 0);
    if (!played.length) return null;
    const sorted = [...played].sort((x, y) => y.mean - x.mean);
    const best = sorted[0];
    const weakest = sorted[sorted.length - 1];
    const accuracy = this.profile.correct / Math.max(1, this.profile.answered);
    const credulity = this.credulity();
    const style = credulity > 0.62
      ? 'Vous êtes un joueur confiant : vous me croyez facilement, alors je bluffe davantage contre vous.'
      : credulity < 0.38
        ? 'Vous êtes un joueur méfiant : vous voyez des bluffs partout, alors je vous dis plus souvent la vérité.'
        : 'Votre jeu est équilibré : impossible de vous exploiter, il faut vraiment connaître l’histoire.';
    const untouched = report.filter(item => item.evidence === 0);
    const target = untouched[0] ?? weakest;
    return {
      accuracy,
      best,
      weakest,
      target,
      style,
      text: `Bilan : ${percent(accuracy)} de bonnes réponses. Votre point fort : ${best.short}. ${
        weakest.id !== best.id ? `Votre point faible : ${weakest.short}. ` : ''
      }${style} Je vous conseille la salle ${target.room}, ${target.label}.`,
    };
  }
}
