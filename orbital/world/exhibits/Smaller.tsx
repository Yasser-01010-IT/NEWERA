/**
 * Shorter exhibitions: Earth 2006 (Falcon 1, Galileo), lunar landing
 * sites, comet 67P (Philae), DART, future Moon (projection + fiction),
 * Mars 2046 (fiction). All are driven by the same sequence clock.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { sequence, span, ease, easeOut } from '../state/sequence';
import { asset } from '../lib/asset';
import { activePart, hash, Particles, Tag, Terrain, usePulse, valueNoise, WorldText } from './common';

const glowColor = (c: string, k = 2) => new THREE.Color(c).multiplyScalar(k);

/** Épingle lumineuse posée sur une sphère. */
function Pin({ dir, radius, color, show, part }: { dir: THREE.Vector3; radius: number; color: string; show: (t: number) => boolean; part?: string }) {
  const g = useRef<THREE.Group>(null);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), [dir]);
  useFrame(state => {
    if (!g.current) return;
    const on = show(sequence.time);
    const s = on ? 1 + (part && activePart() === part ? 0.35 * Math.sin(state.clock.elapsedTime * 6) : 0) : 0;
    g.current.scale.setScalar(THREE.MathUtils.lerp(g.current.scale.x, s, 0.12));
  });
  return (
    <group ref={g} position={dir.clone().normalize().multiplyScalar(radius)} quaternion={q} scale={0}>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.36, 6]} />
        <meshBasicMaterial color={glowColor(color)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <sphereGeometry args={[0.055, 14, 14]} />
        <meshBasicMaterial color={glowColor(color, 3)} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.06, 0.1, 24]} />
        <meshBasicMaterial color={glowColor(color)} toneMapped={false} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ═══ TERRE 2006 ═══════════════════════════════════════════════════ */
