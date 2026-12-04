/**
 * Ambiance sonore cinématique, synthétisée (aucun fichier) : un bourdon
 * spatial doux. Ne démarre qu'après consentement du visiteur.
 * Un fichier public/audio/ambient.mp3 peut remplacer la synthèse.
 */

import { getPrefs, setPref } from './accessibility.js';

let ctx = null;
let master = null;
let nodes = [];

function start() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  if (nodes.length) return;
  master = ctx.createGain();
  master.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  master.connect(filter).connect(ctx.destination);
  [55, 82.4, 110, 164.8].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.03;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 1.5;
    lfo.connect(lfoGain).connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.value = 0.05 / (i + 1);
    osc.connect(gain).connect(master);
    osc.start();
    lfo.start();
    nodes.push(osc, lfo);
  });
  master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
}

function stop() {
  if (!ctx || !master) return;
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  const old = nodes;
  nodes = [];
  setTimeout(() => old.forEach(node => node.stop()), 900);
}

export function setAmbient(on) {
  setPref('sound', on);
  if (on) start(); else stop();
}

/** Bip d'interface discret (seulement si le son est activé). */
export function blip(freq = 880, duration = 0.08) {
  if (!getPrefs().sound) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

/** Relance l'ambiance si le visiteur l'avait acceptée lors d'une visite précédente. */
export function resumeIfConsented() {
  if (!getPrefs().sound) return;
  const once = () => { start(); window.removeEventListener('pointerdown', once); };
  window.addEventListener('pointerdown', once); // les navigateurs exigent un geste
}
