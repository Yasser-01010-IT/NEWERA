/**
 * DISCOVER mode: the exhibition appears in front of its destination, the
 * universe darkens, the object grows, the sequence plays chapter by chapter,
 * and the hotspots attached to the object open their animated infographics.
 */

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { destinationById, type Destination } from '../data/destinations';
import { useWorld } from '../state/store';
import { sequence } from '../state/sequence';
import { stageFor } from '../scene/CameraRig';
import { EXHIBIT_FRAMING } from './framing';
import { hotspotScreen } from '../state/projection';
import { Jwst } from './Jwst';
import { NewHorizons } from './NewHorizons';
import { Falcon9 } from './Falcon9';
import { Ingenuity } from './Ingenuity';
import { Artemis } from './Artemis';
import { Earth2006, MoonSites, Comet, Dart, FutureMoon, FutureMars } from './Smaller';

const COMPONENTS: Record<Destination['exhibit'], React.ComponentType> = {
  jwst: Jwst, newHorizons: NewHorizons, falcon9: Falcon9, ingenuity: Ingenuity, artemis: Artemis,
  earth2006: Earth2006, moonSites: MoonSites, comet: Comet, dart: Dart, futureMoon: FutureMoon, futureMars: FutureMars,
};

export function ExhibitStage() {
  const mode = useWorld(s => s.mode);
  const focusId = useWorld(s => s.focusId);
  const d = mode === 'discover' ? destinationById(focusId) : null;
  const group = useRef<THREE.Group>(null);
  const dome = useRef<THREE.Mesh>(null);
  const appear = useRef(0);
  const placement = useMemo(() => (d ? stageFor(d) : null), [d]);

  useEffect(() => {
    if (!d) return;
    sequence.setChapters(d.chapters);
    sequence.reset();
    appear.current = 0;
  }, [d]);

  const v = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => () => hotspotScreen.clear(), [d]);

  useFrame(({ camera, size }, dt) => {
    if (!d || !group.current) return;
    // Points d'intérêt : projection de l'ancre 3D vers l'écran
    group.current.updateWorldMatrix(true, false);
    for (const p of d.parts) {
      v.set(...p.anchor);
      group.current.localToWorld(v).project(camera);
      hotspotScreen.set(p.id, { x: (v.x + 1) / 2 * size.width, y: (1 - v.y) / 2 * size.height, visible: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 });
    }
    const st = useWorld.getState();
    // Horloge de la séquence
    if (st.playing) sequence.time = Math.min(sequence.total, sequence.time + dt);
    const { index } = sequence.locate();
    if (index !== st.chapter) useWorld.setState({ chapter: index });
    if (sequence.time >= sequence.total && st.playing) useWorld.setState({ playing: false });
    // Apparition : l'objet grandit, l'univers s'assombrit.
    appear.current = Math.min(1, appear.current + dt * (st.settings.reducedMotion ? 4 : 0.9));
    const k = 1 - Math.pow(1 - appear.current, 3);
    group.current.scale.setScalar(0.25 + 0.75 * k);
    if (dome.current) (dome.current.material as THREE.MeshBasicMaterial).opacity = 0.82 * k;
  });

  if (!d || !placement) return null;
  const Exhibit = COMPONENTS[d.exhibit];
  const framing = EXHIBIT_FRAMING[d.exhibit];
  return (
    <group>
      {/* Voile sombre : la caméra est à l'intérieur, l'univers derrière s'assombrit. */}
      <mesh ref={dome} position={placement.target} renderOrder={5}>
        <sphereGeometry args={[framing.distance * 1.9, 32, 32]} />
        <meshBasicMaterial color="#01030a" transparent opacity={0} side={THREE.BackSide} depthWrite={false} />
      </mesh>
      <group ref={group} position={placement.stage} rotation={[0, placement.facing, 0]}>
        <directionalLight position={[4, 6, 8]} intensity={2.2} color="#fff4e6" />
        <directionalLight position={[-6, 2, -4]} intensity={1.1} color="#5fb6ff" />
        <ambientLight intensity={0.25} />
        <Suspense fallback={null}><Exhibit /></Suspense>
      </group>
    </group>
  );
}
