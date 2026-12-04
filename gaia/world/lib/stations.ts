/**
 * Camera stations and return portals of the two worlds. Kept outside the
 * worlds (loaded on demand) so the transition knows where to arrive.
 */

import * as THREE from 'three';
import type { V3 } from './rig';
import { CLEARING, terrainHeight } from '../env/terrain';

export interface Station { id: string; label: string; pos: V3; look: V3 }

export const ENV_STATIONS: Station[] = [
  { id: 'forest', label: 'Forêt tropicale', pos: [-15, 8, 31], look: [3, 6.5, 4] },
  { id: 'ocean', label: 'Océan', pos: [-7, -6, 99], look: [4, -11.5, 116] },
  { id: 'glacier', label: 'Glacier', pos: [-26, 31, -44], look: [0, 19, -98] },
];

export const ENERGY_STATIONS: Station[] = [
  { id: 'overview', label: 'Paysage énergétique', pos: [-6, 34, 72], look: [8, 0, -6] },
  { id: 'production', label: 'Production', pos: [-58, 22, 40], look: [-22, 4, -26] },
  { id: 'city', label: 'Ville intelligente', pos: [12, 20, 62], look: [40, 4, 28] },
];

export interface ReturnPortal { pos: V3; rotY: number }

function facing(from: [number, number], to: [number, number]) {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}

const envGate: [number, number] = [CLEARING.x - 5, CLEARING.z + 5];
export const ENV_RETURN: ReturnPortal = {
  pos: [envGate[0], terrainHeight(envGate[0], envGate[1], false), envGate[1]],
  rotY: facing(envGate, [ENV_STATIONS[0].pos[0], ENV_STATIONS[0].pos[2]]),
};

export const ENERGY_RETURN: ReturnPortal = { pos: [-10, 0, 54], rotY: facing([-10, 54], [-6, 20]) };

export const RETURN_SIZE = { r: 1.9, y: 2.3 };

/** Repère du portail de retour : centre, normale, points d'approche. */
export function returnFrame(rp: ReturnPortal) {
  const center = new THREE.Vector3(rp.pos[0], rp.pos[1] + RETURN_SIZE.y, rp.pos[2]);
  const normal = new THREE.Vector3(Math.sin(rp.rotY), 0, Math.cos(rp.rotY));
  const v = (a: THREE.Vector3): V3 => [a.x, a.y, a.z];
  return {
    center: v(center),
    out: v(center.clone().addScaledVector(normal, 0.6)),
    ahead: v(center.clone().addScaledVector(normal, 30).setY(center.y)),
    approach: v(center.clone().addScaledVector(normal, 7).setY(center.y + 0.6)),
    through: v(center.clone().addScaledVector(normal, -3.5)),
  };
}

export const stationsOf = (world: 'environment' | 'energy') => (world === 'environment' ? ENV_STATIONS : ENERGY_STATIONS);
export const returnOf = (world: 'environment' | 'energy') => (world === 'environment' ? ENV_RETURN : ENERGY_RETURN);
