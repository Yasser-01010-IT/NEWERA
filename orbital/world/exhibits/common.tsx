/** Shared building blocks for exhibitions. */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { sequence } from '../state/sequence';
import { useWorld } from '../state/store';

/** Composant actuellement sélectionné (lecture sans re-rendu, dans useFrame). */
export const activePart = () => useWorld.getState().part;
export const isReduced = () => useWorld.getState().settings.reducedMotion;

/**
 * Grand nombre / étiquette animé, fixé dans l'espace 3D. `render` reçoit le
 * temps de la séquence et renvoie le texte (ou null pour masquer).
 */
export function WorldText({ position, render, className = 'ow-world-number', color }: {
  position: [number, number, number];
  render: (time: number) => string | null;
  className?: string;
  color?: string;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const last = useRef<string | null>('');
  useFrame(() => {
    const text = render(sequence.time);
    if (text === last.current || !el.current) return;
    last.current = text;
    el.current.textContent = text ?? '';
    el.current.style.opacity = text ? '1' : '0';
  });
  return (
    <Html position={position} center zIndexRange={[35, 0]} style={{ pointerEvents: 'none' }}>
      <span ref={el} className={className} style={{ ['--c' as string]: color ?? '#fff' }} />
    </Html>
  );
}

/** Matériau émissif qui pulse quand son composant est sélectionné. */
export function usePulse(material: THREE.MeshStandardMaterial | null, partId: string, base = 0, boost = 1.6) {
  useFrame(state => {
    if (!material) return;
    const on = activePart() === partId;
    const target = on ? boost * (0.75 + 0.25 * Math.sin(state.clock.elapsedTime * 5)) : base;
    material.emissiveIntensity += (target - material.emissiveIntensity) * 0.15;
  });
}

/** Particules de flamme / poussière réutilisables. */
export function makeParticles(count: number) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) seeds[i] = Math.random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return { geometry, seeds };
}

export const lerp = THREE.MathUtils.lerp;

/** Texture ronde et douce pour les particules (fumée, poussière, gaz). */
let softDotTexture: THREE.Texture | null = null;
export function softDot() {
  if (softDotTexture) return softDotTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  softDotTexture = new THREE.CanvasTexture(c);
  return softDotTexture;
}

/** Pseudo-bruit déterministe (relief, rochers). */
export const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function valueNoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Disque de terrain en relief, qui se fond dans le noir sur les bords. */
export function Terrain({ radius = 6, color = '#b5552e', dark = '#3a160b', height = 0.35, seed = 0 }: {
  radius?: number; color?: string; dark?: string; height?: number; seed?: number;
}) {
  const geometry = useMemo(() => {
    // Disque subdivisé en anneaux pour porter le relief
    const ring = new THREE.RingGeometry(0.001, radius, 96, 40);
    ring.rotateX(-Math.PI / 2);
    const pos = ring.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color(color), c2 = new THREE.Color(dark), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z) / radius;
      const n = valueNoise(x * 0.9 + seed, z * 0.9) * 0.6 + valueNoise(x * 2.6 + seed, z * 2.6) * 0.3 + valueNoise(x * 7 + seed, z * 7) * 0.1;
      const flat = Math.min(1, Math.max(0, (r - 0.18) / 0.25)); // zone plate au centre
      pos.setY(i, (n - 0.5) * height * 2 * flat - r * r * 0.6);
      tmp.copy(c1).lerp(c2, Math.min(1, (1 - n) * 0.6 + Math.pow(r, 3)));
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    ring.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    ring.computeVertexNormals();
    return ring;
  }, [radius, color, dark, height, seed]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  );
}

/** Étiquette fixe dans l'espace (ex. « FICTION »). */
export function Tag({ position, text, color = '#fff', show }: { position: [number, number, number]; text: string; color?: string; show?: (t: number) => boolean }) {
  return <WorldText position={position} className="ow-world-tag" color={color} render={t => (!show || show(t) ? text : null)} />;
}

/** Nuage de particules piloté par une fonction (position calculée par particule). */
export function Particles({ count, size = 0.25, color = '#ffffff', opacity = 0.8, additive = false, update }: {
  count: number; size?: number; color?: string; opacity?: number; additive?: boolean;
  /** Écrit la position de la particule i dans out ; renvoie false pour la cacher. */
  update: (i: number, seed: number, time: number, out: THREE.Vector3) => boolean;
}) {
  const { geometry, seeds } = useMemo(() => makeParticles(count), [count]);
  const material = useRef<THREE.PointsMaterial>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const attr = geometry.attributes.position as THREE.BufferAttribute;
    let visible = 0;
    for (let i = 0; i < count; i++) {
      if (update(i, seeds[i], sequence.time, v)) { attr.setXYZ(i, v.x, v.y, v.z); visible++; }
      else attr.setXYZ(i, 0, -999, 0);
    }
    attr.needsUpdate = true;
    if (material.current) material.current.visible = visible > 0;
  });
  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial ref={material} size={size} map={softDot()} color={color} transparent opacity={opacity} depthWrite={false}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} sizeAttenuation toneMapped={!additive} />
    </points>
  );
}
