/**
 * Rainforest: canopy trees, giant trees, conifers of the plateau, palms of
 * the coast, ferns, flowers that open, rays of sunlight through the canopy,
 * and a felled clearing that grows back over the years (illustrative).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CLEARING, LAKE, riverDistance, terrainHeight } from './terrain';
import { blobGeometry, giantTree, taperedTube } from '../scene/geo';
import { leafGeometry } from '../hall/layout';
import { GLSL_NOISE, shader, windPatch } from '../scene/shaders';
import { gaia, useGaia } from '../state/store';
import { fx } from '../state/fx';
import { rng, smoothstep } from '../lib/noise';
import { regrowthOf } from '../lib/data';

export const HERO_TREE = { x: 5, z: 6 };
export const GIANTS = [
  { x: -24, z: 4, s: 1.05, seed: 21 },
  { x: 22, z: 22, s: 0.95, seed: 22 },
  { x: -6, z: -14, s: 1.1, seed: 23 },
  { x: 26, z: -10, s: 1, seed: 24 },
];
export const REGROW = { x: -40, z: 18, r: 10 };

const GREENS = ['#1f6b2e', '#2c7d36', '#145a2a', '#3d8f3a', '#10B981', '#4a9a35', '#0f4d26'].map(c => new THREE.Color(c));

function free(x: number, z: number, minRiver = 6) {
  if (Math.hypot(x - CLEARING.x, z - CLEARING.z) < 13) return false;
  if (Math.hypot(x - HERO_TREE.x, z - HERO_TREE.z) < 10) return false;
  if (GIANTS.some(g => Math.hypot(x - g.x, z - g.z) < 7)) return false;
  if (Math.hypot(x - REGROW.x, z - REGROW.z) < REGROW.r + 1) return false;
  return riverDistance(x, z) > minRiver;
}

/* ── Canopée : troncs, touffes et feuilles (instanciés) ────────────────── */

function Canopy() {
  const quality = useGaia(s => s.quality);
  const { trunks, clumps, leaves } = useMemo(() => {
    const r = rng(101);
    const target = quality === 'high' ? 300 : 130;
    const trees: { x: number; y: number; z: number; h: number; rad: number }[] = [];
    let guard = 0;
    while (trees.length < target && guard++ < 6000) {
      const x = (r() - 0.5) * 160;
      const z = -27 + r() * 80;
      if (!free(x, z)) continue;
      if (z > 50 && r() < 0.8) continue;
      trees.push({ x, z, y: terrainHeight(x, z), h: 8 + r() * 9, rad: 0.25 + r() * 0.3 });
    }
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 0.9 });
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 1, 1, 7, 1, true), trunkMat, trees.length);
    const clumpGeo = blobGeometry(1, 0.35, 3, 1.8);
    const clumpMat = windPatch(new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: false }), { strength: 0.008, base: 4 });
    const perTree = 5;
    const clumps = new THREE.InstancedMesh(clumpGeo, clumpMat, trees.length * perTree);
    const leafPer = quality === 'high' ? 12 : 6;
    const leafMat = windPatch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), { strength: 0.008, base: 4, flutter: 0.05 });
    const leaves = new THREE.InstancedMesh(leafGeometry(0.9, 0.42), leafMat, trees.length * leafPer);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let ci = 0, li = 0;
    trees.forEach((t, i) => {
      p.set(t.x, t.y + t.h / 2 - 0.3, t.z);
      e.set((r() - 0.5) * 0.08, r() * 6, (r() - 0.5) * 0.08);
      s.set(t.rad, t.h, t.rad);
      m.compose(p, q.setFromEuler(e), s);
      trunks.setMatrixAt(i, m);
      const crown = 2.4 + r() * 2.2;
      for (let k = 0; k < perTree; k++) {
        const a = (k / perTree) * Math.PI * 2 + r();
        const d = k === 0 ? 0 : crown * (0.45 + r() * 0.35);
        p.set(t.x + Math.cos(a) * d, t.y + t.h + (k === 0 ? 0.8 : (r() - 0.3) * 1.4), t.z + Math.sin(a) * d);
        const sc = crown * (k === 0 ? 0.85 : 0.55 + r() * 0.3);
        s.set(sc, sc * (0.55 + r() * 0.2), sc);
        e.set(r(), r() * 6, r());
        m.compose(p, q.setFromEuler(e), s);
        clumps.setMatrixAt(ci, m);
        const col = GREENS[Math.floor(r() * GREENS.length)].clone().multiplyScalar(0.75 + r() * 0.4);
        clumps.setColorAt(ci++, col);
      }
      for (let k = 0; k < leafPer; k++) {
        const a = r() * Math.PI * 2;
        const d = crown * (0.6 + r() * 0.7);
        p.set(t.x + Math.cos(a) * d, t.y + t.h + (r() - 0.5) * 2.4, t.z + Math.sin(a) * d);
        e.set(r() * 6, r() * 6, r() * 6);
        s.setScalar(0.8 + r() * 0.9);
        m.compose(p, q.setFromEuler(e), s);
        leaves.setMatrixAt(li, m);
        leaves.setColorAt(li++, GREENS[Math.floor(r() * GREENS.length)].clone().multiplyScalar(1.1 + r() * 0.3));
      }
    });
    trunks.castShadow = true;
    clumps.castShadow = true;
    return { trunks, clumps, leaves };
  }, [quality]);
  useEffect(() => () => { [trunks, clumps, leaves].forEach(mesh => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }); }, [trunks, clumps, leaves]);
  return (
    <>
      <primitive object={trunks} />
      <primitive object={clumps} />
      <primitive object={leaves} />
    </>
  );
}

