/** Procedural geometry helpers: tapered tubes, leafy blobs, merging. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, rng } from '../lib/noise';

/** Tube dont le rayon passe de r0 (début) à r1 (fin). */
export function taperedTube(curve: THREE.Curve<THREE.Vector3>, segments: number, radial: number, r0: number, r1: number, power = 1) {
  const g = new THREE.TubeGeometry(curve, segments, 1, radial, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const ring = radial + 1;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, c);
    const r = r0 + (r1 - r0) * Math.pow(t, power);
    for (let j = 0; j < ring; j++) {
      const k = i * ring + j;
      pos.setXYZ(k, c.x + (pos.getX(k) - c.x) * r, c.y + (pos.getY(k) - c.y) * r, c.z + (pos.getZ(k) - c.z) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Boule de feuillage bosselée (sert de touffe d'arbre ou de corail cerveau). */
export function blobGeometry(detail = 2, rough = 0.28, seed = 1, freq = 1.6) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const o = rng(seed)() * 50;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n = fbm(v.x * freq + o, v.y * freq + v.z * freq * 0.7 + o, 3);
    v.multiplyScalar(1 + n * rough);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function merge(geos: THREE.BufferGeometry[]) {
  const clean = geos.map(g => {
    const n = g.index ? g.toNonIndexed() : g;
    ['uv1', 'uv2', 'color'].forEach(a => n.hasAttribute(a) && n.deleteAttribute(a));
    if (!n.hasAttribute('uv')) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return n;
  });
  const m = mergeGeometries(clean, false)!;
  clean.forEach(g => g.dispose());
  return m;
}

/** Arbre géant tropical : tronc, contreforts, branches en parasol. */
export function giantTree(seed: number, height = 22) {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  const lean = new THREE.Vector3((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2);
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.5, 0),
    new THREE.Vector3(lean.x * 0.3, height * 0.35, lean.z * 0.3),
    new THREE.Vector3(lean.x * 0.7, height * 0.7, lean.z * 0.7),
    new THREE.Vector3(lean.x, height, lean.z),
  ]);
  parts.push(taperedTube(trunkCurve, 24, 10, 1.15, 0.45, 0.7));
  // Contreforts : ailes de racines à la base.
  const buttress: THREE.CatmullRomCurve3[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r() * 0.4;
    const reach = 3 + r() * 1.6;
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.4, 3.2 + r(), Math.sin(a) * 0.4),
      new THREE.Vector3(Math.cos(a) * 1.4, 1.2, Math.sin(a) * 1.4),
      new THREE.Vector3(Math.cos(a) * reach, -0.2, Math.sin(a) * reach),
    ]);
    buttress.push(c);
    parts.push(taperedTube(c, 12, 6, 0.55, 0.12));
  }
  // Branches en parasol.
  const tips: THREE.Vector3[] = [];
  const branches: THREE.CatmullRomCurve3[] = [];
  const nb = 6 + Math.floor(r() * 2);
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + r() * 0.5;
    const h0 = height * (0.72 + r() * 0.2);
    const start = trunkCurve.getPointAt(h0 / height);
    const reach = 5 + r() * 3.5;
    const tip = new THREE.Vector3(start.x + Math.cos(a) * reach, h0 + 3 + r() * 2.5, start.z + Math.sin(a) * reach);
    const mid = start.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 1.4, 0));
    const c = new THREE.CatmullRomCurve3([start, mid, tip]);
    branches.push(c);
    parts.push(taperedTube(c, 12, 6, 0.38, 0.1));
    tips.push(tip);
    // Rameau secondaire.
    const sa = a + (r() - 0.5) * 1.4;
    const s0 = c.getPointAt(0.55);
    const stip = new THREE.Vector3(s0.x + Math.cos(sa) * 2.6, s0.y + 2.2, s0.z + Math.sin(sa) * 2.6);
    parts.push(taperedTube(new THREE.CatmullRomCurve3([s0, s0.clone().lerp(stip, 0.5).add(new THREE.Vector3(0, 0.5, 0)), stip]), 8, 5, 0.16, 0.05));
    tips.push(stip);
  }
  tips.push(new THREE.Vector3(lean.x, height + 1.5, lean.z));
  return { geometry: merge(parts), tips, trunkCurve, branches, buttress, height };
}
