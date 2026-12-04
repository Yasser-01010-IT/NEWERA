/**
 * GAÏA sound, fully synthesised (no files): an ambience per world (wind and
 * water for the living, a calm hum for the energy) and cues for the
 * transitions. Silent until the visitor turns the sound on.
 */

import { gaia, type WorldId } from '../state/store';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bed: { stop: () => void } | null = null;
let birdTimer = 0;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, master: master! };
}

function noiseBuffer(c: AudioContext, seconds = 3) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    // Bruit brun : doux, comme le vent ou l'eau lointaine.
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.2;
  }
  return buf;
}

function startBed(world: WorldId) {
  const { ctx: c, master: m } = audio();
  const nodes: AudioScheduledSourceNode[] = [];
  const out = c.createGain();
  out.gain.value = 0;
  out.connect(m);
  out.gain.linearRampToValueAtTime(1, c.currentTime + 2.5);
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = world === 'energy' ? 'lowpass' : 'bandpass';
  filter.frequency.value = world === 'environment' ? 700 : world === 'energy' ? 260 : 420;
  filter.Q.value = 0.6;
  const g = c.createGain();
  g.gain.value = world === 'energy' ? 0.18 : 0.32;
  src.connect(filter).connect(g).connect(out);
  src.start();
  nodes.push(src);
  // Bourdon tonal : grave et posé.
  const tones = world === 'energy' ? [55, 110, 165] : world === 'environment' ? [98, 147] : [73.4, 110];
  tones.forEach((f, i) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const og = c.createGain();
    og.gain.value = 0.03 / (i + 1);
    o.connect(og).connect(out);
    o.start();
    nodes.push(o);
  });
  if (world === 'environment') {
    const chirp = () => {
      if (!ctx || gaia().world !== 'environment') return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const og = c.createGain();
      const f = 2200 + Math.random() * 1800;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (0.7 + Math.random() * 0.6), t + 0.12);
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(0.025, t + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(og).connect(out);
      o.start(t);
      o.stop(t + 0.2);
      birdTimer = window.setTimeout(chirp, 900 + Math.random() * 3200);
    };
    birdTimer = window.setTimeout(chirp, 1500);
  }
  return {
    stop: () => {
      window.clearTimeout(birdTimer);
      out.gain.cancelScheduledValues(c.currentTime);
      out.gain.setValueAtTime(out.gain.value, c.currentTime);
      out.gain.linearRampToValueAtTime(0, c.currentTime + 1.2);
      window.setTimeout(() => { nodes.forEach(n => { try { n.stop(); } catch { /* déjà arrêté */ } }); out.disconnect(); }, 1400);
    },
  };
}

/** Met l'ambiance du monde courant (ou le silence). */
export function setAmbience(on: boolean, world: WorldId) {
  bed?.stop();
  bed = null;
  if (!on) {
    if (master && ctx) master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    return;
  }
  const { ctx: c, master: m } = audio();
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.linearRampToValueAtTime(0.7, c.currentTime + 1);
  bed = startBed(world);
}

/** Effets courts des transitions. */
export function cue(kind: 'approach' | 'open' | 'whoosh' | 'focus') {
  if (!gaia().sound || !ctx || !master) return;
  const c = ctx;
  const t = c.currentTime;
  const g = c.createGain();
  g.connect(master);
  if (kind === 'open' || kind === 'focus') {
    const base = kind === 'open' ? 220 : 440;
    [1, 1.5, 2, 3].forEach((k, i) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * k;
      const og = c.createGain();
      og.gain.setValueAtTime(0, t + i * 0.08);
      og.gain.linearRampToValueAtTime(0.06 / (i + 1), t + i * 0.08 + 0.05);
      og.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + (kind === 'open' ? 2.4 : 1.1));
      o.connect(og).connect(g);
      o.start(t + i * 0.08);
      o.stop(t + 3);
    });
    return;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 2.5);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(200, t);
  f.frequency.exponentialRampToValueAtTime(kind === 'approach' ? 1800 : 1200, t + 1.6);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.35, t + 0.8);
  g.gain.linearRampToValueAtTime(0, t + 2.2);
  src.connect(f).connect(g);
  src.start(t);
  src.stop(t + 2.4);
}
