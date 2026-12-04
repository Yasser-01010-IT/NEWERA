/** Animated return portal, present in both worlds: back to the hall. */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { portalMaterial, windPatch } from './shaders';
import { Interactive, Particles } from './common';
import { fx } from '../state/fx';
import { useGaia } from '../state/store';
import { useTag } from '../lib/tags';
import { exitWorld } from '../lib/transit';
import { RETURN_SIZE, type ReturnPortal as RP } from '../lib/stations';
import { leafGeometry } from '../hall/layout';
import { rng } from '../lib/noise';

const ID = 'return-portal';

export function ReturnPortal({ portal, kind }: { portal: RP; kind: 'environment' | 'energy' }) {
  const hovered = useGaia(s => s.hover === ID);
  const h = useRef(0);
  const ring = useRef<THREE.Mesh>(null);
  const R = RETURN_SIZE.r;
  const accent = kind === 'environment' ? '#A3E635' : '#F5C96B';

  const surface = useMemo(() => {
    const geo = new THREE.CircleGeometry(R, 64);
    const n = geo.attributes.position.count;
    geo.setAttribute('aCenter', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aRand', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    return { geo, mat: portalMaterial('hall') };
  }, [R]);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: kind === 'environment' ? '#3b2a1c' : '#2a2a27', metalness: kind === 'energy' ? 0.9 : 0, roughness: kind === 'energy' ? 0.3 : 0.9, emissive: accent, emissiveIntensity: 0.15 }), [kind, accent]);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(2), toneMapped: false }), [accent]);

  // Couronne de feuilles (Environnement) qui frémit.
  const wreath = useMemo(() => {
    if (kind !== 'environment') return null;
    const r = rng(5);
    const n = 220;
    const mat = windPatch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), { strength: 0, flutter: 0.03, glow: { value: 0.25 } });
    const mesh = new THREE.InstancedMesh(leafGeometry(0.42, 0.2), mat, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const cols = ['#10B981', '#A3E635', '#2DD4BF', '#0B3D2E'].map(c => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const rad = R + 0.15 + r() * 0.35;
      p.set(Math.cos(a) * rad, Math.sin(a) * rad, (r() - 0.5) * 0.4);
      e.set(r() * 6, r() * 6, a - Math.PI / 2 + (r() - 0.5));
      q.setFromEuler(e);
      s.setScalar(0.7 + r() * 0.8);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, cols[Math.floor(r() * cols.length)]);
    }
    return mesh;
  }, [kind, R]);

  const tagPos = useMemo(() => new THREE.Vector3(portal.pos[0], portal.pos[1] + RETURN_SIZE.y + R + 0.9, portal.pos[2]), [portal, R]);
  useTag('return', tagPos, 'Retour au musée', hovered, { tone: '#2DD4BF' });

  const speed = useRef(1);
  useFrame((_, dt) => {
    h.current += ((hovered ? 1 : 0) - h.current) * (1 - Math.exp(-dt * 4));
    const o = fx.returnOpen;
    surface.mat.uniforms.uHover.value = h.current;
    surface.mat.uniforms.uOpen.value = o;
    frame.emissiveIntensity = 0.15 + h.current * 0.6 + o;
    speed.current = 1 + h.current * 3 + o * 6;
    if (ring.current) ring.current.rotation.z += dt * (0.4 + h.current * 1.5 + o * 4);
  });

  return (
    <group position={portal.pos} rotation-y={portal.rotY}>
      <group position-y={RETURN_SIZE.y}>
        <Interactive id={ID} onSelect={() => { void exitWorld(); }}>
          <mesh geometry={surface.geo} material={surface.mat} />
          <mesh visible={false}><circleGeometry args={[R + 1, 24]} /></mesh>
        </Interactive>
        <mesh material={frame}><torusGeometry args={[R + 0.08, kind === 'energy' ? 0.16 : 0.2, 16, 96]} /></mesh>
        <mesh ref={ring} material={glow} position-z={0.1}>
          <torusGeometry args={[R + 0.45, 0.02, 6, 128, Math.PI * 1.6]} />
        </mesh>
        {wreath && <primitive object={wreath} />}
        <pointLight color={accent} intensity={8} distance={9} decay={1.6} position-z={1} />
        <Particles count={80} box={[5, 5, 2.5]} color={accent} size={4} drift={[0, 0.3, 0]} speed={speed} seed={4} />
      </group>
      {/* Socle */}
      <mesh position-y={0.1} material={frame}>
        <cylinderGeometry args={[R * 0.9, R * 1.05, 0.25, 32]} />
      </mesh>
      <mesh position-y={0.24} rotation-x={-Math.PI / 2} material={glow}>
        <ringGeometry args={[R * 0.82, R * 0.86, 64]} />
      </mesh>
    </group>
  );
}
