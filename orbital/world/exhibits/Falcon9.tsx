/**
 * FALCON 9. Allumage → décollage → séparation → retour → atterrissage.
 * Simplified but faithful model: first stage with 9 Merlin engines
 * (octaweb), grid fins, 4 legs that deploy, second stage, Dragon capsule.
 * At the end, the second stage + Dragon reappear as a hologram so every
 * component can still be explored.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sequence, span, ease, easeOut } from '../state/sequence';
import { isReduced, Particles, usePulse, WorldText } from './common';

// Frise : allumage 0–4, décollage 4–9, séparation 9–14, retour 14–20, atterrissage 20–26.
const T = { ignite: [1.2, 3.6], rise: [4, 9], meco: 9.2, upper: [9.6, 13.5], flip: [10.5, 12.5], boost: [12.5, 13.8], flipBack: [14, 15.5], fins: [11, 12.5], entry: [16, 17.6], landBurn: [21, 25.5], legs: [21.5, 23.5], touch: 25.5 } as const;
const BODY_R = 0.185;
const PIVOT = 2.3; // centre de rotation du premier étage
const LANDED_Y = 0.45; // hauteur quand il repose sur ses jambes

function rocketY(t: number) {
  if (t < T.rise[0]) return 0;
  if (t < 9) return 1.4 * Math.pow(span(t, ...T.rise), 2);
  if (t < 14) return 1.4 + 0.3 * span(t, 9, 14);
  if (t < 20) return 1.7 - 0.7 * span(t, 14, 20);
  return 1.0 - (1.0 - LANDED_Y) * easeOut(span(t, 20, T.touch));
}

/** Intensité des moteurs du premier étage (0 = éteints). */
function boosterThrust(t: number) {
  if (t < T.meco) return t < T.ignite[0] ? 0 : Math.min(1, span(t, ...T.ignite) * 1.4);
  if (t >= T.boost[0] && t < T.boost[1]) return 0.7;
  if (t >= T.entry[0] && t < T.entry[1]) return 0.8;
  if (t >= T.landBurn[0] && t < T.touch) return 0.65;
  return 0;
}

