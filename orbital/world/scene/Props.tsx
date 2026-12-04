/**
 * Small objects living in the universe: satellites around Earth, JWST at L2,
 * Orion on its loop, probes moving along their trajectories.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BODIES } from '../data/destinations';
import { ARTEMIS_LOOP, TRAJECTORIES } from './Space';
import { useWorld } from '../state/store';

function Glow({ color, size = 0.12 }: { color: string; size?: number }) {
  return (
    <mesh>
      <sphereGeometry args={[size, 12, 12]} />
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(3)} toneMapped={false} />
    </mesh>
  );
}

function Traveller({ points, color, speed, size }: { points: THREE.Vector3[]; color: string; speed: number; size?: number }) {
  const ref = useRef<THREE.Group>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points), [points]);
  useFrame(state => {
    if (!ref.current) return;
    const reduced = useWorld.getState().settings.reducedMotion;
    const u = reduced ? 0.55 : (state.clock.elapsedTime * speed) % 1;
    ref.current.position.copy(curve.getPointAt(u));
  });
  return <group ref={ref}><Glow color={color} size={size} /></group>;
}

function SatelliteRing() {
  const ref = useRef<THREE.Group>(null);
  const sats = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ a: (i / 24) * Math.PI * 2, plane: i % 3 })), []);
  useFrame((_, dt) => { if (ref.current && !useWorld.getState().settings.reducedMotion) ref.current.rotation.y += dt * 0.08; });
  return (
    <group position={BODIES.earth.position}>
      <group ref={ref}>
        {sats.map((s, i) => {
          const tilt = (s.plane * Math.PI * 2) / 3;
          const r = 3.3;
          const p = new THREE.Vector3(Math.cos(s.a) * r, 0, Math.sin(s.a) * r).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.98).applyAxisAngle(new THREE.Vector3(0, 1, 0), tilt);
          return (
            <mesh key={i} position={p}>
              <boxGeometry args={[0.06, 0.06, 0.06]} />
              <meshBasicMaterial color={new THREE.Color('#ffd98a').multiplyScalar(2.2)} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function MiniWebb() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.4; });
  const hex = useMemo(() => new THREE.CircleGeometry(0.07, 6), []);
  return (
    <group ref={ref} position={BODIES.l2.position} rotation={[0, -0.9, 0]}>
      {[[0, 0], [0.12, 0.07], [-0.12, 0.07], [0.12, -0.07], [-0.12, -0.07], [0, 0.14], [0, -0.14]].map(([x, y], i) => (
        <mesh key={i} geometry={hex} position={[x, y + 0.12, 0.05]}>
          <meshStandardMaterial color="#ffcf6a" emissive="#ffb02e" emissiveIntensity={1.4} metalness={0.9} roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
        <planeGeometry args={[0.45, 0.45]} />
        <meshStandardMaterial color="#c9b8ff" emissive="#7a5cff" emissiveIntensity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function Props() {
  const mode = useWorld(s => s.mode);
  const focusId = useWorld(s => s.focusId);
  const nh = TRAJECTORIES.find(t => t.id === 'nh')!;
  const dart = TRAJECTORIES.find(t => t.id === 'dart')!;
  const m2020 = TRAJECTORIES.find(t => t.id === 'm2020')!;
  const showJwst = !(mode === 'discover' && focusId === 'jwst');
  return (
    <group>
      <SatelliteRing />
      {showJwst && <MiniWebb />}
      <Traveller points={ARTEMIS_LOOP} color="#ff8f6b" speed={0.03} size={0.07} />
      <Traveller points={nh.points} color="#b3a2ff" speed={0.012} size={0.15} />
      <Traveller points={dart.points} color="#7dffb2" speed={0.02} size={0.12} />
      <Traveller points={m2020.points} color="#ff8a5c" speed={0.016} size={0.12} />
    </group>
  );
}
