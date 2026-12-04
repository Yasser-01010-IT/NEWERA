/**
 * INGENUITY. Mars landscape, Perseverance rover, helicopter with
 * counter-rotating rotors. Automatic sequence (first flight on 19 April
 * 2021: takeoff, hover, landing), then the visitor takes the controls:
 * keyboard arrows / WASD, Space = climb, Shift = descend, or the buttons.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sequence, span, ease } from '../state/sequence';
import { useWorld } from '../state/store';
import { heli, input, pilot } from './ingenuityPilot';
import { hash, Particles, Terrain, usePulse, WorldText } from './common';

const METERS_PER_UNIT = 1.7; // 1,8 unité ≈ 3 m, l'altitude du premier vol
const MAX_Y = 3.2;
const MAX_R = 3.6;


function autoState(t: number) {
  let y = 0;
  if (t >= 4 && t < 5) y = 0.3 * span(t, 4, 5);
  else if (t >= 5 && t < 7) y = 0.3 + 1.5 * ease(span(t, 5, 7));
  else if (t >= 7 && t < 11) y = 1.8;
  else if (t >= 11 && t < 13.5) y = 1.8 * (1 - ease(span(t, 11, 13.5)));
  const yaw = (Math.PI / 2) * ease(span(t, 7.5, 10));
  const spin = t < 13.5 ? Math.min(1, span(t, 0.5, 3.5)) : 1 - span(t, 13.5, 15.5);
  return { y, yaw, spin };
}

function Rover() {
  const wheel = useMemo(() => new THREE.CylinderGeometry(0.11, 0.11, 0.09, 16).rotateX(Math.PI / 2), []);
  return (
    <group position={[2.6, 0, -1.2]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.95, 0.22, 0.6]} />
        <meshStandardMaterial color="#e8e2d6" metalness={0.3} roughness={0.55} />
      </mesh>
      <mesh position={[-0.55, 0.42, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.1, 0.12, 0.3, 14]} />
        <meshStandardMaterial color="#3b3f47" metalness={0.6} roughness={0.4} />
      </mesh>
      {[-0.36, 0, 0.36].flatMap(x => [-0.36, 0.36].map(z => (
        <mesh key={`${x},${z}`} geometry={wheel} position={[x, 0.11, z]}>
          <meshStandardMaterial color="#2a2c31" roughness={0.8} />
        </mesh>
      )))}
      <mesh position={[0.32, 0.75, 0.18]}>
        <boxGeometry args={[0.04, 0.6, 0.04]} />
        <meshStandardMaterial color="#d9d4ca" />
      </mesh>
      <mesh position={[0.34, 1.08, 0.18]}>
        <boxGeometry args={[0.2, 0.1, 0.12]} />
        <meshStandardMaterial color="#d9d4ca" metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[0.45, 1.08, 0.18]}>
        <sphereGeometry args={[0.03, 10, 10]} />
        <meshBasicMaterial color={new THREE.Color('#4fe3ff').multiplyScalar(2)} toneMapped={false} />
      </mesh>
      {/* Bras robotique */}
      <mesh position={[0.62, 0.42, -0.1]} rotation={[0, 0, -0.3]}>
        <boxGeometry args={[0.36, 0.035, 0.035]} />
        <meshStandardMaterial color="#d9d4ca" />
      </mesh>
    </group>
  );
}

