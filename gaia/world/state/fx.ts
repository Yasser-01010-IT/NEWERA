/**
 * Mutable animation values, driven by GSAP and read every frame by the
 * scene. They live outside React so a transition never causes a re-render.
 */

import * as THREE from 'three';

export const fx = {
  /** Ouverture des portails du hall (0 fermé → 1 ouvert). */
  open: { environment: 0, energy: 0 } as Record<'environment' | 'energy', number>,
  /** Ouverture du portail de retour dans les mondes. */
  returnOpen: 0,
  /** Traînées de lumière autour de la caméra pendant la traversée. */
  warp: 0,
  /** Couleur du flash de traversée. */
  warpColor: new THREE.Color('#A3E635'),
  /** Révélation progressive du monde d'arrivée (0 → 1). */
  reveal: 1,
};

/** Uniformes partagés par tous les shaders. */
export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
};
