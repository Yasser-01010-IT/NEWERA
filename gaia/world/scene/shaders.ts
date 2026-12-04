/**
 * GAÏA shaders: wind on the vegetation, water, flows of energy, sky,
 * portal surfaces, caustics. Shared GLSL chunks at the top.
 */

import * as THREE from 'three';
import { U } from '../state/fx';

export const GLSL_NOISE = /* glsl */ `
float g_hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float g_noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float a = g_hash(i), b = g_hash(i+vec2(1.,0.)), c = g_hash(i+vec2(0.,1.)), d = g_hash(i+vec2(1.,1.));
  vec2 u = f*f*(3.-2.*f);
  return mix(a,b,u.x) + (c-a)*u.y*(1.-u.x) + (d-b)*u.x*u.y;
}
float g_fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*g_noise(p); p*=2.02; a*=.5; } return v; }
`;

/* ── Vent sur la végétation (patch des matériaux standard) ─────────────── */

interface WindOptions {
  /** Amplitude du balancement, multipliée par la hauteur au-dessus de `base`. */
  strength?: number;
  base?: number;
  /** Frémissement rapide indépendant de la hauteur (feuilles). */
  flutter?: number;
  /** Lueur propre (feuilles lumineuses, sélection). */
  glow?: { value: number };
}

export function windPatch<T extends THREE.Material>(material: T, { strength = 0.06, base = 0, flutter = 0.03, glow }: WindOptions = {}): T {
  const uniforms = {
    uWindStrength: { value: strength },
    uWindBase: { value: base },
    uFlutter: { value: flutter },
    uGlow: glow ?? { value: 0 },
  };
  material.userData.wind = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uTime: U.uTime, uWind: U.uWind });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform float uWind; uniform float uWindStrength; uniform float uWindBase; uniform float uFlutter;`)
      .replace('#include <project_vertex>', `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
float wh = max(mvPosition.y - uWindBase, 0.0);
vec2 wp = mvPosition.xz * 0.12;
float sway = sin(uTime * 1.25 + wp.x + wp.y) * 0.6 + sin(uTime * 2.7 + wp.y * 2.3) * 0.25;
mvPosition.x += sway * uWind * uWindStrength * wh;
mvPosition.z += cos(uTime * 1.05 + wp.y * 1.7) * 0.35 * uWind * uWindStrength * wh;
float fl = sin(uTime * 7.0 + position.x * 9.0 + mvPosition.x * 3.1 + mvPosition.z * 2.3);
mvPosition.y += fl * uFlutter * uWind;
mvPosition.x += cos(uTime * 6.0 + mvPosition.z * 4.0) * uFlutter * 0.6 * uWind;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uGlow;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * uGlow;`);
  };
  material.customProgramCacheKey = () => `wind-${strength}-${flutter}`;
  return material;
}

/* ── Sol : caustiques sous l'eau et découpe (racines visibles) ─────────── */

export const terrainUniforms = {
  uWaterLevel: { value: 0 },
  uCut: { value: new THREE.Vector3(0, -999, 0) },
  uCutR: { value: 0 },
  uCaustics: { value: 1 },
};

export function terrainPatch<T extends THREE.Material>(material: T, uniforms = terrainUniforms): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uTime: U.uTime });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vWorldPos;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWorldPos;
uniform float uTime; uniform float uWaterLevel; uniform vec3 uCut; uniform float uCutR; uniform float uCaustics;
float caustic(vec2 p, float t){
  vec2 q = p;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    q = vec2(q.x + sin(q.y * 1.3 + t * (0.6 + fi * 0.2)), q.y + cos(q.x * 1.1 - t * (0.5 + fi * 0.15)));
    c += abs(sin(q.x * 1.7) * sin(q.y * 1.9));
  }
  return pow(c / 3.0, 3.0);
}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uCutR > 0.0 && distance(vWorldPos.xz, uCut.xz) < uCutR && vWorldPos.y > uCut.y - 6.0) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float under = smoothstep(uWaterLevel + 0.3, uWaterLevel - 1.5, vWorldPos.y);
float depthFade = exp((vWorldPos.y - uWaterLevel) * 0.06);
totalEmissiveRadiance += vec3(0.35, 0.95, 0.9) * caustic(vWorldPos.xz * 0.45, uTime) * under * depthFade * 0.55 * uCaustics;`);
  };
  material.customProgramCacheKey = () => 'terrain-patch';
  return material;
}

