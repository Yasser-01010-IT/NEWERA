/** Placement of the two portals of the hall and geometry of their doors. */

import * as THREE from 'three';
import type { V3 } from '../lib/rig';
import { rng } from '../lib/noise';

export type PortalId = 'environment' | 'energy';

export const HALL_HOME: { pos: V3; look: V3 } = { pos: [0, 3.7, 16], look: [0, 3.3, -1] };

export const PORTALS: Record<PortalId, { pos: V3; rotY: number; centerY: number; color: string; title: string; sub: string }> = {
  environment: { pos: [-5.6, 0, -1.2], rotY: 0.32, centerY: 3.4, color: '#10B981', title: 'ENVIRONNEMENT', sub: 'Forêts · océans · glaciers' },
  energy: { pos: [5.6, 0, -1.2], rotY: -0.32, centerY: 3.6, color: '#F5C96B', title: 'ÉNERGIE', sub: 'Soleil · vent · eau · réseau' },
};

/** Centre et normale (vers le visiteur) d'un portail. */
export function portalFrame(id: PortalId) {
  const p = PORTALS[id];
  const center = new THREE.Vector3(p.pos[0], p.centerY, p.pos[2]);
  const normal = new THREE.Vector3(Math.sin(p.rotY), 0, Math.cos(p.rotY));
  return { center, normal };
}

const v = (a: THREE.Vector3): V3 => [a.x, a.y, a.z];

/** Points de passage de la caméra : devant la porte, puis à travers. */
export function portalPath(id: PortalId) {
  const { center, normal } = portalFrame(id);
  return {
    approach: v(center.clone().addScaledVector(normal, 6.2).setY(center.y + 0.2)),
    near: v(center.clone().addScaledVector(normal, 1.6)),
    through: v(center.clone().addScaledVector(normal, -4)),
    center: v(center),
  };
}

/* ── Contour d'une arche (porte Environnement) ─────────────────────────── */

export const ARCH = { w: 4.4, h: 7.2 };

/** Point du contour de l'arche, u de 0 (bas gauche) à 1 (bas droite). */
export function archPoint(u: number, w = ARCH.w, h = ARCH.h) {
  const r = w / 2;
  const side = h - r;
  const total = side * 2 + Math.PI * r;
  const d = u * total;
  if (d < side) return new THREE.Vector2(-r, d);
  if (d < side + Math.PI * r) {
    const a = Math.PI - (d - side) / r;
    return new THREE.Vector2(Math.cos(a) * r, side + Math.sin(a) * r);
  }
  return new THREE.Vector2(r, side - (d - side - Math.PI * r));
}

/**
 * Porte découpée en éclats triangulaires (éventail depuis le centre). Chaque
 * éclat porte son centre et un aléa, pour s'ouvrir comme des pétales.
 */
export function shardGeometry(outline: THREE.Vector2[], origin: THREE.Vector2, bounds: { w: number; h: number; y0: number }) {
  const r = rng(11);
  const pos: number[] = [], uv: number[] = [], cen: number[] = [], rnd: number[] = [];
  const n = outline.length;
  // Deux anneaux d'éclats : un intérieur, un extérieur, pour un motif plus fin.
  const mid = outline.map(p => origin.clone().lerp(p, 0.52 + (r() - 0.5) * 0.12));
  const pushTri = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => {
    const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3;
    const k = r();
    for (const p of [a, b, c]) {
      pos.push(p.x, p.y, 0);
      uv.push(p.x / bounds.w + 0.5, (p.y - bounds.y0) / bounds.h);
      cen.push(cx, cy, 0);
      rnd.push(k);
    }
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    pushTri(origin, mid[i], mid[j]);
    pushTri(mid[i], outline[i], outline[j]);
    pushTri(mid[i], outline[j], mid[j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 1));
  g.computeVertexNormals();
  return g;
}

/** Ruban plat en arc de cercle, avec uv (x = travers, y = long). */
export function arcRibbon(r1: number, r2: number, a0: number, a1: number, seg = 64) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const len = Math.abs(a1 - a0) * (r1 + r2) * 0.5;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const a = a0 + (a1 - a0) * t;
    pos.push(Math.cos(a) * r1, 0, Math.sin(a) * r1, Math.cos(a) * r2, 0, Math.sin(a) * r2);
    uv.push(0, t * len / (r2 - r1) * 0.35, 1, t * len / (r2 - r1) * 0.35);
    if (i < seg) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Forme de feuille (pivot à la tige, pointe vers +y). */
export function leafGeometry(len = 1, width = 0.42) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width * 0.9, len * 0.25, width * 0.7, len * 0.75, 0, len);
  s.bezierCurveTo(-width * 0.7, len * 0.75, -width * 0.9, len * 0.25, 0, 0);
  const g = new THREE.ShapeGeometry(s, 6);
  // Légère courbure le long de la nervure.
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, -Math.abs(x) * 0.35 + Math.sin((y / len) * Math.PI) * 0.08);
  }
  g.computeVertexNormals();
  return g;
}
