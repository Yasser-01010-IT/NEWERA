/**
 * Scene services: shared clock, camera following the rig (with free look),
 * projection of the labels and light trails of the portal crossing.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { rig } from '../lib/rig';
import { allTags } from '../lib/tags';
import { fx, U } from '../state/fx';
import { gaia } from '../state/store';
import { rng } from '../lib/noise';

export function Clock() {
  useFrame((_, dt) => { U.uTime.value += Math.min(dt, 0.1) * (gaia().reduced ? 0.5 : 1); });
  return null;
}

export function CameraDirector() {
  const { camera, gl, size } = useThree();
  const look = useRef(rig.look.clone());
  const first = useRef(true);
  const tmp = useMemo(() => ({ off: new THREE.Vector3(), sph: new THREE.Spherical(), desired: new THREE.Vector3() }), []);

  // Glisser pour regarder autour, molette / pincement pour approcher.
  useEffect(() => {
    const el = gl.domElement;
    let down = false, lx = 0, ly = 0;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      down = true; lx = e.clientX; ly = e.clientY;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!rig.free) return;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) rig.zoom = THREE.MathUtils.clamp(rig.zoom * (pinch / d), 0.55, 1.6);
        pinch = d;
        return;
      }
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      rig.yaw = THREE.MathUtils.clamp(rig.yaw - dx * 0.0045, -1.6, 1.6);
      rig.pitch = THREE.MathUtils.clamp(rig.pitch - dy * 0.0035, -0.55, 0.45);
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (!pointers.size) down = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (!rig.free) return;
      e.preventDefault();
      rig.zoom = THREE.MathUtils.clamp(rig.zoom * Math.exp(e.deltaY * 0.0009), 0.55, 1.6);
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((state, dt) => {
    const { off, sph, desired } = tmp;
    const aspect = size.width / size.height;
    // En portrait, on recule pour garder la scène entière dans le cadre.
    const portrait = aspect < 1 ? THREE.MathUtils.clamp(0.9 / aspect, 1, 2.1) : 1;
    off.copy(rig.pos).sub(rig.look);
    sph.setFromVector3(off);
    sph.theta += rig.yaw;
    sph.phi = THREE.MathUtils.clamp(sph.phi - rig.pitch, 0.08, Math.PI - 0.08);
    sph.radius *= rig.zoom * portrait;
    desired.setFromSpherical(sph).add(rig.look);
    // Parallaxe douce : la scène respire avec le pointeur.
    if (!gaia().reduced && rig.free) {
      const amp = Math.min(sph.radius * 0.025, 0.8);
      desired.x += state.pointer.x * amp;
      desired.y += state.pointer.y * amp * 0.5;
    }
    if (first.current) {
      camera.position.copy(desired);
      look.current.copy(rig.look);
      first.current = false;
    }
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * rig.stiffness);
    camera.position.lerp(desired, k);
    look.current.lerp(rig.look, k);
    camera.lookAt(look.current);
  });
  return null;
}

/** Calcule chaque image la position écran des étiquettes. */
export function TagProjector() {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    allTags().forEach(tag => {
      const el = tag.el;
      if (!el) return;
      const p = typeof tag.pos === 'function' ? tag.pos() : tag.pos;
      v.copy(p).project(camera);
      const visible = tag.on && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      el.classList.toggle('on', visible);
      if (!visible) return;
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  });
  return null;
}

/** Traînées lumineuses autour de la caméra pendant la traversée d'un portail. */
export function Warp() {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const COUNT = gaia().quality === 'high' ? 360 : 160;
  const { mesh, data } = useMemo(() => {
    const r = rng(42);
    const geo = new THREE.BoxGeometry(0.025, 0.025, 1);
    const mat = new THREE.MeshBasicMaterial({ color: fx.warpColor, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
    mesh.frustumCulled = false;
    const data = Array.from({ length: COUNT }, () => ({ a: r() * Math.PI * 2, rad: 0.9 + r() * 5, z: -r() * 60, len: 1 + r() * 5, sp: 0.6 + r() * 0.8 }));
    return { mesh, data };
  }, [COUNT]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const s = useMemo(() => new THREE.Vector3(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const w = fx.warp;
    g.visible = w > 0.01;
    if (!g.visible) return;
    g.position.copy(camera.position);
    g.quaternion.copy(camera.quaternion);
    (mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, w) * 0.9;
    (mesh.material as THREE.MeshBasicMaterial).color.copy(fx.warpColor).multiplyScalar(2);
    const speed = 30 + w * 90;
    data.forEach((d, i) => {
      d.z += dt * speed * d.sp;
      if (d.z > 2) d.z = -60;
      p.set(Math.cos(d.a) * d.rad, Math.sin(d.a) * d.rad, d.z);
      s.set(1, 1, d.len * (0.5 + w * 3));
      m.compose(p, q.identity(), s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <group ref={group}><primitive object={mesh} /></group>;
}
