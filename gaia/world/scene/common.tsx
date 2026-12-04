/**
 * Shared 3D pieces: particles, flows of light along a curve, clickable
 * objects and pulsing beacons that show where to click.
 */

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { flowMaterial, pointsMaterial } from './shaders';
import { gaia, useGaia } from '../state/store';
import { useTag } from '../lib/tags';
import { rng } from '../lib/noise';

/* ── Particules flottantes ──────────────────────────────────────────────── */

interface ParticlesProps {
  count: number;
  box: [number, number, number];
  color: THREE.ColorRepresentation;
  size?: number;
  opacity?: number;
  drift?: [number, number, number];
  position?: [number, number, number];
  /** Multiplicateur de vitesse, modifiable chaque image. */
  speed?: { current: number };
  additive?: boolean;
  seed?: number;
}

export function Particles({ count, box, color, size = 5, opacity = 0.85, drift = [0, 0.25, 0], position, speed, additive = true, seed = 7 }: ParticlesProps) {
  const { geometry, material } = useMemo(() => {
    const r = rng(seed);
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * box[0];
      pos[i * 3 + 1] = (r() - 0.5) * box[1];
      pos[i * 3 + 2] = (r() - 0.5) * box[2];
      seeds[i] = r();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    const material = pointsMaterial(color, { size, opacity, additive });
    material.uniforms.uBox.value.set(...box);
    material.uniforms.uDrift.value.set(...drift);
    return { geometry, material };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const phase = useRef(0);
  useFrame((_, dt) => {
    phase.current += Math.min(dt, 0.1) * (speed?.current ?? 1) * (gaia().reduced ? 0.4 : 1);
    material.uniforms.uPhase.value = phase.current;
  });
  return <points geometry={geometry} material={material} position={position} frustumCulled={false} />;
}

/* ── Courbe échantillonnée (lecture rapide d'un point à t) ─────────────── */

export class Track {
  pts: THREE.Vector3[];
  constructor(curve: THREE.Curve<THREE.Vector3>, samples = 200) {
    this.pts = curve.getSpacedPoints(samples);
  }
  at(t: number, out: THREE.Vector3) {
    const n = this.pts.length - 1;
    const f = Math.min(Math.max(t, 0), 0.99999) * n;
    const i = Math.floor(f);
    return out.copy(this.pts[i]).lerp(this.pts[i + 1], f - i);
  }
}

/* ── Flux lumineux le long d'une courbe ────────────────────────────────── */

interface FlowLineProps {
  curve: THREE.Curve<THREE.Vector3>;
  color: THREE.ColorRepresentation;
  radius?: number;
  dash?: number;
  speed?: number;
  base?: number;
  segments?: number;
  /** Reçoit le matériau pour piloter uIntensity / uProgress. */
  onMaterial?: (m: THREE.ShaderMaterial) => void;
  visible?: boolean;
}

export function FlowLine({ curve, color, radius = 0.06, dash = 10, speed = 0.5, base = 0.12, segments = 120, onMaterial, visible = true }: FlowLineProps) {
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, segments, radius, 6, false), [curve, segments, radius]);
  const material = useMemo(() => flowMaterial(color, { dash, speed, base }), [color, dash, speed, base]);
  useEffect(() => { onMaterial?.(material); }, [material, onMaterial]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh geometry={geometry} material={material} visible={visible} renderOrder={2} />;
}

/* ── Particules qui voyagent le long d'une courbe ──────────────────────── */

interface FlowParticlesProps {
  curve: THREE.Curve<THREE.Vector3>;
  count?: number;
  color: THREE.ColorRepresentation;
  size?: number;
  /** Tours de courbe par seconde. */
  rate?: number;
  /** Intensité 0 → 1, modifiable chaque image. */
  level?: { current: number };
  spread?: number;
  reverse?: boolean;
}

export function FlowParticles({ curve, count = 40, color, size = 6, rate = 0.25, level, spread = 0.15, reverse = false }: FlowParticlesProps) {
  const track = useMemo(() => new Track(curve, 240), [curve]);
  const { geometry, material, offsets } = useMemo(() => {
    const r = rng(count * 13 + 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const seeds = new Float32Array(count);
    const offsets = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      seeds[i] = r();
      offsets[i * 4] = i / count;
      offsets[i * 4 + 1] = (r() - 0.5) * spread;
      offsets[i * 4 + 2] = (r() - 0.5) * spread;
      offsets[i * 4 + 3] = (r() - 0.5) * spread;
    }
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    const material = pointsMaterial(color, { size, opacity: 1 });
    material.uniforms.uBox.value.set(0, 0, 0);
    material.uniforms.uWobble.value = 0;
    return { geometry, material, offsets };
  }, [count, color, size, spread]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const phase = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const l = level?.current ?? 1;
    material.uniforms.uOpacity.value = l;
    if (l <= 0.001) return;
    phase.current += Math.min(dt, 0.1) * rate * (0.3 + l * 0.7) * (gaia().reduced ? 0.5 : 1);
    const arr = geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      let t = (offsets[i * 4] + phase.current) % 1;
      if (reverse) t = 1 - t;
      track.at(t, tmp);
      arr[i * 3] = tmp.x + offsets[i * 4 + 1];
      arr[i * 3 + 1] = tmp.y + offsets[i * 4 + 2];
      arr[i * 3 + 2] = tmp.z + offsets[i * 4 + 3];
    }
    geometry.attributes.position.needsUpdate = true;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}

/* ── Objet cliquable ───────────────────────────────────────────────────── */

interface InteractiveProps {
  id: string;
  children: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

export function Interactive({ id, children, onSelect, disabled = false }: InteractiveProps) {
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (disabled || gaia().transit) return;
    gaia().setHover(id);
    document.body.style.cursor = 'pointer';
  };
  const out = () => {
    if (gaia().hover === id) gaia().setHover(null);
    document.body.style.cursor = '';
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (disabled || e.delta > 8 || gaia().transit) return;
    document.body.style.cursor = '';
    onSelect();
  };
  return <group onPointerOver={over} onPointerOut={out} onClick={click}>{children}</group>;
}

/* ── Balise pulsante : « touchez ici » ─────────────────────────────────── */

interface BeaconProps {
  id: string;
  position: [number, number, number];
  label: string;
  color?: THREE.ColorRepresentation;
  radius?: number;
  onSelect: () => void;
  /** Cachée quand un objet est déjà sélectionné. */
  hidden?: boolean;
  /** Hauteur de l'étiquette au-dessus de la balise. */
  labelY?: number;
}

export function Beacon({ id, position, label, color = '#A3E635', radius = 1.2, onSelect, hidden = false, labelY = 2.2 }: BeaconProps) {
  const hover = useGaia(s => s.hover === id);
  const ring = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }), [color]);
  const mat2 = useMemo(() => mat.clone(), [mat]);
  const anchor = useMemo(() => new THREE.Vector3(position[0], position[1] + labelY, position[2]), [position, labelY]);
  useTag(`beacon-${id}`, anchor, label, hover && !hidden, { tone: '#' + new THREE.Color(color).getHexString() });
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = (t * 0.6) % 1;
    if (ring.current) {
      const s = 1 + (hover ? 0.15 : 0) + Math.sin(t * 2.2) * 0.04;
      ring.current.scale.setScalar(s);
    }
    if (ring2.current) {
      ring2.current.scale.setScalar(1 + k * 0.9);
      mat2.opacity = (1 - k) * 0.6;
    }
    mat.opacity = hover ? 1 : 0.75;
  });
  if (hidden) return null;
  return (
    <Interactive id={id} onSelect={onSelect}>
      <group position={position}>
        <mesh ref={ring} rotation-x={-Math.PI / 2} material={mat} renderOrder={4}>
          <ringGeometry args={[radius * 0.82, radius, 48]} />
        </mesh>
        <mesh ref={ring2} rotation-x={-Math.PI / 2} material={mat2} renderOrder={4}>
          <ringGeometry args={[radius * 0.95, radius, 48]} />
        </mesh>
        {/* Zone de clic généreuse, invisible */}
        <mesh visible={false}>
          <cylinderGeometry args={[radius * 1.3, radius * 1.3, labelY * 1.4, 12]} />
        </mesh>
      </group>
    </Interactive>
  );
}
