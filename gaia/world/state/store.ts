/**
 * Global state of GAÏA 2046: current world, transition, focused object,
 * camera station, year of the timeline and visitor settings.
 */

import { create } from 'zustand';

export type WorldId = 'hall' | 'environment' | 'energy';
export type Phase = 'approach' | 'open' | 'warp' | 'arrive';
export type Period = 'history' | 'projection' | 'fiction';
export type Quality = 'high' | 'low';

export const YEAR_MIN = 2006;
export const YEAR_MAX = 2046;
export const YEAR_NOW = 2026;

export const periodOf = (year: number): Period =>
  year <= 2026 ? 'history' : year <= 2035 ? 'projection' : 'fiction';

export const PERIOD_LABEL: Record<Period, string> = {
  history: 'Historique',
  projection: 'Scénario prospectif',
  fiction: 'Futur imaginé',
};

function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'high';
  const forced = new URLSearchParams(location.search).get('q');
  if (forced === 'low' || forced === 'high') return forced;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 8;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  return coarse || small || cores <= 4 ? 'low' : 'high';
}

function prefersReduced() {
  try {
    const saved = localStorage.getItem('gaia:reduced');
    if (saved !== null) return saved === '1';
  } catch { /* stockage indisponible */ }
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

interface GaiaState {
  world: WorldId;
  transit: { to: WorldId; phase: Phase } | null;
  hover: string | null;
  focus: string | null;
  station: string;
  year: number;
  /** Fonte supplémentaire du glacier, réglée à la main (0 → 1). */
  melt: number;
  sound: boolean;
  reduced: boolean;
  quality: Quality;
  setHover: (id: string | null) => void;
  setFocus: (id: string | null) => void;
  setStation: (id: string) => void;
  setYear: (year: number) => void;
  setMelt: (value: number) => void;
  setTransit: (t: GaiaState['transit']) => void;
  setWorld: (world: WorldId, station: string) => void;
  toggleSound: () => void;
  toggleReduced: () => void;
}

export const useGaia = create<GaiaState>((set) => ({
  world: 'hall',
  transit: null,
  hover: null,
  focus: null,
  station: 'hall',
  year: YEAR_NOW,
  melt: 0,
  sound: false,
  reduced: prefersReduced(),
  quality: detectQuality(),
  setHover: hover => set({ hover }),
  setFocus: focus => set({ focus, hover: null }),
  setStation: station => set({ station, focus: null }),
  setYear: year => set({ year: Math.round(Math.min(YEAR_MAX, Math.max(YEAR_MIN, year))) }),
  setMelt: melt => set({ melt }),
  setTransit: transit => set({ transit }),
  setWorld: (world, station) => set({ world, station, focus: null, hover: null, melt: 0 }),
  toggleSound: () => set(s => ({ sound: !s.sound })),
  toggleReduced: () => set(s => {
    try { localStorage.setItem('gaia:reduced', s.reduced ? '0' : '1'); } catch { /* ignore */ }
    return { reduced: !s.reduced };
  }),
}));

/** Lecture hors React (boucles d'animation). */
export const gaia = () => useGaia.getState();
