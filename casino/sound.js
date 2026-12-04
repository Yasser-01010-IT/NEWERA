/**
 * Sons de casino synthétisés avec la Web Audio API (aucun fichier audio).
 * Le son reste coupé tant que le visiteur ne l'a pas activé.
 */

const MUTE_KEY = 'newera.sound.muted';
let ctx = null;

export function isMuted() {
  return localStorage.getItem(MUTE_KEY) !== 'false';
}

export function setMuted(muted) {
  localStorage.setItem(MUTE_KEY, String(muted));
}

function audio() {
  if (isMuted()) return null;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, duration, { type = 'sine', gain = 0.12, slide = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sfx = {
  /** Cliquetis de jetons posés sur le tapis. */
  chip() {
    tone(2400, 0, 0.05, { type: 'triangle', gain: 0.08 });
    tone(3100, 0.04, 0.05, { type: 'triangle', gain: 0.06 });
  },
  /** Carte retournée. */
  flip() {
    tone(500, 0, 0.09, { type: 'sawtooth', gain: 0.03, slide: 2.2 });
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.18, { type: 'triangle', gain: 0.1 }));
  },
  lose() {
    tone(330, 0, 0.25, { type: 'square', gain: 0.04, slide: 0.6 });
    tone(220, 0.18, 0.35, { type: 'square', gain: 0.04, slide: 0.7 });
  },
  /** Jackpot de machine à sous. */
  jackpot() {
    for (let i = 0; i < 12; i += 1) tone(880 + (i % 4) * 220, i * 0.07, 0.12, { type: 'square', gain: 0.05 });
  },
  /** Bille de roulette qui ralentit. */
  roulette(steps = 14) {
    let t = 0;
    for (let i = 0; i < steps; i += 1) {
      tone(1800, t, 0.03, { type: 'triangle', gain: 0.05 });
      t += 0.05 + i * 0.012;
    }
  },
};
