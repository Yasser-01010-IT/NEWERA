/**
 * « La Roue des Mémoires » — the casino mechanic, drawn from the recommender.
 *
 * The segments of the wheel are the museum's own rooms, periods, scenarios and
 * objects (catalogue.js), and each segment's ARC IS ITS PROBABILITY under the
 * model in engine.js. Nothing is decorative: a wide slice means "the model is
 * confident you should see this next", and the list beside the wheel states
 * every probability as a number, because a wheel alone is colour-and-area only.
 *
 * Accessibility is the point of this défi (« Ergonomie et accessibilité »), so:
 *   - the whole feature is operable from the keyboard, wheel included;
 *   - every probability is text as well as geometry — never colour alone;
 *   - results are announced through a polite live region;
 *   - `prefers-reduced-motion` removes the spin entirely and resolves instantly;
 *   - there is no timer anywhere, and no content is ever locked behind chips.
 */
import { catalogue, href } from './catalogue.js';
import { onChange, recommend, draw, explain, payout, settleWager, spend, snapshot, reset } from './engine.js';
import { mountPass } from './pass.js';

const TAU = Math.PI * 2;
const SPIN_TURNS = 4;
const SPIN_MS = 3600;

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

const percent = value => `${(value * 100).toFixed(1).replace('.', ',')} %`;

/** Cartesian point on the wheel for an angle measured clockwise from 12 o'clock. */
function point(radius, angle) {
  return [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)];
}

function wedgePath(from, to, inner = 16, outer = 46) {
  const large = to - from > Math.PI ? 1 : 0;
  const [ax, ay] = point(outer, from);
  const [bx, by] = point(outer, to);
  const [cx, cy] = point(inner, to);
  const [dx, dy] = point(inner, from);
  return `M${ax.toFixed(2)} ${ay.toFixed(2)}A${outer} ${outer} 0 ${large} 1 ${bx.toFixed(2)} ${by.toFixed(2)}`
    + `L${cx.toFixed(2)} ${cy.toFixed(2)}A${inner} ${inner} 0 ${large} 0 ${dx.toFixed(2)} ${dy.toFixed(2)}Z`;
}

