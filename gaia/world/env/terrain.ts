/**
 * Procedural relief of the Environment world, one continuous valley:
 * glacier and mountains to the north, glacial lake, plateau, waterfall,
 * rainforest, river, beach, then the ocean to the south.
 */

import * as THREE from 'three';
import { fbm, lerp, smoothstep } from '../lib/noise';

export const WATER_LEVEL = 0;
export const LAKE = { x: 0, z: -78, rx: 15, rz: 11, level: 12.5 };
export const CLEARING = { x: -22, z: 42, h: 2.7 };

/** Tracé de la rivière, du lac glaciaire à la mer. */
const RIVER_PTS: [number, number][] = [
  [0, -66], [-2, -58], [1.5, -48], [0, -40], [0, -35.4], [0, -33], [-1.5, -27], [-6, -16], [-8, -4],
  [-3, 8], [5, 18], [5, 31], [-2, 44], [-1, 56], [1.5, 68], [2, 82],
];

export const riverCurve = new THREE.CatmullRomCurve3(RIVER_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
const riverSamples = riverCurve.getSpacedPoints(360);

/** Hauteur de l'eau de la rivière selon z (cascade entre z -35 et -33). */
export function riverY(z: number) {
  if (z <= -62) return LAKE.level - 0.05;
  if (z <= -35.4) return lerp(LAKE.level - 0.05, 12.1, (z + 62) / 26.6);
  if (z <= -33.2) {
    const t = (z + 35.4) / 2.2;
    return lerp(12.1, 2.9, t * t * (3 - 2 * t) * 0.6 + t * 0.4);
  }
  return lerp(2.9, 0.05, smoothstep(-33.2, 66, z));
}

/** Distance horizontale au lit de la rivière. */
export function riverDistance(x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < riverSamples.length; i += 1) {
    const p = riverSamples[i];
    const dx = x - p.x, dz = z - p.z;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function baseHeight(x: number, z: number) {
  let h = 2.6 + fbm(x * 0.03, z * 0.03) * 1.8;
  // Collines latérales.
  h += 9 * smoothstep(42, 100, Math.abs(x)) * (0.7 + 0.3 * fbm(x * 0.02 + 4, z * 0.02));
  // Plateau au-dessus de la cascade.
  h += 9.6 * smoothstep(-32.4, -35.6, z);
  // Montagnes, avec une vallée glaciaire au centre.
  const valley = 1 - 0.62 * Math.exp(-((x / 18) ** 2));
  const ridge = 1 - Math.abs(fbm(x * 0.018, z * 0.018 + 9) * 2);
  h += smoothstep(-58, -150, z) * (48 + ridge * 28) * valley * (0.6 + 0.4 * fbm(x * 0.012, z * 0.012));
  // Côte puis fond marin.
  h = lerp(h, 0.7 + fbm(x * 0.05, z * 0.05) * 0.4, smoothstep(50, 63, z));
  h -= 26 * smoothstep(63, 140, z);
  return h;
}

export function terrainHeight(x: number, z: number, river = true) {
  let h = baseHeight(x, z);
  // Bassin du lac glaciaire.
  const ex = (x - LAKE.x) / LAKE.rx, ez = (z - LAKE.z) / LAKE.rz;
  const ed = ex * ex + ez * ez;
  if (ed < 1.6) h = lerp(h, LAKE.level - 3.2 * Math.max(0, 1 - ed), smoothstep(1.6, 0.85, ed));
  // Clairière d'arrivée, bien plane.
  const cd = Math.hypot(x - CLEARING.x, z - CLEARING.z);
  h = lerp(h, CLEARING.h, Math.exp(-((cd / 9) ** 2)));
  // Lit de la rivière.
  if (river && z > -66 && z < 66) {
    const d = riverDistance(x, z);
    if (d < 9) {
      const bed = riverY(z) - 1.0;
      h = lerp(h, bed, Math.exp(-((d / 3.4) ** 2)));
    }
  }
  return h;
}

/** Couleurs du sol selon l'altitude, la pente et la zone. */
export function groundColor(x: number, z: number, h: number, slope: number, out: THREE.Color) {
  const n = fbm(x * 0.08, z * 0.08);
  const c = out;
  if (h < -0.4) {
    // Fond marin : sable clair près de la côte, plus sombre au large.
    c.set('#cdbf94').lerp(new THREE.Color('#2f5d5a'), smoothstep(-2, -22, h));
  } else if (z > 52 && h < 2.2) {
    c.set('#d8c79c').lerp(new THREE.Color('#bfae80'), n * 0.5 + 0.5);
  } else if (h > 36 + n * 6) {
    c.set('#F2F7F1');
  } else if (slope > 0.55 || h > 24) {
    c.set('#59605b').lerp(new THREE.Color('#8b918c'), n * 0.5 + 0.5);
    if (h > 30) c.lerp(new THREE.Color('#e9efe9'), smoothstep(30, 38, h) * 0.7);
  } else if (z < -36) {
    c.set('#3f6b37').lerp(new THREE.Color('#6f8c4a'), n * 0.5 + 0.5);
  } else {
    c.set('#1d3a1b').lerp(new THREE.Color('#3b4f22'), n * 0.5 + 0.5);
  }
  return c;
}