/* ── Conifères du plateau et des pentes ────────────────────────────────── */

function Conifers() {
  const quality = useGaia(s => s.quality);
  const mesh = useMemo(() => {
    const r = rng(55);
    const target = quality === 'high' ? 260 : 110;
    const geo = new THREE.ConeGeometry(1, 1, 7);
    geo.translate(0, 0.5, 0);
    const mat = windPatch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), { strength: 0.004, base: 12 });
    const inst = new THREE.InstancedMesh(geo, mat, target);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0, guard = 0;
    while (n < target && guard++ < 8000) {
      const x = (r() - 0.5) * 170;
      const z = -38 - r() * 50;
      const ex = (x - LAKE.x) / (LAKE.rx + 4), ez = (z - LAKE.z) / (LAKE.rz + 4);
      if (ex * ex + ez * ez < 1) continue;
      if (Math.abs(x) < 9 && z > -64) continue;
      const y = terrainHeight(x, z);
      if (y > 30 || y < 10) continue;
      const h = 4 + r() * 5;
      p.set(x, y - 0.3, z);
      s.set(h * 0.28, h, h * 0.28);
      m.compose(p, q.identity(), s);
      inst.setMatrixAt(n, m);
      inst.setColorAt(n++, new THREE.Color('#1d4a2c').multiplyScalar(0.8 + r() * 0.5));
    }
    inst.count = n;
    inst.castShadow = true;
    return inst;
  }, [quality]);
  return <primitive object={mesh} />;
}

/* ── Arbres géants (décor) ─────────────────────────────────────────────── */

export const barkMaterial = new THREE.MeshStandardMaterial({ color: '#6b5642', roughness: 0.92 });

function Giants() {
  const trees = useMemo(() => GIANTS.map(g => {
    const t = giantTree(g.seed, 21 * g.s);
    return { ...g, ...t, y: terrainHeight(g.x, g.z) };
  }), []);
  const crownGeo = useMemo(() => blobGeometry(2, 0.3, 9, 1.5), []);
  const crownMat = useMemo(() => windPatch(new THREE.MeshStandardMaterial({ color: '#2b7a35', roughness: 0.85 }), { strength: 0.004, base: 15 }), []);
  return (
    <>
      {trees.map((t, i) => (
        <group key={i} position={[t.x, t.y, t.z]} scale={t.s}>
          <mesh geometry={t.geometry} material={barkMaterial} castShadow receiveShadow />
          {t.tips.map((p, k) => (
            <mesh key={k} geometry={crownGeo} material={crownMat} position={p} scale={[3.2, 1.6, 3.2]} castShadow />
          ))}
        </group>
      ))}
    </>
  );
}