function Rocks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 46;
  useEffect(() => {
    const m = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = hash(i, 1) * Math.PI * 2;
      const r = 1.3 + hash(i, 2) * 4.2;
      const s = 0.04 + Math.pow(hash(i, 3), 3) * 0.32;
      m.position.set(Math.cos(a) * r, s * 0.3 - (r / 6) ** 2 * 0.6, Math.sin(a) * r);
      m.rotation.set(hash(i, 4) * 3, hash(i, 5) * 3, 0);
      m.scale.set(s, s * 0.7, s * (0.8 + hash(i, 6) * 0.5));
      m.updateMatrix();
      ref.current!.setMatrixAt(i, m.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#6e3420" roughness={0.95} flatShading />
    </instancedMesh>
  );
}

export function Ingenuity() {
  const body = useRef<THREE.Group>(null);
  const rotorTop = useRef<THREE.Group>(null);
  const rotorBottom = useRef<THREE.Group>(null);
  const blur = useRef<THREE.Mesh>(null);
  const rotorMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8dbe2', metalness: 0.4, roughness: 0.4, emissive: new THREE.Color('#ff7a4f'), emissiveIntensity: 0 }), []);
  const solarMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#16264f', metalness: 0.5, roughness: 0.3, emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0 }), []);
  usePulse(rotorMat, 'rotors');
  usePulse(solarMat, 'solar');

  useEffect(() => {
    Object.assign(heli, { x: 0, y: 0, z: 0, yaw: 0, spin: 0, vx: 0, vy: 0, vz: 0 });
    pilot.active = false;
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const st = useWorld.getState();
    if (pilot.active && st.playing) pilot.active = false; // le visiteur a relancé la séquence
    if (pilot.active) {
      const wantsSpin = input.y > 0 || heli.y > 0.01 || input.x !== 0 || input.z !== 0;
      pilot.idle = wantsSpin ? 0 : pilot.idle + dt;
      heli.spin = Math.min(1, Math.max(0, heli.spin + (pilot.idle < 1.5 ? dt * 0.8 : -dt * 0.6)));
      const canFly = heli.spin > 0.85;
      const k = 1 - Math.exp(-dt * 3);
      heli.vx += ((canFly && heli.y > 0.05 ? input.x * 1.3 : 0) - heli.vx) * k;
      heli.vz += ((canFly && heli.y > 0.05 ? input.z * 1.3 : 0) - heli.vz) * k;
      heli.vy += ((canFly ? input.y * 1.0 : 0) - (input.y === 0 && heli.y > 0 ? 0.08 : 0) - heli.vy) * k;
      heli.x += heli.vx * dt; heli.z += heli.vz * dt; heli.y += heli.vy * dt;
      const r = Math.hypot(heli.x, heli.z);
      if (r > MAX_R) { heli.x *= MAX_R / r; heli.z *= MAX_R / r; }
      heli.y = Math.min(MAX_Y, Math.max(0, heli.y));
      if (Math.abs(heli.vx) + Math.abs(heli.vz) > 0.05) heli.yaw += (Math.atan2(heli.vx, heli.vz) - heli.yaw) * 0.04;
    } else {
      const a = autoState(sequence.time);
      heli.x += (0 - heli.x) * 0.1; heli.z += (0 - heli.z) * 0.1;
      heli.y = a.y; heli.yaw = a.yaw; heli.spin = a.spin;
    }
    if (body.current) {
      body.current.position.set(heli.x, heli.y, heli.z);
      body.current.rotation.set(heli.vz * 0.12, heli.yaw, -heli.vx * 0.12);
    }
    const speed = heli.spin * 38 * dt;
    if (rotorTop.current) rotorTop.current.rotation.y += speed;
    if (rotorBottom.current) rotorBottom.current.rotation.y -= speed;
    if (blur.current) (blur.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, heli.spin - 0.5) * 0.35;
  });

  const blade = useMemo(() => new THREE.BoxGeometry(1.2, 0.012, 0.07), []);
  const leg = useMemo(() => new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), []);

  return (
    <group>
      <Terrain radius={6.5} color="#c0643a" dark="#3b170b" height={0.3} seed={4.2} />
      <Rocks />
      <Rover />
      {/* Zone d'envol : « Wright Brothers Field » */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.55, 0.6, 40]} />
        <meshBasicMaterial color={new THREE.Color('#ffd27a').multiplyScalar(1.4)} transparent opacity={0.6} toneMapped={false} />
      </mesh>

      <group ref={body}>
        {/* Pieds */}
        {[0, 1, 2, 3].map(i => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <mesh key={i} geometry={leg} position={[Math.cos(a) * 0.2, 0.28, Math.sin(a) * 0.2]} rotation={[Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]}>
              <meshStandardMaterial color="#c9ccd3" metalness={0.5} roughness={0.4} />
            </mesh>
          );
        })}
        {/* Fuselage (boîte isolée) */}
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[0.26, 0.2, 0.22]} />
          <meshStandardMaterial color="#e6d7a8" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Mât */}
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.62, 8]} />
          <meshStandardMaterial color="#9aa1ad" metalness={0.7} roughness={0.3} />
        </mesh>
        <group ref={rotorBottom} position={[0, 0.86, 0]}>
          <mesh geometry={blade} material={rotorMat} />
        </group>
        <group ref={rotorTop} position={[0, 1.0, 0]}>
          <mesh geometry={blade} material={rotorMat} rotation={[0, Math.PI / 2, 0]} />
        </group>
        <mesh ref={blur} position={[0, 0.93, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.6, 40]} />
          <meshBasicMaterial color="#e8ecf5" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        {/* Panneau solaire au sommet */}
        <mesh material={solarMat} position={[0, 1.24, 0]}>
          <boxGeometry args={[0.38, 0.02, 0.2]} />
        </mesh>
        <WorldText position={[0.75, 0.75, 0]} className="ow-world-tag" color="#ffd27a" render={() => (heli.y > 0.02 || pilot.active ? `Altitude ${(heli.y * METERS_PER_UNIT).toFixed(1).replace('.', ',')} m` : null)} />
      </group>

      {/* Poussière soulevée par les pales */}
      <Particles count={120} size={0.35} color="#d58a5c" opacity={0.45} update={(i, seed, time, out) => {
        if (heli.spin < 0.55 || heli.y > 1.3) return false;
        const phase = (performance.now() / 1000 * 0.7 + seed) % 1;
        const a = seed * 77.3;
        const r = 0.35 + phase * (1.6 - heli.y);
        out.set(heli.x + Math.cos(a) * r, 0.04 + phase * 0.25, heli.z + Math.sin(a) * r);
        return true;
      }} />

      <WorldText position={[2.4, 2.7, 0]} color="#ff7a4f" render={t => (t < 11 && !pilot.active ? (t < 5 ? `${Math.round(Math.min(1, span(t, 0.5, 3.5)) * 2400)} tr/min` : '19/04/2021') : null)} />
      <WorldText position={[2.4, 2.15, 0]} className="ow-world-tag" color="#ff7a4f" render={t => (t < 11 && !pilot.active ? (t < 5 ? 'vitesse des pales' : '1er vol motorisé sur une autre planète · 39,1 s') : null)} />
      <WorldText position={[2.4, 2.7, 0]} color="#ffd27a" render={t => (t >= 11 && t < 16.5 && !pilot.active ? `${Math.round(span(t, 11.5, 15) * 72)} vols` : null)} />
      <WorldText position={[2.4, 2.15, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t >= 11 && t < 16.5 && !pilot.active ? '5 prévus · 72 réalisés' : null)} />
    </group>
  );
}
