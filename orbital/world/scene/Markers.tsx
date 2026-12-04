/**
 * Interactive destinations: pulsing beacon, label anchored in space, animated
 * year, hover / click / double-click handling, dimming outside the selected
 * year.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import { BODIES, DESTINATIONS, KIND_LABEL, type Destination } from '../data/destinations';

/** Groupes de destinations proches : vus de loin, une seule étiquette les résume. */
const CLUSTERS = [
  { head: 'earth', center: new THREE.Vector3(...BODIES.earth.position), radius: 8, title: 'Système Terre–Lune' },
  { head: 'mars', center: new THREE.Vector3(...BODIES.mars.position), radius: 4, title: 'Mars' },
];
const FAR = 30;
const clusterOf = (d: Destination) => CLUSTERS.find(c => c.center.distanceTo(new THREE.Vector3(...d.position)) < c.radius);
const membersOf = (head: string) => DESTINATIONS.filter(d => clusterOf(d)?.head === head).length;
const tmp = new THREE.Vector3();
import { tourRunning, useWorld } from '../state/store';
import { TOUR_IDS } from '../data/tour';

export const markerPosition = (d: Destination): THREE.Vector3 => {
  const p = new THREE.Vector3(...d.position);
  return d.radius >= 0.5 ? p.add(new THREE.Vector3(0, d.radius + 0.55, 0)) : p;
};

function CountYear({ to, run }: { to: number; run: boolean }) {
  const [value, setValue] = useState(run ? to - 12 : to);
  useEffect(() => {
    if (!run) { setValue(to); return; }
    let raf = 0;
    const start = performance.now();
    const from = to - 12;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setValue(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return <>{value}</>;
}

function Marker({ d }: { d: Destination }) {
  const hoverId = useWorld(s => s.hoverId);
  const focusId = useWorld(s => s.focusId);
  const mode = useWorld(s => s.mode);
  const year = useWorld(s => s.year);
  const discovered = useWorld(s => s.discovered.includes(d.id));
  const { setHover, focus, discover } = useWorld.getState();
  const ring = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const hovered = hoverId === d.id;
  const focused = focusId === d.id;
  // Visite guidée : seule l'étape en cours reste active, les autres s'effacent.
  const tourTarget = useWorld(s => (tourRunning(s.tour.status) ? TOUR_IDS[s.tour.index] : null));
  const locked = tourTarget !== null && tourTarget !== d.id;
  const inYear = !locked && (year === null || d.years.includes(year));
  const hidden = mode === 'discover' || mode === 'intro';
  const position = markerPosition(d);
  const color = new THREE.Color(d.color);
  const cluster = clusterOf(d);
  const isHead = cluster?.head === d.id;
  const label = useRef<HTMLDivElement>(null);
  const beacon = useRef<THREE.Group>(null);

  useFrame(state => {
    const t = state.clock.elapsedTime;
    // Taille constante à l'écran, quelle que soit la distance de la caméra.
    if (beacon.current) beacon.current.scale.setScalar(THREE.MathUtils.clamp(state.camera.position.distanceTo(position) / 26, 0.22, 1.6));
    if (label.current && cluster) {
      const far = state.camera.position.distanceTo(tmp.copy(cluster.center)) > FAR && !hovered && !focused;
      const yearSel = useWorld.getState().year !== null;
      const value = !far ? 'near' : yearSel ? (inYear ? 'near' : 'member') : isHead ? 'head' : 'member';
      if (label.current.dataset.far !== value) label.current.dataset.far = value;
    }
    const reduced = useWorld.getState().settings.reducedMotion;
    const pulse = reduced ? 0.5 : (t * 0.8 + d.position[0] * 0.01) % 1;
    const base = (hovered || focused ? 1.5 : 1) * (inYear ? 1 : 0.6);
    if (ring.current) {
      ring.current.scale.setScalar(base * (0.6 + pulse * 1.4));
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * (inYear ? 0.9 : 0.15);
    }
    if (ring2.current) {
      ring2.current.scale.setScalar(base);
      ring2.current.rotation.z = t * 0.6;
      (ring2.current.material as THREE.MeshBasicMaterial).opacity = inYear ? 0.95 : 0.2;
    }
    if (core.current) {
      core.current.scale.setScalar(base * (1 + Math.sin(t * 3) * 0.08));
      (core.current.material as THREE.MeshBasicMaterial).opacity = inYear ? 1 : 0.25;
    }
  });

  if (hidden) return null;
  const tone = d.kind;
  return (
    <group ref={beacon} position={position}>
      <Billboard>
        <mesh ref={ring}>
          <ringGeometry args={[0.32, 0.36, 48]} />
          <meshBasicMaterial color={color.clone().multiplyScalar(2)} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        <mesh ref={ring2}>
          <ringGeometry args={[0.2, 0.235, 6, 1, 0, Math.PI * 1.6]} />
          <meshBasicMaterial color={color.clone().multiplyScalar(2.5)} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        <mesh ref={core}>
          <circleGeometry args={[0.09, 24]} />
          <meshBasicMaterial color={color.clone().multiplyScalar(3)} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        {/* Zone de clic généreuse */}
        <mesh
          onClick={e => { e.stopPropagation(); if (locked) return; focused ? discover(d.id) : focus(d.id); }}
          onDoubleClick={e => { e.stopPropagation(); if (!locked) discover(d.id); }}
          onPointerOver={e => { e.stopPropagation(); if (locked) return; setHover(d.id); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHover(null); document.body.style.cursor = ''; }}
        >
          <circleGeometry args={[0.6, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </Billboard>
      <Html position={[0, 0.55, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={label} className={`ow-label ${hovered || focused ? 'on' : ''} ${inYear ? '' : 'dim'} ${locked ? 'locked' : ''}`} data-kind={tone} style={{ ['--c' as string]: d.color }}>
          <span className="ow-label-year"><CountYear to={d.year} run={hovered || focused} /></span>
          <span className="ow-label-title">{d.title}{discovered ? <i aria-label="découvert"> ✓</i> : null}</span>
          {isHead && cluster && <span className="ow-label-cluster">{cluster.title}<small>{membersOf(d.id)} destinations · approchez</small></span>}
          {(hovered || focused) && <span className="ow-label-sub">{d.subtitle}</span>}
          {(hovered || focused) && tone !== 'history' && <span className="ow-label-kind">{KIND_LABEL[tone]}</span>}
        </div>
      </Html>
      {focused && mode === 'focus' && !tourTarget && (
        <Html position={[0, -0.7, 0]} center zIndexRange={[30, 0]}>
          <button className="ow-enter" onClick={() => discover(d.id)}>
            Découvrir <span aria-hidden="true">▸</span><small>double-clic</small>
          </button>
        </Html>
      )}
    </group>
  );
}

export function Markers() {
  return <>{DESTINATIONS.map(d => <Marker key={d.id} d={d} />)}</>;
}
