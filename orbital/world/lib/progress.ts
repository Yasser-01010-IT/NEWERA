/** Bridge to the museum's passport and badges (shared with the 2D version). */
// @ts-ignore — module JavaScript du musée
import { discoverObject, watchFilm } from '../../src/lib/progress.js';

export const recordDiscovery = (id: string) => discoverObject(`world-${id}`);
export const recordFilm = (id: string, title: string) => watchFilm(id, title);