function Flame({ thrust, scale = 1 }: { thrust: { current: number }; scale?: number }) {
  const outer = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.17, 1.2, 20, 1, true);
    g.rotateX(Math.PI); // pointe vers le bas…
    g.translate(0, -0.6, 0); // …base contre la tuyère
    return g;
  }, []);
  useFrame(state => {
    const k = thrust.current;
    const flicker = 0.85 + Math.sin(state.clock.elapsedTime * 47) * 0.08 + Math.sin(state.clock.elapsedTime * 31) * 0.07;
    [outer.current, inner.current].forEach((m, i) => {
      if (!m) return;
      m.visible = k > 0.02;
      const s = (i ? 0.55 : 1) * scale;
      m.scale.set(s * (0.7 + 0.3 * k), s * k * flicker * (i ? 0.7 : 1), s * (0.7 + 0.3 * k));
    });
  });
  return (
    <group>
      <mesh ref={outer} geometry={geo}>
        <meshBasicMaterial color={new THREE.Color('#ff8a3d').multiplyScalar(2.2)} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={inner} geometry={geo}>
        <meshBasicMaterial color={new THREE.Color('#fff2c4').multiplyScalar(3)} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function Falcon9() {
  const rocket = useRef<THREE.Group>(null);
  const booster = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const fins = useRef<(THREE.Group | null)[]>([]);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const streaks = useRef<THREE.InstancedMesh>(null);
  const thrust = useRef(0);
  const mvac = useRef(0);

  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f1f3f7', metalness: 0.25, roughness: 0.42 }), []);
  const black = useMemo(() => new THREE.MeshStandardMaterial({ color: '#15171c', metalness: 0.4, roughness: 0.5 }), []);
  const engineMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3b3f47', metalness: 0.85, roughness: 0.3, emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0 }), []);
  const finMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4f58', metalness: 0.8, roughness: 0.35, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }), []);
  const legMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1d2027', metalness: 0.5, roughness: 0.5, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }), []);
  // Second étage + Dragon : matériaux transparents pour s'effacer puis revenir en hologramme.
  const upperMats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: '#f1f3f7', metalness: 0.25, roughness: 0.42, transparent: true, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }),
    dark: new THREE.MeshStandardMaterial({ color: '#1a1d24', metalness: 0.5, roughness: 0.5, transparent: true, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }),
    dragon: new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 0.3, roughness: 0.35, transparent: true, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }),
  }), []);
  usePulse(engineMat, 'engines');
  usePulse(finMat, 'fins');
  usePulse(legMat, 'legs');
  usePulse(upperMats.dragon, 'dragon', 0, 1.2);

  const streakCount = 36;
  const streakSeeds = useMemo(() => Array.from({ length: streakCount }, (_, i) => ({ a: (i / streakCount) * Math.PI * 2 + Math.random(), r: 1.1 + Math.random() * 2.2, y: Math.random() })), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(state => {
    const t = sequence.time;
    const reduced = isReduced();
    thrust.current = boosterThrust(t);
    mvac.current = t >= 10 && t < 13 ? 0.6 : 0;

    if (rocket.current) {
      rocket.current.position.y = rocketY(t);
      // Légère vibration pendant l'allumage et le décollage
      const shake = !reduced && t > T.ignite[0] && t < 7 ? 0.012 * thrust.current : 0;
      rocket.current.position.x = shake ? (Math.random() - 0.5) * shake : 0;
      rocket.current.position.z = shake ? (Math.random() - 0.5) * shake : 0;
    }
    if (booster.current) {
      const flip = Math.PI * ease(span(t, ...T.flip)) + Math.PI * ease(span(t, ...T.flipBack));
      booster.current.rotation.z = flip;
    }
    if (upper.current) {
      const hologram = t >= T.touch + 0.1;
      const s = span(t, ...T.upper);
      upper.current.position.y = hologram ? 0 : 3.2 * s * s;
      upper.current.position.x = hologram ? 0 : 0.6 * s * s;
      const fade = hologram ? 0.32 + 0.06 * Math.sin(state.clock.elapsedTime * 2) : 1 - span(t, 11.8, 13.5);
      upper.current.visible = fade > 0.01;
      Object.values(upperMats).forEach(m => {
        m.opacity = fade;
        m.depthWrite = !hologram;
        if (hologram && m !== upperMats.dragon) m.emissiveIntensity = 0.9;
        else if (!hologram && m !== upperMats.dragon) m.emissiveIntensity = 0;
      });
    }
    const finOpen = ease(span(t, ...T.fins));
    fins.current.forEach(f => { if (f) f.rotation.z = (1 - finOpen) * Math.PI / 2; });
    const legOpen = ease(span(t, ...T.legs));
    legs.current.forEach(l => { if (l) l.rotation.z = -2.45 * legOpen; });

    // Traînées de vitesse : vers le bas pendant la montée, vers le haut pendant la chute.
    if (streaks.current) {
      const up = t >= T.rise[0] + 1 && t < T.meco + 0.6;
      const down = t >= 14.5 && t < 21;
      const speed = up ? -6 * span(t, 5, 8) : down ? 4 : 0;
      streaks.current.visible = speed !== 0 && !reduced;
      streakSeeds.forEach((s, i) => {
        const y = ((s.y * 9 + state.clock.elapsedTime * speed) % 9 + 9) % 9 - 1;
        dummy.position.set(Math.cos(s.a) * s.r, y, Math.sin(s.a) * s.r);
        dummy.scale.set(1, 0.6 + Math.abs(speed) * 0.12, 1);
        dummy.updateMatrix();
        streaks.current!.setMatrixAt(i, dummy.matrix);
      });
      streaks.current.instanceMatrix.needsUpdate = true;
    }
  });

  const engineGeo = useMemo(() => new THREE.CylinderGeometry(0.028, 0.05, 0.14, 14, 1, true), []);
  const enginePositions = useMemo(() => [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * Math.PI * 2) * 0.12, Math.sin((i / 8) * Math.PI * 2) * 0.12])], []);

  return (
    <group>
      {/* Aire de lancement / d'atterrissage */}
      <group position={[0, -0.16, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.6, 48]} />
          <meshStandardMaterial color="#2c3038" metalness={0.2} roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
          <ringGeometry args={[1.1, 1.18, 48]} />
          <meshBasicMaterial color={new THREE.Color('#ffd27a').multiplyScalar(1.5)} toneMapped={false} />
        </mesh>
        {[0, 1].map(i => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, Math.PI / 4 + i * Math.PI / 2]} position={[0, 0.006, 0]}>
            <planeGeometry args={[1.5, 0.08]} />
            <meshBasicMaterial color={new THREE.Color('#ffd27a').multiplyScalar(1.5)} toneMapped={false} />
          </mesh>
        ))}
      </group>

      <group ref={rocket}>
        {/* Premier étage, pivot en son centre pour le retournement */}
        <group position={[0, PIVOT, 0]}>
          <group ref={booster}>
            <group position={[0, -PIVOT, 0]}>
              <mesh material={white} position={[0, 2.3, 0]}>
                <cylinderGeometry args={[BODY_R, BODY_R, 4.4, 32]} />
              </mesh>
              {/* Bande noire de l'interétage */}
              <mesh material={black} position={[0, 4.7, 0]}>
                <cylinderGeometry args={[BODY_R * 1.005, BODY_R * 1.005, 0.4, 32]} />
              </mesh>
              {/* Logo stylisé */}
              <mesh position={[0, 2.6, BODY_R + 0.002]}>
                <planeGeometry args={[0.06, 1.4]} />
                <meshBasicMaterial color="#1a2b55" />
              </mesh>
              {/* Octaweb : 9 moteurs Merlin */}
              <mesh material={black} position={[0, 0.08, 0]}>
                <cylinderGeometry args={[BODY_R, BODY_R * 0.92, 0.08, 32]} />
              </mesh>
              {enginePositions.map(([x, z], i) => (
                <mesh key={i} geometry={engineGeo} material={engineMat} position={[x, -0.03, z]} />
              ))}
              <group position={[0, -0.1, 0]}><Flame thrust={thrust} /></group>
              {/* Ailerons en grille */}
              {[0, 1, 2, 3].map(i => (
                <group key={i} rotation={[0, (i * Math.PI) / 2 + Math.PI / 4, 0]}>
                  <group ref={el => { fins.current[i] = el; }} position={[BODY_R, 4.35, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <mesh material={finMat} position={[0.11, 0, 0]}>
                      <boxGeometry args={[0.22, 0.02, 0.2]} />
                    </mesh>
                    {[-0.06, 0, 0.06].map(z => (
                      <mesh key={z} material={black} position={[0.11, 0.012, z]}>
                        <boxGeometry args={[0.2, 0.005, 0.008]} />
                      </mesh>
                    ))}
                  </group>
                </group>
              ))}
              {/* Jambes d'atterrissage (repliées le long du corps) */}
              {[0, 1, 2, 3].map(i => (
                <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
                  <group ref={el => { legs.current[i] = el; }} position={[BODY_R + 0.015, 0.25, 0]}>
                    <mesh material={legMat} position={[0, 0.55, 0]}>
                      <boxGeometry args={[0.035, 1.1, 0.07]} />
                    </mesh>
                    <mesh material={legMat} position={[0, 1.1, 0]}>
                      <boxGeometry args={[0.07, 0.04, 0.12]} />
                    </mesh>
                  </group>
                </group>
              ))}
            </group>
          </group>
        </group>

        {/* Second étage + Dragon */}
        <group ref={upper}>
          <mesh material={upperMats.body} position={[0, 5.37, 0]}>
            <cylinderGeometry args={[BODY_R, BODY_R, 0.95, 32]} />
          </mesh>
          <group position={[0, 4.88, 0]}><Flame thrust={mvac} scale={0.6} /></group>
          <mesh material={upperMats.dark} position={[0, 6.0, 0]}>
            <cylinderGeometry args={[BODY_R, BODY_R, 0.3, 32]} />
          </mesh>
          <mesh material={upperMats.dragon} position={[0, 6.45, 0]}>
            <cylinderGeometry args={[0.1, BODY_R, 0.6, 32]} />
          </mesh>
          <mesh material={upperMats.dark} position={[0, 6.8, 0]}>
            <sphereGeometry args={[0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      </group>

      {/* Fumée au sol (décollage et atterrissage) */}
      <Particles count={160} size={0.7} color="#d9dbe2" opacity={0.55} update={(i, seed, t, out) => {
        const launch = t > 2 && t < 10;
        const land = t > 23.5 && t < 28;
        if (!launch && !land) return false;
        const local = launch ? t - 2 : t - 23.5;
        const phase = (local * 0.35 + seed) % 1;
        if (local < phase * 3) return false;
        const a = seed * 91.7;
        const r = 0.3 + phase * 2.6;
        out.set(Math.cos(a) * r, -0.1 + phase * 0.5 + Math.sin(seed * 13) * 0.1, Math.sin(a) * r);
        return true;
      }} />

      <instancedMesh ref={streaks} args={[undefined, undefined, streakCount]} frustumCulled={false} visible={false}>
        <boxGeometry args={[0.012, 0.9, 0.012]} />
        <meshBasicMaterial color={new THREE.Color('#bfe9ff').multiplyScalar(1.6)} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* Chiffres dans l'espace */}
      <WorldText position={[1.7, 3.2, 0]} color="#ffd27a" render={t => (t > 0.3 && t < T.rise[0] ? `T−${Math.max(0, Math.ceil(T.rise[0] - t))}` : null)} />
      <WorldText position={[1.8, 4.6, 0]} color="#f3f6fb" render={t => (t >= T.rise[0] && t < 9.5 ? `${Math.round(span(t, T.rise[0], 9.2) ** 2 * 65)} km` : null)} />
      <WorldText position={[1.8, 3.8, 0]} className="ow-world-tag" color="#f3f6fb" render={t => (t >= T.rise[0] && t < 9.5 ? 'altitude (≈ 65 km à la séparation)' : null)} />
      <WorldText position={[-2, 6.2, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t >= 9.6 && t < 13 ? '2e étage → orbite' : null)} />
      <WorldText position={[1.9, 2.8, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t >= T.flip[0] && t < 14 ? 'Retournement' : t >= 14 && t < 20 ? 'Freinage · ailerons déployés' : null)} />
      <WorldText position={[1.9, 2.1, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t >= T.legs[0] && t < T.touch ? 'Jambes déployées' : null)} />
      <WorldText position={[2.4, 2.2, 0]} color="#7dffb2" render={t => (t >= T.touch ? '21/12/2015' : null)} />
      <WorldText position={[2.4, 1.6, 0]} className="ow-world-tag" color="#7dffb2" render={t => (t >= T.touch ? '1er atterrissage d’un premier étage orbital' : null)} />
      <WorldText position={[-1.4, 6.4, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t >= T.touch + 0.1 ? 'Vue assemblée (hologramme)' : null)} />
    </group>
  );
}