export function Earth2006() {
  const [day, clouds] = useTexture([asset('textures/earth_atmos_2048.jpg'), asset('textures/earth_clouds_1024.png')]);
  const globe = useRef<THREE.Group>(null);
  const rocket = useRef<THREE.Group>(null);
  const planes = useRef<THREE.Group>(null);
  const sats = useRef<THREE.InstancedMesh>(null);
  const R = 1.5;
  const satCount = 24;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const satMat = useMemo(() => new THREE.MeshBasicMaterial({ color: glowColor('#9ff1ff', 1.3), toneMapped: false }), []);

  useFrame((_, dt) => {
    const t = sequence.time;
    if (globe.current) globe.current.rotation.y += dt * 0.08;
    // Falcon 1 : trois échecs, puis l'orbite au 4e essai (chapitre 7–14 s)
    if (rocket.current) {
      const local = t - 7;
      const attempt = Math.min(3, Math.floor(Math.max(0, local) / 1.6));
      const k = attempt < 3 ? (local - attempt * 1.6) / 1.6 : Math.min(1, (local - 4.8) / 2.2);
      rocket.current.visible = local > 0 && t < 14.5;
      const alt = attempt < 3 ? Math.sin(Math.min(1, k) * Math.PI) * 0.5 : easeOut(Math.max(0, k)) * 1.1;
      const angle = -0.6 + (attempt < 3 ? 0 : Math.max(0, k) * 1.4);
      const r = R + 0.05 + alt;
      rocket.current.position.set(Math.cos(angle + 2.2) * r, Math.sin(angle + 2.2) * r, 0.5);
      rocket.current.rotation.z = angle + 2.2 - Math.PI / 2 + (attempt < 3 ? 0 : -Math.max(0, k) * 1.2);
    }
    // Galileo : 3 plans orbitaux inclinés à 56°, satellites qui apparaissent un à un
    if (sats.current && planes.current) {
      const shown = Math.floor(span(t, 14.3, 19.5) * satCount);
      planes.current.visible = t > 14;
      for (let i = 0; i < satCount; i++) {
        const plane = i % 3;
        const a = (Math.floor(i / 3) / 8) * Math.PI * 2 + t * 0.25;
        const v = new THREE.Vector3(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6);
        v.applyAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(56));
        v.applyAxisAngle(new THREE.Vector3(0, 1, 0), (plane * Math.PI * 2) / 3);
        dummy.position.copy(v);
        dummy.scale.setScalar(i < shown ? 1 : 0.0001);
        dummy.updateMatrix();
        sats.current.setMatrixAt(i, dummy.matrix);
      }
      sats.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group rotation={[0.12, 0, 0.41]}><group ref={globe}>
        <mesh>
          <sphereGeometry args={[R, 64, 64]} />
          <meshStandardMaterial map={day} roughness={0.7} emissive="#10294d" emissiveIntensity={0.25} />
        </mesh>
        <mesh scale={1.012}>
          <sphereGeometry args={[R, 64, 64]} />
          <meshStandardMaterial map={clouds} alphaMap={clouds} transparent depthWrite={false} opacity={0.8} />
        </mesh>
      </group></group>
      <mesh scale={1.1}>
        <sphereGeometry args={[R, 48, 48]} />
        <meshBasicMaterial color="#4fa8ff" transparent opacity={0.05} side={THREE.BackSide} />
      </mesh>
      <group ref={rocket}>
        <mesh>
          <cylinderGeometry args={[0.03, 0.03, 0.26, 10]} />
          <meshStandardMaterial color="#f1f3f7" />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <coneGeometry args={[0.035, 0.18, 10]} />
          <meshBasicMaterial color={glowColor('#ffb347', 2.5)} toneMapped={false} />
        </mesh>
      </group>
      <group ref={planes} visible={false}>
        {[0, 1, 2].map(p => (
          <mesh key={p} quaternion={new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (p * Math.PI * 2) / 3, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(56) + Math.PI / 2, 0, 0)))}>
            <torusGeometry args={[2.6, 0.006, 6, 120]} />
            <meshBasicMaterial color={glowColor('#4fe3ff', 1.2)} transparent opacity={0.5} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={sats} args={[undefined, undefined, satCount]} material={satMat} frustumCulled={false}>
        <boxGeometry args={[0.045, 0.045, 0.045]} />
      </instancedMesh>
      <WorldText position={[0, 2.2, 0]} color="#4fe3ff" render={t => (t < 7 ? `${Math.round(1940 + easeOut(span(t, 0.3, 3)) * 66)}` : null)} />
      <WorldText position={[0, -2.1, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t < 7 ? 'Une nouvelle ère d’exploration' : null)} />
      <WorldText position={[2.4, 2.2, 0]} color="#f3f6fb" render={t => {
        if (t < 7 || t >= 14) return null;
        const n = Math.min(4, 1 + Math.floor((t - 7) / 1.6));
        return `Essai ${n} ${n < 4 ? '✕' : '✓'}`;
      }} />
      <WorldText position={[2.4, 1.65, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t >= 11.8 && t < 14 ? '28/09/2008 · Falcon 1 en orbite' : null)} />
      <WorldText position={[2.4, 2.2, 0]} color="#4fe3ff" render={t => (t >= 14.3 ? `${Math.floor(span(t, 14.3, 19.5) * 24)} satellites` : null)} />
      <WorldText position={[2.4, 1.65, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t >= 14.3 ? 'Galileo · 3 plans inclinés à 56°' : null)} />
    </group>
  );
}

/* ═══ SITES LUNAIRES ═══════════════════════════════════════════════ */
const MOON_R = 1.6;
const site = (lat: number, lon: number) => {
  const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
};
// Coordonnées sélénographiques réelles (approchées). Longitude 0 = face visible (+z).
const SITES = {
  change4: site(-45.4, 177.6),
  change6: site(-41.6, -153.9),
  chandrayaan: site(-69.4, 32.3),
  blueghost: site(18.6, 61.8),
};

export function MoonSites() {
  const map = useTexture(asset('textures/moon_1024.jpg'));
  const moon = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = sequence.time;
    if (!moon.current) return;
    // Montre la face cachée pendant le chapitre 2, puis revient vers la face visible.
    const toFar = ease(span(t, 7, 9)) - ease(span(t, 13, 15));
    moon.current.rotation.y = -toFar * (Math.PI - 0.35) - 0.25;
    moon.current.rotation.x = 0.15;
  });
  return (
    <group>
      <group ref={moon}>
        {/* Texture tournée pour que la longitude 0 (face visible) regarde +z */}
        <mesh rotation={[0, -Math.PI / 2, 0]}>
          <sphereGeometry args={[MOON_R, 96, 96]} />
          <meshStandardMaterial map={map} roughness={0.95} />
        </mesh>
        <Pin dir={SITES.change4} radius={MOON_R} color="#ffd27a" show={t => t > 1.5} />
        <Pin dir={SITES.chandrayaan} radius={MOON_R} color="#4fe3ff" show={t => t > 3} part="chandrayaan" />
        <Pin dir={SITES.change6} radius={MOON_R} color="#ff8f6b" show={t => t > 8} part="change6" />
        <Pin dir={SITES.blueghost} radius={MOON_R} color="#7dffb2" show={t => t > 14.5} part="blueghost" />
      </group>
      <WorldText position={[2.6, 1.9, 0]} color="#ffd27a" render={t => (t > 1.5 && t < 7 ? '2019' : null)} />
      <WorldText position={[2.6, 1.35, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t > 1.5 && t < 7 ? 'Chang’e 4 · 1er atterrissage sur la face cachée' : null)} />
      <WorldText position={[2.6, 0.8, 0]} className="ow-world-tag" color="#4fe3ff" render={t => (t > 3 && t < 7 ? '2023 · Chandrayaan-3 près du pôle Sud' : null)} />
      <WorldText position={[2.6, 1.9, 0]} color="#ff8f6b" render={t => (t >= 8 && t < 14 ? '2024' : null)} />
      <WorldText position={[2.6, 1.35, 0]} className="ow-world-tag" color="#ff8f6b" render={t => (t >= 8 && t < 14 ? 'FACE CACHÉE · échantillons rapportés' : null)} />
      <WorldText position={[2.6, 1.9, 0]} color="#7dffb2" render={t => (t >= 14.5 ? '2025' : null)} />
      <WorldText position={[2.6, 1.35, 0]} className="ow-world-tag" color="#7dffb2" render={t => (t >= 14.5 ? 'Blue Ghost · atterrisseur privé' : null)} />
    </group>
  );
}

