/**
 * Matériau holographique et guide-hologramme des salles.
 *
 * Le shader combine un effet de bord lumineux (Fresnel), des lignes de
 * balayage qui défilent et un léger scintillement. Le même matériau sert au
 * guide et aux innovations « visions du futur », projetées en hologramme.
 */

import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vWorldY;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldY = world.y;
    vNormal = normalize(normalMatrix * normal);
    vec4 view = viewMatrix * world;
    vViewDir = normalize(-view.xyz);
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vWorldY;
  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.0);
    float scan = smoothstep(0.35, 1.0, sin(vWorldY * 38.0 - uTime * 4.0) * 0.5 + 0.5);
    float flicker = 0.92 + 0.08 * sin(uTime * 23.0) * sin(uTime * 7.0);
    float alpha = (0.12 + fresnel * 0.9) * (0.65 + 0.35 * scan) * flicker * uIntensity * uOpacity;
    gl_FragColor = vec4(uColor * (0.7 + fresnel * 0.8), alpha);
  }
`;

const allMaterials = new Set();

export function createHoloMaterial(color = 0x55d6ff, intensity = 1) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uOpacity: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  allMaterials.add(material);
  return material;
}

/** À appeler à chaque image : fait vivre tous les hologrammes. */
export function updateHolograms(elapsed) {
  allMaterials.forEach(material => { material.uniforms.uTime.value = elapsed; });
}

/** Socle projecteur + cône de lumière, sous chaque hologramme. */
export function createProjector(color, radius = 0.7) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.15, 0.16, 40),
    new THREE.MeshStandardMaterial({ color: 0x0d1830, metalness: 0.8, roughness: 0.3 }),
  );
  base.position.y = 0.08;
  group.add(base);
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.8, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }),
  );
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 0.17;
  group.add(lens);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.05, radius * 0.75, 3.2, 40, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.y = 1.78;
  group.add(beam);
  return group;
}

/**
 * Guide-hologramme : silhouette humaine translucide qui flotte au-dessus
 * de son projecteur. `setSpeaking(true)` anime la bouche et intensifie l'éclat.
 */
export function createHoloGuide(color = 0x55d6ff) {
  const root = new THREE.Group();
  const material = createHoloMaterial(color, 1);
  const body = new THREE.Group();
  body.position.y = 0.35;
  root.add(createProjector(color, 0.55), body);

  const add = (geometry, x, y, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(0.34, 0.2, 1.2, 24, 1, true), 0, 1.25);       // buste
  add(new THREE.CylinderGeometry(0.2, 0.05, 0.75, 20, 1, true), 0, 0.3);       // traîne lumineuse
  add(new THREE.SphereGeometry(0.27, 28, 20), 0, 2.15);                        // tête
  add(new THREE.CylinderGeometry(0.09, 0.1, 0.18, 12, 1, true), 0, 1.92);      // cou
  for (const side of [-1, 1]) {
    const arm = add(new THREE.CylinderGeometry(0.08, 0.06, 0.9, 12, 1, true), side * 0.43, 1.25);
    arm.rotation.z = side * 0.22;
  }
  const halo = add(new THREE.TorusGeometry(0.42, 0.012, 8, 64), 0, 2.15);
  halo.rotation.x = Math.PI / 2.4;

  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const x of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), eyeMaterial);
    eye.position.set(x, 2.19, 0.24);
    body.add(eye);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.01), eyeMaterial);
  mouth.position.set(0, 2.05, 0.26);
  body.add(mouth);

  const light = new THREE.PointLight(color, 3, 6);
  light.position.set(0, 2.2, 0.8);
  root.add(light);

  let speaking = false;
  return {
    object: root,
    setSpeaking(on) {
      speaking = on;
      if (!on) mouth.scale.y = 1;
    },
    update(elapsed) {
      body.position.y = 0.35 + Math.sin(elapsed * 1.6) * 0.06;
      halo.rotation.z = elapsed * 0.8;
      material.uniforms.uIntensity.value = speaking ? 1.35 + Math.sin(elapsed * 9) * 0.15 : 1;
      if (speaking) mouth.scale.y = 1 + Math.abs(Math.sin(elapsed * 16)) * 3.5;
    },
    /** Effet de « téléportation » : l'hologramme se désagrège puis se reforme. */
    setPhase(value) {
      material.uniforms.uOpacity.value = value;
      body.scale.set(1, Math.max(0.02, value), 1);
    },
  };
}