/* ── Palmiers de la côte ───────────────────────────────────────────────── */

function Palms() {
  const { trunk, fronds, trunkGeo } = useMemo(() => {
    const r = rng(77);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.6, 3, 0), new THREE.Vector3(1.6, 6, 0), new THREE.Vector3(2.4, 8.2, 0)]);
    const trunkGeo = taperedTube(curve, 16, 6, 0.32, 0.18);
    const top = curve.getPointAt(1);
    const spots: { x: number; z: number }[] = [];
    let guard = 0;
    while (spots.length < 26 && guard++ < 2000) {
      const x = (r() - 0.5) * 150;
      const z = 46 + r() * 14;
      if (riverDistance(x, z) < 5 || Math.hypot(x - CLEARING.x, z - CLEARING.z) < 10) continue;
      const y = terrainHeight(x, z);
      if (y < 0.4) continue;
      spots.push({ x, z });
    }
    const trunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#8a6e4b', roughness: 0.9 }), spots.length);
    const frondGeo = leafGeometry(3.4, 0.55);
    frondGeo.rotateX(-Math.PI / 2 + 0.5);
    const fronds = new THREE.InstancedMesh(frondGeo, windPatch(new THREE.MeshStandardMaterial({ color: '#3f9a3c', side: THREE.DoubleSide, roughness: 0.7 }), { strength: 0.01, base: 6, flutter: 0.08 }), spots.length * 9);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    const rot = new THREE.Matrix4(), tip = new THREE.Vector3();
    spots.forEach((sp, i) => {
      const y = terrainHeight(sp.x, sp.z);
      const yaw = r() * Math.PI * 2;
      const sc = 0.8 + r() * 0.5;
      p.set(sp.x, y - 0.2, sp.z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      s.setScalar(sc);
      m.compose(p, q, s);
      trunk.setMatrixAt(i, m);
      rot.makeRotationY(yaw);
      tip.copy(top).applyMatrix4(rot).multiplyScalar(sc).add(p);
      for (let k = 0; k < 9; k++) {
        e.set((r() - 0.5) * 0.4, (k / 9) * Math.PI * 2 + r() * 0.3, 0);
        q.setFromEuler(e);
        s.setScalar(sc * (0.8 + r() * 0.3));
        m.compose(tip, q, s);
        fronds.setMatrixAt(i * 9 + k, m);
      }
    });
    trunk.castShadow = true;
    return { trunk, fronds, trunkGeo };
  }, []);
  useEffect(() => () => trunkGeo.dispose(), [trunkGeo]);
  return (
    <>
      <primitive object={trunk} />
      <primitive object={fronds} />
    </>
  );
}

/* ── Sous-bois : fougères ──────────────────────────────────────────────── */

function Ferns() {
  const quality = useGaia(s => s.quality);
  const mesh = useMemo(() => {
    const r = rng(31);
    const clusters = quality === 'high' ? 340 : 140;
    const per = 6;
    const geo = leafGeometry(1.5, 0.3);
    geo.rotateX(-0.9);
    const mat = windPatch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 }), { strength: 0, flutter: 0.04 });
    const inst = new THREE.InstancedMesh(geo, mat, clusters * per);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    let n = 0, guard = 0;
    while (n < clusters * per && guard++ < 9000) {
      const x = (r() - 0.5) * 150;
      const z = -26 + r() * 76;
      if (!free(x, z, 3.5)) continue;
      const y = terrainHeight(x, z);
      const sc = 0.6 + r() * 0.8;
      for (let k = 0; k < per; k++) {
        p.set(x, y, z);
        e.set(0, (k / per) * Math.PI * 2 + r() * 0.5, 0);
        s.setScalar(sc * (0.8 + r() * 0.4));
        m.compose(p, q.setFromEuler(e), s);
        inst.setMatrixAt(n, m);
        inst.setColorAt(n++, GREENS[Math.floor(r() * GREENS.length)].clone().multiplyScalar(1.15));
      }
    }
    inst.count = n;
    return inst;
  }, [quality]);
  return <primitive object={mesh} />;
}

