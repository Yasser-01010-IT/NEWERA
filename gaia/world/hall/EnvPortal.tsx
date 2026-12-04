/**
 * PORTAL 01 — ENVIRONMENT. A living arch: roots that grow, leaves in the
 * wind, a ring of flowing water, rising pollen. The door opens into petals.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ARCH, PORTALS, archPoint, arcRibbon, leafGeometry, shardGeometry } from './layout';
import { portalMaterial, riverMaterial, windPatch } from '../scene/shaders';
import { Interactive, Particles } from '../scene/common';
import { fx } from '../state/fx';
import { gaia, useGaia } from '../state/store';
import { useTag } from '../lib/tags';
import { rng } from '../lib/noise';
import { enterWorld, preloadWorld } from '../lib/transit';

const ID = 'portal-environment';

function buildRoots(seed: number, quality: 'high' | 'low') {
  const r = rng(seed);
  const curves: { curve: THREE.CatmullRomCurve3; radius: number }[] = [];
  const count = quality === 'high' ? 11 : 7;
  for (let k = 0; k < count; k++) {
    const left = k % 2 === 0;
    const full = k < 5;
    // Racines complètes : d'un pied à l'autre. Partielles : montent d'un côté puis pendent.
    const u0 = full ? 0 : left ? 0 : 1;
    const u1 = full ? 1 : left ? 0.5 + r() * 0.14 : 0.5 - r() * 0.14;
    const pts: THREE.Vector3[] = [];
    const footA = archPoint(u0);
    const sA = Math.sign(footA.x);
    pts.push(new THREE.Vector3(footA.x + sA * (1.8 + r() * 2), -0.08, 0.9 + (r() - 0.3) * 2.4));
    pts.push(new THREE.Vector3(footA.x + sA * (0.55 + r() * 0.5), 0.12, 0.3 + (r() - 0.5) * 0.9));
    const steps = 20;
    const phase = r() * 10;
    const amp = 0.16 + r() * 0.22;
    const spring = ARCH.h - ARCH.w / 2;
    for (let i = 1; i <= steps; i++) {
      const u = u0 + ((u1 - u0) * i) / steps;
      const a = archPoint(u);
      const outward = a.y <= spring ? new THREE.Vector2(Math.sign(a.x), 0) : new THREE.Vector2(a.x, a.y - spring).normalize();
      const off = 0.34 + Math.sin(u * 22 + phase) * amp;
      pts.push(new THREE.Vector3(a.x + outward.x * off, a.y + outward.y * off, Math.cos(u * 17 + phase) * 0.38));
    }
    if (full) {
      const footB = archPoint(1);
      pts.push(new THREE.Vector3(footB.x + (0.55 + r() * 0.5), 0.12, 0.3 + (r() - 0.5) * 0.9));
      pts.push(new THREE.Vector3(footB.x + (1.8 + r() * 2), -0.08, 0.9 + (r() - 0.3) * 2.4));
    } else {
      // Extrémité libre qui retombe doucement.
      const last = pts[pts.length - 1];
      pts.push(new THREE.Vector3(last.x * 0.7, last.y - 0.9 - r() * 0.8, last.z + 0.35));
    }
    curves.push({ curve: new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4), radius: full ? 0.12 + r() * 0.2 : 0.06 + r() * 0.08 });
  }
  return curves;
}

export function EnvPortal() {
  const p = PORTALS.environment;
  const quality = useGaia(s => s.quality);
  const hovered = useGaia(s => s.hover === ID);
  const h = useRef(0);
  const speed = useRef(1);
  const light = useRef<THREE.PointLight>(null);

  const roots = useMemo(() => buildRoots(5, quality), [quality]);
  const rootGeos = useMemo(() => roots.map(({ curve, radius }) => {
    const g = new THREE.TubeGeometry(curve, 140, radius, 7, false);
    // Racines effilées vers les extrémités.
    const pos = g.attributes.position as THREE.BufferAttribute;
    const rings = 141, radial = 8;
    const c = new THREE.Vector3();
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      curve.getPointAt(t, c);
      const taper = 0.35 + 0.65 * Math.sin(Math.min(1, t * 1.1) * Math.PI) ** 0.5;
      for (let j = 0; j < radial; j++) {
        const k = i * radial + j;
        pos.setXYZ(k, c.x + (pos.getX(k) - c.x) * taper, c.y + (pos.getY(k) - c.y) * taper, c.z + (pos.getZ(k) - c.z) * taper);
      }
    }
    g.computeVertexNormals();
    return g;
  }), [roots]);
  const bark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 0.88, metalness: 0, emissive: '#10B981', emissiveIntensity: 0.12 }), []);

  // Feuilles le long des racines.
  const leafGlow = useMemo(() => ({ value: 0.12 }), []);
  const leaves = useMemo(() => {
    const r = rng(9);
    const n = quality === 'high' ? 900 : 420;
    const geo = leafGeometry(0.55, 0.26);
    const mat = windPatch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, metalness: 0 }), { strength: 0.004, flutter: 0.035, glow: leafGlow });
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const palette = ['#10B981', '#A3E635', '#0B3D2E', '#2DD4BF', '#10B981', '#65d46e'].map(c => new THREE.Color(c));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), pt = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const root = roots[i % roots.length];
      const t = 0.12 + r() * 0.8;
      root.curve.getPointAt(t, pt);
      pt.x += (r() - 0.5) * 0.5; pt.y += (r() - 0.5) * 0.4; pt.z += (r() - 0.5) * 0.6;
      e.set(r() * Math.PI * 2, r() * Math.PI * 2, r() * Math.PI * 2);
      q.setFromEuler(e);
      s.setScalar(0.6 + r() * 0.9);
      m.compose(pt, q, s);
      mesh.setMatrixAt(i, m);
      const col = palette[Math.floor(r() * palette.length)].clone();
      if (r() < 0.08) col.set('#c6ff7a').multiplyScalar(1.6);
      mesh.setColorAt(i, col);
    }
    mesh.count = 0;
    return mesh;
  }, [quality, roots, leafGlow]);

  // Porte en éclats, et la lumière derrière.
  const door = useMemo(() => {
    const outline = Array.from({ length: 40 }, (_, i) => archPoint(1 - i / 40));
    const geo = shardGeometry(outline, new THREE.Vector2(0, ARCH.h * 0.45), { w: ARCH.w, h: ARCH.h, y0: 0 });
    const mat = portalMaterial('environment');
    mat.uniforms.uOrigin.value.set(0, ARCH.h * 0.45, 0);
    return { geo, mat };
  }, []);
  const beyond = useMemo(() => {
    const shape = new THREE.Shape(Array.from({ length: 41 }, (_, i) => archPoint(i / 40)));
    const geo = new THREE.ShapeGeometry(shape, 24);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9ffd9').multiplyScalar(2.5), transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    return { geo, mat };
  }, []);

  // Anneau d'eau qui coule autour de la base.
  const water = useMemo(() => ({ geo: arcRibbon(2.7, 4.3, Math.PI * 0.02, Math.PI * 0.98, 96), mat: riverMaterial({ speed: 0.35, foam: 0.35, opacity: 0.82 }) }), []);
  const stones = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: 16 }, (_, i) => {
      const a = Math.PI * (0.03 + (i / 15) * 0.94);
      const rad = r() < 0.5 ? 2.6 : 4.4;
      return { pos: [Math.cos(a) * rad, 0.05, Math.sin(a) * rad] as [number, number, number], s: 0.18 + r() * 0.28, rot: r() * 6 };
    });
  }, []);

  // Croissance des racines et des feuilles à l'arrivée dans le hall.
  const grow = useRef({ g: 0 });
  useEffect(() => {
    const g = grow.current;
    const tw = gsap.to(g, { g: 1, duration: gaia().reduced ? 0.8 : 4.2, ease: 'power2.out', delay: 0.4 });
    return () => { tw.kill(); };
  }, []);

  const tagPos = useMemo(() => new THREE.Vector3(p.pos[0], ARCH.h + 1.1, p.pos[2]), [p.pos]);
  useTag('title-env', tagPos, p.title, hovered, { sub: p.sub, tone: '#A3E635' });

  useEffect(() => () => {
    rootGeos.forEach(g => g.dispose());
    leaves.geometry.dispose();
    (leaves.material as THREE.Material).dispose();
  }, [rootGeos, leaves]);

  useFrame((_, dt) => {
    const target = hovered ? 1 : 0;
    h.current += (target - h.current) * (1 - Math.exp(-dt * 4));
    const o = fx.open.environment;
    const hv = h.current;
    const g = grow.current.g;
    rootGeos.forEach((geo, i) => {
      const idx = geo.index!.count;
      const local = THREE.MathUtils.clamp(g * 1.25 - i * 0.03, 0, 1);
      geo.setDrawRange(0, Math.floor((idx * local) / 6) * 6);
    });
    leaves.count = Math.floor(leaves.instanceMatrix.count * THREE.MathUtils.clamp(g * 1.3 - 0.3, 0, 1));
    leafGlow.value = 0.12 + hv * 0.45 + o * 0.8;
    bark.emissiveIntensity = 0.12 + hv * 0.35;
    door.mat.uniforms.uHover.value = hv;
    door.mat.uniforms.uOpen.value = o;
    door.mat.uniforms.uShatter.value = THREE.MathUtils.smoothstep(o, 0.1, 1);
    beyond.mat.opacity = THREE.MathUtils.smoothstep(o, 0.05, 0.6);
    water.mat.uniforms.uSpeed.value = 0.35 + hv * 0.5;
    speed.current = 1 + hv * 3.5 + o * 8;
    if (light.current) light.current.intensity = 14 + hv * 26 + o * 120;
  });

  return (
    <group position={p.pos} rotation-y={p.rotY}>
      <Interactive id={ID} onSelect={() => enterWorld('environment')}>
        <group onPointerEnter={() => preloadWorld('environment')}>
          <mesh geometry={door.geo} material={door.mat} position-z={0.02} renderOrder={1} />
          {/* Zone de survol généreuse autour de l'arche */}
          <mesh position={[0, ARCH.h / 2, 0.4]} visible={false}>
            <planeGeometry args={[ARCH.w + 3, ARCH.h + 1.5]} />
          </mesh>
        </group>
      </Interactive>
      <mesh geometry={beyond.geo} material={beyond.mat} position-z={-0.05} />
      {rootGeos.map((g, i) => <mesh key={i} geometry={g} material={bark} castShadow />)}
      <primitive object={leaves} />
      <mesh geometry={water.geo} material={water.mat} position-y={0.04} renderOrder={1} />
      {stones.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={[s.rot, s.rot * 0.7, 0]} scale={[s.s * 1.3, s.s * 0.6, s.s]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#1d2b26" roughness={0.85} />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, 3.2, 1.6]} color="#3cf0a0" distance={16} decay={1.6} intensity={14} />
      <Particles count={quality === 'high' ? 260 : 120} box={[9, 9, 6]} position={[0, 4.4, 1.2]} color="#c6ff7a" size={4.5} drift={[0.05, 0.45, 0]} speed={speed} seed={21} />
      <Particles count={quality === 'high' ? 60 : 30} box={[10, 6, 6]} position={[0, 2.5, 2]} color="#2DD4BF" size={7} drift={[0.1, 0.12, 0.05]} speed={speed} seed={33} />
    </group>
  );
}