/* ═══ COMÈTE 67P ═══════════════════════════════════════════════════ */
function lumpy(radius: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(radius, 5);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = valueNoise(v.x * 2.4 + seed, v.y * 2.4 + v.z * 1.7) * 0.25 + valueNoise(v.x * 6 + seed, v.z * 6 - v.y) * 0.08;
    v.multiplyScalar(0.86 + n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function Comet() {
  const body = useRef<THREE.Group>(null);
  const rosetta = useRef<THREE.Group>(null);
  const philae = useRef<THREE.Group>(null);
  const big = useMemo(() => lumpy(1.0, 1.3), []);
  const small = useMemo(() => lumpy(0.68, 7.1), []);
  const rock = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4744', roughness: 1, flatShading: true }), []);
  const rosettaMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9b45a', metalness: 0.8, roughness: 0.3, emissive: new THREE.Color('#a7f0ff'), emissiveIntensity: 0 }), []);
  const philaeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d0d4dc', metalness: 0.5, roughness: 0.35, emissive: new THREE.Color('#a7f0ff'), emissiveIntensity: 0 }), []);
  usePulse(rosettaMat, 'rosetta');
  usePulse(philaeMat, 'philae');
  // Point de contact et point d'arrêt, trouvés sur la vraie surface du noyau.
  const surface = useRef<{ touch: THREE.Vector3; stop: THREE.Vector3 } | null>(null);
  const findSurface = (x: number, z: number) => {
    const parent = body.current!.parent!;
    const origin = parent.localToWorld(new THREE.Vector3(x, 6, z));
    const down = parent.localToWorld(new THREE.Vector3(x, 0, z)).sub(origin).normalize();
    const hit = new THREE.Raycaster(origin, down).intersectObject(body.current!, true)[0];
    return hit ? parent.worldToLocal(hit.point.clone()).add(new THREE.Vector3(0, 0.07, 0)) : new THREE.Vector3(x, 0.8, z);
  };

  useFrame(() => {
    const t = sequence.time;
    if (!surface.current && body.current) {
      body.current.updateWorldMatrix(true, true);
      surface.current = { touch: findSurface(-0.25, 0.45), stop: findSurface(-0.8, 0.55) };
    }
    const TOUCH = surface.current?.touch ?? new THREE.Vector3(-0.3, 0.8, 0.5);
    const STOP = surface.current?.stop ?? new THREE.Vector3(-0.85, 0.6, 0.6);
    if (rosetta.current) {
      const k = easeOut(span(t, 0, 5.5));
      rosetta.current.position.set(THREE.MathUtils.lerp(5, 2.0, k), THREE.MathUtils.lerp(2.2, 1.15, k), 0);
    }
    if (philae.current) {
      philae.current.visible = t > 6.3;
      const p = philae.current.position;
      if (t < 8.5) {
        // Descente depuis Rosetta (≈ 7 h dans la réalité)
        const k = span(t, 6.3, 8.5);
        p.lerpVectors(new THREE.Vector3(1.9, 1.05, 0), TOUCH, k);
      } else {
        // Deux rebonds, puis arrêt contre une falaise
        const k = span(t, 8.5, 12.2);
        const bounce = k < 0.7 ? Math.abs(Math.sin((k / 0.7) * Math.PI)) * 0.9 : Math.abs(Math.sin(((k - 0.7) / 0.3) * Math.PI)) * 0.15;
        p.lerpVectors(TOUCH, STOP, k);
        p.y += bounce;
      }
    }
  });

  return (
    <group>
      {/* Noyau en forme de « canard » : deux lobes */}
      <group ref={body} rotation={[0.3, 0, 0.35]}>
        <mesh geometry={big} material={rock} position={[0.2, -0.25, 0]} scale={[1.2, 0.9, 1]} />
        <mesh geometry={small} material={rock} position={[-0.6, 0.65, 0.15]} />
        <mesh material={rock} position={[-0.2, 0.25, 0.08]} scale={[0.4, 0.42, 0.42]} geometry={small} />
      </group>
      {/* Jets de gaz et coma */}
      <Particles count={140} size={0.3} color="#bfefff" opacity={0.35} additive update={(i, seed, _t, out) => {
        const phase = (performance.now() / 1000 * 0.18 + seed) % 1;
        const jet = Math.floor(seed * 3);
        const dir = [new THREE.Vector3(0.3, 1, 0.2), new THREE.Vector3(-0.8, 0.6, 0.3), new THREE.Vector3(0.9, -0.2, 0.5)][jet];
        out.copy(dir).normalize().multiplyScalar(0.9 + phase * 3.2);
        out.x += (hash(i, 1) - 0.5) * phase * 1.2;
        out.y += (hash(i, 2) - 0.5) * phase * 1.2;
        return true;
      }} />
      <group ref={rosetta}>
        <mesh material={rosettaMat}><boxGeometry args={[0.28, 0.24, 0.24]} /></mesh>
        {[-1, 1].map(s => (
          <mesh key={s} position={[0, 0, s * 0.95]}>
            <boxGeometry args={[0.2, 0.01, 1.5]} />
            <meshStandardMaterial color="#1b3a8f" metalness={0.5} roughness={0.3} emissive="#0b1e55" emissiveIntensity={0.5} />
          </mesh>
        ))}
        <mesh position={[0.2, 0.08, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <sphereGeometry args={[0.14, 16, 6, 0, Math.PI * 2, 0, 0.8]} />
          <meshStandardMaterial color="#e6e8ee" side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={philae} visible={false}>
        <mesh material={philaeMat}><boxGeometry args={[0.13, 0.1, 0.13]} /></mesh>
        {[0, 1, 2].map(i => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.08, -0.08, Math.sin(a) * 0.08]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}>
              <cylinderGeometry args={[0.006, 0.006, 0.12, 4]} />
              <meshStandardMaterial color="#c9ccd3" />
            </mesh>
          );
        })}
      </group>
      <WorldText position={[0.3, 2.6, 0]} color="#a7f0ff" render={t => (t < 6 ? `${Math.round(easeOut(span(t, 0.3, 4)) * 10)} ans` : null)} />
      <WorldText position={[0.3, 2.05, 0]} className="ow-world-tag" color="#a7f0ff" render={t => (t < 6 ? 'de voyage pour Rosetta (2004 → 2014)' : null)} />
      <WorldText position={[0.3, 2.6, 0]} color="#ffd27a" render={t => (t >= 8.5 ? `${Math.min(2, Math.floor(span(t, 8.5, 11.8) * 2.4))} rebond${span(t, 8.5, 11.8) * 2.4 >= 2 ? 's' : ''}` : null)} />
      <WorldText position={[0.3, 2.05, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t >= 6.3 ? '12/11/2014 · Philae, 1er atterrissage sur une comète' : null)} />
      <WorldText position={[0.4, -1.75, 0.3]} className="ow-world-tag" color="#a7f0ff" render={() => '67P/Tchourioumov-Guérassimenko · ≈ 4 km'} />
    </group>
  );
}

