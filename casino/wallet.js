/**
 * Portefeuille de jetons « Chronos » — monnaie fictive du musée.
 * Aucun argent réel : les jetons se gagnent en visitant et en apprenant,
 * et se misent à la table du Bluff de l'Historien.
 *
 * Partagé entre la page d'accueil et le musée 3D (localStorage).
 */

const STORAGE_KEY = 'newera.chronos.v1';
const START_BALANCE = 100;
export const CHANGE_EVENT = 'chronos:change';

function defaultState() {
  return { balance: START_BALANCE, visitedRooms: [], rewards: [], best: START_BALANCE };
}

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
  } catch {
    return defaultState();
  }
}

function write(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* navigation privée : on garde l'état en mémoire uniquement */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { ...state } }));
}

export function getBalance() {
  return read().balance;
}

export function getState() {
  return read();
}

/** Ajoute (ou retire si négatif) des jetons. Le solde ne descend jamais sous 0. */
export function addChips(amount, reason = '') {
  const state = read();
  state.balance = Math.max(0, Math.round(state.balance + amount));
  state.best = Math.max(state.best, state.balance);
  write(state);
  return { balance: state.balance, amount, reason };
}

/**
 * Récompense unique (ex. première visite d'une salle, jackpot 777).
 * Renvoie null si la récompense a déjà été obtenue.
 */
export function rewardOnce(key, amount, reason = '') {
  const state = read();
  if (state.rewards.includes(key)) return null;
  state.rewards.push(key);
  write(state);
  return addChips(amount, reason);
}

export function markRoomVisited(roomId) {
  const state = read();
  if (!state.visitedRooms.includes(roomId)) {
    state.visitedRooms.push(roomId);
    write(state);
  }
  return rewardOnce(`room:${roomId}`, 30, 'Nouvelle salle découverte');
}

/** Affiche le solde dans tous les éléments [data-chronos-balance] et le tient à jour. */
export function bindBalance(root = document) {
  const render = () => {
    const balance = getBalance();
    root.querySelectorAll('[data-chronos-balance]').forEach(el => {
      const previous = Number(el.dataset.value ?? balance);
      el.textContent = balance.toLocaleString('fr-FR');
      el.dataset.value = String(balance);
      if (previous !== balance) {
        const pill = el.closest('.chronos-pill');
        pill?.classList.remove('gain', 'loss');
        void pill?.offsetWidth;
        pill?.classList.add(balance > previous ? 'gain' : 'loss');
      }
    });
  };
  render();
  window.addEventListener(CHANGE_EVENT, render);
  window.addEventListener('storage', event => { if (event.key === STORAGE_KEY) render(); });
}
