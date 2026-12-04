/** Terrain mesh of the Environment world (relief, colours, caustics). */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { groundColor, terrainHeight } from './terrain';
import { terrainPatch, terrainUniforms } from '../scene/shaders';
import { useGaia } from '../state/store';

export const TERRAIN = { x0: -180, z0: -190, size: 360 };

export function Terrain() {
  const quality = useGaia(s => s.quality);
  const geometry = useMemo(() => {
    const seg = quality === 'high' ? 250 : 150;
    const n = seg + 1;
    const pos = new Float32Array(n * n * 3);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = TERRAIN.x0 + (TERRAIN.size * i) / seg;
        const z = TERRAIN.z0 + (TERRAIN.size * j) / seg;
        const k = (j * n + i) * 3;
        pos[k] = x; pos[k + 1] = terrainHeight(x, z); pos[k + 2] = z;
      }
    }
    const idx: number[] = [];
    for (let j = 0; j < seg; j++) {
      for (let i = 0; i < seg; i++) {
        const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nor = g.attributes.normal as THREE.BufferAttribute;
    const col = new Float32Array(n * n * 3);
    const c = new THREE.Color();
    for (let v = 0; v < n * n; v++) {
      groundColor(pos[v * 3], pos[v * 3 + 2], pos[v * 3 + 1], 1 - nor.getY(v), c);
      col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [quality]);
  const material = useMemo(() => terrainPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }), terrainUniforms), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}
