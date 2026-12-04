/**
 * Deep-space backdrop: nebula shader, animated stars (instanced),
 * asteroid belt (InstancedMesh), comet tail, stylized orbits and illustrated
 * mission trajectories.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { NOISE } from './shaders';
import { BODIES, type Vec3 } from '../data/destinations';
import { useWorld } from '../state/store';

const TINTS = {
  history: new THREE.Color('#2a4dff'),
  projection: new THREE.Color('#c98a2a'),
  imagined: new THREE.Color('#ff5a6e'),
};

/* ── Nébuleuses (sphère inversée, fbm animé) ─────────────────────────── */
export function Nebula() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, tint: { value: TINTS.history.clone() }, dim: { value: 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float time; uniform vec3 tint; uniform float dim; varying vec3 vDir;
      ${NOISE}
      void main() {
        vec3 d = normalize(vDir);
        float n1 = fbm(d * 2.2 + vec3(time * 0.004, 0.0, 0.0));
        float n2 = fbm(d * 4.5 - vec3(0.0, time * 0.006, 0.0) + 10.0);
        float band = exp(-pow(d.y * 2.4 + n1 * 0.9, 2.0));
        vec3 violet = vec3(0.32, 0.12, 0.55);
        vec3 teal = vec3(0.05, 0.35, 0.5);
        vec3 col = mix(violet, teal, smoothstep(-0.2, 0.4, n2)) * smoothstep(-0.05, 0.55, n1 + 0.25) * band;
        col += tint * pow(max(n2 + 0.2, 0.0), 3.0) * 0.55 * band;
        col += vec3(1.0, 0.45, 0.35) * smoothstep(0.35, 0.7, n1 * n2 * 4.0) * 0.25;
        gl_FragColor = vec4(col * 0.55 * dim, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false,
  }), []);
  const target = useRef(TINTS.history.clone());
  useFrame((state, dt) => {
    const { year, mode } = useWorld.getState();
    const kind = year === null ? 'history' : year <= 2026 ? 'history' : year <= 2035 ? 'projection' : 'imagined';
    target.current.copy(TINTS[kind]);
    material.uniforms.tint.value.lerp(target.current, Math.min(1, dt * 1.5));
    material.uniforms.time.value = state.clock.elapsedTime;
    const dim = mode === 'discover' ? 0.35 : 1;
    material.uniforms.dim.value += (dim - material.uniforms.dim.value) * Math.min(1, dt * 2);
  });
  return <mesh material={material} scale={380} renderOrder={-10}><sphereGeometry args={[1, 48, 48]} /></mesh>;
}

export function StarField() {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const reduced = useWorld.getState().settings.reducedMotion;
    if (group.current && !reduced) group.current.rotation.y += dt * 0.003;
  });
  return (
    <group ref={group}>
      <Stars radius={240} depth={90} count={7000} factor={7} saturation={0.4} fade speed={0.6} />
    </group>
  );
}

/* ── Ceinture d'astéroïdes (instanciée) ──────────────────────────────── */
export function AsteroidBelt() {
  const count = 900;
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1, 0), []);
  const matrices = useMemo(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const list: THREE.Matrix4[] = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 44 + (Math.random() - 0.5) * 9;
      const pos = new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 2.4, Math.sin(a) * r);
      q.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0));
      const s = 0.05 + Math.random() ** 3 * 0.35;
      list.push(m.clone().compose(pos, q, new THREE.Vector3(s, s * (0.6 + Math.random() * 0.6), s)));
    }
    return list;
  }, []);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (!ref.current.userData.init) {
      matrices.forEach((mat, i) => ref.current!.setMatrixAt(i, mat));
      ref.current.instanceMatrix.needsUpdate = true;
      ref.current.userData.init = true;
    }
    if (!useWorld.getState().settings.reducedMotion) ref.current.rotation.y += dt * 0.004;
  });
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial color="#8c8378" roughness={1} flatShading />
    </instancedMesh>
  );
}

/* ── Orbites stylisées (pointillés discrets) ─────────────────────────── */
function ring(center: Vec3, r: number, tilt = 0, segments = 200): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r * Math.sin(tilt), center[2] + Math.sin(a) * r));
  }
  return pts;
}
const radiusOf = (p: Vec3) => Math.hypot(p[0], p[2]);

