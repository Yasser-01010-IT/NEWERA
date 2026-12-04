/**
 * Préférences d'accessibilité : mouvement réduit, sous-titres, son.
 * Le son reste coupé tant que le visiteur ne l'a pas explicitement activé.
 */

import { load, save } from './storage.js';

const KEY = 'orbital.a11y.v1';
export const A11Y_CHANGE = 'orbital:a11y';

const systemReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

let prefs = {
  reducedMotion: null, // null = suivre le système
  captions: true,
  sound: false,
  voice: false,
  ...load(KEY, {}),
};

export const getPrefs = () => prefs;

export function reducedMotion() {
  return prefs.reducedMotion ?? Boolean(systemReducedMotion?.matches);
}

export function setPref(name, value) {
  prefs = { ...prefs, [name]: value };
  save(KEY, prefs);
  apply();
  window.dispatchEvent(new CustomEvent(A11Y_CHANGE, { detail: prefs }));
}

export function apply() {
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', reducedMotion());
  root.classList.toggle('captions-off', !prefs.captions);
}

systemReducedMotion?.addEventListener?.('change', apply);