export function mountWheel(root, { base = '/' } = {}) {
  if (!root) return null;

  root.innerHTML = `
    <div class="roulette-head">
      <div>
        <p class="eyebrow"><span></span> 06 · La roue des mémoires</p>
        <h2>Que faut-il <em>sauver</em> ensuite ?</h2>
        <p class="roulette-intro">En 2046 les souvenirs s’effacent. La roue ne tire pas au hasard&nbsp;: la largeur de chaque part est la probabilité que le musée vous recommande cette salle, cette époque ou cet objet. Plus vous explorez, plus elle se resserre.</p>
      </div>
      <div class="chip-counter">
        <strong id="chip-count">0</strong>
        <span>jetons de mémoire</span>
      </div>
    </div>

    <div class="roulette-body">
      <div class="roulette-stage">
        <div class="roulette-pointer" aria-hidden="true"></div>
        <svg class="roulette-wheel" viewBox="0 0 100 100" role="img" aria-labelledby="roulette-wheel-title">
          <title id="roulette-wheel-title">Roue de recommandation. Les probabilités de chaque part sont listées en toutes lettres sous la roue.</title>
          <g class="roulette-rotor"></g>
          <circle cx="50" cy="50" r="13" class="roulette-hub"></circle>
        </svg>
        <button type="button" class="roulette-spin" id="roulette-spin">Faire tourner <span aria-hidden="true">↻</span></button>
        <p class="roulette-status" id="roulette-status" role="status" aria-live="polite"></p>
      </div>

      <div class="roulette-side">
        <div class="roulette-wager">
          <h3 id="wager-label">Miser (facultatif)</h3>
          <p class="roulette-note">Choisissez une part dans la liste, puis misez. La cote est exactement <code>1 / probabilité</code>&nbsp;: l’espérance de gain est nulle, c’est le principe. Aucune somme réelle n’est engagée et aucun contenu n’est verrouillé.</p>
          <div class="wager-row">
            <label for="wager-stake">Mise</label>
            <input type="number" id="wager-stake" min="1" value="2" step="1" inputmode="numeric">
            <output id="wager-odds" for="wager-stake">Sélectionnez une part</output>
          </div>
          <button type="button" class="text-button" id="wager-clear">Annuler la mise</button>
        </div>

        <h3 id="odds-label">Probabilités calculées</h3>
        <ol class="roulette-odds" id="roulette-odds" aria-labelledby="odds-label"></ol>

        <div class="roulette-pass" id="roulette-pass"></div>

        <details class="roulette-why">
          <summary>Comment ces probabilités sont calculées</summary>
          <p>Score = <strong>affinité</strong> (votre profil · les thèmes de la part) + <strong>exploration</strong> (terme UCB1&nbsp;: ce que vous avez le moins vu) − <strong>saturation</strong> (pénalité par consultation). Les scores passent dans une softmax, et la part de roue obtenue est la probabilité. Le profil s’ajuste à chaque salle ouverte, chaque œuvre lue et chaque explication écoutée.</p>
          <p id="roulette-profile" class="roulette-profile"></p>
          <button type="button" class="text-button" id="roulette-reset">Réinitialiser mon profil</button>
        </details>
      </div>
    </div>
  `;

  const rotor = root.querySelector('.roulette-rotor');
  const wheel = root.querySelector('.roulette-wheel');
  const spinButton = root.querySelector('#roulette-spin');
  const status = root.querySelector('#roulette-status');
  const oddsList = root.querySelector('#roulette-odds');
  const stakeInput = root.querySelector('#wager-stake');
  const oddsOutput = root.querySelector('#wager-odds');
  const chipCount = root.querySelector('#chip-count');
  const profileLine = root.querySelector('#roulette-profile');

  let ranked = [];
  let selectedId = null;
  let rotation = 0;
  let spinning = false;

  function render() {
    ranked = recommend(catalogue);

    /* --- the wheel ----------------------------------------------------- */
    let cursor = 0;
    rotor.innerHTML = ranked.map(entry => {
      const from = cursor * TAU;
      cursor += entry.probability;
      const to = cursor * TAU;
      const mid = (from + to) / 2;
      const [lx, ly] = point(32, mid);
      // only label slices wide enough to hold text; the list below has them all
      const label = entry.probability > 0.055
        ? `<text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" class="roulette-label" transform="rotate(${((mid / TAU) * 360).toFixed(1)} ${lx.toFixed(2)} ${ly.toFixed(2)})">${(entry.probability * 100).toFixed(0)}%</text>`
        : '';
      return `<path d="${wedgePath(from, to)}" fill="${entry.item.accent}" class="roulette-wedge${entry.item.id === selectedId ? ' selected' : ''}" data-id="${entry.item.id}"></path>${label}`;
    }).join('');

    /* --- the list: same data, as text ---------------------------------- */
    oddsList.innerHTML = ranked.map((entry, index) => {
      const reasons = explain(entry).map(reason => `<li><span aria-hidden="true">${reason.sign}</span> ${reason.text}</li>`).join('');
      return `
        <li class="odds-row${entry.item.id === selectedId ? ' selected' : ''}">
          <button type="button" class="odds-pick" data-id="${entry.item.id}" aria-pressed="${entry.item.id === selectedId}">
            <span class="odds-rank">${String(index + 1).padStart(2, '0')}</span>
            <span class="odds-copy">
              <strong>${entry.item.title}</strong>
              <small>${entry.item.kind} · ${entry.item.subtitle}</small>
            </span>
            <span class="odds-value" style="--accent:${entry.item.accent}">${percent(entry.probability)}</span>
          </button>
          <ul class="odds-reasons">${reasons}</ul>
          <a class="odds-link" href="${href(entry.item, base)}">Y aller directement <span aria-hidden="true">→</span></a>
        </li>`;
    }).join('');

    updateWager();
  }

  function updateWager() {
    const entry = ranked.find(candidate => candidate.item.id === selectedId);
    const stake = Math.max(1, Number(stakeInput.value) || 1);
    if (!entry) {
      oddsOutput.textContent = 'Sélectionnez une part dans la liste pour miser.';
      return;
    }
    oddsOutput.textContent = `${entry.item.title} · ${percent(entry.probability)} · gain ${payout(stake, entry.probability)} jetons`;
  }

  function announce(message) {
    status.textContent = message;
  }

  async function spin() {
    if (spinning) return;
    const chosen = ranked.find(entry => entry.item.id === selectedId);
    const stake = Math.max(1, Number(stakeInput.value) || 1);
    const state = snapshot();

    // a wager is optional; without enough chips the wheel still spins, free
    let wagered = 0;
    if (chosen) {
      if (state.chips >= stake && spend(stake)) wagered = stake;
      else announce('Pas assez de jetons pour cette mise — la roue tourne sans mise.');
    }

    spinning = true;
    spinButton.disabled = true;
    const result = draw(ranked);

    // land the winning slice under the pointer at 12 o'clock
    let cursor = 0;
    for (const entry of ranked) {
      if (entry === result) break;
      cursor += entry.probability;
    }
    const middle = cursor + result.probability / 2;
    const target = SPIN_TURNS * 360 + (360 - middle * 360);

    if (reducedMotion?.matches) {
      rotation = target % 360;
      wheel.style.transition = 'none';
      wheel.style.transform = `rotate(${rotation}deg)`;
    } else {
      rotation += target;
      wheel.style.transition = `transform ${SPIN_MS}ms cubic-bezier(.16,.84,.26,1)`;
      wheel.style.transform = `rotate(${rotation}deg)`;
      await new Promise(resolve => window.setTimeout(resolve, SPIN_MS));
    }

    const won = Boolean(chosen) && chosen.item.id === result.item.id;
    let gain = 0;
    if (wagered) gain = settleWager({ won, stake: wagered, probability: chosen.probability });

    const link = href(result.item, base);
    announce(
      `La roue s’arrête sur « ${result.item.title} » (${result.item.kind}, probabilité ${percent(result.probability)}).`
      + (wagered ? (won ? ` Mise gagnée : +${gain} jetons.` : ` Mise perdue : −${wagered} jetons.`) : '')
    );
    status.insertAdjacentHTML('beforeend', ` <a class="odds-link" href="${link}">Ouvrir « ${result.item.title} » <span aria-hidden="true">→</span></a>`);

    spinning = false;
    spinButton.disabled = false;
    render();
  }

  /* --- wiring ----------------------------------------------------------- */
  spinButton.addEventListener('click', spin);

  oddsList.addEventListener('click', event => {
    const pick = event.target.closest('.odds-pick');
    if (!pick) return;
    selectedId = selectedId === pick.dataset.id ? null : pick.dataset.id;
    render();
  });

  // the SVG is a convenience for pointer users; the list is the real control
  rotor.addEventListener('click', event => {
    const wedge = event.target.closest('.roulette-wedge');
    if (!wedge) return;
    selectedId = selectedId === wedge.dataset.id ? null : wedge.dataset.id;
    render();
  });

  stakeInput.addEventListener('input', updateWager);
  root.querySelector('#wager-clear').addEventListener('click', () => { selectedId = null; render(); });
  root.querySelector('#roulette-reset').addEventListener('click', () => {
    reset();
    announce('Profil réinitialisé. Les probabilités repartent d’une distribution neutre.');
  });

  onChange(state => {
    chipCount.textContent = String(state.chips);
    stakeInput.max = String(Math.max(1, state.chips));
    const top = Object.entries(state.profile)
      .filter(([, weight]) => weight > 0.02)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    profileLine.textContent = top.length
      ? `Profil actuel : ${top.map(([key, weight]) => `${key} ${weight.toFixed(2)}`).join(' · ')} — ${state.interactions} interactions observées.`
      : 'Profil actuel : neutre. Ouvrez une salle ou lisez une œuvre pour l’alimenter.';
    render();
  });

  mountPass(root.querySelector('#roulette-pass'));
  announce('Prêt. Faites tourner la roue, ou choisissez directement une part dans la liste.');
  return { render };
}