/* ═══ DART ═════════════════════════════════════════════════════════ */
export function Dart() {
  const dimorphos = useRef<THREE.Mesh>(null);
  const probe = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Mesh>(null);
  const before = useRef<THREE.Mesh>(null);
  const after = useRef<THREE.Mesh>(null);
  const didymos = useMemo(() => lumpy(0.95, 3.3), []);
  const moonlet = useMemo(() => lumpy(0.3, 9.1), []);
  const rock = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6f6a62', roughness: 1, flatShading: true }), []);
  const probeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9dde5', metalness: 0.6, roughness: 0.3, emissive: new THREE.Color('#7dffb2'), emissiveIntensity: 0 }), []);
  usePulse(probeMat, 'probe');
  const IMPACT_T = 6.4;
  const R0 = 2.2, R1 = 2.02;
  const ringBefore = useMemo(() => new THREE.TorusGeometry(R0, 0.008, 6, 160).rotateX(Math.PI / 2), []);
  const ringAfter = useMemo(() => new THREE.TorusGeometry(R1, 0.012, 6, 160).rotateX(Math.PI / 2), []);
  const impactPoint = new THREE.Vector3(R0, 0, 0);

  useFrame(state => {
    const t = sequence.time;
    const r = t < IMPACT_T ? R0 : THREE.MathUtils.lerp(R0, R1, ease(span(t, 11.5, 14)));
    const omega = 0.45 * (R0 / r) ** 1.5;
    const a = (t - IMPACT_T) * omega;
    dimorphos.current?.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r);
    if (probe.current) {
      probe.current.visible = t < IMPACT_T;
      const k = span(t, 0, IMPACT_T);
      probe.current.position.lerpVectors(new THREE.Vector3(7.5, 1.4, 3.2), impactPoint, k * k * (3 - 2 * k) * 0.3 + k * 0.7);
      probe.current.lookAt(impactPoint);
    }
    if (flash.current) {
      const f = t >= IMPACT_T ? Math.exp(-(t - IMPACT_T) * 2.2) : 0;
      flash.current.visible = f > 0.01;
      flash.current.scale.setScalar(0.3 + (1 - f) * 1.4);
      (flash.current.material as THREE.MeshBasicMaterial).opacity = f;
    }
    if (before.current) before.current.visible = t >= 11;
    if (after.current) {
      after.current.visible = t >= 11.5;
      (after.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.4 * Math.sin(state.clock.elapsedTime * 3) * (activePart() === 'orbit' ? 1 : 0.3);
    }
  });

  return (
    <group>
      <mesh geometry={didymos} material={rock} />
      <mesh ref={dimorphos} geometry={moonlet} material={rock} />
      <mesh geometry={ringBefore}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.18} />
      </mesh>
      <mesh ref={before} geometry={ringBefore} visible={false}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} />
      </mesh>
      <mesh ref={after} geometry={ringAfter} visible={false}>
        <meshBasicMaterial color={glowColor('#7dffb2', 1.8)} transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <group ref={probe}>
        <mesh material={probeMat}><boxGeometry args={[0.16, 0.16, 0.2]} /></mesh>
        {/* Panneaux solaires déroulés (ROSA) */}
        {[-1, 1].map(s => (
          <mesh key={s} position={[s * 0.42, 0, 0]}>
            <boxGeometry args={[0.6, 0.01, 0.16]} />
            <meshStandardMaterial color="#1b3a8f" metalness={0.5} roughness={0.3} emissive="#0b1e55" emissiveIntensity={0.5} />
          </mesh>
        ))}
      </group>
      <mesh ref={flash} position={impactPoint} visible={false}>
        <sphereGeometry args={[0.5, 24, 24]} />
        <meshBasicMaterial color={glowColor('#fff4d6', 3)} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* Éjectas */}
      <Particles count={180} size={0.12} color="#e8dcc4" opacity={0.8} update={(i, seed, t, out) => {
        if (t < IMPACT_T || t > IMPACT_T + 9) return false;
        const k = t - IMPACT_T;
        const dir = new THREE.Vector3(1 + hash(i, 1) * 0.8, (hash(i, 2) - 0.5) * 1.4, (hash(i, 3) - 0.5) * 1.4).normalize();
        out.copy(impactPoint).addScaledVector(dir, (0.3 + seed * 1.2) * Math.sqrt(k) * 1.1);
        return true;
      }} />
      <WorldText position={[2.6, 1.8, 0]} color="#7dffb2" render={t => (t < IMPACT_T ? `${(span(t, 0, IMPACT_T) * 22000).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} km/h` : null)} />
      <WorldText position={[2.6, 1.25, 0]} className="ow-world-tag" color="#7dffb2" render={t => (t < IMPACT_T ? 'vitesse d’impact ≈ 22 000 km/h' : null)} />
      <WorldText position={[2.6, 1.8, 0]} color="#fff4d6" render={t => (t >= IMPACT_T && t < 11 ? 'IMPACT' : null)} />
      <WorldText position={[2.6, 1.25, 0]} className="ow-world-tag" color="#fff4d6" render={t => (t >= IMPACT_T && t < 11 ? '26/09/2022' : null)} />
      <WorldText position={[0, 1.9, 0]} color="#7dffb2" render={t => {
        if (t < 11.5) return null;
        const m = Math.round(55 - easeOut(span(t, 11.8, 15)) * 32);
        return `11 h ${m < 10 ? '0' : ''}${m}`;
      }} />
      <WorldText position={[0, 1.35, 0]} className="ow-world-tag" color="#7dffb2" render={t => (t >= 11.5 ? 'orbite raccourcie de 32 minutes' : null)} />
      <WorldText position={[-0.6, -1.85, 0]} className="ow-world-tag" color="#cfd3dc" render={() => 'Didymos et sa petite lune Dimorphos'} />
    </group>
  );
}

