/**
 * The waters of the living world: river and waterfall, glacial lake, ocean.
 * Interaction: clicking the river makes the camera follow the current, then
 * pulls out of the ground a cross-section of its ecosystem.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { LAKE, riverCurve, riverY, terrainHeight } from './terrain';
import { riverMaterial, seaMaterial } from '../scene/shaders';
import { Beacon, FlowParticles, Particles } from '../scene/common';
import { useGaia, gaia } from '../state/store';
import { focusOn, registerShot } from '../lib/focus';
import { flyTo, followCurve } from '../lib/rig';
import { useTag } from '../lib/tags';
import { rng } from '../lib/noise';

/* ── Rivière (ruban qui suit le lit, cascade comprise) ─────────────────── */

function riverGeometry() {
  const N = 620;
  const pts = riverCurve.getSpacedPoints(N);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let len = 0;
  for (let i = 0; i <= N; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(N, i + 1)];
    const tx = next.x - prev.x, tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl, nz = tx / tl;
    const y = riverY(p.z) + 0.12;
    const falls = p.z > -35.6 && p.z < -33;
    const w = (p.z < -58 ? 4.6 : falls ? 3.4 : p.z > 50 ? 4.4 : 3.1) * 0.5;
    if (i > 0) {
      const q = pts[i - 1];
      const dy = riverY(p.z) - riverY(q.z);
      len += Math.hypot(p.x - q.x, p.z - q.z, dy) * (falls ? 2.2 : 1);
    }
    pos.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w);
    uv.push(0, len / 4, 1, len / 4);
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Courbe 3D de la rivière (avec la hauteur de l'eau), pour suivre le courant. */
export const river3D = new THREE.CatmullRomCurve3(
  riverCurve.getSpacedPoints(160).map(p => new THREE.Vector3(p.x, riverY(p.z) + 0.25, p.z)),
);

export function River() {
  const focus = useGaia(s => s.focus);
  const geometry = useMemo(() => riverGeometry(), []);
  const material = useMemo(() => riverMaterial({ speed: 0.55, foam: 0.55 }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame((_, dt) => {
    const target = focus === 'river' ? 1.8 : 1;
    material.uniforms.uFlow.value += (target - material.uniforms.uFlow.value) * (1 - Math.exp(-dt * 2));
  });
  return <mesh geometry={geometry} material={material} renderOrder={1} />;
}

/* ── Cascade : brume et écume ──────────────────────────────────────────── */

export function Waterfall() {
  const quality = useGaia(s => s.quality);
  const foam = useMemo(() => riverMaterial({ speed: 0.25, foam: 1, opacity: 0.7, shallow: '#bff7ea' }), []);
  return (
    <group position={[0, 0, -31.4]}>
      <Particles count={quality === 'high' ? 420 : 180} box={[9, 7, 6]} position={[0, 5.5, 0]} color="#e8fff8" size={7} opacity={0.35} drift={[0.08, 0.9, 0.25]} seed={81} />
      <mesh rotation-x={-Math.PI / 2} position-y={riverY(-31) + 0.18} material={foam}>
        <circleGeometry args={[3.4, 40]} />
      </mesh>
    </group>
  );
}

/* ── Lac glaciaire ─────────────────────────────────────────────────────── */

export function Lake() {
  const material = useMemo(() => seaMaterial({ amp: 0.12, deep: '#1f6f78', shallow: '#7fe3d8', sky: '#dff4f2' }), []);
  return (
    <mesh position={[LAKE.x, LAKE.level, LAKE.z]} rotation-x={-Math.PI / 2} scale={[LAKE.rx * 1.12, LAKE.rz * 1.12, 1]} material={material} renderOrder={1}>
      <circleGeometry args={[1, 64]} />
    </mesh>
  );
}

/* ── Océan ─────────────────────────────────────────────────────────────── */

export function Sea() {
  const quality = useGaia(s => s.quality);
  const material = useMemo(() => seaMaterial(), []);
  const seg = quality === 'high' ? 180 : 90;
  return (
    <mesh position={[0, 0, 200]} rotation-x={-Math.PI / 2} material={material} renderOrder={1}>
      <planeGeometry args={[520, 290, seg, seg / 2]} />
    </mesh>
  );
}

/* ── Interaction : coupe de l'écosystème de la rivière ─────────────────── */

const SECTION_T = 0.73;

function sectionFrame() {
  const p = riverCurve.getPointAt(SECTION_T);
  const tan = riverCurve.getTangentAt(SECTION_T).setY(0).normalize();
  const perp = new THREE.Vector3(-tan.z, 0, tan.x);
  // Côté de la berge tourné vers la clairière (ouest).
  if (perp.x > 0) perp.negate();
  const base = p.clone().addScaledVector(perp, 8.5);
  base.y = terrainHeight(base.x, base.z, false) + 0.2;
  // Le bloc montre le profil en travers (plan perpendiculaire au courant).
  const rotY = Math.atan2(-perp.z, perp.x);
  const face = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  return { p, tan, perp, base, rotY, face };
}

function Fishlet({ color, lane, speed, phase }: { color: string; lane: [number, number]; speed: number; phase: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = (clock.elapsedTime * speed + phase) % 1;
    g.position.set(lane[0] + Math.sin(t * 12) * 0.08, lane[1] + Math.sin(t * 9) * 0.05, -1.3 + t * 2.6);
    g.rotation.y = Math.sin(clock.elapsedTime * 10 + phase) * 0.25;
  });
  return (
    <group ref={ref}>
      <mesh scale={[0.06, 0.07, 0.2]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, -0.22]} rotation-x={Math.PI / 2}>
        <coneGeometry args={[0.06, 0.12, 3]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

export function RiverSection() {
  const focus = useGaia(s => s.focus);
  const on = focus === 'river';
  const frame = useMemo(() => sectionFrame(), []);
  const group = useRef<THREE.Group>(null);
  const rise = useRef({ y: -7, s: 0.001 });
  const flow = useRef(0);

  // Profil en travers : berges, chenal, couches du sol.
  const parts = useMemo(() => {
    const depth = 2.6;
    const ex = (pts: [number, number][]) => {
      const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    return {
      bedrock: ex([[-4.2, -3.2], [4.2, -3.2], [4.2, -2.1], [-4.2, -2.1]]),
      subsoil: ex([[-4.2, -2.1], [4.2, -2.1], [4.2, -0.4], [1.9, -0.4], [1.5, -0.95], [-1.5, -0.95], [-1.9, -0.4], [-4.2, -0.4]]),
      topsoil: ex([[-4.2, -0.4], [-1.9, -0.4], [-1.6, 0.25], [-2.1, 0.75], [-4.2, 0.8]]),
      topsoilR: ex([[4.2, -0.4], [4.2, 0.8], [2.1, 0.75], [1.6, 0.25], [1.9, -0.4]]),
      water: ex([[-1.5, -0.95], [1.5, -0.95], [1.9, -0.4], [1.75, 0.45], [-1.75, 0.45], [-1.9, -0.4]]),
    };
  }, []);
  const pebbles = useMemo(() => {
    const r = rng(14);
    const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.8 }), 70);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    for (let i = 0; i < 70; i++) {
      p.set((r() - 0.5) * 2.9, -0.88 + r() * 0.06, (r() - 0.5) * 2.5);
      e.set(r() * 3, r() * 3, r() * 3);
      s.set(0.06 + r() * 0.1, 0.04 + r() * 0.06, 0.06 + r() * 0.1);
      m.compose(p, q.setFromEuler(e), s);
      mesh.setMatrixAt(i, m);
    }
    return mesh;
  }, []);
  const roots = useMemo(() => {
    const r = rng(8);
    return Array.from({ length: 10 }, (_, i) => {
      const side = i < 5 ? -1 : 1;
      const x0 = side * (2.4 + r() * 1.6);
      const pts = [new THREE.Vector3(x0, 0.78, (r() - 0.5) * 2), new THREE.Vector3(x0 + (r() - 0.5) * 0.6, -0.2, (r() - 0.5) * 2), new THREE.Vector3(x0 - side * (0.3 + r() * 0.5), -1.2 - r() * 0.6, (r() - 0.5) * 2)];
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03 + r() * 0.025, 5, false);
    });
  }, []);
  const flowCurve = useMemo(() => new THREE.LineCurve3(new THREE.Vector3(0, -0.2, 1.35), new THREE.Vector3(0, -0.2, -1.35)), []);
  const waterMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2DD4BF', transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.1, emissive: '#0d6b63', emissiveIntensity: 0.3, depthWrite: false }), []);

  // Prise de vue : la caméra suit le courant depuis la cascade, puis découvre la coupe.
  useEffect(() => registerShot('river', 'forest', () => {
    const { base, face } = frame;
    const tl = gsap.timeline();
    const start = new THREE.CatmullRomCurve3(river3D.getSpacedPoints(160).slice(46, 118));
    tl.add(followCurve(start, { duration: 7.5, ahead: 0.07, lift: 3.2, ease: 'sine.inOut' }));
    tl.add(() => {
      const cam = base.clone().addScaledVector(face, 8.5).setY(base.y + 3.2);
      flyTo([cam.x, cam.y, cam.z], [base.x, base.y + 0.1, base.z], { duration: 2.6 });
    });
  }), [frame]);

  useEffect(() => {
    const r = rise.current;
    const tw = on
      ? gsap.to(r, { y: 0, s: 1, duration: gaia().reduced ? 0.6 : 2.4, delay: gaia().reduced ? 0.4 : 5.5, ease: 'power3.out' })
      : gsap.to(r, { y: -7, s: 0.001, duration: 1.2, ease: 'power2.in' });
    return () => { tw.kill(); };
  }, [on]);

  const level = useMemo(() => ({ current: 0 }), []);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.position.set(frame.base.x, frame.base.y + rise.current.y, frame.base.z);
    g.scale.setScalar(Math.max(0.001, rise.current.s));
    g.visible = rise.current.s > 0.01;
    flow.current += ((on ? 1 : 0) - flow.current) * (1 - Math.exp(-dt * 2));
    level.current = flow.current * rise.current.s;
  });

  const anchor = (x: number, y: number) => () => {
    const v = new THREE.Vector3(x, y, 1.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), frame.rotY);
    return v.add(new THREE.Vector3(frame.base.x, frame.base.y + rise.current.y, frame.base.z));
  };
  const shown = on && rise.current.s > 0.6;
  useTag('river-current', useMemo(() => anchor(0, 0.9), []), 'Courant', shown, { sub: 'oxygène, nutriments', tone: '#2DD4BF' });
  useTag('river-sed', useMemo(() => anchor(0, -1.15), []), 'Sédiments', shown, { sub: 'graviers, frayères', tone: '#F5C96B' });
  useTag('river-roots', useMemo(() => anchor(-3.1, -0.6), []), 'Racines des berges', shown, { sub: 'retiennent le sol', tone: '#A3E635' });

  // Flux de particules sur toute la rivière pendant le suivi du courant.
  const riverLevel = useMemo(() => ({ current: 0 }), []);
  useFrame((_, dt) => { riverLevel.current += ((on ? 1 : 0) - riverLevel.current) * (1 - Math.exp(-dt * 1.5)); });

  return (
    <>
      <Beacon id="river" position={[frame.p.x, riverY(frame.p.z) + 0.2, frame.p.z]} radius={1.8} label="Rivière" color="#2DD4BF" onSelect={() => focusOn('river')} hidden={Boolean(focus)} labelY={1.8} />
      <FlowParticles curve={river3D} count={260} color="#c9fff5" size={5} rate={0.012} level={riverLevel} spread={1.6} />
      <group ref={group} rotation-y={frame.rotY} visible={false}>
        <mesh geometry={parts.bedrock}><meshStandardMaterial color="#4b4f52" roughness={0.9} /></mesh>
        <mesh geometry={parts.subsoil}><meshStandardMaterial color="#7a5a3a" roughness={0.95} /></mesh>
        <mesh geometry={parts.topsoil}><meshStandardMaterial color="#3d2c1d" roughness={0.95} /></mesh>
        <mesh geometry={parts.topsoilR}><meshStandardMaterial color="#3d2c1d" roughness={0.95} /></mesh>
        <mesh geometry={parts.water} material={waterMat} renderOrder={2} />
        <primitive object={pebbles} />
        {roots.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#c9a77a" roughness={0.8} /></mesh>)}
        {/* Herbiers du chenal */}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[-1.2 + i * 0.3, -0.6, -0.9 + (i % 3) * 0.8]} rotation-z={Math.sin(i) * 0.2}>
            <boxGeometry args={[0.02, 0.6 + (i % 4) * 0.12, 0.06]} />
            <meshStandardMaterial color="#3fae5a" emissive="#10B981" emissiveIntensity={0.25} />
          </mesh>
        ))}
        {/* Herbe sur les berges */}
        {[-3, -2.4, 2.4, 3.1].map((x, i) => (
          <mesh key={i} position={[x, 0.95, 0]}>
            <coneGeometry args={[0.35, 0.4, 5]} />
            <meshStandardMaterial color="#2f6b2a" />
          </mesh>
        ))}
        <Fishlet color="#c7d3d8" lane={[-0.6, -0.3]} speed={0.22} phase={0} />
        <Fishlet color="#d9a36b" lane={[0.4, -0.55]} speed={0.17} phase={0.4} />
        <Fishlet color="#9fb4bd" lane={[0.9, 0]} speed={0.27} phase={0.7} />
        <FlowParticles curve={flowCurve} count={60} color="#e9fffb" size={5} rate={0.5} level={level} spread={2.4} />
      </group>
    </>
  );
}
