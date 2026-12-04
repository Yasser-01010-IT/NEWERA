/**
 * Selection of an object of the world: each interactive object registers
 * its camera shot; selecting it launches the shot, "Revenir" returns to the
 * zone where it stands.
 */

import { gaia, useGaia } from '../state/store';
import { flyTo } from './rig';
import { stationsOf } from './stations';
import { cue } from './audio';

export const FOCUS_LABEL: Record<string, string> = {
  tree: 'Arbre géant',
  river: 'Rivière',
  coral: 'Récif corallien',
  glacier: 'Glacier',
  solar: 'Panneau solaire',
  wind: 'Éolienne',
  hydro: 'Centrale hydroélectrique',
  battery: 'Stockage par batteries',
  city: 'Ville intelligente',
};

interface Shot { zone: string; run: () => void }
const shots = new Map<string, Shot>();

export function registerShot(id: string, zone: string, run: () => void) {
  shots.set(id, { zone, run });
  return () => { if (shots.get(id)?.run === run) shots.delete(id); };
}

export function focusOn(id: string) {
  const st = gaia();
  const shot = shots.get(id);
  if (st.transit || st.focus === id || !shot) return;
  useGaia.setState({ station: shot.zone });
  st.setFocus(id);
  cue('focus');
  shot.run();
}

export function unfocus() {
  const st = gaia();
  if (!st.focus || st.world === 'hall') return;
  st.setFocus(null);
  const s = stationsOf(st.world).find(x => x.id === st.station) ?? stationsOf(st.world)[0];
  flyTo(s.pos, s.look, { duration: 2.6 });
}
