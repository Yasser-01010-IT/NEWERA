/**
 * JAMES WEBB. A faithful representation (simplified):
 * - primary mirror with 18 hexagonal segments, two wings of 3 segments folded
 *   back, unfolding then lighting up one by one;
 * - secondary mirror on a tripod;
 * - five-layer sunshield deploying;
 * - path of the infrared light: primary → secondary → instruments.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sequence, span, ease } from '../state/sequence';
import { activePart, WorldText } from './common';

// Frise globale (secondes) : plié 0–4, pare-soleil 4–10, miroir 10–17, lumière 17–24.
const T = { shield: [4.3, 9.5], tower: [5, 9.8], secondary: [10.2, 12.2], wings: [12, 14.2], light: [14, 17], rays: [17.2, 24] } as const;

const R = 0.3; // rayon d'un segment
const MIRROR_Y = 2.3;

function hexSegments() {
  const cells: { q: number; r: number; x: number; y: number }[] = [];
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      const s = -q - r;
      const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
      if (dist === 0 || dist > 2) continue;
      cells.push({ q, r, x: R * 1.5 * q, y: R * Math.sqrt(3) * (r + q / 2) });
    }
  }
  return cells; // 18 segments
}

export function Jwst() {
  const cells = useMemo(hexSegments, []);
  const hexGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(R * 0.965, R * 0.965, 0.04, 6);
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.PI / 6 + Math.PI / 6);
    return g;
  }, []);
  const segMaterials = useMemo(() => cells.map(() => new THREE.MeshStandardMaterial({ color: '#f5c451', metalness: 1, roughness: 0.18, emissive: new THREE.Color('#ffb02e'), emissiveIntensity: 0 })), [cells]);
  const layerMaterials = useMemo(() => Array.from({ length: 5 }, (_, i) => new THREE.MeshStandardMaterial({
    color: i % 2 ? '#d9c6ff' : '#f0d9ff', metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide,
    emissive: new THREE.Color('#9b7bff'), emissiveIntensity: 0, transparent: true, opacity: 0.95,
  })), []);
  const isimMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1c2540', metalness: 0.6, roughness: 0.5, emissive: new THREE.Color('#4fe3ff'), emissiveIntensity: 0 }), []);
  const kite = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 1.05); s.lineTo(1.75, 0); s.lineTo(0, -1.05); s.lineTo(-1.75, 0); s.closePath();
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const leftWing = useRef<THREE.Group>(null);
  const rightWing = useRef<THREE.Group>(null);
  const secondary = useRef<THREE.Group>(null);
  const mirrorAssembly = useRef<THREE.Group>(null);
  const layers = useRef<(THREE.Mesh | null)[]>([]);
  const photons = useRef<THREE.InstancedMesh>(null);
  const rays = useRef<THREE.Group>(null);

  // Trajets de la lumière (dans le repère de l'assemblage miroir).
  const paths = useMemo(() => {
    const hits = [[-0.6, 0.35], [0.6, 0.35], [-0.45, -0.5], [0.45, -0.5], [0, 0.85], [0.95, -0.1], [-0.95, -0.1]];
    return hits.map(([x, y]) => [
      new THREE.Vector3(x, y, 7),
      new THREE.Vector3(x, y, (x * x + y * y) * 0.08),
      new THREE.Vector3(0, 0.15, 1.75),
      new THREE.Vector3(0, -0.05, -0.25),
    ]);
  }, []);
  const rayLines = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({ color: new THREE.Color('#ff6a3d').multiplyScalar(2), transparent: true, opacity: 0.55, toneMapped: false });
    return paths.map(p => new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), mat));
  }, [paths]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const time = sequence.time;
    const part = activePart();
    const pulse = 0.75 + 0.25 * Math.sin(state.clock.elapsedTime * 5);

    // Tour déployable : l'assemblage miroir monte au-dessus du pare-soleil.
    const tower = ease(span(time, ...T.tower));
    if (mirrorAssembly.current) mirrorAssembly.current.position.y = 1.35 + tower * (MIRROR_Y - 1.35);

    // Pare-soleil : couches qui s'ouvrent et s'écartent.
    layers.current.forEach((m, i) => {
      if (!m) return;
      const k = ease(span(time, T.shield[0] + i * 0.35, T.shield[1] - (4 - i) * 0.2));
      m.scale.set(0.1 + 0.9 * k, 1, 0.12 + 0.88 * k);
      m.position.y = 0.32 + i * (0.02 + 0.07 * k);
      const mat = layerMaterials[i];
      mat.emissiveIntensity += ((part === 'sunshield' ? 0.9 * pulse : 0) - mat.emissiveIntensity) * 0.15;
    });

    // Miroir secondaire : le trépied se relève.
    const sec = ease(span(time, ...T.secondary));
    if (secondary.current) secondary.current.rotation.x = (1 - sec) * -1.9;

    // Ailes du miroir primaire repliées vers l'arrière, puis dépliées.
    const wings = ease(span(time, ...T.wings));
    if (leftWing.current) leftWing.current.rotation.y = (1 - wings) * 2.2;
    if (rightWing.current) rightWing.current.rotation.y = -(1 - wings) * 2.2;

    // Les 18 segments s'illuminent un par un.
    const lit = span(time, ...T.light) * cells.length;
    segMaterials.forEach((mat, i) => {
      const on = Math.min(1, Math.max(0, lit - i));
      const target = part === 'mirror' ? 0.9 * pulse : on * 0.35 * (1 - span(time, T.light[1], T.light[1] + 2)) + on * 0.08;
      mat.emissiveIntensity += (target - mat.emissiveIntensity) * 0.2;
    });
    isimMaterial.emissiveIntensity += ((part === 'instruments' ? 1.4 * pulse : 0) - isimMaterial.emissiveIntensity) * 0.15;

    // Lumière infrarouge : photons le long des trajets.
    const showRays = part === 'infrared' || span(time, ...T.rays) > 0;
    if (rays.current) rays.current.visible = showRays;
    if (photons.current) {
      photons.current.visible = showRays;
      const tt = state.clock.elapsedTime;
      paths.forEach((p, i) => {
        for (let k = 0; k < 3; k++) {
          const u = ((tt * 0.35 + i * 0.13 + k / 3) % 1) * 3; // 3 segments par trajet
          const seg = Math.floor(u);
          const f = u - seg;
          dummy.position.lerpVectors(p[seg], p[seg + 1], f);
          dummy.scale.setScalar(seg === 0 ? 1 : 0.8);
          dummy.updateMatrix();
          photons.current!.setMatrixAt(i * 3 + k, dummy.matrix);
        }
      });
      photons.current.instanceMatrix.needsUpdate = true;
    }
  });

  const wingCells = (side: number) => cells.filter(c => c.q === 2 * side);
  const centerCells = cells.filter(c => Math.abs(c.q) < 2);
  const hinge = R * 2.25;
  const z = (c: { x: number; y: number }) => (c.x * c.x + c.y * c.y) * 0.08;
  const segIndex = (c: { q: number; r: number }) => cells.findIndex(o => o.q === c.q && o.r === c.r);

  return (
    <group>
      {/* Plateforme du vaisseau (bus), panneau solaire, antenne */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.7, 0.35, 0.7]} />
        <meshStandardMaterial color="#2a3350" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.05, -1.1]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[1.0, 0.03, 1.3]} />
        <meshStandardMaterial color="#1b3a8f" metalness={0.4} roughness={0.35} emissive="#0b1e55" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.45, -0.25, 0.3]} rotation={[0.6, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.02, 0.08, 20]} />
        <meshStandardMaterial color="#cfd5e3" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Pare-soleil : 5 couches */}
      {layerMaterials.map((mat, i) => (
        <mesh key={i} ref={el => { layers.current[i] = el; }} geometry={kite} material={mat} position={[0, 0.32 + i * 0.09, 0]} />
      ))}

      {/* Tour + assemblage optique */}
      <mesh position={[0, 0.9, -0.15]}>
        <boxGeometry args={[0.12, 1.2, 0.12]} />
        <meshStandardMaterial color="#8a93a8" metalness={0.7} roughness={0.4} />
      </mesh>
      <group ref={mirrorAssembly} position={[0, 1.35, 0]} rotation={[-0.12, 0, 0]}>
        {/* Instruments (ISIM) derrière le miroir */}
        <mesh position={[0, -0.05, -0.3]} material={isimMaterial}>
          <boxGeometry args={[0.6, 0.6, 0.35]} />
        </mesh>
        {/* Structure arrière */}
        <mesh position={[0, 0, -0.08]}>
          <boxGeometry args={[1.0, 1.6, 0.06]} />
          <meshStandardMaterial color="#1a2036" metalness={0.5} roughness={0.6} />
        </mesh>
        {centerCells.map(c => (
          <mesh key={`${c.q},${c.r}`} geometry={hexGeo} material={segMaterials[segIndex(c)]} position={[c.x, c.y, z(c)]} />
        ))}
        {[-1, 1].map(side => (
          <group key={side} ref={side < 0 ? leftWing : rightWing} position={[side * hinge, 0, 0]}>
            {wingCells(side).map(c => (
              <mesh key={`${c.q},${c.r}`} geometry={hexGeo} material={segMaterials[segIndex(c)]} position={[c.x - side * hinge, c.y, z(c)]} />
            ))}
          </group>
        ))}
        {/* Miroir secondaire sur trépied */}
        <group ref={secondary} position={[0, -0.75, 0.05]}>
          {[[-0.8, 0, 0.05], [0.8, 0, 0.05], [0, 1.45, 0.05]].map(([x, y, zz], i) => {
            const start = new THREE.Vector3(x, y + 0.75, zz);
            const end = new THREE.Vector3(0, 0.9, 1.7);
            const mid = start.clone().add(end).multiplyScalar(0.5);
            const len = start.distanceTo(end);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
            return (
              <mesh key={i} position={mid} quaternion={q}>
                <cylinderGeometry args={[0.012, 0.012, len, 6]} />
                <meshStandardMaterial color="#9aa3b5" metalness={0.8} roughness={0.3} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.9, 1.72]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.03, 6]} />
            <meshStandardMaterial color="#f5c451" metalness={1} roughness={0.15} emissive="#ffb02e" emissiveIntensity={0.2} />
          </mesh>
        </group>
        {/* Rayons infrarouges */}
        <group ref={rays} visible={false}>
          {rayLines.map((l, i) => <primitive key={i} object={l} />)}
        </group>
        <instancedMesh ref={photons} args={[undefined, undefined, paths.length * 3]} visible={false} frustumCulled={false}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshBasicMaterial color={new THREE.Color('#ff7a45').multiplyScalar(3)} toneMapped={false} />
        </instancedMesh>
      </group>

      <WorldText position={[2.2, 3.4, 0]} color="#ffd27a" render={t => {
        if (t < T.light[0]) return null;
        const n = Math.min(18, Math.ceil(span(t, ...T.light) * 18));
        return `${n} / 18`;
      }} />
      <WorldText position={[2.5, 0.9, 0]} className="ow-world-tag" color="#d9c6ff" render={t => (t >= T.shield[0] && t < T.secondary[0] ? `${Math.min(5, Math.ceil(span(t, ...T.shield) * 5))} couches` : null)} />
      <WorldText position={[0, -0.7, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t < T.shield[0] ? 'Plié pour Ariane 5' : null)} />
    </group>
  );
}