/* ── Fleurs qui s'ouvrent ──────────────────────────────────────────────── */

const PETALS = 6;

function Flowers() {
  const { petals, hearts, data } = useMemo(() => {
    const r = rng(64);
    const spots: { x: number; y: number; z: number; ph: number; sc: number; c: THREE.Color }[] = [];
    const palette = ['#ff4fa3', '#ff8a3d', '#F2F7F1', '#ffd23f', '#c86bff', '#ff5d5d'].map(c => new THREE.Color(c));
    let guard = 0;
    while (spots.length < 150 && guard++ < 5000) {
      // Concentrées autour de la station forêt et de la clairière.
      const near = r() < 0.6;
      const x = near ? -14 + (r() - 0.5) * 34 : (r() - 0.5) * 120;
      const z = near ? 22 + (r() - 0.5) * 30 : -20 + r() * 70;
      if (riverDistance(x, z) < 3.5 || Math.hypot(x - HERO_TREE.x, z - HERO_TREE.z) < 8) continue;
      spots.push({ x, z, y: terrainHeight(x, z) + 0.45 + r() * 0.6, ph: r() * 6.28, sc: 0.18 + r() * 0.16, c: palette[Math.floor(r() * palette.length)] });
    }
    const petalGeo = leafGeometry(1, 0.6);
    const petals = new THREE.InstancedMesh(petalGeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: '#331122', emissiveIntensity: 0.15 }), spots.length * PETALS);
    const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#F5C96B', emissiveIntensity: 0.5 }), spots.length);
    const m = new THREE.Matrix4(), s = new THREE.Vector3();
    spots.forEach((sp, i) => {
      for (let k = 0; k < PETALS; k++) petals.setColorAt(i * PETALS + k, sp.c);
      s.setScalar(sp.sc * 0.3);
      m.compose(new THREE.Vector3(sp.x, sp.y, sp.z), new THREE.Quaternion(), s);
      hearts.setMatrixAt(i, m);
    });
    return { petals, hearts, data: spots };
  }, []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3() }), []);
  const last = useRef(0);
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    // Mise à jour 30 fois par seconde suffit ; inutile loin de la forêt.
    if (t - last.current < 0.033 || camera.position.z < -40 || camera.position.y < 0) return;
    last.current = t;
    const { m, q, e, s, p } = tmp;
    const bloom = smoothstep(0, 1, fx.reveal);
    data.forEach((sp, i) => {
      const open = bloom * (0.55 + 0.45 * Math.sin(t * 0.35 + sp.ph));
      const tilt = 0.25 + open * 1.2;
      for (let k = 0; k < PETALS; k++) {
        e.set(tilt, (k / PETALS) * Math.PI * 2 + sp.ph, 0, 'YXZ');
        q.setFromEuler(e);
        p.set(sp.x, sp.y, sp.z);
        s.setScalar(sp.sc * (0.6 + open * 0.5));
        m.compose(p, q, s);
        petals.setMatrixAt(i * PETALS + k, m);
      }
    });
    petals.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <primitive object={petals} />
      <primitive object={hearts} />
    </>
  );
}

/* ── Rayons de soleil à travers la canopée ─────────────────────────────── */

