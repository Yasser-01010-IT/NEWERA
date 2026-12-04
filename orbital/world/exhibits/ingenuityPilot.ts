/** Shared state of the Ingenuity helicopter: 3D scene ↔ flight controls (interface). */

import { useWorld } from '../state/store';

export const heli = { x: 0, y: 0, z: 0, yaw: 0, spin: 0, vx: 0, vy: 0, vz: 0 };
export const input = { x: 0, y: 0, z: 0 };
export const pilot = { active: false, idle: 0 };

/** The visitor takes the controls: the automatic sequence stops. */
export function takeControl() {
  if (!pilot.active) {
    pilot.active = true;
    useWorld.setState({ playing: false });
  }
  pilot.idle = 0;
}