/* ═══ LUNE DU FUTUR (projection puis fiction) ══════════════════════ */
function Habitat({ position, grow }: { position: [number, number, number]; grow: (t: number) => number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => { if (g.current) g.current.scale.setScalar(Math.max(0.0001, grow(sequence.time))); });
  return (
    <group ref={g} position={position} scale={0.0001}>
      <mesh>
        <sphereGeometry args={[0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#8d8a84" roughness={1} flatShading />
      </mesh>
      <mesh position={[0.5, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.13, 0.13, 0.3, 16]} />
        <meshStandardMaterial color="#d9dde5" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0.66, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <circleGeometry args={[0.08, 16]} />
        <meshBasicMaterial color={glowColor('#ffd27a', 2)} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function FutureMoon() {
  const earthTex = useTexture(asset('textures/earth_atmos_2048.jpg'));
  const lander = useRef<THREE.Group>(null);
  const ice = useRef<THREE.Mesh>(null);
  useFrame(state => {
    const t = sequence.time;
    if (lander.current) lander.current.position.y = 2.4 * (1 - easeOut(span(t, 0.5, 4)));
    if (ice.current) (ice.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.25 * Math.sin(state.clock.elapsedTime * 2) * (activePart() === 'ice' ? 2 : 1);
  });
  return (
    <group>
      <Terrain radius={6} color="#9a978f" dark="#2a2926" height={0.25} seed={11} />
      {/* Cratère polaire avec glace */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.6, 0.02, 0.4]}>
        <ringGeometry args={[0.45, 0.6, 40]} />
        <meshStandardMaterial color="#5d5b56" roughness={1} />
      </mesh>
      <mesh ref={ice} rotation={[-Math.PI / 2, 0, 0]} position={[1.6, 0.025, 0.4]}>
        <circleGeometry args={[0.45, 40]} />
        <meshBasicMaterial color={glowColor('#8fe9ff', 1.4)} transparent opacity={0.4} toneMapped={false} />
      </mesh>
      {/* Atterrisseur (projection) */}
      <group ref={lander} position={[-1.6, 2.4, -0.6]}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.22, 0.26, 0.9, 16]} />
          <meshStandardMaterial color="#e9ecf2" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <coneGeometry args={[0.22, 0.32, 16]} />
          <meshStandardMaterial color="#e9ecf2" metalness={0.4} roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map(i => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}>
              <cylinderGeometry args={[0.015, 0.015, 0.3, 6]} />
              <meshStandardMaterial color="#c9ccd3" />
            </mesh>
          );
        })}
      </group>
      {/* Habitats imaginés (fiction) */}
      <Habitat position={[0, 0, 0]} grow={t => easeOut(span(t, 6.5, 8.5))} />
      <Habitat position={[-0.4, 0, 1.2]} grow={t => 0.7 * easeOut(span(t, 7.5, 9.5))} />
      <Habitat position={[0.9, 0, -1.1]} grow={t => 0.8 * easeOut(span(t, 8.5, 10.5))} />
      {/* La Terre dans le ciel lunaire */}
      <mesh position={[-3.5, 3.4, -5]}>
        <sphereGeometry args={[0.55, 40, 40]} />
        <meshStandardMaterial map={earthTex} emissive="#1a3a6a" emissiveIntensity={0.4} />
      </mesh>
      <WorldText position={[-1.6, 2.3, -0.6]} color="#d9b45a" render={t => (t > 0.5 && t < 6.5 ? '≈ 2028' : null)} />
      <Tag position={[-1.6, 1.75, -0.6]} color="#d9b45a" text="PROJECTION · retour annoncé" show={t => t > 0.5 && t < 6.5} />
      <WorldText position={[0.4, 2.0, 0]} color="#ff8f6b" render={t => (t >= 6.5 ? '2040' : null)} />
      <Tag position={[0.4, 1.45, 0]} color="#ff8f6b" text="FICTION · scénario imaginé par le musée" show={t => t >= 6.5} />
    </group>
  );
}

