/**
 * Global state of the 3D universe (Zustand).
 * Navigation: universe → focus (destination approached) → discover (exhibition).
 */

import { create } from 'zustand';
import { DESTINATIONS, destinationById } from '../data/destinations';
import { sequence } from './sequence';
import { TOUR_IDS } from '../data/tour';

export type Mode = 'intro' | 'universe' | 'focus' | 'discover';

/**
 * Visite guidée : offer (proposée à l'arrivée) → travel (vol vers l'étape)
 * → exhibit (séquence en cours) → next (étape finie, on passe à la suite)
 * … → done. paused : le visiteur a quitté l'exposition. off : exploration libre.
 */
export type TourStatus = 'offer' | 'travel' | 'exhibit' | 'next' | 'paused' | 'done' | 'off';
export const tourRunning = (s: TourStatus) => s === 'travel' || s === 'exhibit' || s === 'next' || s === 'paused';

export interface Settings {
  voice: boolean;
  captions: boolean;
  reducedMotion: boolean;
  sound: boolean;
  bloom: boolean;
}

const SETTINGS_KEY = 'orbital.world.settings.v1';
const DISCOVERED_KEY = 'orbital.world.discovered.v1';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function loadList(key: string): string[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}

const systemReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const lowPower = typeof navigator !== 'undefined' && /Mobi|Android/i.test(navigator.userAgent);

interface WorldState {
  mode: Mode;
  focusId: string | null;
  hoverId: string | null;
  year: number | null;
  chapter: number;
  playing: boolean;
  part: string | null;
  subtitle: string | null;
  film: string | null;
  discovered: string[];
  settings: Settings;
  recenterTick: number;
  panel: 'none' | 'settings' | 'list' | 'help';
  tour: { status: TourStatus; index: number };
  startTour: (index?: number) => void;
  tourNext: () => void;
  tourPrev: () => void;
  setTourStatus: (status: TourStatus) => void;
  endTour: () => void;
  setHover: (id: string | null) => void;
  focus: (id: string) => void;
  discover: (id?: string) => void;
  back: () => void;
  recenter: () => void;
  setYear: (year: number | null) => void;
  setChapter: (index: number) => void;
  togglePlay: () => void;
  setPart: (id: string | null) => void;
  setSubtitle: (text: string | null) => void;
  setFilm: (id: string | null) => void;
  setPanel: (panel: WorldState['panel']) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  endIntro: () => void;
}

export const useWorld = create<WorldState>((set, get) => ({
  mode: 'intro',
  focusId: null,
  hoverId: null,
  year: null,
  chapter: 0,
  playing: true,
  part: null,
  subtitle: null,
  film: null,
  discovered: loadList(DISCOVERED_KEY),
  settings: load<Settings>(SETTINGS_KEY, { voice: false, captions: true, reducedMotion: systemReduced, sound: false, bloom: !lowPower }),
  recenterTick: 0,
  panel: 'none',
  tour: { status: 'offer', index: 0 },

  startTour: (index = 0) => {
    const i = Math.max(0, Math.min(TOUR_IDS.length - 1, index));
    set({ tour: { status: 'travel', index: i }, mode: 'focus', focusId: TOUR_IDS[i], part: null, panel: 'none', year: null, subtitle: null, film: null });
  },
  tourNext: () => {
    const i = get().tour.index + 1;
    if (i < TOUR_IDS.length) get().startTour(i);
    else set(s => ({ tour: { status: 'done', index: TOUR_IDS.length - 1 }, mode: 'universe', focusId: null, part: null, subtitle: null, recenterTick: s.recenterTick + 1 }));
  },
  tourPrev: () => get().startTour(get().tour.index - 1),
  setTourStatus: status => set(s => ({ tour: { ...s.tour, status } })),
  endTour: () => set(s => ({ tour: { ...s.tour, status: 'off' } })),

  setHover: id => set({ hoverId: id }),
  focus: id => {
    if (!destinationById(id)) return;
    set({ mode: 'focus', focusId: id, part: null, panel: 'none' });
  },
  discover: id => {
    const target = id ?? get().focusId;
    if (!target) return;
    sequence.reset();
    const discovered = get().discovered.includes(target) ? get().discovered : [...get().discovered, target];
    try { localStorage.setItem(DISCOVERED_KEY, JSON.stringify(discovered)); } catch { /* ignore */ }
    set({ mode: 'discover', focusId: target, chapter: 0, playing: true, part: null, discovered, panel: 'none' });
  },
  back: () => {
    const { mode } = get();
    if (mode === 'discover') set({ mode: 'focus', part: null, subtitle: null });
    else if (mode === 'focus') set({ mode: 'universe', focusId: null });
  },
  recenter: () => set(s => ({ mode: 'universe', focusId: null, part: null, subtitle: null, recenterTick: s.recenterTick + 1 })),
  setYear: year => {
    if (year === null) { set({ year: null }); return; }
    const match = DESTINATIONS.find(d => d.years.includes(year)) ?? DESTINATIONS.find(d => d.year >= year);
    set({ year, ...(match && get().mode !== 'discover' ? { mode: 'focus' as Mode, focusId: match.id } : {}) });
  },
  setChapter: index => { sequence.seekChapter(index); set({ chapter: index, playing: true, part: null }); },
  togglePlay: () => { const playing = !get().playing; sequence.playing = playing; set({ playing }); },
  setPart: id => set({ part: id }),
  setSubtitle: text => set({ subtitle: text }),
  setFilm: id => set({ film: id }),
  setPanel: panel => set(s => ({ panel: s.panel === panel ? 'none' : panel })),
  setSetting: (key, value) => {
    const settings = { ...get().settings, [key]: value };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
    set({ settings });
  },
  endIntro: () => { if (get().mode === 'intro') set({ mode: 'universe' }); },
}));
