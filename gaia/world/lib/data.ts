/**
 * Data of the timeline. Only the values below are measurements; everything
 * else in the scene is illustrative and labelled as such. After 2026 there
 * are no numbers: only visual scenarios.
 */

import { clamp, lerp, smoothstep } from './noise';

/** CO₂ atmosphérique, moyenne annuelle à Mauna Loa (ppm, arrondi). Source : NOAA GML. */
export const CO2_MAUNA_LOA: Record<number, number> = {
  2006: 382, 2007: 384, 2008: 386, 2009: 387, 2010: 390, 2011: 392, 2012: 394,
  2013: 397, 2014: 399, 2015: 401, 2016: 404, 2017: 407, 2018: 409, 2019: 411,
  2020: 414, 2021: 416, 2022: 419, 2023: 421, 2024: 425,
};

/** Capacité installée mondiale (GW, arrondie). Source : IRENA, Renewable Capacity Statistics. */
export const SOLAR_GW: Record<number, number> = { 2010: 40, 2015: 220, 2020: 710, 2024: 1870 };
export const WIND_GW: Record<number, number> = { 2010: 180, 2015: 420, 2020: 730, 2024: 1130 };

/** Dernière valeur mesurée disponible pour une année donnée (jamais d'extrapolation). */
export function measured(table: Record<number, number>, year: number): { year: number; value: number } | null {
  if (year > 2026) return null;
  const years = Object.keys(table).map(Number).filter(y => y <= year).sort((a, b) => b - a);
  return years.length ? { year: years[0], value: table[years[0]] } : null;
}

/** Repères datés, affichés brièvement quand on passe sur l'année. */
export const MILESTONES: { year: number; world: 'environment' | 'energy'; text: string }[] = [
  { year: 2016, world: 'environment', text: '2014–2017 · 3ᵉ blanchissement mondial des coraux (NOAA)' },
  { year: 2024, world: 'environment', text: '2023–2024 · 4ᵉ blanchissement mondial des coraux (NOAA)' },
  { year: 2015, world: 'environment', text: '2015 · Accord de Paris sur le climat' },
  { year: 2017, world: 'energy', text: '2017 · Hornsdale (Australie) : première batterie géante de 100 MW' },
  { year: 2015, world: 'energy', text: '2015 · Accord de Paris sur le climat' },
];

/* ── États visuels illustratifs (0 → 1), fonction de l'année ────────── */

/** Fonte du glacier : visuelle, non mesurée. */
export function meltOf(year: number) {
  if (year <= 2026) return lerp(0.08, 0.32, (year - 2006) / 20);
  if (year <= 2035) return lerp(0.32, 0.48, (year - 2026) / 9);
  return lerp(0.48, 0.62, (year - 2035) / 11);
}

/** Santé des coraux : creux visuels lors des blanchissements de 2016 et 2024, restauration imaginée ensuite. */
export function coralHealthOf(year: number) {
  const dip = (c: number, w: number, depth: number) => depth * Math.exp(-(((year - c) / w) ** 2));
  if (year <= 2026) return clamp(1 - dip(2016, 1.2, 0.55) - dip(2024, 1.3, 0.6) - (year - 2006) * 0.008);
  if (year <= 2035) return lerp(0.62, 0.72, (year - 2026) / 9);
  return lerp(0.72, 0.95, (year - 2035) / 11);
}

/** Reforestation de la clairière : coupée dans l'histoire, replantée ensuite. */
export function regrowthOf(year: number) {
  return smoothstep(2027, 2046, year);
}

/** Taille du parc solaire et éolien de la scène (illustratif, suit la tendance mondiale). */
export function renewablesOf(year: number) {
  if (year <= 2026) return lerp(0.06, 0.6, smoothstep(2006, 2026, year) * 0.6 + ((year - 2006) / 20) * 0.4);
  if (year <= 2035) return lerp(0.6, 0.85, (year - 2026) / 9);
  return lerp(0.85, 1, (year - 2035) / 11);
}

/** Nombre de conteneurs de batteries visibles (aucun avant 2017). */
export function batteriesOf(year: number) {
  if (year < 2017) return 0;
  if (year <= 2026) return 1 + Math.floor(((year - 2017) / 9) * 3);
  if (year <= 2035) return 4 + Math.floor(((year - 2026) / 9) * 2);
  return 6;
}

/** Centrale fossile en arrière-plan : présente au début, disparue dans le futur imaginé. */
export function fossilOf(year: number) {
  return 1 - smoothstep(2020, 2040, year);
}