function GodRays({ sunDir }: { sunDir: THREE.Vector3 }) {
  const mat = useMemo(() => shader({
    uniforms: { uColor: { value: new THREE.Color('#fff1c4') } },
    vertex: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragment: `${GLSL_NOISE}
uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
void main(){
  float n = g_noise(vec2(vUv.x * 8.0 + uTime * 0.05, vUv.y * 1.5));
  float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
  float a = edge * pow(vUv.y, 0.8) * (0.4 + n * 0.6) * 0.11;
  gl_FragColor = vec4(uColor * a, a);
}`,
    additive: true,
    side: THREE.DoubleSide,
    fog: false,
  }), []);
  const rays = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 9 }, () => {
      const x = -22 + r() * 34, z = 6 + r() * 26;
      return { pos: new THREE.Vector3(x, terrainHeight(x, z), z), w: 1.2 + r() * 2.2, len: 22 + r() * 8 };
    });
  }, []);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sunDir.clone().normalize()), [sunDir]);
  return (
    <>
      {rays.map((r, i) => (
        <group key={i} position={r.pos} quaternion={quat}>
          <mesh material={mat} position-y={r.len / 2}>
            <cylinderGeometry args={[r.w * 1.6, r.w, r.len, 12, 1, true]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ── Clairière abattue → replantée (selon l'année, illustratif) ────────── */

function Regrowth() {
  const year = useGaia(s => s.year);
  const target = regrowthOf(year);
  const grow = useRef(target);
  const { stumps, saplings, crowns, spots } = useMemo(() => {
    const r = rng(90);
    const spots = Array.from({ length: 26 }, () => {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * REGROW.r;
      const x = REGROW.x + Math.cos(a) * d, z = REGROW.z + Math.sin(a) * d;
      return { x, z, y: terrainHeight(x, z), h: 5 + r() * 5, delay: r() * 0.4 };
    });
    const stumps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.5, 0.7, 8), new THREE.MeshStandardMaterial({ color: '#8b6a48', roughness: 0.9 }), spots.length);
    const saplings = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 1, 1, 6), new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 0.9 }), spots.length);
    const crowns = new THREE.InstancedMesh(blobGeometry(1, 0.3, 4), windPatch(new THREE.MeshStandardMaterial({ color: '#4caf50', roughness: 0.8 }), { strength: 0.01, base: 2 }), spots.length);
    return { stumps, saplings, crowns, spots };
  }, []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3() }), []);
  useFrame((_, dt) => {
    const prev = grow.current;
    grow.current += (target - grow.current) * (1 - Math.exp(-dt * (gaia().reduced ? 8 : 2.2)));
    if (Math.abs(prev - grow.current) < 1e-4 && stumps.userData.ready) return;
    stumps.userData.ready = true;
    const g = grow.current;
    const { m, q, s, p } = tmp;
    spots.forEach((sp, i) => {
      const k = smoothstep(sp.delay, sp.delay + 0.6, g);
      // Souches visibles dans l'histoire, qui disparaissent sous la repousse.
      p.set(sp.x, sp.y + 0.2, sp.z); s.setScalar(1 - k * 0.6);
      m.compose(p, q, s); stumps.setMatrixAt(i, m);
      const h = Math.max(0.01, sp.h * k);
      p.set(sp.x + 0.8, sp.y + h / 2, sp.z); s.set(0.12 + k * 0.18, h, 0.12 + k * 0.18);
      m.compose(p, q, s); saplings.setMatrixAt(i, m);
      p.set(sp.x + 0.8, sp.y + h, sp.z); s.setScalar(Math.max(0.01, k * 2.2));
      m.compose(p, q, s); crowns.setMatrixAt(i, m);
    });
    stumps.instanceMatrix.needsUpdate = saplings.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <primitive object={stumps} />
      <primitive object={saplings} />
      <primitive object={crowns} />
    </>
  );
}

export function Forest({ sunDir }: { sunDir: THREE.Vector3 }) {
  return (
    <group>
      <Canopy />
      <Conifers />
      <Giants />
      <Palms />
      <Ferns />
      <Flowers />
      <Regrowth />
      <GodRays sunDir={sunDir} />
    </group>
  );
}
