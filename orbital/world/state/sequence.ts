/**
 * Exhibition clock: a global time, outside React (read in useFrame),
 * split into chapters. Exhibitions compute their whole state from it,
 * so jumping to any chapter is always consistent.
 */

import type { Chapter } from '../data/destinations';

export const sequence = {
  time: 0,
  playing: true,
  chapters: [] as Chapter[],
  reset() { this.time = 0; this.playing = true; },
  setChapters(chapters: Chapter[]) { this.chapters = chapters; },
  get total() { return this.chapters.reduce((sum, c) => sum + c.duration, 0); },
  startOf(index: number) { return this.chapters.slice(0, index).reduce((sum, c) => sum + c.duration, 0); },
  seekChapter(index: number) { this.time = this.startOf(index); this.playing = true; },
  /** Index du chapitre courant et progression 0→1 dans ce chapitre. */
  locate(time?: number) {
    if (time === undefined) time = this.time;
    let start = 0;
    for (let i = 0; i < this.chapters.length; i++) {
      const d = this.chapters[i].duration;
      if (time < start + d || i === this.chapters.length - 1) return { index: i, t: Math.min(1, Math.max(0, (time - start) / d)) };
      start += d;
    }
    return { index: 0, t: 0 };
  },
};

/** Progression 0→1 d'un intervalle [a, b] de la frise globale (en secondes). */
export const span = (time: number, a: number, b: number) => Math.min(1, Math.max(0, (time - a) / (b - a)));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
