/**
 * Stylized celestial bodies: textured Earth with atmosphere, Moon, procedural
 * Sun, Mars, Jupiter and Pluto.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { NOISE, SURFACE_VERT, SUN_LIGHT } from './shaders';
import { asset } from '../lib/asset';

type BodyProps = { position: [number, number, number]; radius: number; onSelect?: () => void; onHover?: (on: boolean) => void };

const pointerHandlers = (onSelect?: () => void, onHover?: (on: boolean) => void) => ({
  onClick: (e: { stopPropagation: () => void }) => { if (onSelect) { e.stopPropagation(); onSelect(); } },
  onPointerOver: (e: { stopPropagation: () => void }) => { if (onHover) { e.stopPropagation(); onHover(true); document.body.style.cursor = 'pointer'; } },
  onPointerOut: () => { if (onHover) { onHover(false); document.body.style.cursor = ''; } },
});

/* ── Halo atmosphérique (Fresnel) ─────────────────────────────────────── */
function Atmosphere({ radius, color, power = 3, intensity = 1.4, scale = 1.1 }: { radius: number; color: string; power?: number; intensity?: number; scale?: number }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color(color) }, power: { value: power }, intensity: { value: intensity } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 glowColor; uniform float power; uniform float intensity; varying vec3 vN; varying vec3 vV;
      void main(){ float rim = pow(1.0 - abs(dot(vN, vV)), power); gl_FragColor = vec4(glowColor * rim * intensity, rim); }`,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }), [color, power, intensity]);
  return <mesh scale={radius * scale} material={material}><sphereGeometry args={[1, 64, 64]} /></mesh>;
}

/* ── Terre ────────────────────────────────────────────────────────────── */
export function Earth({ position, radius, onSelect, onHover }: BodyProps) {
  const [day, normal, specular, clouds] = useTexture([
    asset('textures/earth_atmos_2048.jpg'), asset('textures/earth_normal_2048.jpg'),
    asset('textures/earth_specular_2048.jpg'), asset('textures/earth_clouds_1024.png'),
  ]);
  day.colorSpace = THREE.SRGBColorSpace;
  clouds.colorSpace = THREE.SRGBColorSpace;
  const surface = useRef<THREE.Mesh>(null);
  const cloudLayer = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (surface.current) surface.current.rotation.y += dt * 0.025;
    if (cloudLayer.current) cloudLayer.current.rotation.y += dt * 0.032;
  });
  return (
    <group position={position} rotation={[0, 0, THREE.MathUtils.degToRad(23.4)]}>
      <mesh ref={surface} scale={radius} rotation={[0, -1.6, 0]} {...pointerHandlers(onSelect, onHover)}>
        <sphereGeometry args={[1, 96, 96]} />
        <meshStandardMaterial map={day} normalMap={normal} normalScale={new THREE.Vector2(0.7, 0.7)} roughnessMap={specular} roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh ref={cloudLayer} scale={radius * 1.012}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial map={clouds} transparent opacity={0.8} depthWrite={false} />
      </mesh>
      <Atmosphere radius={radius} color="#5cb8ff" power={2.6} intensity={1.8} scale={1.12} />
    </group>
  );
}

/* ── Lune ─────────────────────────────────────────────────────────────── */
export function Moon({ position, radius, onSelect, onHover }: BodyProps) {
  const map = useTexture(asset('textures/moon_1024.jpg'));
  map.colorSpace = THREE.SRGBColorSpace;
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.01; });
  return (
    <mesh ref={ref} position={position} scale={radius} {...pointerHandlers(onSelect, onHover)}>
      <sphereGeometry args={[1, 64, 64]} />
      <meshStandardMaterial map={map} roughness={1} metalness={0} />
    </mesh>
  );
}

/* ── Planètes procédurales ────────────────────────────────────────────── */
const PLANET_FRAG: Record<string, string> = {
  mars: `
    float n = fbm(vPos * 2.4);
    float d = fbm(vPos * 7.0 + 3.0);
    vec3 col = mix(vec3(0.55, 0.22, 0.10), vec3(0.85, 0.45, 0.25), smoothstep(-0.3, 0.4, n));
    col = mix(col, vec3(0.35, 0.14, 0.08), smoothstep(0.15, 0.5, d) * 0.6);
    float cap = smoothstep(0.82, 0.9, abs(normalize(vPos).y));
    col = mix(col, vec3(0.95, 0.93, 0.9), cap);`,
  jupiter: `
    vec3 p = normalize(vPos);
    float lat = p.y;
    float turb = fbm(vec3(p.x * 3.0, lat * 18.0, p.z * 3.0) + time * 0.02) * 0.18;
    float bands = sin((lat + turb) * 26.0);
    vec3 col = mix(vec3(0.62, 0.45, 0.32), vec3(0.93, 0.86, 0.74), smoothstep(-0.6, 0.6, bands));
    col = mix(col, vec3(0.55, 0.36, 0.25), smoothstep(0.75, 1.0, sin((lat + turb) * 9.0)) * 0.5);
    vec3 spotC = normalize(vec3(0.6, -0.36, 0.72));
    float spot = smoothstep(0.22, 0.12, distance(p, spotC) * vec2(1.0, 1.0).x);
    col = mix(col, vec3(0.75, 0.32, 0.2), spot);`,
  pluto: `
    vec3 p = normalize(vPos);
    float n = fbm(vPos * 3.2);
    vec3 col = mix(vec3(0.45, 0.33, 0.25), vec3(0.78, 0.66, 0.55), smoothstep(-0.3, 0.5, n));
    vec3 heartC = normalize(vec3(0.15, 0.05, 1.0));
    float h = smoothstep(0.42, 0.3, distance(p, heartC) + 0.08 * n);
    col = mix(col, vec3(0.96, 0.93, 0.88), h);`,
};

export function ProceduralPlanet({ type, position, radius, onSelect, onHover, glow }: BodyProps & { type: 'mars' | 'jupiter' | 'pluto'; glow: string }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { sunPos: { value: new THREE.Vector3(0, 0, 0) }, time: { value: 0 } },
    vertexShader: SURFACE_VERT,
    fragmentShader: `
      uniform float time;
      varying vec3 vPos; varying vec3 vNormalW; varying vec3 vWorld;
      ${NOISE}
      ${SUN_LIGHT}
      void main() {
        ${PLANET_FRAG[type]}
        float light = sunDiffuse(normalize(vNormalW), vWorld);
        vec3 lit = col * (0.06 + 1.1 * light);
        gl_FragColor = vec4(lit, 1.0);
        #include <colorspace_fragment>
      }`,
  }), [type]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, dt) => {
    material.uniforms.time.value = state.clock.elapsedTime;
    if (ref.current) ref.current.rotation.y += dt * (type === 'jupiter' ? 0.05 : 0.02);
  });
  return (
    <group position={position}>
      <mesh ref={ref} scale={radius} material={material} {...pointerHandlers(onSelect, onHover)}>
        <sphereGeometry args={[1, 64, 64]} />
      </mesh>
      <Atmosphere radius={radius} color={glow} power={3.2} intensity={type === 'jupiter' ? 0.9 : 1.2} scale={1.08} />
    </group>
  );
}

/* ── Soleil ───────────────────────────────────────────────────────────── */
export function Sun({ position, radius }: { position: [number, number, number]; radius: number }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: SURFACE_VERT,
    fragmentShader: `
      uniform float time; varying vec3 vPos; varying vec3 vNormalW; varying vec3 vWorld;
      ${NOISE}
      void main() {
        float n = fbm(vPos * 2.2 + vec3(time * 0.05));
        float g = fbm(vPos * 6.0 - vec3(time * 0.08));
        vec3 col = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.85, 0.45), smoothstep(-0.4, 0.5, n + g * 0.5));
        gl_FragColor = vec4(col * 1.4, 1.0);
      }`,
    toneMapped: false,
  }), []);
  const glowTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,220,150,1)');
    g.addColorStop(0.2, 'rgba(255,160,60,0.55)');
    g.addColorStop(0.5, 'rgba(255,110,40,0.12)');
    g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useFrame(state => { material.uniforms.time.value = state.clock.elapsedTime; });
  return (
    <group position={position}>
      <mesh scale={radius} material={material}><sphereGeometry args={[1, 64, 64]} /></mesh>
      <sprite scale={radius * 4.6}>
        <spriteMaterial map={glowTexture} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
      </sprite>
      <pointLight intensity={4.2} decay={0} color="#fff3e0" />
    </group>
  );
}
