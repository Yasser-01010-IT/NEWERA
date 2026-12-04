/**
 * Cinematic sequences: entering a world through a portal, returning to
 * the hall, and travelling between the zones of a world.
 */

import gsap from 'gsap';
import * as THREE from 'three';
import { fx } from '../state/fx';
import { gaia, type WorldId } from '../state/store';
import { flyCurve, flyTo, rig, snap, type V3 } from './rig';
import { HALL_HOME, portalFrame, portalPath, type PortalId } from '../hall/layout';
import { returnFrame, returnOf, stationsOf } from './stations';
import { cue } from './audio';

const loaders = {
  environment: () => import('../env/EnvironmentWorld'),
  energy: () => import('../energy/EnergyWorld'),
};
const cache: Partial<Record<PortalId, Promise<unknown>>> = {};

export function preloadWorld(id: PortalId) {
  cache[id] ??= loaders[id]();
  return cache[id]!;
}

const flash = () => document.getElementById('gaia-flash');
const frames = (n = 2) => new Promise<void>(res => {
  const step = (k: number) => (k <= 0 ? res() : requestAnimationFrame(() => step(k - 1)));
  step(n);
});
const COLORS: Record<PortalId, string> = { environment: '#A3E635', energy: '#F5C96B' };

function setFlashColor(id: PortalId | 'hall') {
  const el = flash();
  if (!el) return;
  el.dataset.tone = id;
}

/** Hall → monde, à travers le portail. */
export async function enterWorld(to: PortalId) {
  const st = gaia();
  if (st.transit || st.world !== 'hall') return;
  const r = st.reduced;
  st.setHover(null);
  st.setTransit({ to, phase: 'approach' });
  rig.free = false;
  document.body.style.cursor = '';
  const mod = preloadWorld(to);
  const path = portalPath(to);
  const { center, normal } = portalFrame(to);
  const beyond: V3 = [center.x - normal.x * 20, center.y, center.z - normal.z * 20];
  fx.warpColor.set(COLORS[to]);
  setFlashColor(to);
  cue('approach');

  const tl = gsap.timeline();
  tl.add(flyTo(path.approach, path.center, { duration: 1.7 }));
  tl.call(() => { gaia().setTransit({ to, phase: 'open' }); cue('open'); });
  tl.to(fx.open, { [to]: 1, duration: r ? 0.6 : 1.7, ease: 'power2.inOut' });
  tl.call(() => gaia().setTransit({ to, phase: 'warp' }), undefined, '-=0.35');
  tl.add(() => { flyCurve([new THREE.Vector3(...rigPos()), new THREE.Vector3(...path.near), new THREE.Vector3(...path.through)], [new THREE.Vector3(...beyond)], { duration: 1.5, ease: 'power2.in' }); }, '-=0.35');
  tl.to(fx, { warp: 1, duration: r ? 0.4 : 1.3, ease: 'power2.in' }, '<');
  tl.to(flash() ?? {}, { opacity: 1, duration: 0.55, ease: 'power2.in' }, '>-0.45');
  await tl;
  await mod;

  // Changement d'univers, en plein flash.
  const rp = returnFrame(returnOf(to));
  const first = stationsOf(to)[0];
  snap(rp.out, rp.ahead);
  fx.open[to] = 0;
  fx.returnOpen = 1;
  fx.reveal = 0;
  gaia().setWorld(to, first.id);
  gaia().setTransit({ to, phase: 'arrive' });
  await frames(3);

  const tl2 = gsap.timeline();
  tl2.to(flash() ?? {}, { opacity: 0, duration: r ? 0.5 : 1.6, ease: 'power2.out' }, 0);
  tl2.to(fx, { warp: 0, duration: r ? 0.4 : 1.8, ease: 'power2.out' }, 0);
  tl2.to(fx, { reveal: 1, duration: r ? 0.6 : 3, ease: 'power2.out' }, 0);
  tl2.add(flyTo(first.pos, first.look, { duration: 3.4, ease: 'power2.inOut' }), 0.15);
  tl2.to(fx, { returnOpen: 0, duration: 1.4, ease: 'power2.inOut' }, 1);
  await tl2;
  gaia().setTransit(null);
  rig.free = true;
}

