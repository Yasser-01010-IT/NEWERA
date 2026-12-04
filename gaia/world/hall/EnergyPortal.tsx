/**
 * PORTAL 02 — ENERGY. Metal ring, rotating gold rings, mechanical crowns,
 * a halo of hexagonal solar cells and electrical pathways on the floor. The
 * door is an iris diaphragm whose blades retract into the frame.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PORTALS } from './layout';
import { portalMaterial, shader } from '../scene/shaders';
import { FlowLine, Interactive, Particles } from '../scene/common';
import { fx } from '../state/fx';
import { useGaia } from '../state/store';
import { useTag } from '../lib/tags';
import { rng } from '../lib/noise';
import { enterWorld, preloadWorld } from '../lib/transit';

const ID = 'portal-energy';
const R = 2.9;
const BLADES = 10;

function bladeGeometry() {
  // Lame de diaphragme : pivot sur le bord (origine), pointe vers le centre (-x).
  const w = R * Math.sin(Math.PI / BLADES) * 1.45;
  const s = new THREE.Shape();
  s.moveTo(0.1, -w);
  s.quadraticCurveTo(-R * 0.55, -w * 0.9, -R * 1.08, -0.05);
  s.lineTo(-R * 1.08, 0.12);
  s.quadraticCurveTo(-R * 0.5, w * 0.55, 0.1, w * 0.85);
  s.lineTo(0.1, -w);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 10 });
  return g;
}

/** Points dorés en orbite autour de l'anneau. */
function useOrbiters(count: number) {
  return useMemo(() => {
    const r = rng(77);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const a = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      a[i * 4] = r() * Math.PI * 2;
      a[i * 4 + 1] = R + 0.3 + r() * 2.4;
      a[i * 4 + 2] = (0.15 + r() * 0.5) * (r() < 0.5 ? -1 : 1);
      a[i * 4 + 3] = (r() - 0.5) * 1.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aOrbit', new THREE.BufferAttribute(a, 4));
    const mat = shader({
      uniforms: { uPhase: { value: 0 }, uColor: { value: new THREE.Color('#F5C96B') }, uPixel: { value: Math.min(window.devicePixelRatio || 1, 2) }, uBright: { value: 1 } },
      vertex: `attribute vec4 aOrbit; uniform float uPhase; uniform float uPixel; varying float vF;
void main(){
  float ang = aOrbit.x + uPhase * aOrbit.z;
  vec3 p = vec3(cos(ang) * aOrbit.y, sin(ang) * aOrbit.y, aOrbit.w);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vF = fract(aOrbit.x * 3.1);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (3.0 + vF * 4.0) * uPixel * (30.0 / max(-mv.z, 0.5));
}`,
      fragment: `uniform vec3 uColor; uniform float uBright; varying float vF;
void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(uColor * (1.5 + vF) * uBright, a * a); }`,
      additive: true,
      fog: false,
    });
    return { geo, mat };
  }, [count]);
}