/* ── Fabrique de matériaux shader avec brouillard ──────────────────────── */

interface ShaderOpts {
  vertex: string;
  fragment: string;
  uniforms?: Record<string, THREE.IUniform>;
  transparent?: boolean;
  additive?: boolean;
  side?: THREE.Side;
  depthWrite?: boolean;
  fog?: boolean;
}

export function shader({ vertex, fragment, uniforms = {}, transparent = true, additive = false, side = THREE.FrontSide, depthWrite, fog = true }: ShaderOpts) {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: Object.assign(fog ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog) : {}, { uTime: U.uTime }, uniforms),
    transparent,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    side,
    depthWrite: depthWrite ?? !transparent,
    fog,
  });
}

const FOG_V = /* glsl */ `#include <fog_pars_vertex>`;
const FOG_F = /* glsl */ `#include <fog_pars_fragment>`;

/* ── Eau courante (rivières, cascades) ─────────────────────────────────── */

export function riverMaterial({ speed = 0.6, deep = '#0B3D2E', shallow = '#2DD4BF', foam = 0.5, opacity = 0.88 } = {}) {
  return shader({
    uniforms: {
      uSpeed: { value: speed },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uFoam: { value: foam },
      uOpacity: { value: opacity },
      uFlow: { value: 1 },
    },
    vertex: `${FOG_V}
varying vec2 vUv; varying vec3 vW;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragment: `${FOG_F}
${GLSL_NOISE}
uniform float uTime; uniform float uSpeed; uniform vec3 uDeep; uniform vec3 uShallow; uniform float uFoam; uniform float uOpacity; uniform float uFlow;
varying vec2 vUv; varying vec3 vW;
void main(){
  float t = uTime * uSpeed * uFlow;
  vec2 p = vec2(vUv.x * 3.0, vUv.y - t);
  float n = g_fbm(p * vec2(2.0, 6.0));
  float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
  vec3 col = mix(uShallow, uDeep, edge * 0.75 + n * 0.25);
  float streak = smoothstep(0.62, 0.9, g_noise(vec2(vUv.x * 14.0, vUv.y * 2.0 - t * 2.2)));
  float foam = (1.0 - edge) * 0.6 + streak * 0.5;
  col = mix(col, vec3(0.94, 0.98, 0.96), clamp(foam * uFoam, 0.0, 1.0));
  col += vec3(1.0, 0.95, 0.8) * pow(n, 6.0) * 0.6;
  gl_FragColor = vec4(col, uOpacity * (0.7 + edge * 0.3));
  #include <fog_fragment>
}`,
    side: THREE.DoubleSide,
  });
}

/* ── Surface de la mer (vue du dessus et du dessous) ───────────────────── */

export function seaMaterial({ amp = 1, deep = '#063b44', shallow = '#2DD4BF', sky = '#bfe9e0' } = {}) {
  return shader({
    uniforms: {
      uAmp: { value: amp },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uSky: { value: new THREE.Color(sky) },
      uSun: { value: new THREE.Vector3(0.5, 0.7, 0.3).normalize() },
    },
    vertex: `${FOG_V}
uniform float uTime; uniform float uAmp;
varying vec3 vW; varying vec3 vN;
float wave(vec2 p){ return (sin(p.x*0.18 + uTime*0.9)*0.35 + sin(p.y*0.23 - uTime*0.7)*0.28 + sin((p.x+p.y)*0.5 + uTime*1.6)*0.08) * uAmp; }
void main(){
  vec3 pos = position;
  vec4 w = modelMatrix * vec4(pos, 1.0);
  float h = wave(w.xz);
  w.y += h;
  float e = 0.5;
  float hx = wave(w.xz + vec2(e, 0.0)) - h;
  float hz = wave(w.xz + vec2(0.0, e)) - h;
  vN = normalize(vec3(-hx / e, 1.0, -hz / e));
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragment: `${FOG_F}
${GLSL_NOISE}
uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSun;
varying vec3 vW; varying vec3 vN;
void main(){
  vec3 V = normalize(cameraPosition - vW);
  float ripple = g_fbm(vW.xz * 0.35 + uTime * 0.15);
  vec3 N = normalize(vN + vec3(ripple - 0.5, 0.0, g_noise(vW.xz * 0.5 - uTime * 0.2) - 0.5) * 0.35);
  if (gl_FrontFacing) {
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 col = mix(mix(uDeep, uShallow, 0.35 + ripple * 0.3), uSky, fres * 0.8);
    float glint = pow(max(dot(reflect(-uSun, N), V), 0.0), 120.0);
    col += vec3(1.0, 0.92, 0.75) * glint * 2.0;
    gl_FragColor = vec4(col, 0.86 + fres * 0.12);
  } else {
    // Vue de dessous : la fenêtre de Snell, une surface miroitante.
    float up = max(dot(-N, V), 0.0);
    vec3 col = mix(vec3(0.03, 0.27, 0.31), vec3(0.75, 1.0, 0.95), pow(up, 2.0) * (0.6 + ripple * 0.8));
    gl_FragColor = vec4(col, 0.92);
  }
  #include <fog_fragment>
}`,
    side: THREE.DoubleSide,
  });
}

/* ── Flux d'énergie / de sève : tirets lumineux qui avancent ───────────── */

export function flowMaterial(color: THREE.ColorRepresentation, { dash = 10, speed = 0.5, base = 0.12, width = 0.35 } = {}) {
  return shader({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 1 },
      uDash: { value: dash },
      uSpeed: { value: speed },
      uBase: { value: base },
      uWidth: { value: width },
      uProgress: { value: 1 },
    },
    vertex: `${FOG_V}
varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragment: `${FOG_F}
uniform float uTime; uniform vec3 uColor; uniform float uIntensity; uniform float uDash; uniform float uSpeed; uniform float uBase; uniform float uWidth; uniform float uProgress;
varying vec2 vUv;
void main(){
  if (vUv.x > uProgress) discard;
  float d = fract(vUv.x * uDash - uTime * uSpeed);
  float pulse = smoothstep(0.0, 0.08, d) * smoothstep(uWidth, 0.0, d - 0.08);
  float head = smoothstep(uProgress - 0.04, uProgress, vUv.x) * step(uProgress, 0.999);
  float a = (uBase + pulse + head * 2.0) * uIntensity;
  gl_FragColor = vec4(uColor * a * 1.6, a);
  #include <fog_fragment>
}`,
    additive: true,
    depthWrite: false,
  });
}

/* ── Ciel dégradé avec soleil ──────────────────────────────────────────── */

export function skyMaterial({ top = '#0b3d2e', horizon = '#cfe8d8', bottom = '#061A14', sun = '#F5C96B', sunDir = new THREE.Vector3(0.4, 0.5, -0.6) } = {}) {
  return shader({
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uHorizon: { value: new THREE.Color(horizon) },
      uBottom: { value: new THREE.Color(bottom) },
      uSunColor: { value: new THREE.Color(sun) },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunSize: { value: 1 },
    },
    vertex: `varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragment: `${GLSL_NOISE}
uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uSunColor; uniform vec3 uSunDir; uniform float uSunSize; uniform float uTime;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(h, 0.55)) : mix(uHorizon, uBottom, pow(-h, 0.4));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunColor * (pow(s, 900.0 / uSunSize) * 3.0 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.12);
  float cl = g_fbm(d.xz / max(h, 0.08) * 1.4 + vec2(uTime * 0.01, 0.0));
  col = mix(col, mix(col, vec3(1.0), 0.55), smoothstep(0.55, 0.8, cl) * smoothstep(0.02, 0.25, h) * 0.6);
  gl_FragColor = vec4(col, 1.0);
}`,
    transparent: false,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}

/* ── Surface lumineuse d'un portail ────────────────────────────────────── */

export function portalMaterial(kind: 'environment' | 'energy' | 'hall') {
  const palette = {
    environment: ['#061A14', '#10B981', '#A3E635', '#2DD4BF'],
    energy: ['#1a1205', '#F5C96B', '#fff2c4', '#2DD4BF'],
    hall: ['#061A14', '#2DD4BF', '#F2F7F1', '#10B981'],
  }[kind];
  return shader({
    uniforms: {
      uA: { value: new THREE.Color(palette[0]) },
      uB: { value: new THREE.Color(palette[1]) },
      uC: { value: new THREE.Color(palette[2]) },
      uD: { value: new THREE.Color(palette[3]) },
      uHover: { value: 0 },
      uOpen: { value: 0 },
      uRadial: { value: kind === 'energy' ? 1 : 0 },
      uShatter: { value: 0 },
      uOrigin: { value: new THREE.Vector3() },
    },
    vertex: `attribute vec3 aCenter; attribute float aRand;
uniform float uShatter; uniform vec3 uOrigin;
varying vec2 vUv; varying vec3 vP;
void main(){
  vUv = uv;
  vec3 p = position;
  float o = uShatter;
  if (o > 0.0) {
    vec3 c = aCenter;
    vec2 d = c.xy - uOrigin.xy;
    vec3 dir = vec3(d / max(length(d), 0.001), 0.0);
    float ang = o * (aRand - 0.5) * 5.0;
    vec3 q = (p - c) * (1.0 - o * 0.8);
    q.xy = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q.xy;
    p = c + q + dir * o * (2.2 + aRand * 3.5) + vec3(0.0, o * o * (aRand - 0.3) * 2.5, o * o * (1.2 + aRand * 4.0));
  }
  vP = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fragment: `${GLSL_NOISE}
uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uD; uniform float uHover; uniform float uOpen; uniform float uRadial; uniform float uShatter;
varying vec2 vUv; varying vec3 vP;
void main(){
  vec2 p = vUv - 0.5;
  float r = length(p);
  float t = uTime * (0.25 + uHover * 0.35);
  float ang = r * 5.0 - t * 1.4;
  vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p;
  float swirl = g_fbm(q * 4.0 + vec2(t * 0.3, -t * 0.2));
  float rings = 0.5 + 0.5 * sin(r * 40.0 - uTime * (3.0 + uHover * 4.0));
  float m = mix(swirl, swirl * 0.6 + rings * 0.4, uRadial);
  vec3 col = mix(uA, uB, smoothstep(0.2, 0.75, m));
  col = mix(col, uD, smoothstep(0.55, 0.95, g_fbm(p * 6.0 - t)) * 0.4);
  float core = smoothstep(0.55, 0.0, r);
  col += uC * core * (0.35 + uHover * 0.6 + uOpen * 2.5);
  col = mix(col, vec3(1.0), uOpen * uOpen * 0.85);
  float alpha = 0.92 * (1.0 - smoothstep(0.55, 1.0, uShatter));
  gl_FragColor = vec4(col * (0.85 + uHover * 0.5), alpha);
}`,
    side: THREE.DoubleSide,
    fog: false,
  });
}

/* ── Points lumineux doux (particules) ─────────────────────────────────── */

export function pointsMaterial(color: THREE.ColorRepresentation, { size = 6, opacity = 0.9, additive = true } = {}) {
  return shader({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uSize: { value: size },
      uOpacity: { value: opacity },
      uSpeed: { value: 1 },
      uBox: { value: new THREE.Vector3(10, 10, 10) },
      uDrift: { value: new THREE.Vector3(0, 0.3, 0) },
      uPhase: { value: 0 },
      uWobble: { value: 0.4 },
      uPixel: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertex: `${FOG_V}
uniform float uTime; uniform float uSize; uniform vec3 uBox; uniform vec3 uDrift; uniform float uPhase; uniform float uPixel; uniform float uWobble;
attribute float aSeed;
varying float vSeed;
void main(){
  vSeed = aSeed;
  vec3 p = position + uDrift * uPhase;
  p.x += sin(uPhase * 0.7 + aSeed * 31.0) * uWobble;
  p.z += cos(uPhase * 0.6 + aSeed * 17.0) * uWobble;
  if (uBox.x > 0.0) p = mod(p + uBox * 0.5, uBox) - uBox * 0.5;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = uSize * uPixel * (0.6 + fract(aSeed * 7.3) * 0.8) * (40.0 / max(-mvPosition.z, 0.5));
  #include <fog_vertex>
}`,
    fragment: `${FOG_F}
uniform vec3 uColor; uniform float uOpacity; uniform float uTime;
varying float vSeed;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d);
  float tw = 0.65 + 0.35 * sin(uTime * (1.5 + vSeed * 3.0) + vSeed * 40.0);
  gl_FragColor = vec4(uColor * (1.0 + a), a * a * uOpacity * tw);
  #include <fog_fragment>
}`,
    additive,
    depthWrite: false,
  });
}
