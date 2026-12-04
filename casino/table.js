/**
 * Table du Bluff de l'Historien — interface de jeu intégrée au musée 3D.
 *
 * Le guide de la salle retourne une carte Innovation et fait une affirmation.
 * Le visiteur mise des jetons Chronos : « Je te crois » ou « Tu bluffes ! ».
 * L'IA (historian-ai.js) choisit les cartes, décide quand bluffer et
 * recommande la salle à visiter ensuite.
 */

import { DOMAINS } from './cards.js';
import { HistorianAI } from './historian-ai.js';
import { addChips, getBalance, bindBalance } from './wallet.js';
import { sfx, isMuted, setMuted } from './sound.js';

const BETS = [10, 25, 50];
const HINT_COST = 5;
const DEBRIEF_EVERY = 5;

const $ = id => document.getElementById(id);

export function createBluffTable({ say = () => {}, onRecommend = () => {}, onOpen = () => {}, onClose = () => {} } = {}) {
  const ai = new HistorianAI();
  const el = {
    root: $('bluff-table'),
    room: $('bluff-room'),
    close: $('bluff-close'),
    card: $('bluff-card'),
    cardDomain: $('bluff-card-domain'),
    cardTitle: $('bluff-card-title'),
    verdict: $('bluff-verdict'),
    truth: $('bluff-truth'),
    explain: $('bluff-explain'),
    claim: $('bluff-claim'),
    bets: $('bluff-bets'),
    believe: $('bluff-believe'),
    call: $('bluff-call'),
    hint: $('bluff-hint'),
    hintOut: $('bluff-hint-out'),
    result: $('bluff-result'),
    next: $('bluff-next'),
    debrief: $('bluff-debrief'),
    meters: $('bluff-meters'),
    credulity: $('bluff-credulity'),
    reasoning: $('bluff-reasoning'),
    sound: $('bluff-sound'),
    reset: $('bluff-reset'),
  };

  let preferredDomain = null;
  let round = null;
  let bet = BETS[0];
  let phase = 'idle'; // idle → betting → revealed
  let roundsThisSitting = 0;

  bindBalance(el.root);

  // ── Rendu ────────────────────────────────────────────────────────────

  function renderBets() {
    const balance = getBalance();
    el.bets.replaceChildren(...[...BETS, 'all'].map(value => {
      const amount = value === 'all' ? balance : value;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `chip-bet${value === 'all' ? ' chip-all' : ''}`;
      button.dataset.amount = String(amount);
      button.textContent = value === 'all' ? `Tapis · ${amount}` : String(value);
      button.disabled = phase !== 'betting' || amount > balance || amount <= 0;
      button.setAttribute('aria-pressed', String(amount === bet));
      button.addEventListener('click', () => {
        bet = amount;
        sfx.chip();
        renderBets();
      });
      return button;
    }));
  }

  function renderMeters() {
    el.meters.replaceChildren(...ai.masteryReport().map(item => {
      const row = document.createElement('div');
      row.className = `meter${item.evidence ? '' : ' unknown'}`;
      row.style.setProperty('--meter-color', item.color);
      row.style.setProperty('--meter-value', item.mean.toFixed(3));
      const label = document.createElement('span');
      label.textContent = `${item.room} · ${item.short}`;
      const bar = document.createElement('i');
      const value = document.createElement('b');
      value.textContent = item.evidence ? `${Math.round(item.mean * 100)} %` : '—';
      row.append(label, bar, value);
      return row;
    }));
    el.credulity.textContent = `${Math.round(ai.credulity() * 100)} %`;
  }

  function setActionsEnabled(enabled) {
    el.believe.disabled = !enabled;
    el.call.disabled = !enabled;
    el.hint.disabled = !enabled || getBalance() < HINT_COST + 1;
  }

  // ── Déroulement d'une manche ─────────────────────────────────────────

  function deal() {
    if (getBalance() < BETS[0]) {
      const refill = addChips(40, 'Banque du Temps');
      el.result.textContent = `Caisse vide : la Banque du Temps vous prête ${refill.amount} jetons. Visitez de nouvelles salles pour en gagner davantage.`;
    } else {
      el.result.textContent = '';
    }
    round = ai.nextRound(preferredDomain);
    phase = 'betting';
    bet = Math.min(bet, getBalance());
    const domain = DOMAINS[round.domain];

    el.card.classList.remove('flipped', 'is-true', 'is-bluff');
    el.card.style.setProperty('--card-color', domain.color);
    el.cardDomain.textContent = `SALLE ${domain.room} · ${domain.short.toUpperCase()}`;
    el.cardTitle.textContent = round.card.title;
    el.claim.textContent = round.claim;
    el.hintOut.hidden = true;
    el.next.hidden = true;
    el.debrief.hidden = true;
    el.reasoning.replaceChildren(...round.reasoning.map(text => Object.assign(document.createElement('li'), { textContent: text })));

    setActionsEnabled(true);
    renderBets();
    renderMeters();
    sfx.flip();
    say(ai.opening(round));
  }

  function answer(userBelieves) {
    if (phase !== 'betting' || !round) return;
    phase = 'revealed';
    setActionsEnabled(false);

    const outcome = ai.resolve(round, userBelieves);
    const subtleCatch = outcome.correct && round.isBluff && round.level === 2;
    const delta = outcome.correct ? bet * (subtleCatch ? 2 : 1) : -bet;
    addChips(delta, 'Table du Bluff');

    el.card.classList.add('flipped', round.isBluff ? 'is-bluff' : 'is-true');
    el.verdict.textContent = round.isBluff ? 'BLUFF' : 'VRAI';
    el.truth.textContent = round.card.truth;
    el.explain.textContent = round.card.explain;
    el.result.textContent = `${outcome.line} ${delta > 0 ? `+${delta}` : delta} jetons${subtleCatch ? ' (bluff subtil : gain doublé)' : ''}.`;
    el.result.dataset.tone = outcome.correct ? 'win' : 'lose';

    (outcome.correct ? sfx.win : sfx.lose)();
    sfx.flip();
    say(outcome.line);

    roundsThisSitting += 1;
    renderMeters();
    renderBets();
    el.next.hidden = false;
    if (roundsThisSitting % DEBRIEF_EVERY === 0) showDebrief();
    el.next.focus({ preventScroll: true });
  }

  function showDebrief() {
    const debrief = ai.debrief();
    if (!debrief) return;
    el.debrief.hidden = false;
    el.debrief.replaceChildren();
    const text = document.createElement('p');
    text.textContent = debrief.text;
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'bluff-go';
    go.innerHTML = `Aller à la salle ${debrief.target.room} <span>→</span>`;
    go.addEventListener('click', () => {
      close();
      onRecommend(debrief.target.id);
    });
    el.debrief.append(text, go);
    setTimeout(() => say(debrief.text), 1600);
  }

  /** « Lire le croupier » : l'IA révèle sa probabilité de bluff et l'espérance de gain. */
  function readDealer() {
    if (phase !== 'betting' || getBalance() < HINT_COST + 1) return;
    addChips(-HINT_COST, 'Lecture du croupier');
    bet = Math.min(bet, getBalance());
    sfx.chip();
    const p = round.bluffRate;
    const evBelieve = Math.round(bet * (1 - 2 * p));
    const evCall = -evBelieve;
    const signed = n => (n > 0 ? `+${n}` : String(n));
    el.hintOut.hidden = false;
    el.hintOut.textContent = `Je bluffe environ ${Math.round(p * 100)} % du temps contre vous. Sans rien savoir d’autre, sur une mise de ${bet} : « Je te crois » rapporte en moyenne ${signed(evBelieve)}, « Bluff » ${signed(evCall)}. Mais si vous connaissez la réponse, oubliez les probabilités !`;
    el.hint.disabled = true;
    renderBets();
  }

  // ── Ouverture / fermeture ────────────────────────────────────────────

  function open(domainId = null) {
    preferredDomain = domainId;
    const domain = domainId ? DOMAINS[domainId] : null;
    el.room.textContent = domain ? `SALLE ${domain.room} · ${domain.short.toUpperCase()}` : 'TABLE CENTRALE · TOUTES LES SALLES';
    roundsThisSitting = 0;
    el.root.classList.add('open');
    el.root.setAttribute('aria-hidden', 'false');
    onOpen();
    deal();
    el.believe.focus({ preventScroll: true });
  }

  function close() {
    if (!el.root.classList.contains('open')) return;
    el.root.classList.remove('open');
    el.root.setAttribute('aria-hidden', 'true');
    phase = 'idle';
    onClose();
  }

  function renderSound() {
    el.sound.textContent = isMuted() ? 'Son : coupé' : 'Son : activé';
    el.sound.setAttribute('aria-pressed', String(!isMuted()));
  }

  el.believe.addEventListener('click', () => answer(true));
  el.call.addEventListener('click', () => answer(false));
  el.hint.addEventListener('click', readDealer);
  el.next.addEventListener('click', deal);
  el.close.addEventListener('click', close);
  el.sound.addEventListener('click', () => {
    setMuted(!isMuted());
    renderSound();
    sfx.chip();
  });
  el.reset.addEventListener('click', () => {
    ai.reset();
    renderMeters();
    el.result.textContent = 'Profil effacé : l’Historien repart de zéro pour vous connaître.';
  });
  el.root.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  renderSound();
  renderMeters();

  return { open, close, isOpen: () => el.root.classList.contains('open') };
}
