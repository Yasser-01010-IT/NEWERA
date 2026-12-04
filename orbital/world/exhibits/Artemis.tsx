/**
 * ARTEMIS II (April 2026). Earth–Moon free-return trajectory: Orion goes
 * round the far side of the Moon and comes back to Earth WITHOUT landing.
 * In the foreground, a detailed Orion model (capsule + European service
 * module) for the components.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { sequence, span, ease } from '../state/sequence';
import { asset } from '../lib/asset';
import { usePulse, WorldText } from './common';

// Frise : lancement 0–6, vers la Lune 6–12, survol 12–18, retour 18–24.
const EARTH = new THREE.Vector3(-3.6, 0, 0);
const MOON = new THREE.Vector3(3.6, 0, 0);
const LOOP = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-2.72, 0, -0.45), new THREE.Vector3(-1.3, 0, -0.62), new THREE.Vector3(0.4, 0, 0),
  new THREE.Vector3(2.2, 0, 0.62), new THREE.Vector3(3.5, 0, 0.72), new THREE.Vector3(4.35, 0, 0.42),
  new THREE.Vector3(4.6, 0, -0.08), new THREE.Vector3(4.25, 0, -0.58), new THREE.Vector3(3.3, 0, -0.74),
  new THREE.Vector3(2.1, 0, -0.55), new THREE.Vector3(0.4, 0, 0), new THREE.Vector3(-1.3, 0, 0.62),
  new THREE.Vector3(-2.75, 0, 0.42),
]);

function progress(t: number) {
  if (t < 6) return 0.1 * ease(span(t, 1.5, 6));
  if (t < 12) return 0.1 + 0.3 * span(t, 6, 12);
  if (t < 18) return 0.4 + 0.25 * span(t, 12, 18);
  return 0.65 + 0.35 * ease(span(t, 18, 23.5));
}

function Orion({ capsule, esm }: { capsule: THREE.Material; esm: THREE.Material }) {
  return (
    <group>
      {/* Capsule (module d'équipage) */}
      <mesh material={capsule} position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.16, 0.42, 0.42, 32]} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 0.08, 24]} />
        <meshStandardMaterial color="#2a2d34" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* Bouclier thermique */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.03, 32]} />
        <meshStandardMaterial color="#5a4632" roughness={0.8} />
      </mesh>
      {/* Module de service européen (ESM) */}
      <mesh material={esm} position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.6, 32]} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.06, 0.13, 0.18, 16, 1, true]} />
        <meshStandardMaterial color="#3a3d44" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* 4 ailes solaires en X */}
      {[0, 1, 2, 3].map(i => (
        <group key={i} rotation={[0, (i * Math.PI) / 2 + Math.PI / 4, 0]}>
          <mesh position={[1.05, -0.12, 0]}>
            <boxGeometry args={[1.25, 0.015, 0.3]} />
            <meshStandardMaterial color="#1b3a8f" metalness={0.5} roughness={0.3} emissive="#0b1e55" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Artemis() {
  const [earthTex, moonTex] = useTexture([asset('textures/earth_atmos_2048.jpg'), asset('textures/moon_1024.jpg')]);
  const ship = useRef<THREE.Group>(null);
  const detail = useRef<THREE.Group>(null);
  const noLanding = useRef<THREE.Group>(null);
  const capsule = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 0.35, roughness: 0.4, emissive: new THREE.Color('#ff8f6b'), emissiveIntensity: 0 }), []);
  const esm = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfd3dc', metalness: 0.6, roughness: 0.35, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }), []);
  usePulse(capsule, 'orion');
  usePulse(esm, 'esm');

  const N = 300;
  const { full, done } = useMemo(() => {
    const pts = LOOP.getSpacedPoints(N);
    const full = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ff8f6b', transparent: true, opacity: 0.3 }));
    const done = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color('#ffb59e').multiplyScalar(2), toneMapped: false }));
    return { full, done };
  }, []);

  useFrame((state, dt) => {
    const t = sequence.time;
    const p = progress(t);
    done.geometry.setDrawRange(0, Math.max(2, Math.floor(p * N)));
    if (ship.current) {
      ship.current.position.copy(LOOP.getPointAt(Math.min(0.999, p)));
      ship.current.lookAt(LOOP.getPointAt(Math.min(1, p + 0.01)));
      ship.current.visible = t > 1.2 && p < 0.995;
    }
    if (detail.current) detail.current.rotation.y += dt * 0.25;
    if (noLanding.current) {
      const on = t >= 12.5 && t < 19;
      noLanding.current.visible = on;
      noLanding.current.rotation.z = state.clock.elapsedTime * 0.3;
    }
  });

  return (
    <group>
      {/* Système Terre–Lune, incliné pour bien voir la boucle */}
      <group rotation={[0.55, 0, 0]} position={[0, 1.25, 0]}>
        <mesh position={EARTH} rotation={[-0.55, 2.2, 0]}>
          <sphereGeometry args={[0.95, 64, 64]} />
          <meshStandardMaterial map={earthTex} roughness={0.7} emissive="#10294d" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={MOON}>
          <sphereGeometry args={[0.32, 48, 48]} />
          <meshStandardMaterial map={moonTex} roughness={0.95} />
        </mesh>
        {/* Cercle barré autour de la Lune pendant le survol : aucun atterrissage */}
        <group ref={noLanding} position={MOON} visible={false}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.48, 0.53, 48]} />
            <meshBasicMaterial color={new THREE.Color('#ff8f6b').multiplyScalar(1.8)} transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
        <primitive object={full} />
        <primitive object={done} />
        <group ref={ship}>
          <mesh>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color={new THREE.Color('#ffd2c2').multiplyScalar(3)} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Orion en détail, au premier plan */}
      <group ref={detail} position={[0, -1.35, 1.2]} scale={0.85}>
        <Orion capsule={capsule} esm={esm} />
      </group>

      <WorldText position={[-3.6, 2.4, 0]} color="#4fe3ff" render={t => (t > 0.4 && t < 6.5 ? '01/04/2026' : null)} />
      <WorldText position={[-3.6, 1.85, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t > 0.4 && t < 6.5 ? 'Lancement SLS · 4 astronautes' : null)} />
      <WorldText position={[0, 3.2, 0]} color="#ff8f6b" render={t => (t > 1.5 ? `Jour ${Math.min(10, 1 + Math.floor(span(t, 1.5, 23.5) * 9.99))}` : null)} />
      <WorldText position={[3.6, 2.35, 0]} color="#ff8f6b" render={t => (t >= 12.5 && t < 19 ? 'SURVOL' : null)} />
      <WorldText position={[3.6, 1.8, 0]} className="ow-world-tag" color="#ff8f6b" render={t => (t >= 12.5 && t < 19 ? 'pas d’alunissage' : null)} />
      <WorldText position={[3.6, -0.2, 0]} className="ow-world-tag" color="#cfd3dc" render={t => (t >= 12.5 && t < 19 ? 'face cachée de la Lune' : null)} />
      <WorldText position={[-3.6, 2.4, 0]} color="#7dffb2" render={t => (t >= 22 ? '10/04/2026' : null)} />
      <WorldText position={[-3.6, 1.85, 0]} className="ow-world-tag" color="#7dffb2" render={t => (t >= 22 ? 'Amerrissage dans le Pacifique' : null)} />
      <WorldText position={[0, 0.25, 0.4]} className="ow-world-tag" color="#ffd27a" render={t => (t >= 6 && t < 12 ? 'Trajectoire de retour libre : la gravité lunaire fait demi-tour' : null)} />
    </group>
  );
}
