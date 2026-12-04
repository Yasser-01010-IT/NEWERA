/**
 * Cinematic camera rig. GSAP animates `rig.pos` and `rig.look`; the
 * Director component follows these targets every frame and adds the visitor's
 * free look (drag), zoom and a slight parallax.
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { gaia } from '../state/store';

export type V3 = [number, number, number];

export const rig = {
  pos: new THREE.Vector3(0, 3.4, 16),
  look: new THREE.Vector3(0, 3.2, 0),
  /** Regard libre du visiteur (glisser) et zoom (molette). */
  yaw: 0,
  pitch: 0,
  zoom: 1,
  /** Le visiteur peut-il tourner la caméra en ce moment ? */
  free: true,
  /** Raideur du suivi (plus haut = plus collé à la trajectoire). */
  stiffness: 7,
};

let current: gsap.core.Timeline | null = null;

const dur = (d: number) => (gaia().reduced ? Math.max(0.35, d * 0.45) : d);

function resetUser(duration: number) {
  gsap.to(rig, { yaw: 0, pitch: 0, zoom: 1, duration: Math.min(duration, 1.2), ease: 'power2.out', overwrite: 'auto' });
}

export function killCamera() {
  current?.kill();
  current = null;
}

/** Place la caméra instantanément. */
export function snap(pos: V3, look: V3) {
  killCamera();
  rig.pos.set(...pos);
  rig.look.set(...look);
  rig.yaw = 0; rig.pitch = 0; rig.zoom = 1;
}

interface FlyOptions {
  duration?: number;
  ease?: string;
  /** Hauteur de l'arc décrit pendant le vol. */
  arc?: number;
}

/** Vol direct vers une position, avec un arc éventuel. */
export function flyTo(pos: V3, look: V3, { duration = 2.4, ease = 'power3.inOut', arc = 0 }: FlyOptions = {}) {
  killCamera();
  const d = dur(duration);
  resetUser(d);
  if (arc) {
    // Un vol en arc passe par un point haut placé au milieu du trajet.
    const from = rig.pos.clone();
    const to = new THREE.Vector3(...pos);
    const mid = from.clone().lerp(to, 0.5);
    mid.y = Math.max(from.y, to.y) + arc;
    return flyCurve([from, mid, to], [rig.look.clone(), new THREE.Vector3(...look)], { duration, ease });
  }
  const tl = gsap.timeline();
  tl.to(rig.pos, { x: pos[0], y: pos[1], z: pos[2], duration: d, ease }, 0);
  tl.to(rig.look, { x: look[0], y: look[1], z: look[2], duration: d, ease }, 0);
  current = tl;
  return tl;
}

/** Vol le long d'une courbe (positions) avec un regard interpolé. */
export function flyCurve(points: THREE.Vector3[], looks: THREE.Vector3[], { duration = 3, ease = 'power2.inOut' }: FlyOptions = {}) {
  killCamera();
  const d = dur(duration);
  resetUser(d);
  const path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const lookPath = looks.length > 1 ? new THREE.CatmullRomCurve3(looks, false, 'centripetal') : null;
  const p = { t: 0 };
  const tl = gsap.timeline();
  tl.to(p, {
    t: 1, duration: d, ease,
    onUpdate: () => {
      path.getPointAt(p.t, rig.pos);
      if (lookPath) lookPath.getPointAt(p.t, rig.look);
      else rig.look.copy(looks[0]);
    },
  });
  current = tl;
  return tl;
}

/** Suit une courbe en regardant devant soi (rivière, survol de la ville). */
export function followCurve(path: THREE.Curve<THREE.Vector3>, { duration = 8, ahead = 0.06, lift = 2.5, ease = 'sine.inOut' } = {}) {
  killCamera();
  const d = dur(duration);
  resetUser(d);
  const p = { t: 0 };
  const tmp = new THREE.Vector3();
  const tl = gsap.timeline();
  tl.to(p, {
    t: 1, duration: d, ease,
    onUpdate: () => {
      path.getPointAt(Math.min(1, p.t), rig.pos);
      rig.pos.y += lift;
      path.getPointAt(Math.min(1, p.t + ahead), tmp);
      rig.look.copy(tmp);
    },
  });
  current = tl;
  return tl;
}
