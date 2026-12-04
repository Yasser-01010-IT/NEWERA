/**
 * The GAÏA hall: a dark, reflective rotunda where the two portals stand.
 * The room reacts to the hovered portal (light and floor rings).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { EnvPortal } from './EnvPortal';
import { EnergyPortal } from './EnergyPortal';
import { Particles } from '../scene/common';
import { useGaia } from '../state/store';
import { GLSL_NOISE, shader } from '../scene/shaders';

const NEUTRAL = new THREE.Color('#2DD4BF');
const GREEN = new THREE.Color('#10B981');
const GOLD = new THREE.Color('#F5C96B');

function useHallAtmosphere() {
  const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color('#04110d');
    scene.fog = new THREE.FogExp2('#04110d', 0.028);
    return () => { scene.fog = null; };
  }, [scene]);
}

export function Hall() {
  useHallAtmosphere();
  const quality = useGaia(s => s.quality);
  const hover = useGaia(s => s.hover);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const tint = useMemo(() => NEUTRAL.clone(), []);

  const ringMat = useMemo(() => shader({
    uniforms: { uColor: { value: tint }, uLevel: { value: 0.5 } },
    vertex: `#include <fog_pars_vertex>
varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragment: `#include <fog_pars_fragment>
${GLSL_NOISE}
uniform vec3 uColor; uniform float uLevel; uniform float uTime; varying vec3 vW;
void main(){
  float r = length(vW.xz);
  float rings = smoothstep(0.465, 0.5, abs(fract(r * 0.5 - uTime * 0.04) - 0.5));
  float spokes = smoothstep(0.995, 1.0, abs(cos(atan(vW.z, vW.x) * 12.0))) * step(4.0, r);
  float fade = smoothstep(26.0, 6.0, r);
  float a = (rings * 0.8 + spokes * 0.25) * fade * uLevel;
  gl_FragColor = vec4(uColor * 1.6 * a, a);
  #include <fog_fragment>
}`,
    additive: true,
    depthWrite: false,
  }), [tint]);

  const beamMat = useMemo(() => shader({
    uniforms: { uColor: { value: new THREE.Color('#bff7e4') } },
    vertex: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragment: `${GLSL_NOISE}
uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
void main(){
  float n = g_fbm(vec2(vUv.x * 6.0, vUv.y * 2.0 - uTime * 0.05));
  float a = pow(vUv.y, 1.6) * (0.35 + n * 0.5) * 0.16;
  gl_FragColor = vec4(uColor * a, a);
}`,
    additive: true,
    side: THREE.DoubleSide,
    fog: false,
  }), []);

  const pillars = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = Math.PI * (1.08 + (i / 13) * 0.84);
    return { pos: [Math.cos(a) * 21, 0, Math.sin(a) * 21 - 2] as [number, number, number], h: 16 + (i % 3) * 2 };
  }), []);

  useFrame((_, dt) => {
    const target = hover === 'portal-environment' ? GREEN : hover === 'portal-energy' ? GOLD : NEUTRAL;
    tint.lerp(target, 1 - Math.exp(-dt * 3));
    ringMat.uniforms.uLevel.value += ((hover?.startsWith('portal') ? 1 : 0.5) - ringMat.uniforms.uLevel.value) * (1 - Math.exp(-dt * 3));
    if (hemi.current) hemi.current.color.copy(tint);
  });

  return (
    <group>
      <hemisphereLight ref={hemi} args={['#2DD4BF', '#061A14', 0.55]} />
      <directionalLight position={[4, 18, 10]} intensity={0.6} color="#e9fff4" />
      <ambientLight intensity={0.12} />

      {/* Sol réfléchissant */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[60, 96]} />
        {quality === 'high' ? (
          <MeshReflectorMaterial
            resolution={512} blur={[300, 80]} mixBlur={1} mixStrength={2.2} mirror={0.6}
            roughness={0.85} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3}
            color="#06140f" metalness={0.5}
          />
        ) : (
          <meshStandardMaterial color="#071a14" metalness={0.6} roughness={0.4} />
        )}
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} material={ringMat} renderOrder={1}>
        <circleGeometry args={[30, 96]} />
      </mesh>

      {/* Colonnade qui se perd dans la brume */}
      {pillars.map((p, i) => (
        <group key={i} position={p.pos}>
          <mesh position-y={p.h / 2}>
            <cylinderGeometry args={[0.45, 0.6, p.h, 12]} />
            <meshStandardMaterial color="#0b2a20" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position-y={p.h / 2}>
            <boxGeometry args={[0.04, p.h, 1.25]} />
            <meshBasicMaterial color={new THREE.Color('#2DD4BF').multiplyScalar(0.6)} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Rayon de lumière de l'oculus */}
      <mesh position={[0, 13, -1]} material={beamMat}>
        <cylinderGeometry args={[2.2, 9, 26, 32, 1, true]} />
      </mesh>

      <EnvPortal />
      <EnergyPortal />

      <Particles count={quality === 'high' ? 500 : 200} box={[40, 14, 26]} position={[0, 7, 0]} color="#9ff3d4" size={2} opacity={0.32} drift={[0.05, 0.1, 0.02]} seed={2} />
    </group>
  );
}
