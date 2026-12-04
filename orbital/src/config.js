/** Paths shared by the film engine of the Orbital Museum. */

const BASE = import.meta.env.BASE_URL;

/** Public path of a file in /public, compatible with Vite's "base". */
export const asset = path => `${BASE}${String(path).replace(/^\//, '')}`;
