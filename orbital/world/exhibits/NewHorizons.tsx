/**
 * NEW HORIZONS. Diorama Earth → Jupiter → Pluto (distances compressed). The
 * probe traces its trajectory: launch in 2006, gravity assist from Jupiter
 * in 2007, 9.5 years of travel, Pluto flyby on 14 July 2015 and the
 * reveal of its ice "heart".
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { sequence, span, ease, easeOut } from '../state/sequence';
import { asset } from '../lib/asset';
import { activePart, usePulse, WorldText } from './common';

// Frise : départ 0–5, Jupiter 5–10, voyage 10–16, Pluton 16–23.
const EARTH = new THREE.Vector3(-6, 0, 0.4);
const JUPITER = new THREE.Vector3(-3, 0, 0);
const PLUTO = new THREE.Vector3(3, 0, 0);
const PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-5.55, 0.15, 0.75), new THREE.Vector3(-4.4, 0.35, 1.25), new THREE.Vector3(-3.1, 0.25, 1.05),
  new THREE.Vector3(-1.6, 0.35, 1.25), new THREE.Vector3(0.6, 0.45, 1.2), new THREE.Vector3(2.3, 0.35, 0.95),
  new THREE.Vector3(3.2, 0.3, 1.0), new THREE.Vector3(3.95, 0.95, 0.5), new THREE.Vector3(4.3, 1.3, 0.1),
]);

function progress(t: number) {
  if (t < 5) return 0.2 * easeOut(span(t, 0.6, 5));
  if (t < 10) return 0.2 + 0.1 * span(t, 5, 10);
  if (t < 16) return 0.3 + 0.45 * ease(span(t, 10, 16));
  return 0.75 + 0.25 * easeOut(span(t, 16, 22));
}

/** Texture de Pluton : sol brun-ocre, terrains sombres, et le « cœur » clair (Tombaugh Regio). */
function plutoTextures() {
  const w = 512, h = 256;
  const make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const base = make(), glow = make();
  const ctx = base.getContext('2d')!;
  const grd = ctx.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#d8c3a5'); grd.addColorStop(0.5, '#b58a65'); grd.addColorStop(1, '#8d6a50');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(${60 + Math.random() * 50}, ${30 + Math.random() * 25}, 20, ${0.08 + Math.random() * 0.12})`;
    ctx.beginPath(); ctx.ellipse(Math.random() * w, h * 0.45 + Math.random() * h * 0.45, 6 + Math.random() * 30, 3 + Math.random() * 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Cthulhu Macula : bande sombre équatoriale
  ctx.fillStyle = 'rgba(70, 30, 20, 0.55)';
  ctx.beginPath(); ctx.ellipse(40, h * 0.58, 70, 18, 0.1, 0, Math.PI * 2); ctx.fill();
  // Le cœur, centré sur u = 0.25 (face tournée vers la caméra, +z)
  const heart = (g: CanvasRenderingContext2D, fill: string) => {
    const cx = w * 0.25, cy = h * 0.47, s = 46;
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(cx, cy + s * 0.95);
    g.bezierCurveTo(cx - s * 1.5, cy + s * 0.1, cx - s * 1.1, cy - s * 0.95, cx - s * 0.35, cy - s * 0.7);
    g.bezierCurveTo(cx - s * 0.1, cy - s * 0.6, cx, cy - s * 0.35, cx, cy - s * 0.3);
    g.bezierCurveTo(cx, cy - s * 0.35, cx + s * 0.15, cy - s * 0.65, cx + s * 0.45, cy - s * 0.72);
    g.bezierCurveTo(cx + s * 1.2, cy - s * 0.9, cx + s * 1.45, cy + s * 0.15, cx, cy + s * 0.95);
    g.fill();
  };
  heart(ctx, '#f4ebe0');
  const gctx = glow.getContext('2d')!;
  gctx.fillStyle = '#000'; gctx.fillRect(0, 0, w, h);
  heart(gctx, '#ffffff');
  const map = new THREE.CanvasTexture(base); map.colorSpace = THREE.SRGBColorSpace;
  const emissive = new THREE.CanvasTexture(glow); emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
}

function jupiterTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d')!;
  const bands = ['#e9d6b6', '#c79b6c', '#f1e2c5', '#b07a50', '#e6cfa6', '#c08a5c', '#efdcbc', '#a87452', '#e3cba3'];
  bands.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, (i / bands.length) * 128, 256, 128 / bands.length + 1); });
  ctx.fillStyle = '#b5523a'; ctx.beginPath(); ctx.ellipse(170, 80, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Probe({ material }: { material: THREE.MeshStandardMaterial }) {
  return (
    <group scale={0.55}>
      {/* Corps triangulaire doré */}
      <mesh material={material}>
        <cylinderGeometry args={[0.24, 0.24, 0.16, 3]} />
      </mesh>
      {/* Antenne parabolique de 2,1 m */}
      <mesh position={[0, 0.16, 0]}>
        <sphereGeometry args={[0.3, 24, 8, 0, Math.PI * 2, 0, 0.7]} />
        <meshStandardMaterial color="#f2f3f6" metalness={0.3} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* Générateur RTG */}
      <mesh position={[0.32, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.32, 10]} />
        <meshStandardMaterial color="#3a3d44" metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  );
}