function rigPos(): V3 {
  return [rig.pos.x, rig.pos.y, rig.pos.z];
}

/** Monde → hall, par le portail de retour. */
export async function exitWorld() {
  const st = gaia();
  const from = st.world;
  if (st.transit || from === 'hall') return;
  const r = st.reduced;
  st.setFocus(null);
  st.setTransit({ to: 'hall', phase: 'approach' });
  rig.free = false;
  const rp = returnFrame(returnOf(from));
  fx.warpColor.set('#2DD4BF');
  setFlashColor('hall');
  cue('approach');

  const tl = gsap.timeline();
  tl.add(flyTo(rp.approach, rp.center, { duration: 2.2, arc: 4 }));
  tl.call(() => { gaia().setTransit({ to: 'hall', phase: 'open' }); cue('open'); });
  tl.to(fx, { returnOpen: 1, duration: r ? 0.5 : 1.2, ease: 'power2.inOut' });
  tl.add(() => { flyTo(rp.through, [rp.through[0] * 2 - rp.center[0], rp.center[1], rp.through[2] * 2 - rp.center[2]], { duration: 1.3, ease: 'power2.in' }); }, '-=0.2');
  tl.to(fx, { warp: 1, duration: r ? 0.4 : 1.2, ease: 'power2.in' }, '<');
  tl.to(flash() ?? {}, { opacity: 1, duration: 0.5, ease: 'power2.in' }, '>-0.4');
  await tl;

  // On ressort du portail du monde quitté, face au hall.
  const portal = from as PortalId;
  const { center, normal } = portalFrame(portal);
  const out = center.clone().addScaledVector(normal, -0.5);
  const ahead = center.clone().addScaledVector(normal, 20);
  snap([out.x, out.y, out.z], [ahead.x, ahead.y, ahead.z]);
  fx.open[portal] = 1;
  fx.returnOpen = 0;
  gaia().setWorld('hall', 'hall');
  gaia().setTransit({ to: 'hall', phase: 'arrive' });
  await frames(3);

  const tl2 = gsap.timeline();
  tl2.to(flash() ?? {}, { opacity: 0, duration: r ? 0.5 : 1.4, ease: 'power2.out' }, 0);
  tl2.to(fx, { warp: 0, duration: r ? 0.4 : 1.4, ease: 'power2.out' }, 0);
  tl2.add(flyTo(HALL_HOME.pos, HALL_HOME.look, { duration: 2.8 }), 0.1);
  tl2.to(fx.open, { [portal]: 0, duration: 1.6, ease: 'power2.inOut' }, 0.9);
  await tl2;
  gaia().setTransit(null);
  rig.free = true;
}

/** Voyage entre deux zones d'un même monde, en survolant le paysage. */
export function goStation(id: string) {
  const st = gaia();
  if (st.transit || st.world === 'hall') return;
  const list = stationsOf(st.world);
  const target = list.find(s => s.id === id);
  if (!target) return;
  st.setStation(id);
  const from = rig.pos.clone();
  const to = new THREE.Vector3(...target.pos);
  const look = new THREE.Vector3(...target.look);
  const pts = [from];
  const looks = [rig.look.clone()];
  if (st.world === 'environment') {
    // Survol au-dessus de la canopée ; plongée pour l'océan, remontée pour en sortir.
    const sky = from.clone().lerp(to, 0.5);
    sky.y = Math.max(from.y, to.y, 14) + 16;
    if (from.y < 0) pts.push(new THREE.Vector3(from.x, 3, from.z - 6));
    pts.push(sky);
    looks.push(sky.clone().lerp(look, 0.6).setY(sky.y - 10));
    if (to.y < 0) pts.push(new THREE.Vector3(to.x - 2, 4, to.z - 14));
  } else {
    const sky = from.clone().lerp(to, 0.5);
    sky.y = Math.max(from.y, to.y) + 12;
    pts.push(sky);
  }
  pts.push(to);
  looks.push(look);
  cue('whoosh');
  return flyCurve(pts, looks, { duration: 4.2, ease: 'power2.inOut' });
}

export const currentWorld = (): WorldId => gaia().world;