export function Orbits() {
  const rings = useMemo(() => [
    { pts: ring([0, 0, 0], radiusOf(BODIES.earth.position)), color: '#5aa9ff' },
    { pts: ring([0, 0, 0], radiusOf(BODIES.mars.position)), color: '#ff8a5c' },
    { pts: ring([0, 0, 0], radiusOf(BODIES.jupiter.position)), color: '#e2c08d' },
    { pts: ring([0, 0, 0], radiusOf(BODIES.pluto.position), 0.12), color: '#b3a2ff' },
    { pts: ring(BODIES.earth.position, 5.6, 0.2, 120), color: '#cfd3dc' },
  ], []);
  return (
    <group>
      {rings.map((r, i) => (
        <Line key={i} points={r.pts} color={r.color} lineWidth={1} dashed dashSize={0.9} gapSize={0.9} transparent opacity={0.28} />
      ))}
    </group>
  );
}

/* ── Trajectoires de missions (tracés illustratifs lumineux) ─────────── */
function curve(points: Vec3[], samples = 160) {
  return new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))).getPoints(samples);
}

export const TRAJECTORIES: { id: string; dest: string; color: string; points: THREE.Vector3[] }[] = [
  { id: 'nh', dest: 'pluto', color: '#b3a2ff', points: curve([BODIES.earth.position, [6, 3, 22], [-48, 2, -20], BODIES.jupiter.position, [-80, 4, -6], BODIES.pluto.position]) },
  { id: 'rosetta', dest: 'comet', color: '#a7f0ff', points: curve([BODIES.earth.position, [38, 4, 2], BODIES.comet.position]) },
  { id: 'dart', dest: 'dart', color: '#7dffb2', points: curve([BODIES.earth.position, [28, 2, -14], BODIES.asteroids.position]) },
  { id: 'm2020', dest: 'mars', color: '#ff8a5c', points: curve([BODIES.earth.position, [4, 1, 36], BODIES.mars.position]) },
  { id: 'jwst', dest: 'jwst', color: '#ffd27a', points: curve([BODIES.earth.position, [29.5, 1.2, 9.6], BODIES.l2.position], 40) },
];

/** Boucle de retour libre d'Artemis II autour de la Lune. */
export const ARTEMIS_LOOP = (() => {
  const e = new THREE.Vector3(...BODIES.earth.position);
  const m = new THREE.Vector3(...BODIES.moon.position);
  const axis = m.clone().sub(e).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(axis).normalize();
  const at = (along: number, lateral: number, up = 0) => e.clone().add(axis.clone().multiplyScalar(along)).add(side.clone().multiplyScalar(lateral)).add(new THREE.Vector3(0, up, 0));
  const d = e.distanceTo(m);
  return new THREE.CatmullRomCurve3([
    at(2.4, 0.4), at(d * 0.5, 0.9, 0.4), at(d - 0.7, 0.5, 0.2), at(d + 0.9, 0, 0.1), at(d - 0.7, -0.5, 0), at(d * 0.5, -0.9, -0.3), at(2.4, -0.4),
  ]).getPoints(200);
})();

export function Trajectories() {
  const focusId = useWorld(s => s.focusId);
  const year = useWorld(s => s.year);
  const comet = useRef<THREE.Mesh>(null);
  return (
    <group>
      {TRAJECTORIES.map(t => {
        const active = focusId === t.dest;
        return <Line key={t.id} points={t.points} color={t.color} lineWidth={active ? 2.6 : 1.4} transparent opacity={active ? 0.95 : year === null ? 0.5 : 0.22} toneMapped={false} />;
      })}
      <Line points={ARTEMIS_LOOP} color="#ff8f6b" lineWidth={focusId === 'artemis' ? 2.6 : 1.5} transparent opacity={0.85} toneMapped={false} />
      <mesh ref={comet} position={BODIES.comet.position} scale={[0.5, 0.35, 0.35]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#5c5a57" roughness={1} flatShading />
      </mesh>
      <CometTail />
    </group>
  );
}

function CometTail() {
  const ref = useRef<THREE.Points>(null);
  const { geometry, seeds } = useMemo(() => {
    const n = 400;
    const positions = new Float32Array(n * 3);
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) seeds[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: g, seeds };
  }, []);
  const away = useMemo(() => new THREE.Vector3(...BODIES.comet.position).normalize(), []);
  useFrame(state => {
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < seeds.length; i++) {
      const k = (seeds[i] + t * 0.05) % 1;
      const spread = k * 1.2;
      pos.setXYZ(i,
        BODIES.comet.position[0] + away.x * k * 9 + Math.sin(i * 12.9) * spread,
        BODIES.comet.position[1] + away.y * k * 9 + Math.cos(i * 7.3) * spread * 0.5,
        BODIES.comet.position[2] + away.z * k * 9 + Math.sin(i * 3.1) * spread);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial size={0.12} color="#a7f0ff" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </points>
  );
}