export function NewHorizons() {
  const probe = useRef<THREE.Group>(null);
  const pluto = useRef<THREE.Mesh>(null);
  const charon = useRef<THREE.Group>(null);
  const jupiterFlash = useRef<THREE.Mesh>(null);
  const earthTex = useTexture(asset('textures/earth_atmos_2048.jpg'));
  const pTex = useMemo(plutoTextures, []);
  const jTex = useMemo(jupiterTexture, []);
  const plutoMat = useMemo(() => new THREE.MeshStandardMaterial({ map: pTex.map, emissiveMap: pTex.emissive, emissive: new THREE.Color('#ffe9d6'), emissiveIntensity: 0, roughness: 0.9 }), [pTex]);
  const probeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e7b94a', metalness: 0.9, roughness: 0.3, emissive: new THREE.Color('#9e91ff'), emissiveIntensity: 0 }), []);
  const jupiterMat = useMemo(() => new THREE.MeshStandardMaterial({ map: jTex, roughness: 0.8, emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: 0 }), [jTex]);
  usePulse(probeMat, 'probe');
  usePulse(jupiterMat, 'jupiter', 0, 0.5);

  // Tracé complet (pointillé) + tracé parcouru (lumineux)
  const N = 240;
  const { full, done } = useMemo(() => {
    const pts = PATH.getSpacedPoints(N);
    const fullGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const full = new THREE.Line(fullGeo, new THREE.LineBasicMaterial({ color: '#9e91ff', transparent: true, opacity: 0.25 }));
    const done = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color('#b9b0ff').multiplyScalar(2), toneMapped: false }));
    return { full, done };
  }, []);

  useFrame(state => {
    const t = sequence.time;
    const p = progress(t);
    done.geometry.setDrawRange(0, Math.max(2, Math.floor(p * N)));
    if (probe.current) {
      const pos = PATH.getPointAt(Math.min(0.999, p));
      const ahead = PATH.getPointAt(Math.min(1, p + 0.01));
      probe.current.position.copy(pos);
      probe.current.lookAt(ahead);
    }
    if (pluto.current) {
      // Pluton tourne lentement puis présente son cœur pendant le survol.
      const reveal = ease(span(t, 16.5, 20));
      pluto.current.rotation.y = (1 - reveal) * (-2.2 + t * 0.12);
      const heartOn = activePart() === 'heart';
      const target = Math.max(reveal * 0.55 * (0.8 + 0.2 * Math.sin(state.clock.elapsedTime * 2.5)), heartOn ? 0.9 : 0);
      plutoMat.emissiveIntensity += (target - plutoMat.emissiveIntensity) * 0.1;
    }
    if (charon.current) charon.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.25;
    if (jupiterFlash.current) {
      const f = Math.sin(Math.PI * span(t, 5.6, 8));
      (jupiterFlash.current.material as THREE.MeshBasicMaterial).opacity = f * 0.6;
      jupiterFlash.current.scale.setScalar(1 + f * 0.5);
    }
  });

  return (
    <group rotation={[0.32, 0, 0]} scale={0.82} position={[0.5, 0, 0]}>
      {/* Terre */}
      <mesh position={EARTH} rotation={[0.3, -1.2, 0]}>
        <sphereGeometry args={[0.42, 48, 48]} />
        <meshStandardMaterial map={earthTex} roughness={0.7} emissive="#1a3a6a" emissiveIntensity={0.25} />
      </mesh>
      {/* Jupiter + éclair de l'assistance gravitationnelle */}
      <mesh position={JUPITER} material={jupiterMat} rotation={[0.05, 0, 0]}>
        <sphereGeometry args={[0.75, 48, 48]} />
      </mesh>
      <mesh ref={jupiterFlash} position={JUPITER}>
        <ringGeometry args={[0.85, 0.95, 64]} />
        <meshBasicMaterial color={new THREE.Color('#ffd27a').multiplyScalar(2)} transparent opacity={0} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Pluton + Charon */}
      <mesh ref={pluto} position={PLUTO} material={plutoMat}>
        <sphereGeometry args={[0.78, 64, 64]} />
      </mesh>
      <group ref={charon} position={PLUTO}>
        <mesh position={[1.25, 0.45, -0.9]}>
          <sphereGeometry args={[0.27, 32, 32]} />
          <meshStandardMaterial color="#9a9590" roughness={0.95} />
        </mesh>
      </group>

      <primitive object={full} />
      <primitive object={done} />
      <group ref={probe}><Probe material={probeMat} /></group>

      {/* Repères dans l'espace */}
      <WorldText position={[-6, 1.0, 0.4]} color="#4fe3ff" render={t => (t > 0.3 ? '2006' : null)} />
      <WorldText position={[-5.4, -0.7, 0.4]} className="ow-world-tag" color="#4fe3ff" render={t => (t > 0.6 && t < 10 ? '≈ 58 000 km/h au départ' : null)} />
      <WorldText position={[-3, 1.25, 0]} color="#ffd27a" render={t => (t >= 5 ? '2007' : null)} />
      <WorldText position={[-3, -1.15, 0]} className="ow-world-tag" color="#ffd27a" render={t => (t >= 5.6 && t < 12 ? 'Coup de pouce gravitationnel' : null)} />
      <WorldText position={[0.3, 1.35, 1.2]} color="#b9b0ff" render={t => (t >= 10 ? `${(Math.min(9.5, 1 + span(t, 10, 21) * 8.5)).toFixed(1).replace('.', ',')} ans` : null)} />
      <WorldText position={[0.3, 0.8, 1.2]} className="ow-world-tag" color="#b9b0ff" render={t => (t >= 10 && t < 16 ? 'en partie en hibernation' : null)} />
      <WorldText position={[3, 1.4, 0]} color="#9e91ff" render={t => (t >= 16 ? '2015' : null)} />
      <WorldText position={[3, -1.2, 0.4]} className="ow-world-tag" color="#f4ebe0" render={t => (t >= 19 ? '14/07/2015 · le cœur de Pluton' : null)} />
      <WorldText position={[3, -1.85, 0.4]} className="ow-world-tag" color="#9e91ff" render={t => (t >= 17.5 ? '≈ 12 500 km de la surface' : null)} />
    </group>
  );
}