/* ═══ MARS 2046 (fiction) ══════════════════════════════════════════ */
export function FutureMars() {
  const dome = useRef<THREE.Mesh>(null);
  const plants = useRef<THREE.InstancedMesh>(null);
  const shield = useRef<THREE.Mesh>(null);
  const domeMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#cfefff', transmission: 0, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, emissive: new THREE.Color('#7dffb2'), emissiveIntensity: 0, side: THREE.DoubleSide, depthWrite: false }), []);
  usePulse(domeMat, 'dome', 0.05, 0.4);
  useFrame(state => {
    const t = sequence.time;
    if (dome.current) dome.current.scale.setScalar(Math.max(0.0001, easeOut(span(t, 0.5, 3))));
    if (plants.current) {
      const m = new THREE.Object3D();
      const g = easeOut(span(t, 2.5, 6));
      for (let i = 0; i < 40; i++) {
        const a = hash(i, 9) * Math.PI * 2, r = Math.sqrt(hash(i, 8)) * 0.9;
        m.position.set(Math.cos(a) * r, 0.08 * g, Math.sin(a) * r);
        m.scale.set(1, Math.max(0.0001, g * (0.6 + hash(i, 7) * 0.8)), 1);
        m.updateMatrix();
        plants.current.setMatrixAt(i, m.matrix);
      }
      plants.current.instanceMatrix.needsUpdate = true;
    }
    if (shield.current) {
      const on = t >= 7.5;
      shield.current.visible = on;
      (shield.current.material as THREE.MeshBasicMaterial).opacity = (0.12 + 0.06 * Math.sin(state.clock.elapsedTime * 3)) * (activePart() === 'radiation' ? 2 : 1);
    }
  });
  return (
    <group>
      <Terrain radius={6} color="#b8572f" dark="#3a150a" height={0.3} seed={21} />
      <mesh ref={dome} material={domeMat} scale={0.0001}>
        <sphereGeometry args={[1.1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <instancedMesh ref={plants} args={[undefined, undefined, 40]}>
        <coneGeometry args={[0.06, 0.18, 6]} />
        <meshBasicMaterial color={glowColor('#5dff8f', 1.4)} toneMapped={false} />
      </instancedMesh>
      {/* Habitats enterrés */}
      <Habitat position={[-2.2, 0, -0.6]} grow={t => easeOut(span(t, 1, 3))} />
      <Habitat position={[2.1, 0, -0.9]} grow={t => 0.8 * easeOut(span(t, 1.5, 3.5))} />
      {/* Panneaux solaires */}
      {[-1, 0, 1].map(i => (
        <mesh key={i} position={[i * 0.75 + 0.2, 0.25, 1.9]} rotation={[-0.9, 0, 0]}>
          <boxGeometry args={[0.6, 0.02, 0.4]} />
          <meshStandardMaterial color="#1b3a8f" metalness={0.5} roughness={0.3} emissive="#0b1e55" emissiveIntensity={0.5} />
        </mesh>
      ))}
      {/* Rayonnement cosmique et bouclier */}
      <Particles count={70} size={0.09} color="#ff8f6b" opacity={0.9} additive update={(i, seed, t, out) => {
        if (t < 7) return false;
        const phase = (performance.now() / 1000 * 0.5 + seed) % 1;
        out.set((hash(i, 1) - 0.5) * 6, 4.5 - phase * 4.3, (hash(i, 2) - 0.5) * 4);
        return Math.hypot(out.x, out.z) > 1.4 || out.y > 1.6; // arrêté par le bouclier au-dessus du dôme
      }} />
      <mesh ref={shield} visible={false}>
        <sphereGeometry args={[1.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color={glowColor('#4fe3ff', 1.5)} transparent opacity={0.15} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <WorldText position={[0, 2.4, 0]} color="#ff8f6b" render={() => '2046'} />
      <Tag position={[0, 1.85, 0]} color="#ff8f6b" text="FUTUR IMAGINÉ · FICTION" />
      <WorldText position={[2.6, 2.0, 0]} className="ow-world-tag" color="#ff8f6b" render={t => (t >= 7.5 ? 'Radiations : pas de champ magnétique global' : null)} />
      <WorldText position={[2.6, 1.3, 0]} className="ow-world-tag" color="#7dffb2" render={t => (t >= 3 ? 'Serre : eau, oxygène, nourriture' : null)} />
    </group>
  );
}
