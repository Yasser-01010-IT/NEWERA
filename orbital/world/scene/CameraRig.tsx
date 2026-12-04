/**
 * Cinematic camera: intro, flights to destinations, discover mode, recenter.
 * camera-controls (via drei) provides damping, drag to rotate, scroll / pinch
 * to zoom, and one-finger rotation on mobile.
 */

import { useEffect, useRef } from 'react';
import { CameraControls } from '@react-three/drei';
import * as THREE from 'three';
import { destinationById, type Destination } from '../data/destinations';
import { useWorld } from '../state/store';
import { markerPosition } from './Markers';
import { EXHIBIT_FRAMING } from '../exhibits/framing';

export const HOME = { position: new THREE.Vector3(6, 26, 54), target: new THREE.Vector3(10, -3, 2) };
const INTRO_START = { position: new THREE.Vector3(-30, 95, 190), target: new THREE.Vector3(0, 0, 0) };

/** Où se place une exposition (scène) et d'où la caméra la regarde. */
export function stageFor(d: Destination) {
  const dir = new THREE.Vector3(...d.approach).normalize();
  const framing = EXHIBIT_FRAMING[d.exhibit];
  const stage = new THREE.Vector3(...d.position).add(dir.clone().multiplyScalar(d.radius + framing.gap));
  const target = stage.clone().add(new THREE.Vector3(0, framing.lift, 0));
  const cam = target.clone().add(dir.clone().multiplyScalar(framing.distance)).add(new THREE.Vector3(0, framing.distance * 0.12, 0));
  // L'exposition fait face à la caméra (rotation autour de l'axe vertical seulement).
  const facing = Math.atan2(dir.x, dir.z);
  return { stage, target, cam, facing };
}

/** Écran en portrait : on recule la caméra pour garder tout le cadre. */
const portraitFactor = () => {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect >= 1.2 ? 1 : THREE.MathUtils.clamp(1.2 / aspect, 1, 2.3) ** 0.85;
};
const pullBack = (cam: THREE.Vector3, target: THREE.Vector3, k: number) => target.clone().add(cam.clone().sub(target).multiplyScalar(k));
const home = () => {
  const k = portraitFactor();
  if (k === 1) return HOME;
  // En portrait, on recentre aussi vers le système Terre–Lune.
  const shift = new THREE.Vector3(6, 1, 2);
  return { position: pullBack(HOME.position, HOME.target, k).add(shift), target: HOME.target.clone().add(shift) };
};

function focusView(d: Destination) {
  const dir = new THREE.Vector3(...d.approach).normalize();
  const target = markerPosition(d).add(new THREE.Vector3(0, -0.2, 0));
  const distance = d.radius * 3.4 + 3.2;
  return { target, cam: new THREE.Vector3(...d.position).add(dir.multiplyScalar(distance)).add(new THREE.Vector3(0, d.radius * 0.6, 0)) };
}

export function CameraRig() {
  const ref = useRef<CameraControls>(null);
  const mode = useWorld(s => s.mode);
  const focusId = useWorld(s => s.focusId);
  const recenterTick = useWorld(s => s.recenterTick);
  const reduced = useWorld(s => s.settings.reducedMotion);

  const fly = (pos: THREE.Vector3, target: THREE.Vector3, smooth = 0.9) => {
    const c = ref.current;
    if (!c) return Promise.resolve();
    c.smoothTime = reduced ? 0.05 : smooth;
    return c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, !reduced);
  };

  // Intro : du lointain vers la vue d'ensemble.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.setLookAt(INTRO_START.position.x, INTRO_START.position.y, INTRO_START.position.z, INTRO_START.target.x, INTRO_START.target.y, INTRO_START.target.z, false);
    const timer = window.setTimeout(() => {
      if (useWorld.getState().mode !== 'intro') return; // lien direct vers une destination
      fly(home().position, home().target, 1.6).then(() => useWorld.getState().endIntro());
      window.setTimeout(() => useWorld.getState().endIntro(), reduced ? 200 : 4500);
    }, reduced ? 0 : 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = ref.current;
    if (!c || mode === 'intro') return;
    const d = destinationById(focusId);
    if (mode === 'universe' || !d) {
      c.minDistance = 2; c.maxDistance = 230;
      fly(home().position, home().target, 1.1);
    } else if (mode === 'focus') {
      c.minDistance = 1.2; c.maxDistance = 230;
      const v = focusView(d);
      fly(pullBack(v.cam, v.target, portraitFactor()), v.target, 0.95);
    } else if (mode === 'discover') {
      const s = stageFor(d);
      const framing = EXHIBIT_FRAMING[d.exhibit];
      c.minDistance = framing.distance * 0.35; c.maxDistance = framing.distance * 2.2 * portraitFactor();
      // Sur grand écran, l'objet est décalé vers la droite : la colonne de chiffres reste à gauche.
      const wide = window.innerWidth > 900;
      const dir = s.cam.clone().sub(s.target).normalize();
      const right = new THREE.Vector3().crossVectors(dir.clone().negate(), new THREE.Vector3(0, 1, 0)).normalize();
      const shift = right.multiplyScalar(wide ? -framing.distance * 0.14 : 0);
      fly(pullBack(s.cam, s.target, portraitFactor()).add(shift), s.target.clone().add(shift), 1.0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, focusId, recenterTick]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      draggingSmoothTime={0.18}
      dollySpeed={0.6}
      truckSpeed={1.2}
      maxPolarAngle={Math.PI * 0.92}
    />
  );
}
