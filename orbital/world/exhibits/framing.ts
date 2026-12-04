/** Framing of each exhibition: offset from the body, camera distance, height of the focus point. */

import type { Destination } from '../data/destinations';

export const EXHIBIT_FRAMING: Record<Destination['exhibit'], { gap: number; distance: number; lift: number }> = {
  jwst: { gap: 2.6, distance: 8.5, lift: 1.1 },
  newHorizons: { gap: 3.2, distance: 11, lift: 0.4 },
  falcon9: { gap: 3.4, distance: 13.5, lift: 3.0 },
  ingenuity: { gap: 3.0, distance: 8.5, lift: 0.8 },
  artemis: { gap: 3.4, distance: 10.5, lift: 0.3 },
  earth2006: { gap: 3.0, distance: 8.5, lift: 0.6 },
  moonSites: { gap: 2.8, distance: 8, lift: 0 },
  comet: { gap: 2.6, distance: 7.5, lift: 0.4 },
  dart: { gap: 2.8, distance: 8, lift: 0.4 },
  futureMoon: { gap: 2.6, distance: 8, lift: 0.5 },
  futureMars: { gap: 2.6, distance: 8, lift: 0.5 },
};