export function EnergyPortal() {
  const p = PORTALS.energy;
  const quality = useGaia(s => s.quality);
  const hovered = useGaia(s => s.hover === ID);
  const h = useRef(0);
  const speed = useRef(1);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const ring3 = useRef<THREE.Mesh>(null);
  const crownA = useRef<THREE.InstancedMesh>(null);
  const crownB = useRef<THREE.InstancedMesh>(null);
  const blades = useRef<(THREE.Group | null)[]>([]);
  const hexes = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const flowMats = useRef<THREE.ShaderMaterial[]>([]);

  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2a27', metalness: 0.92, roughness: 0.28, emissive: '#3a2a08', emissiveIntensity: 0.2 }), []);
  const gold = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#F5C96B').multiplyScalar(2.2), toneMapped: false }), []);
  const bladeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#57524a', metalness: 0.85, roughness: 0.3, emissive: '#F5C96B', emissiveIntensity: 0.08 }), []);
  const edgeMat = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color('#F5C96B').multiplyScalar(1.4), transparent: true, opacity: 0.55, toneMapped: false }), []);
  const hexMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0d2340', metalness: 0.7, roughness: 0.18, emissive: '#F5C96B', emissiveIntensity: 0.05 }), []);
  const bladeGeo = useMemo(() => bladeGeometry(), []);
  const bladeEdges = useMemo(() => new THREE.EdgesGeometry(bladeGeo, 30), [bladeGeo]);

  const door = useMemo(() => {
    const geo = new THREE.CircleGeometry(R, 96);
    const n = geo.attributes.position.count;
    geo.setAttribute('aCenter', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aRand', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    return { geo, mat: portalMaterial('energy') };
  }, []);
  const beyondMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4d6').multiplyScalar(2.6), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), []);

  // Couronnes mécaniques : dents et segments qui tournent.
  const crownGeoA = useMemo(() => new THREE.BoxGeometry(0.16, 0.42, 0.22), []);
  const crownGeoB = useMemo(() => new THREE.CylinderGeometry(0.1, 0.22, 0.5, 4), []);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    const z = new THREE.Vector3(0, 0, 1);
    if (crownA.current) {
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * Math.PI * 2;
        pos.set(Math.cos(a) * (R + 0.62), Math.sin(a) * (R + 0.62), -0.2);
        q.setFromAxisAngle(z, a);
        m.compose(pos, q, s);
        crownA.current.setMatrixAt(i, m);
      }
      crownA.current.instanceMatrix.needsUpdate = true;
    }
    if (crownB.current) {
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        pos.set(Math.cos(a) * (R + 1.15), Math.sin(a) * (R + 1.15), -0.45);
        q.setFromAxisAngle(z, a - Math.PI / 2);
        m.compose(pos, q, s);
        crownB.current.setMatrixAt(i, m);
      }
      crownB.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Halo de cellules solaires hexagonales.
  const hexData = useMemo(() => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 + 0.1;
    const rad = R + 2.3 + (i % 2) * 0.55;
    return { a, pos: [Math.cos(a) * rad, Math.sin(a) * rad, -0.75 - (i % 2) * 0.2] as [number, number, number] };
  }), []);
  const hexEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 6)), []);

  // Chemins électriques au sol, en angles droits, convergeant vers le socle.
  const paths = useMemo(() => {
    const r = rng(19);
    return Array.from({ length: quality === 'high' ? 8 : 5 }, (_, i) => {
      const a = Math.PI * (0.05 + (i / 7) * 0.9) * (i % 2 ? 1 : 1);
      const far = 13 + r() * 6;
      const sx = Math.cos(a) * far, sz = Math.sin(a) * far * 0.9 + 1;
      const mx = sx * (0.35 + r() * 0.2);
      const pts = [
        new THREE.Vector3(sx, 0.03, sz),
        new THREE.Vector3(mx, 0.03, sz),
        new THREE.Vector3(mx, 0.03, 1.8 + r() * 1.2),
        new THREE.Vector3(Math.sign(mx) * 1.2, 0.03, 1.4),
        new THREE.Vector3(0, 0.03, 0.9),
      ];
      const path = new THREE.CurvePath<THREE.Vector3>();
      for (let k = 0; k < pts.length - 1; k++) path.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
      return path;
    });
  }, [quality]);

  const orbit = useOrbiters(quality === 'high' ? 420 : 180);

  const tagPos = useMemo(() => new THREE.Vector3(p.pos[0], p.centerY + R + 2.3, p.pos[2]), [p.pos, p.centerY]);
  useTag('title-energy', tagPos, p.title, hovered, { sub: p.sub, tone: '#F5C96B' });

  const phase = useRef(0);
  useFrame((_, dt) => {
    const target = hovered ? 1 : 0;
    h.current += (target - h.current) * (1 - Math.exp(-dt * 4));
    const hv = h.current;
    const o = fx.open.energy;
    const d = Math.min(dt, 0.1);
    const sp = 1 + hv * 2.5 + o * 7;
    phase.current += d * sp;
    if (ring1.current) { ring1.current.rotation.x += d * 0.35 * sp; ring1.current.rotation.y += d * 0.12 * sp; }
    if (ring2.current) { ring2.current.rotation.y += d * 0.42 * sp; ring2.current.rotation.z += d * 0.08 * sp; }
    if (ring3.current) { ring3.current.rotation.x -= d * 0.22 * sp; ring3.current.rotation.z += d * 0.3 * sp; }
    if (crownA.current) crownA.current.rotation.z += d * 0.18 * sp;
    if (crownB.current) crownB.current.rotation.z -= d * 0.11 * sp;
    // Diaphragme : chaque lame pivote et se rétracte dans le cadre.
    blades.current.forEach((b) => {
      if (!b) return;
      const child = b.children[0] as THREE.Group;
      child.rotation.z = -o * 1.15 - hv * 0.06;
      child.scale.setScalar(1 - o * 0.82);
    });
    if (hexes.current) {
      hexes.current.children.forEach((c, i) => {
        const hd = hexData[i];
        // Les cellules s'orientent vers le centre au survol, comme vers le soleil.
        c.rotation.set(Math.PI / 2 - hv * 0.5 * Math.sin(hd.a) + Math.sin(phase.current * 0.4 + i) * 0.05, 0, hd.a + hv * 0.4);
      });
    }
    bladeMat.emissiveIntensity = 0.08 + hv * 0.2 + o * 0.6;
    edgeMat.opacity = 0.45 + hv * 0.5;
    hexMat.emissiveIntensity = 0.05 + hv * 0.35 + o;
    metal.emissiveIntensity = 0.2 + hv * 0.6;
    door.mat.uniforms.uHover.value = hv;
    door.mat.uniforms.uOpen.value = o;
    beyondMat.opacity = THREE.MathUtils.smoothstep(o, 0.2, 0.75);
    flowMats.current.forEach(m => { m.uniforms.uIntensity.value = 0.45 + hv * 0.9 + o * 2; m.uniforms.uSpeed.value = 0.5 + hv * 1.2 + o * 3; });
    orbit.mat.uniforms.uPhase.value = phase.current;
    orbit.mat.uniforms.uBright.value = 0.8 + hv * 0.8 + o * 2;
    speed.current = sp;
    if (light.current) light.current.intensity = 14 + hv * 26 + o * 120;
  });

  return (
    <group position={p.pos} rotation-y={p.rotY}>
      {/* Socle */}
      <mesh position={[0, 0.12, 0]} material={metal} receiveShadow>
        <cylinderGeometry args={[3.8, 4, 0.24, 64]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={metal}>
        <cylinderGeometry args={[3.1, 3.3, 0.2, 64]} />
      </mesh>
      <mesh position={[0, 0.45, 0]} rotation-x={-Math.PI / 2} material={gold}>
        <ringGeometry args={[3.08, 3.14, 96]} />
      </mesh>

      <group position-y={p.centerY}>
        <Interactive id={ID} onSelect={() => enterWorld('energy')}>
          <group onPointerEnter={() => preloadWorld('energy')}>
            <mesh geometry={door.geo} material={door.mat} position-z={-0.02} />
            <mesh visible={false}>
              <circleGeometry args={[R + 2, 32]} />
            </mesh>
          </group>
        </Interactive>
        <mesh position-z={-0.06} material={beyondMat}>
          <circleGeometry args={[R, 64]} />
        </mesh>
        {/* Cadre */}
        <mesh material={metal} castShadow>
          <torusGeometry args={[R + 0.22, 0.26, 24, 128]} />
        </mesh>
        <mesh material={gold} position-z={0.18}>
          <torusGeometry args={[R + 0.02, 0.025, 8, 160]} />
        </mesh>
        {/* Lames du diaphragme */}
        {Array.from({ length: BLADES }, (_, i) => {
          const a = (i / BLADES) * Math.PI * 2;
          return (
            <group key={i} ref={el => { blades.current[i] = el; }} position={[Math.cos(a) * R, Math.sin(a) * R, 0.02 + i * 0.006]} rotation-z={a}>
              <group>
                <mesh geometry={bladeGeo} material={bladeMat} />
                <lineSegments geometry={bladeEdges} material={edgeMat} />
              </group>
            </group>
          );
        })}
        {/* Anneaux d'or */}
        <mesh ref={ring1} material={gold}><torusGeometry args={[R + 1.0, 0.03, 8, 160]} /></mesh>
        <mesh ref={ring2} material={gold} rotation-x={0.6}><torusGeometry args={[R + 1.45, 0.022, 8, 160]} /></mesh>
        <mesh ref={ring3} material={gold} rotation-y={0.9}><torusGeometry args={[R + 1.9, 0.018, 8, 180]} /></mesh>
        {/* Couronnes mécaniques */}
        <instancedMesh ref={crownA} args={[crownGeoA, metal, 56]} />
        <instancedMesh ref={crownB} args={[crownGeoB, metal, 28]} />
        {/* Cellules solaires */}
        <group ref={hexes}>
          {hexData.map((hd, i) => (
            <group key={i} position={hd.pos}>
              <mesh material={hexMat}><cylinderGeometry args={[0.62, 0.62, 0.08, 6]} /></mesh>
              <lineSegments geometry={hexEdges} material={gold} />
            </group>
          ))}
        </group>
        <points geometry={orbit.geo} material={orbit.mat} frustumCulled={false} />
        <pointLight ref={light} position={[0, 0, 1.8]} color="#ffcf70" distance={16} decay={1.6} intensity={14} />
      </group>

      {paths.map((path, i) => (
        <FlowLine key={i} curve={path} color="#F5C96B" radius={0.035} dash={12} speed={0.5} segments={160}
          onMaterial={m => { flowMats.current[i] = m; }} />
      ))}
      <Particles count={quality === 'high' ? 160 : 70} box={[10, 9, 5]} position={[0, 4.4, 1]} color="#ffd98a" size={4} drift={[0, 0.3, 0]} speed={speed} seed={51} />
    </group>
  );
}
