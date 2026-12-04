import './musee.css';
import './casino/casino.css';
import './salles/salles.css';
import * as THREE from 'three';
// Couleurs calibrées avant three r152 : gestion des couleurs à l'ancienne.
THREE.ColorManagement.enabled = false;
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createBluffTable } from './casino/table.js';
import { bindBalance, markRoomVisited, rewardOnce } from './casino/wallet.js';
import { sfx } from './casino/sound.js';
import { createInteriors } from './salles/interior.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { ACESFilmicToneMappingShader } from 'three/examples/jsm/shaders/ACESFilmicToneMappingShader.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';

// Animations à l'heure même si une image est lente (chargement de modèles, PC modeste)
gsap.ticker.lagSmoothing(0);

const canvas = document.querySelector('.gallery-canvas');
const loader = document.getElementById('gallery-loader');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080f25);
scene.fog = new THREE.FogExp2(0x080f25, 0.012);

const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 2.8, 12.5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.useLegacyLights = true; // éclairage calibré avant three r155
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Post-traitement : halo lumineux (bloom) sur les néons et hologrammes,
// puis tonalité cinéma ACES et conversion sRGB.
const renderPixelRatio = () => Math.min(devicePixelRatio, 1.5);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType }));
composer.setPixelRatio(renderPixelRatio());
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
// Avant three r153, les matériaux appliquaient déjà ACES dans la cible de rendu :
// cette passe reproduit fidèlement le rendu calibré à l'origine.
const materialToneMapping = new ShaderPass(ACESFilmicToneMappingShader);
materialToneMapping.uniforms.exposure.value = renderer.toneMappingExposure;
materialToneMapping.material.toneMapped = false;
composer.addPass(materialToneMapping);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.45, 0.45, 0.86);
composer.addPass(bloomPass);
const toneMappingPass = new ShaderPass(ACESFilmicToneMappingShader);
toneMappingPass.uniforms.exposure.value = renderer.toneMappingExposure;
const gammaPass = new ShaderPass(GammaCorrectionShader);
// La tonalité est appliquée par ces passes : on empêche three.js de la rajouter
toneMappingPass.material.toneMapped = false;
gammaPass.material.toneMapped = false;
composer.addPass(toneMappingPass);
composer.addPass(gammaPass);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 3.2;
controls.maxDistance = 15;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = Math.PI * 0.24;
controls.target.set(0, 1.5, -3);

scene.add(new THREE.HemisphereLight(0xbadfff, 0x101329, 0.62));
const ceilingLight = new THREE.PointLight(0x55d6ff, 12, 26);
ceilingLight.position.set(0, 8, -2);
scene.add(ceilingLight);
const entranceLight = new THREE.PointLight(0x8b75db, 9, 20);
entranceLight.position.set(-7, 5, 5);
scene.add(entranceLight);

const materials = {
  wall: new THREE.MeshStandardMaterial({ color: 0x080e1f, roughness: 0.82, metalness: 0.16 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x060b19, roughness: 0.48, metalness: 0.36 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x253454, roughness: 0.35, metalness: 0.7 }),
  cyan: new THREE.MeshStandardMaterial({ color: 0x55d6ff, emissive: 0x1766b9, emissiveIntensity: 1.4, metalness: 0.25, roughness: 0.25 }),
  door: new THREE.MeshStandardMaterial({ color: 0x132344, emissive: 0x102b51, emissiveIntensity: 0.35, roughness: 0.36, metalness: 0.58 }),
  doorInset: new THREE.MeshStandardMaterial({ color: 0x0b1930, emissive: 0x0c2442, emissiveIntensity: 0.5, roughness: 0.28, metalness: 0.48 }),
};

function box(parent, size, position, material, castShadow = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeDoorSign(exhibit) {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 768;
  signCanvas.height = 220;
  const context = signCanvas.getContext('2d');
  const color = `#${exhibit.color.toString(16).padStart(6, '0')}`;
  context.fillStyle = '#081329';
  context.fillRect(0, 0, signCanvas.width, signCanvas.height);
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.strokeRect(8, 8, signCanvas.width - 16, signCanvas.height - 16);
  context.fillStyle = color;
  context.font = '600 27px Arial';
  context.fillText(`NEW ERA 2046  /  SALLE ${exhibit.number}`, 34, 57);
  context.fillStyle = '#ffffff';
  context.font = '600 42px Arial';
  let title = exhibit.title.toUpperCase();
  while (context.measureText(title).width > 690) {
    context.font = `${Number(context.font.match(/\d+/)[0]) - 1}px Arial`;
  }
  context.fillText(title, 34, 122);
  context.fillStyle = '#aab7ca';
  context.font = '600 19px Arial';
  context.fillText('TOUCHER POUR ENTRER  →', 34, 180);
  const texture = new THREE.CanvasTexture(signCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

const room = new THREE.Group();
scene.add(room);
box(room, [24, 0.35, 29], [0, -0.22, -1.5], materials.floor);
box(room, [24, 0.24, 29], [0, 9.2, -1.5], materials.wall);
box(room, [0.35, 9.4, 29], [-12, 4.45, -1.5], materials.wall);
box(room, [0.35, 9.4, 29], [12, 4.45, -1.5], materials.wall);
box(room, [24, 9.4, 0.35], [0, 4.45, -16], materials.wall);

for (let x = -10; x <= 10; x += 2) {
  box(room, [0.025, 0.015, 28], [x, -0.035, -1.5], materials.trim);
}
for (let z = -14; z <= 10; z += 2) {
  box(room, [24, 0.015, 0.025], [0, -0.03, z], materials.trim);
}
for (const x of [-10.8, 10.8]) {
  for (const z of [-13, -7, -1, 5]) {
    box(room, [0.26, 9, 0.35], [x, 4.2, z], materials.trim, true);
    box(room, [0.36, 0.06, 0.45], [x, 8.5, z], materials.cyan);
  }
}
box(room, [10, 0.035, 0.06], [0, 0.02, 8.2], materials.cyan);
box(room, [8, 0.025, 0.04], [0, 0.03, -14.4], materials.cyan);

const exhibitData = [
  {
    id: 'ai',
    number: '01',
    title: 'Intelligence artificielle',
    short: 'IA & CONNAISSANCE',
    period: 'SALLE 01 · 2006—2046',
    description: 'Des premiers assistants numériques aux systèmes capables de collaborer avec chercheurs et créateurs, cette salle raconte une nouvelle manière de produire et de transmettre la connaissance.',
    greeting: 'Ici, nous allons découvrir comment l’intelligence artificielle transforme notre quotidien.',
    status: 'Repères historiques et projections clairement distingués.',
    color: 0x55d6ff,
    x: -7.2,
  },
  {
    id: 'health',
    number: '02',
    title: 'Santé & médecine',
    short: 'SCIENCES DU VIVANT',
    period: 'SALLE 02 · 2006—2046',
    description: 'Suivez l’évolution du diagnostic, des outils médicaux et de la recherche collaborative, avec une place centrale pour l’accès aux soins et l’éthique.',
    greeting: 'Bienvenue dans la salle consacrée à la santé et à la médecine. Explorons ensemble les découvertes qui prennent soin de la vie.',
    status: 'Récits de progrès, sans promesse médicale.',
    color: 0x80e6d3,
    x: -2.4,
  },
  {
    id: 'space',
    number: '03',
    title: 'Exploration spatiale',
    short: 'ORBITAL MUSEUM 2046',
    period: 'SALLE 03 · 2006—2046',
    description: 'Derrière cette porte s’ouvre l’Orbital Museum 2046 : quatre salles, des films avec « Time Freeze », un univers 3D, trois missions jouables et NOVA, guide holographique qui ne répond qu’à partir d’archives vérifiées.',
    greeting: 'Bienvenue dans la salle de l’exploration spatiale. Entrez : l’Orbital Museum et NOVA, notre guide holographique, vous attendent.',
    status: 'Histoire sourcée jusqu’en 2026 ; projections et futurs imaginés signalés.',
    color: 0x9e91ff,
    x: 2.4,
  },
  {
    id: 'earth',
    number: '04',
    title: 'Environnement & énergie',
    short: 'UN MONDE À PRÉSERVER',
    period: 'SALLE 04 · 2006—2046',
    description: 'Énergies renouvelables, observation du climat et solutions circulaires : une collection consacrée aux idées et aux choix qui façonnent notre avenir commun.',
    greeting: 'Bienvenue dans la salle de notre planète. Découvrons les idées qui peuvent aider à préserver le vivant.',
    status: 'Les scénarios de demain sont imaginaires.',
    color: 0x8ee7aa,
    x: 7.2,
  },
];

const selectable = [];
const exhibitGroups = new Map();
const doorWidth = 3.6;
const doorHeight = 6.35;
const doorWallZ = -8.5;

const doorCenters = exhibitData.map(exhibit => exhibit.x);
let wallSegmentStart = -12;
for (const center of doorCenters) {
  const openingLeft = center - doorWidth / 2;
  const segmentWidth = openingLeft - wallSegmentStart;
  if (segmentWidth > 0) {
    box(room, [segmentWidth, 9.4, 0.35], [wallSegmentStart + segmentWidth / 2, 4.45, doorWallZ], materials.wall);
  }
  box(room, [doorWidth, 9.15 - doorHeight, 0.35], [center, (9.15 + doorHeight) / 2, doorWallZ], materials.wall);
  wallSegmentStart = center + doorWidth / 2;
}
const finalSegmentWidth = 12 - wallSegmentStart;
box(room, [finalSegmentWidth, 9.4, 0.35], [wallSegmentStart + finalSegmentWidth / 2, 4.45, doorWallZ], materials.wall);

for (const boundaryX of [-4.8, 0, 4.8]) {
  box(room, [0.18, 8.2, 7.5], [boundaryX, 4.1, -12.15], materials.wall);
  box(room, [0.24, 0.05, 7.5], [boundaryX, 8.15, -12.15], materials.cyan);
}

const guideGroups = new Map();
const roomArtGroups = new Map();

function makeGuide(exhibit) {
  const guide = new THREE.Group();
  guide.position.set(exhibit.x, -0.45, -11.3);
  guide.visible = false;
  scene.add(guide);

  const skin = new THREE.MeshStandardMaterial({ color: 0xc98e6c, roughness: 0.72 });
  const jacket = new THREE.MeshStandardMaterial({ color: 0x153453, roughness: 0.58, metalness: 0.2 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x55d6ff, emissive: 0x123c60, emissiveIntensity: 0.35, roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10192b, roughness: 0.8 });
  const eye = new THREE.MeshBasicMaterial({ color: 0x07111f });

  const person = new THREE.Group();
  person.scale.setScalar(1.12);
  guide.add(person);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.55, 1.35, 20), jacket);
  torso.position.y = 1.42;
  person.add(torso);
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.035), shirt);
  shirtFront.position.set(0, 1.45, 0.48);
  person.add(shirtFront);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.28, 16), skin);
  neck.position.y = 2.2;
  person.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 28, 24), skin);
  head.position.set(0, 2.58, 0.02);
  person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), dark);
  hair.position.set(0, 2.76, 0.005);
  person.add(hair);

  for (const eyeX of [-0.14, 0.14]) {
    const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), eye);
    eyeMesh.position.set(eyeX, 2.62, 0.36);
    person.add(eyeMesh);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dark);
  mouth.position.set(0, 2.43, 0.38);
  mouth.scale.set(0.09, 0.035, 0.025);
  person.add(mouth);

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.9, 14), dark);
  leftLeg.position.set(-0.2, 0.45, 0);
  person.add(leftLeg);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.2;
  person.add(rightLeg);

  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.42), dark);
  leftFoot.position.set(-0.2, 0.04, 0.12);
  person.add(leftFoot);
  const rightFoot = leftFoot.clone();
  rightFoot.position.x = 0.2;
  person.add(rightFoot);

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.48, 1.92, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.82, 16), jacket);
    sleeve.position.y = -0.36;
    sleeve.rotation.z = side * -0.13;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skin);
    hand.position.set(0, -0.82, 0.02);
    arm.add(hand);
    person.add(arm);
    arms.push(arm);
  }

  const platform = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.025, 10, 64),
    new THREE.MeshBasicMaterial({ color: exhibit.color, transparent: true, opacity: 0.75 }),
  );
  platform.rotation.x = Math.PI / 2;
  platform.position.set(0, 0.06, 0);
  guide.add(platform);

  // Tenue de croupier (nœud papillon + visière), visible à la Table du Bluff
  const croupier = new THREE.Group();
  croupier.visible = false;
  const gold = new THREE.MeshStandardMaterial({ color: 0xe7c46a, emissive: 0x6b4a12, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.3 });
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), gold);
    wing.rotation.z = side * Math.PI / 2;
    wing.position.set(side * 0.1, 2.05, 0.42);
    croupier.add(wing);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), gold);
  knot.position.set(0, 2.05, 0.44);
  croupier.add(knot);
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.025, 32, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    new THREE.MeshStandardMaterial({ color: 0x2fbf71, emissive: 0x0d5c32, emissiveIntensity: 0.6, transparent: true, opacity: 0.75 }),
  );
  visor.position.set(0, 2.8, 0.12);
  croupier.add(visor);
  person.add(croupier);

  const ambient = new THREE.PointLight(exhibit.color, 5, 7);
  ambient.position.set(0, 2.2, 1.4);
  guide.add(ambient);
  guide.userData.croupier = croupier;
  guide.userData.mouth = mouth;
  guide.userData.person = person;
  guide.userData.arms = arms;
  guideGroups.set(exhibit.id, guide);
  return guide;
}

function addRoomArt(exhibit) {
  const center = new THREE.Group();
  center.position.set(exhibit.x, 0, -14.8);
  center.name = `room-art-${exhibit.id}`;
  room.add(center);
  roomArtGroups.set(exhibit.id, center);
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.64, 2),
    new THREE.MeshStandardMaterial({ color: exhibit.color, emissive: exhibit.color, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.32 }),
  );
  orb.position.y = 4.5;
  center.add(orb);
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.025, 8, 72),
    new THREE.MeshBasicMaterial({ color: exhibit.color, transparent: true, opacity: 0.72 }),
  );
  orbit.position.y = 4.5;
  orbit.rotation.set(0.8, 0.25, 0.2);
  center.add(orbit);
  const glow = new THREE.PointLight(exhibit.color, 4, 6);
  glow.position.set(0, 4.4, 1);
  center.add(glow);
}

function addDoor(exhibit) {
  const frame = new THREE.Group();
  frame.position.set(exhibit.x, 0, doorWallZ + 0.06);
  room.add(frame);

  const leafWidth = doorWidth - 0.22;
  box(frame, [0.16, doorHeight + 0.2, 0.42], [-doorWidth / 2 + 0.08, doorHeight / 2, 0.02], materials.trim, true);
  box(frame, [0.16, doorHeight + 0.2, 0.42], [doorWidth / 2 - 0.08, doorHeight / 2, 0.02], materials.trim, true);
  box(frame, [doorWidth, 0.18, 0.42], [0, doorHeight + 0.09, 0.02], materials.cyan, true);

  const pivot = new THREE.Group();
  pivot.position.set(-leafWidth / 2, 0, 0.16);
  frame.add(pivot);

  const doorMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(exhibit.color).multiplyScalar(0.2),
    emissive: exhibit.color,
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.62,
  });
  const panel = box(pivot, [leafWidth, doorHeight, 0.18], [leafWidth / 2, doorHeight / 2, 0], doorMaterial, true);
  panel.userData.roomId = exhibit.id;
  selectable.push(panel);

  const inset = box(pivot, [leafWidth - 0.34, doorHeight - 0.42, 0.055], [leafWidth / 2, doorHeight / 2, 0.105], materials.doorInset);
  inset.userData.roomId = exhibit.id;
  selectable.push(inset);

  for (const x of [0.18, leafWidth - 0.18]) {
    const rail = box(pivot, [0.035, doorHeight - 0.32, 0.035], [x, doorHeight / 2, 0.15], materials.cyan);
    rail.userData.roomId = exhibit.id;
    selectable.push(rail);
  }
  for (const y of [0.2, doorHeight - 0.2]) {
    const rail = box(pivot, [leafWidth - 0.32, 0.035, 0.035], [leafWidth / 2, y, 0.15], materials.cyan);
    rail.userData.roomId = exhibit.id;
    selectable.push(rail);
  }

  const sign = new THREE.Mesh(new THREE.PlaneGeometry(leafWidth - 0.36, 0.95), makeDoorSign(exhibit));
  sign.position.set(leafWidth / 2, 5.05, 0.16);
  sign.userData.roomId = exhibit.id;
  pivot.add(sign);
  selectable.push(sign);

  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe7d59b, emissive: 0x745a22, emissiveIntensity: 0.35, metalness: 0.78, roughness: 0.2 }),
  );
  handle.position.set(leafWidth - 0.38, 2.85, 0.2);
  handle.userData.roomId = exhibit.id;
  pivot.add(handle);
  selectable.push(handle);

  const roomNumber = box(frame, [0.09, 0.09, 0.09], [-doorWidth / 2 + 0.33, doorHeight + 0.38, 0.24], materials.cyan);
  roomNumber.userData.roomId = exhibit.id;
  selectable.push(roomNumber);

  const doorLight = new THREE.PointLight(exhibit.color, 3.5, 7);
  doorLight.position.set(0, doorHeight - 0.3, 1);
  frame.add(doorLight);
  exhibitGroups.set(exhibit.id, { frame, pivot, panel, guide: makeGuide(exhibit) });
  addRoomArt(exhibit);
}

for (const exhibit of exhibitData) {
  addDoor(exhibit);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();
let activeExhibit = null;
let hovering = false;
/** Salles intérieures (initialisées plus bas, une fois la Table du Bluff prête). */
let interiors = null;

function moveTo(position, target, duration = 1.5) {
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(controls.target);
  controls.enabled = false;
  gsap.to(camera.position, { ...position, duration, ease: 'power2.inOut' });
  gsap.to(controls.target, {
    x: target.x,
    y: target.y,
    z: target.z,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => controls.update(),
    onComplete: () => { controls.enabled = true; },
  });
}

function stopGuideSpeaking(id) {
  const guide = guideGroups.get(id);
  const mouth = guide?.userData.mouth;
  if (mouth) {
    gsap.killTweensOf(mouth.scale);
    mouth.scale.y = 0.035;
  }
  if (guide) guide.userData.arms[1].rotation.z = 0;
  guide?.userData.human?.setSpeaking(false);
  document.getElementById('exhibit-panel').classList.remove('speaking');
}

/**
 * Fait parler le guide de la salle active (synthèse vocale + animation 3D).
 * `messages` personnalise les textes de statut affichés pendant la parole.
 */
function guideSay(speechText, messages = {}) {
  if (!activeExhibit) return;
  const status = document.getElementById('exhibit-status');

  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    status.textContent = 'La synthèse vocale n’est pas disponible sur ce navigateur. Le message est affiché à l’écran.';
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(speechText);
  utterance.lang = 'fr-FR';
  utterance.rate = 0.92;
  utterance.pitch = 1;
  const frenchVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase().startsWith('fr'));
  if (frenchVoice) utterance.voice = frenchVoice;

  utterance.onstart = () => {
    status.textContent = messages.start ?? 'Votre guide parle…';
    interiors?.setSpeaking(true);
    const guide = guideGroups.get(activeExhibit?.id);
    const mouth = guide?.userData.mouth;
    guide?.userData.human?.setSpeaking(true);
    document.getElementById('exhibit-panel').classList.add('speaking');
    if (mouth) {
      gsap.to(mouth.scale, { y: 0.12, duration: 0.12, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to(guide.userData.arms[1].rotation, { z: -2.15, duration: 0.45, ease: 'back.out(1.7)' });
    }
  };
  utterance.onend = () => {
    status.textContent = messages.end ?? 'Votre guide a terminé.';
    interiors?.setSpeaking(false);
    stopGuideSpeaking(activeExhibit?.id);
  };
  utterance.onerror = event => {
    if (event.error !== 'canceled') {
      status.textContent = 'Audio indisponible — le message est affiché à l’écran.';
    }
    interiors?.setSpeaking(false);
    stopGuideSpeaking(activeExhibit?.id);
  };

  window.speechSynthesis.speak(utterance);
}

function speakWelcome() {
  if (!activeExhibit) return;
  document.getElementById('exhibit-status').textContent = 'Préparation de l’accueil audio…';
  guideSay(
    `Bienvenue dans la salle ${activeExhibit.number}, ${activeExhibit.title}. Je suis votre guide. ${activeExhibit.greeting}`,
    { start: 'Votre guide vous souhaite la bienvenue…', end: 'Accueil terminé. Vous pouvez explorer la salle, ou défier le guide à la Table du Bluff.' },
  );
}

function closeExhibit(exhibit) {
  const group = exhibitGroups.get(exhibit.id);
  if (!group) return;
  gsap.to(group.pivot.rotation, { y: 0, duration: 0.65, ease: 'power2.inOut' });
  group.guide.visible = false;
  stopGuideSpeaking(exhibit.id);
}

function openExhibit(id) {
  const exhibit = exhibitData.find(item => item.id === id);
  if (!exhibit) return;
  if (activeExhibit?.id === id) {
    enterRoom(id);
    return;
  }
  if (activeExhibit) closeExhibit(activeExhibit);

  activeExhibit = exhibit;
  const group = exhibitGroups.get(id);
  document.getElementById('gallery-welcome').classList.add('leaving');
  gsap.to(group.pivot.rotation, { y: -1.38, duration: 0.9, ease: 'power2.inOut' });
  group.guide.visible = true;
  group.guide.position.y = -0.45;
  gsap.to(group.guide.position, { y: 0, duration: 0.65, ease: 'back.out(1.5)' });

  moveTo(
    { x: exhibit.x + 0.2, y: 3.1, z: -2.2 },
    { x: exhibit.x, y: 3.15, z: doorWallZ - 0.2 },
  );

  document.getElementById('exhibit-period').textContent = exhibit.period;
  document.getElementById('exhibit-title').textContent = `Bienvenue, visiteur !`;
  document.getElementById('exhibit-description').textContent = `Bonjour ! Je suis votre guide dans la salle ${exhibit.number}, ${exhibit.title}. ${exhibit.greeting}`;
  document.getElementById('exhibit-status').textContent = 'Ouverture de la salle…';
  const panel = document.getElementById('exhibit-panel');
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  document.getElementById('gallery-caption').textContent = `SALLE ${exhibit.number} · ${exhibit.short}`;
  document.querySelectorAll('.room-link').forEach(button => button.classList.toggle('active', button.dataset.room === id));
  document.getElementById('bluff-open').innerHTML = id === 'ai'
    ? 'S’asseoir à la Table centrale du Bluff <span aria-hidden="true">♠</span>'
    : `Défier le guide de la salle ${exhibit.number} <span aria-hidden="true">♠</span>`;
  document.getElementById('enter-room').innerHTML = id === 'space'
    ? 'Entrer dans l’Orbital Museum <span aria-hidden="true">→</span>'
    : 'Entrer dans la salle <span aria-hidden="true">→</span>';
  const reward = markRoomVisited(id);
  if (reward) toast(`+${reward.amount} jetons Chronos · nouvelle salle découverte`);
  speakWelcome();
}

function returnToGallery() {
  if (activeExhibit) closeExhibit(activeExhibit);
  window.speechSynthesis?.cancel();
  activeExhibit = null;
  document.getElementById('exhibit-panel').classList.remove('open');
  document.getElementById('exhibit-panel').setAttribute('aria-hidden', 'true');
  document.querySelectorAll('.room-link').forEach(button => button.classList.remove('active'));
  document.getElementById('gallery-caption').textContent = 'GALERIE CENTRALE · CHOISISSEZ UNE SALLE';
  moveTo({ x: 0, y: 2.8, z: 12.5 }, { x: 0, y: 1.5, z: -3 });
}

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  interiors?.update(elapsed);
  exhibitData.forEach((exhibit, index) => {
    const guide = guideGroups.get(exhibit.id);
    if (guide?.visible) {
      guide.userData.person.position.y = Math.sin(elapsed * 1.4 + index) * 0.025;
      guide.userData.human?.update(elapsed);
      guide.userData.followHead?.();
    }
    const art = roomArtGroups.get(exhibit.id);
    art.rotation.y = elapsed * 0.18 + index * 0.6;
  });
  controls.update();
  composer.render();
}

animate();
requestAnimationFrame(() => loader.classList.add('hidden'));

document.getElementById('gallery-start').addEventListener('click', () => {
  document.getElementById('gallery-welcome').classList.add('leaving');
});
document.querySelectorAll('.room-link').forEach(button => button.addEventListener('click', () => {
  bluffTable.close();
  goToRoom(button.dataset.room);
}));
document.getElementById('panel-close').addEventListener('click', returnToGallery);
document.getElementById('gallery-back').addEventListener('click', returnToGallery);
document.getElementById('repeat-welcome').addEventListener('click', speakWelcome);

// ── Casino : Table du Bluff, jetons, roulette, easter egg ──────────────

const toastEl = document.getElementById('casino-toast');
let toastTimer = 0;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  sfx.chip();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

function setCroupier(on) {
  guideGroups.forEach(guide => { guide.userData.croupier.visible = on; });
}

bindBalance();
const bluffTable = createBluffTable({
  say: text => guideSay(text, { start: 'Le croupier parle…', end: 'À vous de jouer.' }),
  onOpen: () => {
    document.body.classList.add('at-table');
    if (interiors?.isActive()) return; // l'hologramme de la salle devient le croupier
    setCroupier(true);
    // Cadrage plus haut : le croupier reste visible au-dessus du tapis
    const x = activeExhibit.x;
    moveTo({ x: x + 0.2, y: 3.4, z: -2.2 }, { x, y: 0.9, z: doorWallZ - 0.2 }, 1.1);
  },
  onClose: () => {
    setCroupier(false);
    document.body.classList.remove('at-table');
    window.speechSynthesis?.cancel();
    if (activeExhibit && !interiors?.isActive()) {
      const x = activeExhibit.x;
      moveTo({ x: x + 0.2, y: 3.1, z: -2.2 }, { x, y: 3.15, z: doorWallZ - 0.2 }, 1);
    }
  },
  onRecommend: roomId => goToRoom(roomId, { enter: true }),
});

// ── Salles intérieures : zones, guide-hologramme, flèches ─────────────

interiors = createInteriors({
  scene,
  renderer,
  camera,
  controls,
  moveTo,
  say: text => guideSay(text, { start: 'Le guide holographique parle…', end: 'Utilisez les flèches pour changer de zone.' }),
  hideWhenInside: [room, ...guideGroups.values()],
  onChallenge: roomId => bluffTable.open(roomId === 'ai' ? null : roomId),
  onExit: () => {
    // Retour instantané devant la porte (l'écran est en fondu au noir)
    if (!activeExhibit) return;
    const x = activeExhibit.x;
    camera.position.set(x + 0.2, 3.1, -2.2);
    controls.target.set(x, 3.15, doorWallZ - 0.2);
    controls.update();
    document.getElementById('exhibit-status').textContent = 'De retour dans la galerie. Choisissez une autre porte ou revenez dans la salle.';
  },
});

/** Porte 03 : l'Orbital Museum 2046 est une expérience à part entière (orbital/). */
const ORBITAL_URL = `${import.meta.env.BASE_URL}orbital/`;
// Retour arrière depuis l'Orbital Museum (cache de navigation) : rouvrir la galerie.
window.addEventListener('pageshow', () => document.getElementById('room-fade')?.classList.remove('on'));

function enterRoom(id = activeExhibit?.id) {
  const exhibit = exhibitData.find(item => item.id === id);
  if (!exhibit) return;
  bluffTable.close();
  if (id === 'space') {
    const fade = document.getElementById('room-fade');
    fade?.classList.add('on');
    setTimeout(() => { window.location.href = ORBITAL_URL; }, 650);
    return;
  }
  interiors.enter(id, exhibit);
}

/** Va vers une salle depuis n'importe où (galerie ou autre salle intérieure). */
async function goToRoom(id, { enter = false } = {}) {
  if (interiors.isActive()) {
    if (interiors.activeRoom() === id) return;
    await interiors.exit({ silent: true });
    enter = true;
  }
  openExhibit(id);
  if (enter) setTimeout(() => enterRoom(id), 700);
}

document.getElementById('enter-room').addEventListener('click', () => enterRoom());

/** Salle 01 (IA) = table centrale adaptative ; autres salles = table du domaine. */
function sitAtTable() {
  if (interiors.isActive()) {
    const roomId = interiors.activeRoom();
    bluffTable.open(roomId === 'ai' ? null : roomId);
    return;
  }
  if (!activeExhibit) openExhibit('ai');
  bluffTable.open(activeExhibit.id === 'ai' ? null : activeExhibit.id);
}
document.getElementById('bluff-open').addEventListener('click', sitAtTable);
document.getElementById('chronos-pill').addEventListener('click', event => {
  event.preventDefault();
  sitAtTable();
});

/** Mode aléatoire : une roulette parcourt les salles et s'arrête sur l'une d'elles. */
let spinning = false;
function spinRoulette() {
  if (spinning) return;
  spinning = true;
  const links = [...document.querySelectorAll('.room-link')];
  const target = Math.floor(Math.random() * links.length);
  const steps = links.length * 3 + target;
  const caption = document.getElementById('gallery-caption');
  document.getElementById('gallery-welcome').classList.add('leaving');
  sfx.roulette(steps + 1);
  let i = 0;
  const tick = () => {
    const current = links[i % links.length];
    links.forEach(link => link.classList.toggle('active', link === current));
    caption.textContent = `ROULETTE · SALLE ${current.textContent.trim().slice(0, 2)} ?`;
    if (i >= steps) {
      spinning = false;
      toast('Rien ne va plus ! La roulette a choisi votre salle.');
      openExhibit(current.dataset.room);
      return;
    }
    i += 1;
    setTimeout(tick, 50 + i * 12);
  };
  tick();
}
document.getElementById('roulette-start').addEventListener('click', spinRoulette);

// Easter egg : taper 7-7-7 déclenche le jackpot
let sevens = '';
window.addEventListener('keydown', event => {
  if (event.target instanceof HTMLInputElement) return;
  if (!bluffTable.isOpen() && interiors.handleKey(event)) {
    event.preventDefault();
    return;
  }
  sevens = (sevens + event.key).slice(-3);
  if (sevens !== '777') return;
  sevens = '';
  sfx.jackpot();
  document.body.classList.remove('jackpot');
  void document.body.offsetWidth;
  document.body.classList.add('jackpot');
  const reward = rewardOnce('jackpot-777', 77, 'Jackpot 777');
  toast(reward ? 'JACKPOT 777 ! +77 jetons Chronos' : 'Jackpot… déjà encaissé. La maison se souvient de tout.');
});

// Liens profonds depuis l'accueil : ?room=ai|health|space|earth|random, &enter=1 (salle intérieure), &table=1
const params = new URLSearchParams(window.location.search);
if (params.has('debug')) window.__museum = { scene, camera, controls, renderer, guideGroups, interiors: () => interiors };
const requestedRoom = params.get('room');
if (requestedRoom === 'random') {
  setTimeout(spinRoulette, 600);
} else if (requestedRoom && exhibitData.some(exhibit => exhibit.id === requestedRoom)) {
  setTimeout(() => {
    openExhibit(requestedRoom);
    if (params.get('enter') === '1') setTimeout(() => enterRoom(requestedRoom), 900);
    else if (params.get('table') === '1') setTimeout(sitAtTable, 1200);
  }, 400);
}

function setPointer(event) {
  pointer.x = event.clientX / innerWidth * 2 - 1;
  pointer.y = -(event.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

canvas.addEventListener('pointermove', event => {
  if (interiors.isActive()) return;
  setPointer(event);
  const hit = raycaster.intersectObjects(selectable, false).length > 0;
  if (hit !== hovering) {
    hovering = hit;
    canvas.style.cursor = hovering ? 'pointer' : 'grab';
  }
});
canvas.addEventListener('pointerleave', () => { hovering = false; canvas.style.cursor = 'grab'; });
canvas.addEventListener('click', event => {
  if (bluffTable.isOpen() || interiors.isActive()) return;
  setPointer(event);
  const hit = raycaster.intersectObjects(selectable, false)[0];
  if (hit) openExhibit(hit.object.userData.roomId);
});

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  composer.setPixelRatio(renderPixelRatio());
  composer.setSize(innerWidth, innerHeight);
  bloomPass.setSize(innerWidth / 2, innerHeight / 2);
});
import './musee.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LithaCoffeeLoader } from '@newera2046/litha-coffee-loader';
import { observe } from './src/casino/engine.js';
import { byId as catalogueById } from './src/casino/catalogue.js';
import { playVoiceOver, stopVoiceOver } from './src/voiceover.js';

/* The gallery feeds the museum-wide recommender behind « la roue des
   mémoires » (défi Casino): opening a room, reading an exhibit and finishing a
   tour all move the visitor profile and award memory chips. The wheel on the
   landing page reads the same localStorage state. */
const ROOM_TO_CATALOGUE = { ai: 'room-ai', health: 'room-health', space: 'room-space', earth: 'room-earth' };
function observeRoom(roomId, reward) {
  const entry = catalogueById[ROOM_TO_CATALOGUE[roomId]];
  if (entry) observe(entry, reward);
}

const canvas = document.querySelector('.gallery-canvas');
const loader = document.getElementById('gallery-loader');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080f25);
scene.fog = new THREE.FogExp2(0x080f25, 0.012);

const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 2.8, 12.5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 3.2;
controls.maxDistance = 15;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = Math.PI * 0.24;
controls.target.set(0, 1.5, -3);

const hemiLight = new THREE.HemisphereLight(0xbadfff, 0x101329, 0.62);
scene.add(hemiLight);
const defaultLightTone = { sky: 0xbadfff, ground: 0x101329, ceiling: 0x55d6ff, entrance: 0x8b75db };

function applyLightTone(tone) {
  hemiLight.color.set(tone.sky);
  hemiLight.groundColor.set(tone.ground);
  ceilingLight.color.set(tone.ceiling);
  entranceLight.color.set(tone.entrance);
}
const ceilingLight = new THREE.PointLight(0x55d6ff, 12, 26);
ceilingLight.position.set(0, 8, -2);
scene.add(ceilingLight);
const entranceLight = new THREE.PointLight(0x8b75db, 9, 20);
entranceLight.position.set(-7, 5, 5);
scene.add(entranceLight);

const materials = {
  wall: new THREE.MeshStandardMaterial({ color: 0x080e1f, roughness: 0.82, metalness: 0.16 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x060b19, roughness: 0.48, metalness: 0.36 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x253454, roughness: 0.35, metalness: 0.7 }),
  cyan: new THREE.MeshStandardMaterial({ color: 0x55d6ff, emissive: 0x1766b9, emissiveIntensity: 1.4, metalness: 0.25, roughness: 0.25 }),
  door: new THREE.MeshStandardMaterial({ color: 0x132344, emissive: 0x102b51, emissiveIntensity: 0.35, roughness: 0.36, metalness: 0.58 }),
  doorInset: new THREE.MeshStandardMaterial({ color: 0x0b1930, emissive: 0x0c2442, emissiveIntensity: 0.5, roughness: 0.28, metalness: 0.48 }),
};

function box(parent, size, position, material, castShadow = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeDoorSign(exhibit) {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 768;
  signCanvas.height = 220;
  const context = signCanvas.getContext('2d');
  const color = `#${exhibit.color.toString(16).padStart(6, '0')}`;
  context.fillStyle = '#081329';
  context.fillRect(0, 0, signCanvas.width, signCanvas.height);
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.strokeRect(8, 8, signCanvas.width - 16, signCanvas.height - 16);
  context.fillStyle = color;
  context.font = '600 27px Arial';
  context.fillText(`NEW ERA 2046  /  SALLE ${exhibit.number}`, 34, 57);
  context.fillStyle = '#ffffff';
  context.font = '600 42px Arial';
  let title = exhibit.title.toUpperCase();
  while (context.measureText(title).width > 690) {
    context.font = `${Number(context.font.match(/\d+/)[0]) - 1}px Arial`;
  }
  context.fillText(title, 34, 122);
  context.fillStyle = '#aab7ca';
  context.font = '600 19px Arial';
  context.fillText('TOUCHER POUR ENTRER  →', 34, 180);
  const texture = new THREE.CanvasTexture(signCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

const room = new THREE.Group();
scene.add(room);
box(room, [24, 0.35, 29], [0, -0.22, -1.5], materials.floor);
box(room, [24, 0.24, 29], [0, 9.2, -1.5], materials.wall);
box(room, [0.35, 9.4, 29], [-12, 4.45, -1.5], materials.wall);
box(room, [0.35, 9.4, 29], [12, 4.45, -1.5], materials.wall);
box(room, [24, 9.4, 0.35], [0, 4.45, -16], materials.wall);

for (let x = -10; x <= 10; x += 2) {
  box(room, [0.025, 0.015, 28], [x, -0.035, -1.5], materials.trim);
}
for (let z = -14; z <= 10; z += 2) {
  box(room, [24, 0.015, 0.025], [0, -0.03, z], materials.trim);
}
for (const x of [-10.8, 10.8]) {
  for (const z of [-13, -7, -1, 5]) {
    box(room, [0.26, 9, 0.35], [x, 4.2, z], materials.trim, true);
    box(room, [0.36, 0.06, 0.45], [x, 8.5, z], materials.cyan);
  }
}
box(room, [10, 0.035, 0.06], [0, 0.02, 8.2], materials.cyan);
box(room, [8, 0.025, 0.04], [0, 0.03, -14.4], materials.cyan);

const exhibitData = [
  {
    id: 'ai',
    number: '01',
    title: 'Intelligence artificielle',
    short: 'IA & CONNAISSANCE',
    period: 'SALLE 01 · 2006—2046',
    description: 'Des premiers assistants numériques aux systèmes capables de collaborer avec chercheurs et créateurs, cette salle raconte une nouvelle manière de produire et de transmettre la connaissance.',
    greeting: 'Ici, nous allons découvrir comment l’intelligence artificielle transforme notre quotidien.',
    status: 'Repères historiques et projections clairement distingués.',
    color: 0x55d6ff,
    x: -7.2,
  },
  {
    id: 'health',
    number: '02',
    title: 'Santé & médecine',
    short: 'SCIENCES DU VIVANT',
    period: 'SALLE 02 · 2006—2046',
    description: 'Suivez l’évolution du diagnostic, des outils médicaux et de la recherche collaborative, avec une place centrale pour l’accès aux soins et l’éthique.',
    greeting: 'De 2046, je garde surtout ceci : on avait appris à soigner plus tôt, et plus largement. Les détails s’effacent déjà. Aidez-moi à les exposer avant qu’ils ne disparaissent.',
    status: 'Récits de progrès, sans promesse médicale.',
    color: 0x80e6d3,
    x: -2.4,
  },
  {
    id: 'space',
    number: '03',
    title: 'Exploration spatiale',
    short: 'AU-DELÀ DE LA TERRE',
    period: 'SALLE 03 · 1957—2046',
    description: 'Satellites, sondes et missions habitées ouvrent une fenêtre sur notre univers. Des jalons documentés côtoient ici des visions futures signalées comme telles.',
    greeting: 'Bienvenue dans la salle de l’exploration spatiale. Préparez-vous à voyager au-delà de notre planète.',
    status: 'Les étapes après 2026 sont prospectives.',
    color: 0x9e91ff,
    x: 2.4,
  },
  {
    id: 'earth',
    number: '04',
    title: 'Environnement & énergie',
    short: 'UN MONDE À PRÉSERVER',
    period: 'SALLE 04 · 2006—2046',
    description: 'Énergies renouvelables, observation du climat et solutions circulaires : une collection consacrée aux idées et aux choix qui façonnent notre avenir commun.',
    greeting: 'Bienvenue dans la salle de notre planète. Découvrons les idées qui peuvent aider à préserver le vivant.',
    status: 'Les scénarios de demain sont imaginaires.',
    color: 0x8ee7aa,
    x: 7.2,
  },
];

const selectable = [];
const exhibitGroups = new Map();
const doorWidth = 3.6;
const doorHeight = 6.35;
const doorWallZ = -8.5;

const doorCenters = exhibitData.map(exhibit => exhibit.x);
let wallSegmentStart = -12;
for (const center of doorCenters) {
  const openingLeft = center - doorWidth / 2;
  const segmentWidth = openingLeft - wallSegmentStart;
  if (segmentWidth > 0) {
    box(room, [segmentWidth, 9.4, 0.35], [wallSegmentStart + segmentWidth / 2, 4.45, doorWallZ], materials.wall);
  }
  box(room, [doorWidth, 9.15 - doorHeight, 0.35], [center, (9.15 + doorHeight) / 2, doorWallZ], materials.wall);
  wallSegmentStart = center + doorWidth / 2;
}
const finalSegmentWidth = 12 - wallSegmentStart;
box(room, [finalSegmentWidth, 9.4, 0.35], [wallSegmentStart + finalSegmentWidth / 2, 4.45, doorWallZ], materials.wall);

for (const boundaryX of [-4.8, 0, 4.8]) {
  box(room, [0.18, 8.2, 7.5], [boundaryX, 4.1, -12.15], materials.wall);
  box(room, [0.24, 0.05, 7.5], [boundaryX, 8.15, -12.15], materials.cyan);
}

const guideGroups = new Map();
const roomArtGroups = new Map();
const cashierGroups = new Map();

function makeGuide(exhibit) {
  const guide = new THREE.Group();
  guide.position.set(exhibit.x, -0.45, -11.3);
  guide.visible = false;
  scene.add(guide);

  const skin = new THREE.MeshStandardMaterial({ color: exhibit.guideSkin ?? 0xc98e6c, roughness: 0.86 });
  const jacket = new THREE.MeshStandardMaterial({ color: exhibit.guideJacket ?? 0x153453, roughness: 0.78 });
  const shirtColor = exhibit.guideShirt ?? 0x55d6ff;
  const shirt = new THREE.MeshStandardMaterial({
    color: shirtColor,
    emissive: exhibit.guideShirt ? new THREE.Color(shirtColor).multiplyScalar(0.04) : 0x123c60,
    emissiveIntensity: exhibit.guideShirt ? 0.12 : 0.35,
    roughness: 0.78,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10192b, roughness: 0.8 });
  const hairMaterial = new THREE.MeshStandardMaterial({ color: exhibit.guideHair ?? 0x2a211d, roughness: 0.88 });
  const eye = new THREE.MeshBasicMaterial({ color: 0x07111f });

  const person = new THREE.Group();
  person.scale.setScalar(1.12);
  person.visible = false;
  guide.add(person);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.55, 1.35, 20), jacket);
  torso.position.y = 1.42;
  person.add(torso);
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.035), shirt);
  shirtFront.position.set(0, 1.45, 0.48);
  person.add(shirtFront);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.28, 16), skin);
  neck.position.y = 2.2;
  person.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 28, 24), skin);
  head.position.set(0, 2.58, 0.02);
  person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMaterial);
  hair.position.set(0, 2.76, 0.005);
  person.add(hair);
  for (const earX of [-0.39, 0.39]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), skin);
    ear.position.set(earX, 2.56, 0.015);
    person.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 12), skin);
  nose.position.set(0, 2.54, 0.38);
  nose.rotation.x = Math.PI / 2;
  person.add(nose);

  for (const eyeX of [-0.14, 0.14]) {
    const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), eye);
    eyeMesh.position.set(eyeX, 2.62, 0.36);
    person.add(eyeMesh);
    const eyebrow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.035), hairMaterial);
    eyebrow.position.set(eyeX, 2.71, 0.355);
    person.add(eyebrow);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dark);
  mouth.position.set(0, 2.43, 0.38);
  mouth.scale.set(0.09, 0.035, 0.025);
  person.add(mouth);

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.9, 14), dark);
  leftLeg.position.set(-0.2, 0.45, 0);
  person.add(leftLeg);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.2;
  person.add(rightLeg);

  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.42), dark);
  leftFoot.position.set(-0.2, 0.04, 0.12);
  person.add(leftFoot);
  const rightFoot = leftFoot.clone();
  rightFoot.position.x = 0.2;
  person.add(rightFoot);

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.48, 1.92, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.82, 16), jacket);
    sleeve.position.y = -0.36;
    sleeve.rotation.z = side * -0.13;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skin);
    hand.position.set(0, -0.82, 0.02);
    arm.add(hand);
    person.add(arm);
    arms.push(arm);
  }

  const platform = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.025, 10, 64),
    new THREE.MeshBasicMaterial({ color: exhibit.color, transparent: true, opacity: 0.75 }),
  );
  platform.rotation.x = Math.PI / 2;
  platform.position.set(0, 0.06, 0);
  guide.add(platform);

  const ambient = new THREE.PointLight(exhibit.color, 5, 7);
  ambient.position.set(0, 2.2, 1.4);
  guide.add(ambient);
  guide.userData.mouth = mouth;
  guide.userData.person = person;
  guide.userData.arms = arms;
  guide.userData.platform = platform;
  guide.userData.ambient = ambient;
  guideGroups.set(exhibit.id, guide);
  return guide;
}

function makeCashierScreen(exhibit) {
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 768;
  screenCanvas.height = 512;
  const context = screenCanvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 768, 512);
  gradient.addColorStop(0, '#102c49');
  gradient.addColorStop(1, '#071329');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 768, 512);
  context.strokeStyle = `#${exhibit.color.toString(16).padStart(6, '0')}`;
  context.lineWidth = 5;
  context.strokeRect(16, 16, 736, 480);
  context.fillStyle = '#9eb5cc';
  context.font = '600 30px Arial';
  context.fillText('NEW ERA 2046  /  BILLETTERIE', 48, 82);
  context.fillStyle = '#ffffff';
  context.font = '500 38px Arial';
  context.fillText('ENTRÉE VISITEUR', 48, 170);
  context.fillStyle = `#${exhibit.color.toString(16).padStart(6, '0')}`;
  context.font = '700 112px Arial';
  context.fillText('100 €', 48, 310);
  context.fillStyle = '#c4d2e0';
  context.font = '500 28px Arial';
  context.fillText('TOUCHER POUR RÉGLER · DÉMO', 48, 408);
  const texture = new THREE.CanvasTexture(screenCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture });
}

function makeCardTerminalScreen() {
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 384;
  screenCanvas.height = 256;
  const context = screenCanvas.getContext('2d');
  context.fillStyle = '#071827';
  context.fillRect(0, 0, screenCanvas.width, screenCanvas.height);
  context.fillStyle = '#77e6ff';
  context.font = '700 64px Arial';
  context.fillText('100 €', 38, 104);
  context.fillStyle = '#e0edf5';
  context.font = '500 22px Arial';
  context.fillText('SANS CONTACT', 38, 160);
  context.fillStyle = '#93a9ba';
  context.font = '500 16px Arial';
  context.fillText('PAIEMENT DÉMO', 38, 204);
  const texture = new THREE.CanvasTexture(screenCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture });
}

function makeCounterSign() {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 640;
  signCanvas.height = 180;
  const context = signCanvas.getContext('2d');
  context.fillStyle = '#09172a';
  context.fillRect(0, 0, signCanvas.width, signCanvas.height);
  context.strokeStyle = '#55d6ff';
  context.lineWidth = 4;
  context.strokeRect(8, 8, signCanvas.width - 16, signCanvas.height - 16);
  context.fillStyle = '#71e4ff';
  context.font = '600 30px Arial';
  context.fillText('NEW ERA 2046', 30, 66);
  context.fillStyle = '#dce8f4';
  context.font = '500 26px Arial';
  context.fillText('ACCUEIL  ·  BILLETTERIE', 30, 124);
  const texture = new THREE.CanvasTexture(signCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture });
}

function makeReceiptTexture() {
  const receiptCanvas = document.createElement('canvas');
  receiptCanvas.width = 360;
  receiptCanvas.height = 600;
  const context = receiptCanvas.getContext('2d');
  context.fillStyle = '#f2f4ef';
  context.fillRect(0, 0, 360, 600);
  context.fillStyle = '#12233b';
  context.font = '700 26px Arial';
  context.fillText('NEW ERA 2046', 30, 58);
  context.font = '500 17px Arial';
  context.fillText('BILLET VISITEUR', 30, 98);
  context.strokeStyle = '#55d6ff';
  context.setLineDash([8, 7]);
  context.beginPath();
  context.moveTo(28, 126);
  context.lineTo(332, 126);
  context.stroke();
  context.setLineDash([]);
  context.font = '500 18px Arial';
  context.fillText('Entrée générale', 30, 174);
  context.font = '700 34px Arial';
  context.fillText('100 €', 30, 232);
  context.font = '500 15px Arial';
  context.fillStyle = '#506176';
  context.fillText('PAIEMENT DE DÉMONSTRATION', 30, 278);
  context.fillText('Bon voyage dans le futur.', 30, 324);
  context.strokeStyle = '#a8b5c3';
  context.beginPath();
  for (let x = 30; x < 330; x += 12) {
    context.moveTo(x, 390);
    context.lineTo(x, 470);
  }
  context.stroke();
  context.font = '500 13px Arial';
  context.fillText('BILLET NUMÉRIQUE · NEW ERA 2046', 30, 520);
  const texture = new THREE.CanvasTexture(receiptCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function addCashier(exhibit) {
  const counter = new THREE.Group();
  counter.position.set(exhibit.x, 0, -9.75);
  counter.visible = false;
  scene.add(counter);

  const shell = new THREE.MeshStandardMaterial({ color: 0x101d34, roughness: 0.3, metalness: 0.68 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x080f1c, roughness: 0.24, metalness: 0.76 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xcaa76a, roughness: 0.28, metalness: 0.82 });
  const accent = new THREE.MeshStandardMaterial({ color: exhibit.color, emissive: exhibit.color, emissiveIntensity: 0.72, metalness: 0.38, roughness: 0.24 });
  box(counter, [2.72, 0.12, 1.18], [0, 0.12, 0], darkMetal);
  box(counter, [2.5, 0.88, 0.86], [0, 0.59, -0.04], shell, true);
  box(counter, [2.92, 0.13, 1.26], [0, 1.08, 0], materials.trim, true);
  box(counter, [2.56, 0.025, 0.035], [0, 0.98, 0.414], accent);
  box(counter, [2.04, 0.55, 0.045], [0, 0.58, 0.406], darkMetal);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.48), makeCounterSign());
  sign.position.set(0, 0.64, 0.432);
  counter.add(sign);
  box(counter, [0.035, 0.69, 0.045], [-1.17, 0.57, 0.43], brass);
  box(counter, [0.035, 0.69, 0.045], [1.17, 0.57, 0.43], brass);
  box(counter, [0.68, 0.09, 0.56], [0, 1.19, -0.25], darkMetal);
  box(counter, [0.14, 0.3, 0.14], [0, 1.36, -0.24], shell);

  const display = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.7), makeCashierScreen(exhibit));
  display.position.set(0, 1.59, -0.15);
  display.userData.roomId = exhibit.id;
  display.userData.action = 'checkout';
  counter.add(display);
  selectable.push(display);

  const terminalBody = box(counter, [0.46, 0.13, 0.54], [0.82, 1.2, 0.22], darkMetal, true);
  terminalBody.rotation.x = -0.42;
  const terminalScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.3), makeCardTerminalScreen());
  terminalScreen.position.set(0.82, 1.29, 0.21);
  terminalScreen.rotation.x = -0.62;
  terminalScreen.userData.roomId = exhibit.id;
  terminalScreen.userData.action = 'checkout';
  counter.add(terminalScreen);
  selectable.push(terminalScreen);
  const tapRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 40), accent);
  tapRing.rotation.x = Math.PI / 2;
  tapRing.position.set(0.82, 1.14, 0.49);
  counter.add(tapRing);

  box(counter, [0.46, 0.13, 0.44], [-0.82, 1.18, 0.18], shell, true);
  box(counter, [0.33, 0.018, 0.025], [-0.82, 1.19, 0.407], brass);
  const paymentLight = new THREE.PointLight(exhibit.color, 1.4, 2.2);
  paymentLight.position.set(0.82, 1.55, 0.6);
  counter.add(paymentLight);

  const ticket = new THREE.Group();
  ticket.position.set(-0.82, 1.08, 0.43);
  ticket.visible = false;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.79), makeReceiptTexture());
  paper.position.y = 0.4;
  ticket.add(paper);
  counter.add(ticket);

  cashierGroups.set(exhibit.id, { root: counter, ticket, paymentLight });
}

function addRoomArt(exhibit) {
  const center = new THREE.Group();
  center.position.set(exhibit.x, 0, -14.8);
  center.name = `room-art-${exhibit.id}`;
  room.add(center);
  roomArtGroups.set(exhibit.id, center);
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.64, 2),
    new THREE.MeshStandardMaterial({ color: exhibit.color, emissive: exhibit.color, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.32 }),
  );
  orb.position.y = 4.5;
  center.add(orb);
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.025, 8, 72),
    new THREE.MeshBasicMaterial({ color: exhibit.color, transparent: true, opacity: 0.72 }),
  );
  orbit.position.y = 4.5;
  orbit.rotation.set(0.8, 0.25, 0.2);
  center.add(orbit);
  const glow = new THREE.PointLight(exhibit.color, 4, 6);
  glow.position.set(0, 4.4, 1);
  center.add(glow);
}

/* ---------------------------------------------------------------------------
   Le coin café de l'accueil — défi Litha Espresso.

   Une vraie machine à café dans le hall, posée avant les portes : le visiteur
   la croise en arrivant, et peut s'offrir une pause avant d'entrer dans une
   salle. Toucher la machine lance le composant npm `@newera2046/litha-coffee-
   loader` en mode déterminé — le même composant qui couvre déjà le chargement
   de la galerie, ici sur une vraie attente de préparation.

   Le vert #165C2E est celui de litha-espresso.fr. Sous l'exposition basse du
   musée (0.78) il vire au noir, d'où LITHA_GLOW : la même teinte éclaircie,
   réservée aux émissifs et à la lumière du comptoir.
--------------------------------------------------------------------------- */

const LITHA_GREEN = 0x165c2e;
const LITHA_GLOW = 0x3cc27a;

function makeCoffeeSign() {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 640;
  signCanvas.height = 200;
  const context = signCanvas.getContext('2d');
  context.fillStyle = '#07160d';
  context.fillRect(0, 0, signCanvas.width, signCanvas.height);
  context.strokeStyle = '#3cc27a';
  context.lineWidth = 4;
  context.strokeRect(8, 8, signCanvas.width - 16, signCanvas.height - 16);
  context.fillStyle = '#6fe0a4';
  context.font = '600 30px Arial';
  context.fillText('LITHA ESPRESSO', 30, 68);
  context.fillStyle = '#eaf6ee';
  context.font = '600 34px Arial';
  context.fillText('PAUSE CAFÉ', 30, 118);
  context.fillStyle = '#9ec9ae';
  context.font = '600 19px Arial';
  context.fillText('TOUCHER POUR UN CAFÉ  →', 30, 168);
  const texture = new THREE.CanvasTexture(signCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

const coffeeSteam = [];

function addCoffeeCorner() {
  /* Côté gauche du hall, sur le trajet de l'entrée (z = 12.5) vers les portes
     (z = -8.5) : le visiteur la croise avant de choisir une salle. Décalée du
     mur pour rester dans le champ au chargement, et pivotée vers l'entrée pour
     que l'enseigne se lise depuis la position de départ. */
  const corner = new THREE.Group();
  corner.position.set(-9.0, 0, -3.0);
  corner.rotation.y = Math.PI * 0.4;
  room.add(corner);

  const shell = new THREE.MeshStandardMaterial({ color: 0x101d34, roughness: 0.3, metalness: 0.68 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x080f1c, roughness: 0.24, metalness: 0.76 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9fb3c8, roughness: 0.22, metalness: 0.88 });
  const brand = new THREE.MeshStandardMaterial({ color: LITHA_GREEN, roughness: 0.3, metalness: 0.62, emissive: LITHA_GREEN, emissiveIntensity: 0.45 });
  const accent = new THREE.MeshStandardMaterial({ color: LITHA_GLOW, emissive: LITHA_GLOW, emissiveIntensity: 1.25, roughness: 0.24, metalness: 0.32 });
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.42, metalness: 0.05 });

  /* Comptoir */
  box(corner, [2.5, 0.14, 0.92], [0, 0.07, 0], darkMetal);
  box(corner, [2.36, 0.84, 0.84], [0, 0.56, 0], shell, true);
  box(corner, [2.6, 0.1, 1.0], [0, 1.03, 0], materials.trim, true);
  box(corner, [2.3, 0.025, 0.03], [0, 0.95, 0.43], accent);
  box(corner, [0.03, 0.66, 0.04], [-1.12, 0.56, 0.42], steel);
  box(corner, [0.03, 0.66, 0.04], [1.12, 0.56, 0.42], steel);

  /* Corps de la machine. Le bas est en retrait pour dégager la baie à tasse
     sous le groupe : sans ce creux la tasse se retrouve dans le socle. */
  box(corner, [1.15, 0.52, 0.56], [-0.15, 1.60, -0.1], brand, true);
  box(corner, [1.15, 0.26, 0.32], [-0.15, 1.21, -0.22], brand);
  box(corner, [1.22, 0.1, 0.62], [-0.15, 1.9, -0.1], darkMetal, true);
  box(corner, [1.0, 0.03, 0.42], [-0.15, 1.96, -0.1], steel);
  box(corner, [1.02, 0.04, 0.02], [-0.15, 1.4, 0.19], accent);

  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.22), makeCoffeeSign());
  badge.position.set(-0.15, 1.64, 0.185);
  badge.userData.action = 'coffee';
  corner.add(badge);
  selectable.push(badge);

  /* Groupe, porte-filtre, grille d'égouttage */
  box(corner, [0.22, 0.12, 0.16], [0.12, 1.3, 0.02], steel);
  const portafilter = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), darkMetal);
  portafilter.rotation.x = Math.PI / 2;
  portafilter.position.set(0.12, 1.25, 0.18);
  corner.add(portafilter);
  box(corner, [0.92, 0.035, 0.3], [-0.15, 1.1, 0.02], steel);

  /* Lance vapeur */
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.34, 10), steel);
  wand.position.set(0.5, 1.33, 0.1);
  wand.rotation.set(0.5, 0, 0.3);
  corner.add(wand);

  /* Trémie à grains */
  const hopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.1, 0.3, 16),
    new THREE.MeshStandardMaterial({ color: 0x1b1206, roughness: 0.35, metalness: 0.2, transparent: true, opacity: 0.86 }),
  );
  hopper.position.set(-0.52, 2.1, -0.1);
  corner.add(hopper);

  /* Tasses : une sous le groupe, deux sur le chauffe-tasses */
  const cupGeometry = new THREE.CylinderGeometry(0.055, 0.042, 0.1, 14);
  for (const [x, y, z] of [[0.12, 1.17, 0.02], [-0.42, 2.0, -0.02], [-0.18, 2.0, -0.18]]) {
    const cup = new THREE.Mesh(cupGeometry, porcelain);
    cup.position.set(x, y, z);
    cup.castShadow = true;
    corner.add(cup);
  }

  /* Enseigne murale */
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), makeCoffeeSign());
  sign.position.set(0, 2.62, -0.36);
  sign.userData.action = 'coffee';
  corner.add(sign);
  selectable.push(sign);
  box(corner, [1.72, 0.04, 0.05], [0, 2.33, -0.37], accent);

  /* Vapeur : trois bouffées qui montent du groupe en boucle décalée. */
  const steamMaterial = new THREE.MeshBasicMaterial({ color: 0xdff3e6, transparent: true, opacity: 0.16, depthWrite: false });
  for (let index = 0; index < 3; index += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), steamMaterial.clone());
    puff.position.set(0.12, 1.3, 0.02);
    puff.userData.offset = index / 3;
    corner.add(puff);
    coffeeSteam.push(puff);
  }

  const glow = new THREE.PointLight(LITHA_GLOW, 2.4, 5.5);
  glow.position.set(0, 2.1, 0.55);
  corner.add(glow);
}

/* Toucher la machine prépare vraiment un café : le composant npm tourne en
   mode déterminé sur une extraction de ~4 s. Le bouton « Pause café » de
   l'en-tête appelle la même fonction, parce que la scène 3D n'est pas
   atteignable au clavier (voir museum-accessibility). */
let brewing = false;

/* Une seule instance, réutilisée : `start()` remet l'état à zéro et réaffiche
   le même noeud. En créer une par café laisserait un panneau orphelin dans le
   DOM à chaque passage — `stop()` masque, il ne supprime pas. */
const lobbyCoffee = new LithaCoffeeLoader({
  drink: 'espresso',
  title: 'LITHA ESPRESSO · ACCUEIL',
  messages: [
    'Mouture des grains…',
    'Chauffe à 93 °C.',
    'Extraction en cours.',
    'La crema se forme.',
  ],
  readyMessage: 'Votre espresso est prêt. Bonne visite !',
  dismissLabel: 'Déguster',
});

function brewCoffee() {
  if (brewing) return;
  brewing = true;
  lobbyCoffee.start();

  const started = performance.now();
  const duration = 4200;
  const pour = () => {
    /* setProgress() lit une valeur > 1 comme un pourcentage : passer
       `ratio * 100` ferait relire 0.5 % comme 50 % sur les premières frames,
       et la tasse se remplirait d'un coup avant de retomber. La fraction est
       sans ambiguïté sur tout l'intervalle. */
    const ratio = Math.min(1, (performance.now() - started) / duration);
    lobbyCoffee.setProgress(ratio);
    if (ratio < 1) {
      requestAnimationFrame(pour);
      return;
    }
    lobbyCoffee.finish();
    brewing = false;
  };
  requestAnimationFrame(pour);
}

/* ---------------------------------------------------------------------------
   Immersive room tours — one engine, one config per room.
   A door becomes a walkable guided gallery by adding an entry to `tourRooms`
   via createTourRoom(): its content (`exhibits`), its palette, and its
   signature sculpture. Everything below (build, enter, present, speak, exit)
   is shared by every room. See .claude/skills/museum-3d-gallery.

   Exhibit `status` is 'history' (a real, verifiable event) or 'future' (an
   imagined scenario). It drives a visible badge on the 3D sign and in the
   side card. Never label an invented milestone as an archive.
--------------------------------------------------------------------------- */

const tourRooms = new Map();
let activeTour = null;
let galleryEntryTimeout = null;

const aiExhibitData = [
  {
    id: 'turing',
    date: '1950 · LES PREMIÈRES QUESTIONS',
    title: 'Une machine peut-elle penser ?',
    description: 'En 1950, Alan Turing propose un jeu d’imitation pour interroger la capacité d’une machine à converser comme un humain. Son article ouvre un débat scientifique et philosophique qui continue aujourd’hui.',
    status: 'history',
    accent: 0x68d8f3,
    z: 2,
    side: -1,
  },
  {
    id: 'dartmouth',
    date: '1956 · NAISSANCE D’UN DOMAINE',
    title: 'Le nom « intelligence artificielle »',
    description: 'Lors de l’atelier de Dartmouth, John McCarthy popularise l’expression « intelligence artificielle ». Les chercheurs imaginent alors comment faire raisonner, apprendre et résoudre des problèmes à des programmes.',
    status: 'history',
    accent: 0x9a8cff,
    z: -5,
    side: 1,
  },
  {
    id: 'deep-blue',
    date: '1997 · UN MATCH HISTORIQUE',
    title: 'Deep Blue contre Kasparov',
    description: 'L’ordinateur Deep Blue d’IBM remporte un match contre le champion du monde Garry Kasparov. Cette victoire spectaculaire repose sur une recherche massive de coups et des connaissances spécialisées, pas sur une pensée humaine.',
    status: 'history',
    accent: 0xf2bd72,
    z: -12,
    side: -1,
  },
  {
    id: 'deep-learning',
    date: '2012 · APPRENDRE À RECONNAÎTRE',
    title: 'Les réseaux profonds progressent',
    description: 'AlexNet, un réseau de neurones entraîné sur ImageNet avec des processeurs graphiques, marque un tournant dans la reconnaissance d’images. La puissance de calcul et les grands ensembles de données changent l’échelle de l’apprentissage profond.',
    status: 'history',
    accent: 0x83e2b0,
    z: -19,
    side: 1,
  },
  {
    id: 'transformers',
    date: '2017 · L’ATTENTION EN CONTEXTE',
    title: 'Les Transformers',
    description: 'Des chercheurs de Google présentent une architecture fondée sur le mécanisme d’attention. Les Transformers deviennent ensuite une base majeure pour de nombreux modèles de langage et systèmes génératifs.',
    status: 'history',
    accent: 0x69b9ff,
    z: -26,
    side: -1,
  },
  {
    id: 'generative-ai',
    date: '2022—AUJOURD’HUI · CRÉER AVEC L’IA',
    title: 'L’IA générative entre dans le quotidien',
    description: 'Les assistants conversationnels et générateurs d’images deviennent accessibles au grand public. Ils produisent textes, images ou sons à partir d’instructions, tout en soulevant des questions de fiabilité, de droits et de transparence.',
    status: 'history',
    accent: 0xe58ff5,
    z: -33,
    side: 1,
  },
  {
    id: 'responsible-ai',
    date: 'AUJOURD’HUI · CHOISIR AVEC DISCERNEMENT',
    title: 'Une technologie, des responsabilités',
    description: 'Biais, confidentialité, impact environnemental et vérification des sources comptent autant que les capacités d’un modèle. Comprendre ses limites aide les personnes et les organisations à décider quand lui faire confiance.',
    status: 'history',
    accent: 0x83e2cf,
    z: -40,
    side: -1,
  },
];

const healthExhibitData = [
  {
    id: 'genome',
    date: '2003 · LIRE LE VIVANT',
    title: 'Le génome humain séquencé',
    description: 'Le Projet génome humain annonce en 2003 une séquence de référence de notre ADN, après treize ans de travail international. Lire le génome ne dit pas tout d’une personne, mais donne enfin une carte commune au reste de la recherche.',
    status: 'history',
    accent: 0x8fe3d2,
    z: 2,
    side: -1,
  },
  {
    id: 'hpv',
    date: '2006 · PRÉVENIR, PAS SEULEMENT SOIGNER',
    title: 'Un vaccin contre des cancers',
    description: 'En 2006, les premiers vaccins contre les papillomavirus humains sont autorisés. Pour la première fois, une vaccination large vise à prévenir des cancers, et non à combattre une infection après son apparition.',
    status: 'history',
    accent: 0x7fd3ef,
    z: -5,
    side: 1,
  },
  {
    id: 'crispr',
    date: '2012 · CORRIGER UNE LETTRE',
    title: 'CRISPR-Cas9, des ciseaux programmables',
    description: 'Emmanuelle Charpentier, Jennifer Doudna et leurs équipes montrent en 2012 que le système CRISPR-Cas9 peut être programmé pour couper l’ADN à un endroit choisi. L’outil, récompensé par le Nobel de chimie en 2020, rend l’édition du génome accessible à des milliers de laboratoires.',
    status: 'history',
    accent: 0xa8cdff,
    z: -12,
    side: -1,
  },
  {
    id: 'covid-vaccines',
    date: '2020 · UNE RÉPONSE MONDIALE',
    title: 'Les premiers vaccins contre la COVID-19',
    description: 'Fin 2020, des vaccins contre la COVID-19 reçoivent leurs premières autorisations après une mobilisation scientifique et industrielle sans précédent. La technologie à ARN messager, étudiée depuis des décennies, trouve là son premier déploiement à grande échelle.',
    status: 'history',
    accent: 0xf0c07a,
    z: -19,
    side: 1,
  },
  {
    id: 'alphafold',
    date: '2021 · PRÉDIRE UNE FORME',
    title: 'La forme des protéines, prédite',
    description: 'AlphaFold prédit la structure en trois dimensions de protéines à partir de leur séquence, et les résultats sont publiés en accès ouvert. Cette salle rejoint ici la salle 01 : c’est une avancée de l’intelligence artificielle devenue un outil de biologie.',
    status: 'history',
    accent: 0x9be7a8,
    z: -26,
    side: -1,
  },
  {
    id: 'crispr-therapy',
    date: '2023 · DE L’OUTIL AU TRAITEMENT',
    title: 'Une première thérapie fondée sur CRISPR',
    description: 'En 2023, une thérapie utilisant l’édition du génome est autorisée pour la drépanocytose et la bêta-thalassémie, d’abord au Royaume-Uni puis aux États-Unis. Onze ans séparent la découverte de l’outil de son premier usage autorisé auprès de patients.',
    status: 'history',
    accent: 0xe7a6d8,
    z: -33,
    side: 1,
  },
  {
    id: 'prevention-2046',
    date: '2030—2046 · UNE SALLE QUI S’ÉCRIT ENCORE',
    title: 'Et si l’on prévenait plus tôt ?',
    description: 'Ce repère est imaginaire. Dans le futur que nous avons aperçu, la prévention arrivait plus tôt et touchait plus de monde, parce que l’accès aux soins avait progressé en même temps que les outils. Rien ici n’est une promesse médicale : c’est une direction que des choix collectifs pourraient rendre possible.',
    status: 'future',
    accent: 0xb0a7ff,
    z: -40,
    side: -1,
  },
];

function createTourRoom(config) {
  const roomEntry = exhibitData.find(item => item.id === config.roomId);
  const gallery = new THREE.Group();
  gallery.visible = false;
  gallery.position.x = roomEntry.x;
  scene.add(gallery);
  const ctx = {
    ...config,
    roomEntry,
    gallery,
    artifactTargets: [],
    animatedArtifacts: [],
    guide: null,
    hologramClouds: [],
    walking: false,
    walkPhase: 0,
    walkBlend: 0,
    walkTween: null,
    cameraFollow: false,
    guideStopId: null,
    visited: new Set(),
    guideModelState: 'idle',
    activeExhibit: null,
    index: -1,
    transitioning: false,
    speechRunId: 0,
  };
  tourRooms.set(config.roomId, ctx);
  return ctx;
}

function statusBadge(status) {
  return status === 'future' ? 'PROSPECTIVE' : 'ARCHIVE';
}

function makeTourExhibitScreen(exhibit, ctx) {
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 640;
  const context = screenCanvas.getContext('2d');
  const color = `#${exhibit.accent.toString(16).padStart(6, '0')}`;
  const gradient = context.createLinearGradient(0, 0, 1024, 640);
  for (const [stop, value] of ctx.screenGradient) gradient.addColorStop(stop, value);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 640);
  context.strokeStyle = `${color}66`;
  context.lineWidth = 2;
  if (exhibit.status === 'future') context.setLineDash([14, 10]);
  context.strokeRect(18, 18, 988, 604);
  context.setLineDash([]);
  context.fillStyle = color;
  context.fillRect(40, 45, 54, 4);
  context.font = '600 27px Arial';
  context.fillText(`NEW ERA 2046  /  ${ctx.screenHeader}`, 40, 91);

  const badge = statusBadge(exhibit.status);
  context.font = '600 20px Arial';
  const badgeWidth = context.measureText(badge).width + 34;
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.strokeRect(984 - badgeWidth, 56, badgeWidth, 40);
  context.fillStyle = color;
  context.fillText(badge, 1001 - badgeWidth, 83);

  context.fillStyle = color;
  context.font = '600 22px Arial';
  context.fillText(exhibit.date, 40, 164);
  context.fillStyle = '#f2f6fc';
  context.font = '600 56px Arial';
  const words = exhibit.title.split(' ');
  let line = '';
  let lineY = 250;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > 900 && line) {
      context.fillText(line, 40, lineY);
      line = word;
      lineY += 70;
    } else {
      line = candidate;
    }
  }
  if (line) context.fillText(line, 40, lineY);
  context.fillStyle = '#aebed0';
  context.font = '500 29px Arial';
  const summary = exhibit.description.length > 95
    ? `${exhibit.description.slice(0, 92).trimEnd()}…`
    : exhibit.description;
  const summaryWords = summary.split(' ');
  line = '';
  lineY += 77;
  for (const word of summaryWords) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > 900 && line) {
      context.fillText(line, 40, lineY);
      line = word;
      lineY += 43;
    } else {
      line = candidate;
    }
  }
  if (line) context.fillText(line, 40, lineY);
  context.fillStyle = color;
  context.font = '600 20px Arial';
  context.fillText('APPROCHEZ-VOUS · TOUCHEZ POUR EXPLORER', 40, 578);
  const texture = new THREE.CanvasTexture(screenCanvas);
  texture.encoding = THREE.sRGBEncoding;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function addAiNetworkSculpture(ctx) {
  const sculpture = new THREE.Group();
  sculpture.position.set(0, 3.8, -23);
  ctx.gallery.add(sculpture);
  const nodeMaterial = new THREE.MeshStandardMaterial({
    color: 0xa9f4ff,
    emissive: 0x36bcf4,
    emissiveIntensity: 1.6,
    metalness: 0.42,
    roughness: 0.18,
  });
  const nodes = [];
  const nodeCount = 24;
  for (let index = 0; index < nodeCount; index += 1) {
    const layer = index < 8 ? 0 : index < 16 ? 1 : 2;
    const indexInLayer = index % 8;
    const angle = indexInLayer / 8 * Math.PI * 2 + layer * 0.24;
    const radius = layer === 1 ? 2.25 : 1.35;
    const point = new THREE.Vector3(
      Math.cos(angle) * radius,
      (layer - 1) * 1.45 + Math.sin(angle * 2) * 0.25,
      Math.sin(angle) * radius * 0.58,
    );
    nodes.push(point);
    const node = new THREE.Mesh(new THREE.IcosahedronGeometry(layer === 1 ? 0.17 : 0.12, 1), nodeMaterial);
    node.position.copy(point);
    sculpture.add(node);
  }

  const connections = [];
  for (let index = 0; index < 8; index += 1) {
    const next = (index + 1) % 8;
    connections.push(nodes[index], nodes[8 + index], nodes[index], nodes[8 + next]);
    connections.push(nodes[8 + index], nodes[16 + index], nodes[8 + index], nodes[16 + next]);
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(connections);
  const strands = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: 0x5ddcff, transparent: true, opacity: 0.54 }),
  );
  sculpture.add(strands);
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.018, 8, 100),
    new THREE.MeshBasicMaterial({ color: 0x73cfff, transparent: true, opacity: 0.48 }),
  );
  orbit.rotation.set(0.72, 0.15, 0.12);
  sculpture.add(orbit);
  const glow = new THREE.PointLight(0x55d6ff, 5, 11);
  glow.position.set(0, 0.2, 0);
  sculpture.add(glow);
  sculpture.userData.baseY = sculpture.position.y;
  ctx.animatedArtifacts.push(sculpture);
}

/* Salle 02's signature piece: a double helix. Same role as the AI room's
   network sculpture — the thing you see from the entrance arch. */
function addDnaSculpture(ctx) {
  const sculpture = new THREE.Group();
  sculpture.position.set(0, 4.1, -23);
  ctx.gallery.add(sculpture);

  const strandMaterial = new THREE.MeshStandardMaterial({
    color: 0xb6f4e6,
    emissive: 0x2fb79c,
    emissiveIntensity: 1.5,
    metalness: 0.38,
    roughness: 0.2,
  });
  const pairMaterial = new THREE.MeshStandardMaterial({
    color: 0x9fd6ff,
    emissive: 0x3d8ad6,
    emissiveIntensity: 1.1,
    metalness: 0.3,
    roughness: 0.26,
  });

  const steps = 26;
  const radius = 1.15;
  const height = 5.4;
  const turns = 2.1;
  const rungs = [];
  for (let step = 0; step < steps; step += 1) {
    const ratio = step / (steps - 1);
    const angle = ratio * Math.PI * 2 * turns;
    const y = (ratio - 0.5) * height;
    const a = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.6);
    const b = new THREE.Vector3(Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius * 0.6);
    for (const point of [a, b]) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), strandMaterial);
      bead.position.copy(point);
      sculpture.add(bead);
    }
    rungs.push(a, b);
    if (step % 2 === 0) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, a.distanceTo(b), 8), pairMaterial);
      rung.position.copy(a.clone().add(b).multiplyScalar(0.5));
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -angle;
      sculpture.add(rung);
    }
  }

  const backbone = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(rungs),
    new THREE.LineBasicMaterial({ color: 0x74e8d2, transparent: true, opacity: 0.42 }),
  );
  sculpture.add(backbone);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.016, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x8ef0dc, transparent: true, opacity: 0.44 }),
  );
  halo.rotation.x = Math.PI / 2;
  sculpture.add(halo);

  const glow = new THREE.PointLight(0x80e6d3, 5, 12);
  glow.position.set(0, 0, 0);
  sculpture.add(glow);
  sculpture.userData.baseY = sculpture.position.y;
  ctx.animatedArtifacts.push(sculpture);
}

/* ---------------------------------------------------------------------------
   Floor route — the Google-Maps style arrows that lead from the stop you are
   on to the next one. Purely an extra affordance: the keyboard path is the
   #tour-next button, which these arrows mirror.
--------------------------------------------------------------------------- */

const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

function makeChevronGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.58);
  shape.lineTo(0.52, -0.08);
  shape.lineTo(0.26, -0.08);
  shape.lineTo(0.26, -0.58);
  shape.lineTo(-0.26, -0.58);
  shape.lineTo(-0.26, -0.08);
  shape.lineTo(-0.52, -0.08);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

const chevronGeometry = makeChevronGeometry();
const NAV_STEPS = 9;

function addTourNavPath(ctx) {
  const path = new THREE.Group();
  path.visible = false;
  ctx.gallery.add(path);
  ctx.navChevrons = [];

  for (let step = 0; step < NAV_STEPS; step += 1) {
    const holder = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({
      color: ctx.trimColor,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const chevron = new THREE.Mesh(chevronGeometry, material);
    chevron.rotation.x = -Math.PI / 2;
    chevron.position.y = 0.02;
    chevron.scale.setScalar(1.15);
    holder.add(chevron);
    path.add(holder);
    ctx.navChevrons.push({ holder, chevron, material });
    // Clicking an arrow is the same action as "suivante": it carries the id of
    // the stop it points at, so the existing artifact click handler covers it.
    chevron.userData.exhibitId = null;
    ctx.artifactTargets.push(chevron);
  }

  ctx.navPath = path;
}

function updateTourNavPath(ctx) {
  const path = ctx.navPath;
  if (!path) return;
  const from = ctx.exhibits[ctx.index];
  const to = ctx.exhibits[ctx.index + 1];
  if (!from || !to) {
    path.visible = false;
    ctx.navChevrons.forEach(({ chevron }) => { chevron.userData.exhibitId = null; });
    return;
  }

  // A gentle quadratic curve from this plinth to the next one, crossing the
  // nave in the middle so the route reads as a walk, not a jump.
  // The camera faces the wall at each stop, so the route has to leave along
  // the visitor's sightline before bending toward the next plinth — otherwise
  // every arrow lands behind them.
  const viewpoint = new THREE.Vector3(from.side * 7.2, 0, from.z + 7);
  const sightline = new THREE.Vector3(from.side * 12.2, 0, from.z).sub(viewpoint).normalize();
  const start = viewpoint.clone().addScaledVector(sightline, 9);
  const control = new THREE.Vector3(from.side * 11.5, 0, from.z - 4);
  const end = new THREE.Vector3(to.side * 8.2, 0, to.z + 1);
  const point = new THREE.Vector3();
  const ahead = new THREE.Vector3();

  const at = (t, target) => {
    const inv = 1 - t;
    return target.set(
      inv * inv * start.x + 2 * inv * t * control.x + t * t * end.x,
      0,
      inv * inv * start.z + 2 * inv * t * control.z + t * t * end.z,
    );
  };

  ctx.navChevrons.forEach(({ holder, chevron }, step) => {
    const t = step / (NAV_STEPS - 1);
    at(t, point);
    at(Math.min(t + 0.04, 1), ahead);
    holder.position.set(point.x, 0, point.z);
    holder.rotation.y = Math.atan2(-(ahead.x - point.x), -(ahead.z - point.z));
    chevron.userData.exhibitId = to.id;
  });

  path.visible = true;
}

function animateTourNavPath(ctx, elapsed) {
  if (!ctx.navPath?.visible) return;
  const still = prefersReducedMotion?.matches;
  ctx.navChevrons.forEach(({ material, chevron }, step) => {
    if (still) {
      material.opacity = 0.45;
      chevron.position.y = 0.02;
      return;
    }
    const wave = Math.sin(elapsed * 2.6 - step * 0.62);
    material.opacity = 0.38 + Math.max(wave, 0) * 0.55;
    chevron.position.y = 0.02 + Math.max(wave, 0) * 0.035;
  });
}

/* A faint marker left on the floor at every stop, so the places the guide
   stands read as part of the room even when it is somewhere else. */
function guideStand(ctx, exhibit) {
  const stand = new THREE.Group();
  stand.position.set(exhibit.side * 10.8, 0, exhibit.z + 1.2);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 40),
    new THREE.MeshBasicMaterial({ color: ctx.hologramColor, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.011;
  stand.add(ring);
  return stand;
}

function buildTourGallery(ctx) {
  const gallery = ctx.gallery;
  const palette = ctx.palette;
  const wallMaterial = new THREE.MeshStandardMaterial({ color: palette.wall, roughness: 0.62, metalness: 0.32 });
  const wallPanel = new THREE.MeshStandardMaterial({ color: palette.panel, roughness: 0.4, metalness: 0.58 });
  const frameMetal = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: 0.3, metalness: 0.82 });
  const glass = new THREE.MeshStandardMaterial({ color: palette.glass, roughness: 0.23, metalness: 0.64 });
  const trim = new THREE.MeshStandardMaterial({
    color: ctx.trimColor,
    emissive: new THREE.Color(ctx.trimColor).multiplyScalar(0.45),
    emissiveIntensity: 1.3,
    metalness: 0.25,
    roughness: 0.25,
  });

  box(gallery, [34, 0.5, 64], [0, -0.3, -16], materials.floor);
  box(gallery, [0.55, 10.5, 64], [-17, 4.9, -16], wallMaterial);
  box(gallery, [0.55, 10.5, 64], [17, 4.9, -16], wallMaterial);
  box(gallery, [34, 10.5, 0.55], [0, 4.9, -48], wallMaterial);
  box(gallery, [14, 8.5, 0.55], [-10, 4.25, 14.9], wallMaterial);
  box(gallery, [14, 8.5, 0.55], [10, 4.25, 14.9], wallMaterial);
  box(gallery, [6, 1.3, 0.55], [0, 8.9, 14.9], wallPanel);

  for (let z = 12; z >= -45; z -= 3) {
    box(gallery, [32, 0.012, 0.035], [0, -0.035, z], materials.trim);
  }
  for (const x of [-14, -10, -6, 0, 6, 10, 14]) {
    box(gallery, [0.025, 0.018, 60], [x, -0.03, -16], materials.trim);
  }

  for (const z of [8, 1, -6, -13, -20, -27, -34, -41]) {
    for (const x of [-15.1, 15.1]) {
      box(gallery, [0.46, 9.5, 0.58], [x, 4.7, z], wallPanel, true);
      box(gallery, [0.52, 0.055, 0.68], [x, 8.9, z], trim);
    }
  }

  for (const x of [-13, -9, -5, 0, 5, 9, 13]) {
    box(gallery, [0.16, 0.14, 59], [x, 10.08, -16], wallPanel);
  }
  for (const z of [10, 2, -6, -14, -22, -30, -38, -46]) {
    box(gallery, [33, 0.12, 0.16], [0, 10.08, z], wallPanel);
    box(gallery, [4.6, 0.035, 0.44], [0, 9.95, z], trim);
  }

  const entryArch = new THREE.Group();
  entryArch.position.set(0, 0, 14.48);
  gallery.add(entryArch);
  for (const x of [-3.15, 3.15]) {
    box(entryArch, [0.15, 7.2, 0.2], [x, 3.6, 0], frameMetal);
    box(entryArch, [0.38, 0.06, 0.28], [x, 7.13, 0], trim);
  }
  box(entryArch, [6.4, 0.16, 0.2], [0, 7.2, 0], frameMetal);

  for (const exhibit of ctx.exhibits) {
    const accent = new THREE.MeshStandardMaterial({
      color: exhibit.accent,
      emissive: exhibit.accent,
      emissiveIntensity: 0.62,
      roughness: 0.3,
      metalness: 0.48,
    });
    const signX = exhibit.side * 14.1;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.9),
      makeTourExhibitScreen(exhibit, ctx),
    );
    sign.position.set(signX, 2.88, exhibit.z);
    sign.rotation.y = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    sign.userData.exhibitId = exhibit.id;
    gallery.add(sign);
    ctx.artifactTargets.push(sign);

    const screenFrame = box(gallery, [4.86, 3.15, 0.12], [exhibit.side * 14.38, 2.88, exhibit.z], wallPanel);
    screenFrame.rotation.y = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const topRail = box(gallery, [5.02, 0.06, 0.08], [exhibit.side * 14.39, 4.55, exhibit.z], accent);
    topRail.rotation.y = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const plinthX = exhibit.side * 8.2;
    box(gallery, [1.55, 0.14, 1.4], [plinthX, 0.12, exhibit.z], glass);
    box(gallery, [1.18, 0.78, 1.06], [plinthX, 0.56, exhibit.z], wallPanel);
    box(gallery, [1.3, 0.035, 1.18], [plinthX, 0.97, exhibit.z], accent);
    const artifact = new THREE.Group();
    artifact.position.set(plinthX, 1.13, exhibit.z);
    artifact.add(new THREE.Mesh(ctx.artifactGeometry(exhibit), accent));
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.018, 8, 52),
      new THREE.MeshBasicMaterial({ color: exhibit.accent, transparent: true, opacity: 0.6 }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.18;
    artifact.add(halo);
    artifact.userData.baseY = artifact.position.y;
    gallery.add(artifact);
    ctx.animatedArtifacts.push(artifact);
    const exhibitLight = new THREE.PointLight(exhibit.accent, 2.2, 6);
    exhibitLight.position.set(plinthX, 2.3, exhibit.z);
    gallery.add(exhibitLight);

    gallery.add(guideStand(ctx, exhibit));
  }

  {
    const exhibit = ctx.exhibits[0];
    const guide = new THREE.Group();
    guide.position.set(exhibit.side * 10.8, 0, exhibit.z + 1.2);
    guide.rotation.y = -exhibit.side * Math.PI / 6;
    const projectorLine = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.04),
      new THREE.MeshBasicMaterial({ color: ctx.hologramColor, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    projectorLine.rotation.x = -Math.PI / 2;
    projectorLine.position.y = 0.016;
    guide.add(projectorLine);
    const projectorHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 1.12, 48),
      new THREE.MeshBasicMaterial({ color: ctx.hologramColor, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    projectorHalo.rotation.x = -Math.PI / 2;
    projectorHalo.position.y = 0.013;
    guide.add(projectorHalo);
    const projectorGlow = new THREE.PointLight(ctx.hologramColor, 2.4, 5.5);
    projectorGlow.position.set(0, 1.5, 0.7);
    guide.add(projectorGlow);
    gallery.add(guide);
    guide.visible = false;
    ctx.guide = guide;
  }

  const centralPlinth = box(gallery, [6.2, 0.34, 5.3], [0, 0.04, -23], wallPanel);
  centralPlinth.material = wallPanel;
  box(gallery, [5.8, 0.04, 4.9], [0, 0.23, -23], trim);
  ctx.buildSignature(ctx);
  addTourNavPath(ctx);
}

const aiTourRoom = createTourRoom({
  roomId: 'ai',
  exhibits: aiExhibitData,
  guideName: 'Alex',
  caption: 'SALLE 01 · GRANDE GALERIE D’INTELLIGENCE ARTIFICIELLE',
  headingKicker: 'BILLET VALIDÉ · SALLE 01',
  headingTitle: 'Galerie <em>intelligence artificielle</em>',
  screenHeader: 'ARCHIVES DE L’IA',
  screenGradient: [[0, '#142743'], [0.55, '#09172d'], [1, '#071020']],
  background: 0x071426,
  fogColor: 0x071426,
  fogDensity: 0.0058,
  palette: { wall: 0x0d182a, panel: 0x15243a, metal: 0x9b8055, glass: 0x0a1526 },
  trimColor: 0x55d6ff,
  lightTone: { sky: 0xbadfff, ground: 0x101329, ceiling: 0x55d6ff, entrance: 0x8b75db },
  hologramColor: 0x9fe8ff,
  buildSignature: addAiNetworkSculpture,
  entryDialogue: 'Guide : Votre billet est prêt. Vous entrez dans la grande galerie d’intelligence artificielle.',
  entrySpeech: 'Paiement de démonstration validé. Votre billet est prêt. Suivez-moi dans la grande galerie d’intelligence artificielle.',
  exitDialogue: 'Guide : Votre billet est validé. La grande galerie vous attend.',
  artifactGeometry: exhibit => (
    exhibit.id === 'turing'
      ? new THREE.TorusKnotGeometry(0.37, 0.11, 72, 10)
      : exhibit.id === 'deep-blue'
        ? new THREE.OctahedronGeometry(0.52, 1)
        : exhibit.id === 'deep-learning'
          ? new THREE.IcosahedronGeometry(0.5, 1)
          : exhibit.id === 'transformers'
            ? new THREE.TorusGeometry(0.42, 0.13, 12, 48)
            : new THREE.DodecahedronGeometry(0.48, 1)
  ),
});

const healthTourRoom = createTourRoom({
  roomId: 'health',
  exhibits: healthExhibitData,
  guideName: 'Alex',
  caption: 'SALLE 02 · GRANDE GALERIE DES SCIENCES DU VIVANT',
  headingKicker: 'BILLET VALIDÉ · SALLE 02',
  headingTitle: 'Galerie <em>santé &amp; médecine</em>',
  screenHeader: 'ARCHIVES DU VIVANT',
  screenGradient: [[0, '#10303a'], [0.55, '#091f28'], [1, '#06161d']],
  background: 0x06161f,
  fogColor: 0x06161f,
  fogDensity: 0.0058,
  palette: { wall: 0x0c1c22, panel: 0x14303a, metal: 0xa6bfc4, glass: 0x08171c },
  trimColor: 0x80e6d3,
  lightTone: { sky: 0xd2fff4, ground: 0x0b2024, ceiling: 0x80e6d3, entrance: 0x6fd0e8 },
  hologramColor: 0xa6f4e2,
  buildSignature: addDnaSculpture,
  entryDialogue: 'Guide : Votre billet est prêt. Vous entrez dans la grande galerie des sciences du vivant.',
  entrySpeech: 'Paiement de démonstration validé. Votre billet est prêt. Suivez-moi dans la grande galerie des sciences du vivant.',
  exitDialogue: 'Guide : Votre billet est validé. La galerie des sciences du vivant vous attend.',
  artifactGeometry: exhibit => (
    exhibit.id === 'genome'
      ? new THREE.TorusKnotGeometry(0.34, 0.1, 96, 12, 2, 3)
      : exhibit.id === 'hpv'
        ? new THREE.IcosahedronGeometry(0.5, 1)
        : exhibit.id === 'crispr'
          ? new THREE.TorusGeometry(0.42, 0.11, 10, 48)
          : exhibit.id === 'covid-vaccines'
            ? new THREE.ConeGeometry(0.3, 0.95, 18)
            : exhibit.id === 'alphafold'
              ? new THREE.DodecahedronGeometry(0.47, 0)
              : exhibit.id === 'crispr-therapy'
                ? new THREE.OctahedronGeometry(0.5, 1)
                : new THREE.SphereGeometry(0.44, 24, 18)
  ),
});

function addDoor(exhibit) {
  const frame = new THREE.Group();
  frame.position.set(exhibit.x, 0, doorWallZ + 0.06);
  room.add(frame);

  const leafWidth = doorWidth - 0.22;
  box(frame, [0.16, doorHeight + 0.2, 0.42], [-doorWidth / 2 + 0.08, doorHeight / 2, 0.02], materials.trim, true);
  box(frame, [0.16, doorHeight + 0.2, 0.42], [doorWidth / 2 - 0.08, doorHeight / 2, 0.02], materials.trim, true);
  box(frame, [doorWidth, 0.18, 0.42], [0, doorHeight + 0.09, 0.02], materials.cyan, true);

  const pivot = new THREE.Group();
  pivot.position.set(-leafWidth / 2, 0, 0.16);
  frame.add(pivot);

  const doorMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(exhibit.color).multiplyScalar(0.2),
    emissive: exhibit.color,
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.62,
  });
  const panel = box(pivot, [leafWidth, doorHeight, 0.18], [leafWidth / 2, doorHeight / 2, 0], doorMaterial, true);
  panel.userData.roomId = exhibit.id;
  selectable.push(panel);

  const inset = box(pivot, [leafWidth - 0.34, doorHeight - 0.42, 0.055], [leafWidth / 2, doorHeight / 2, 0.105], materials.doorInset);
  inset.userData.roomId = exhibit.id;
  selectable.push(inset);

  for (const x of [0.18, leafWidth - 0.18]) {
    const rail = box(pivot, [0.035, doorHeight - 0.32, 0.035], [x, doorHeight / 2, 0.15], materials.cyan);
    rail.userData.roomId = exhibit.id;
    selectable.push(rail);
  }
  for (const y of [0.2, doorHeight - 0.2]) {
    const rail = box(pivot, [leafWidth - 0.32, 0.035, 0.035], [leafWidth / 2, y, 0.15], materials.cyan);
    rail.userData.roomId = exhibit.id;
    selectable.push(rail);
  }

  const sign = new THREE.Mesh(new THREE.PlaneGeometry(leafWidth - 0.36, 0.95), makeDoorSign(exhibit));
  sign.position.set(leafWidth / 2, 5.05, 0.16);
  sign.userData.roomId = exhibit.id;
  pivot.add(sign);
  selectable.push(sign);

  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe7d59b, emissive: 0x745a22, emissiveIntensity: 0.35, metalness: 0.78, roughness: 0.2 }),
  );
  handle.position.set(leafWidth - 0.38, 2.85, 0.2);
  handle.userData.roomId = exhibit.id;
  pivot.add(handle);
  selectable.push(handle);

  const roomNumber = box(frame, [0.09, 0.09, 0.09], [-doorWidth / 2 + 0.33, doorHeight + 0.38, 0.24], materials.cyan);
  roomNumber.userData.roomId = exhibit.id;
  selectable.push(roomNumber);

  const doorLight = new THREE.PointLight(exhibit.color, 3.5, 7);
  doorLight.position.set(0, doorHeight - 0.3, 1);
  frame.add(doorLight);
  exhibitGroups.set(exhibit.id, { frame, pivot, panel, guide: makeGuide(exhibit) });
  addCashier(exhibit);
  addRoomArt(exhibit);
}

for (const exhibit of exhibitData) {
  addDoor(exhibit);
}
addCoffeeCorner();
buildTourGallery(aiTourRoom);
buildTourGallery(healthTourRoom);

/* ---------------------------------------------------------------------------
   The guide is a hologram: a cloud of light points in the shape of the model.

   The points have to follow the skeleton, because the guide walks from one
   stop to the next. Three.js cannot skin a THREE.Points on the GPU, so each
   sample stores its bind position and the bone indices/weights it belongs to,
   and `updateHologram` re-skins the cloud on the CPU each frame. The per-bone
   matrix is computed once per frame rather than once per point, which is what
   makes 20k points affordable.
--------------------------------------------------------------------------- */

const HOLOGRAM_SAMPLES = 20000;

function sampleHologramCloud(mesh, sampleBudget) {
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const skinIndex = geometry.attributes.skinIndex;
  const skinWeight = geometry.attributes.skinWeight;
  const index = geometry.index;
  const triangleCount = index ? Math.floor(index.count / 3) : Math.floor(position.count / 3);
  if (!triangleCount) return null;

  const perTriangle = Math.max(1, Math.round(sampleBudget / triangleCount));
  const total = triangleCount * perTriangle;
  const bind = new Float32Array(total * 3);
  const boneIndex = new Uint16Array(total * 4);
  const boneWeight = new Float32Array(total * 4);
  const corner = [0, 0, 0];
  let cursor = 0;

  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    for (let c = 0; c < 3; c += 1) {
      corner[c] = index ? index.getX(triangle * 3 + c) : triangle * 3 + c;
    }
    for (let sample = 0; sample < perTriangle; sample += 1) {
      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const w = 1 - u - v;
      const a = corner[0], b = corner[1], c = corner[2];
      bind[cursor * 3] = position.getX(a) * w + position.getX(b) * u + position.getX(c) * v;
      bind[cursor * 3 + 1] = position.getY(a) * w + position.getY(b) * u + position.getY(c) * v;
      bind[cursor * 3 + 2] = position.getZ(a) * w + position.getZ(b) * u + position.getZ(c) * v;
      // take the skin binding of the corner this sample sits closest to:
      // blending weight sets across corners would need up to 12 influences
      const dominant = w >= u && w >= v ? a : u >= v ? b : c;
      if (skinIndex && skinWeight) {
        // three 0.149's BufferAttribute has no getComponent(): read by axis
        boneIndex[cursor * 4] = skinIndex.getX(dominant);
        boneIndex[cursor * 4 + 1] = skinIndex.getY(dominant);
        boneIndex[cursor * 4 + 2] = skinIndex.getZ(dominant);
        boneIndex[cursor * 4 + 3] = skinIndex.getW(dominant);
        boneWeight[cursor * 4] = skinWeight.getX(dominant);
        boneWeight[cursor * 4 + 1] = skinWeight.getY(dominant);
        boneWeight[cursor * 4 + 2] = skinWeight.getZ(dominant);
        boneWeight[cursor * 4 + 3] = skinWeight.getW(dominant);
      }
      cursor += 1;
    }
  }

  const cloudGeometry = new THREE.BufferGeometry();
  const live = new THREE.BufferAttribute(new Float32Array(bind), 3);
  live.setUsage(THREE.DynamicDrawUsage);
  cloudGeometry.setAttribute('position', live);

  return {
    geometry: cloudGeometry,
    attribute: live,
    bind,
    boneIndex,
    boneWeight,
    count: total,
    mesh,
    skeleton: mesh.skeleton ?? null,
    boneMatrices: null,
  };
}

const hologramMatrix = new THREE.Matrix4();

function updateHologramCloud(cloud) {
  const skeleton = cloud.skeleton;
  if (!skeleton) return;
  const bones = skeleton.bones;
  const inverses = skeleton.boneInverses;
  if (!cloud.boneMatrices) cloud.boneMatrices = new Float32Array(bones.length * 16);
  const palette = cloud.boneMatrices;
  for (let bone = 0; bone < bones.length; bone += 1) {
    hologramMatrix.multiplyMatrices(bones[bone].matrixWorld, inverses[bone]);
    hologramMatrix.toArray(palette, bone * 16);
  }

  /* Read the bind matrices live: three recomputes bindMatrixInverse from the
     mesh's world matrix every frame, so a cached copy drifts once the guide
     starts walking. */
  const bindMatrix = cloud.mesh.bindMatrix?.elements;
  const bindInverse = cloud.mesh.bindMatrixInverse?.elements;
  const bind = cloud.bind;
  const boneIndex = cloud.boneIndex;
  const boneWeight = cloud.boneWeight;
  const out = cloud.attribute.array;

  for (let i = 0; i < cloud.count; i += 1) {
    let bx = bind[i * 3];
    let by = bind[i * 3 + 1];
    let bz = bind[i * 3 + 2];
    if (bindMatrix) {
      const x = bx, y = by, z = bz;
      bx = bindMatrix[0] * x + bindMatrix[4] * y + bindMatrix[8] * z + bindMatrix[12];
      by = bindMatrix[1] * x + bindMatrix[5] * y + bindMatrix[9] * z + bindMatrix[13];
      bz = bindMatrix[2] * x + bindMatrix[6] * y + bindMatrix[10] * z + bindMatrix[14];
    }
    let sx = 0, sy = 0, sz = 0;
    for (let slot = 0; slot < 4; slot += 1) {
      const weight = boneWeight[i * 4 + slot];
      if (weight === 0) continue;
      const m = boneIndex[i * 4 + slot] * 16;
      sx += weight * (palette[m] * bx + palette[m + 4] * by + palette[m + 8] * bz + palette[m + 12]);
      sy += weight * (palette[m + 1] * bx + palette[m + 5] * by + palette[m + 9] * bz + palette[m + 13]);
      sz += weight * (palette[m + 2] * bx + palette[m + 6] * by + palette[m + 10] * bz + palette[m + 14]);
    }
    if (bindInverse) {
      const x = sx, y = sy, z = sz;
      sx = bindInverse[0] * x + bindInverse[4] * y + bindInverse[8] * z + bindInverse[12];
      sy = bindInverse[1] * x + bindInverse[5] * y + bindInverse[9] * z + bindInverse[13];
      sz = bindInverse[2] * x + bindInverse[6] * y + bindInverse[10] * z + bindInverse[14];
    }
    out[i * 3] = sx;
    out[i * 3 + 1] = sy;
    out[i * 3 + 2] = sz;
  }
  cloud.attribute.needsUpdate = true;
}

function makeHologram(ctx, instance, color) {
  const meshes = [];
  instance.traverse(object => { if (object.isMesh) meshes.push(object); });
  if (!meshes.length) return;

  instance.updateMatrixWorld(true);
  meshes.forEach(mesh => mesh.skeleton?.update?.());

  const shell = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const budget = Math.max(400, Math.round(HOLOGRAM_SAMPLES / meshes.length));
  ctx.hologramClouds = [];

  for (const mesh of meshes) {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.material = shell;
    const cloud = sampleHologramCloud(mesh, budget);
    if (!cloud) continue;
    const points = new THREE.Points(cloud.geometry, new THREE.PointsMaterial({
      color,
      size: 0.019,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    points.frustumCulled = false;
    points.matrixAutoUpdate = false;
    points.matrix.copy(mesh.matrix);
    mesh.parent.add(points);
    ctx.hologramClouds.push(cloud);
    updateHologramCloud(cloud);
  }
}

/* The guide walks from stop to stop. Thanh.glb carries no animation clips, so
   the gait is procedural: a bezier along the corridor plus a sine leg swing. */
function tourGuideStop(exhibit) {
  return {
    x: exhibit.side * 10.8,
    z: exhibit.z + 1.2,
    facing: -exhibit.side * Math.PI / 6,
  };
}

const walkFrom = new THREE.Vector3();
const walkTo = new THREE.Vector3();
const walkControl = new THREE.Vector3();
const walkPoint = new THREE.Vector3();
const walkAhead = new THREE.Vector3();

function walkCurvePoint(out, t) {
  const inv = 1 - t;
  return out.set(
    inv * inv * walkFrom.x + 2 * inv * t * walkControl.x + t * t * walkTo.x,
    0,
    inv * inv * walkFrom.z + 2 * inv * t * walkControl.z + t * t * walkTo.z,
  );
}

/* `onArrive` runs once the guide reaches the stop — the camera only settles in
   front of the exhibit then, and the explanation only starts after that. */
function walkTourGuideTo(ctx, exhibit, instant, onArrive) {
  const guide = ctx.guide;
  const stop = tourGuideStop(exhibit);
  cancelTourGuideWalk(ctx);
  if (!guide) { onArrive(); return; }
  gsap.killTweensOf(guide.position);
  gsap.killTweensOf(guide.rotation);
  restoreGuidePose(ctx);

  const land = () => {
    guide.position.set(stop.x, 0, stop.z);
    gsap.to(guide.rotation, { y: stop.facing, duration: 0.6, ease: 'power2.out' });
  };

  if (instant || prefersReducedMotion?.matches) {
    guide.position.set(stop.x, instant ? -0.5 : 0, stop.z);
    guide.rotation.y = stop.facing;
    onArrive();
    return;
  }

  walkFrom.set(guide.position.x, 0, guide.position.z);
  walkTo.set(stop.x, 0, stop.z);
  const distance = walkFrom.distanceTo(walkTo);
  if (distance < 0.5) {
    land();
    onArrive();
    return;
  }

  /* Same wall: walk straight along the aisle. Opposite wall: bow through the
     middle of the corridor so the guide goes around the display plinths. */
  walkControl.copy(walkFrom).add(walkTo).multiplyScalar(0.5);
  if (Math.sign(walkFrom.x) !== Math.sign(walkTo.x)) walkControl.x = 0;

  const duration = Math.min(3.4, Math.max(1.2, distance / 4.6));
  const progress = { t: 0 };
  ctx.walking = true;
  ctx.cameraFollow = true;
  controls.maxDistance = 16;
  ctx.walkTween = gsap.to(progress, {
    t: 1,
    duration,
    ease: 'sine.inOut',
    onUpdate: () => {
      walkCurvePoint(walkPoint, progress.t);
      walkCurvePoint(walkAhead, Math.min(1, progress.t + 0.03));
      guide.position.x = walkPoint.x;
      guide.position.z = walkPoint.z;
      const dx = walkAhead.x - walkPoint.x;
      const dz = walkAhead.z - walkPoint.z;
      if (dx * dx + dz * dz > 1e-8) guide.rotation.y = Math.atan2(dx, dz);
    },
    onComplete: () => {
      ctx.walking = false;
      ctx.cameraFollow = false;
      ctx.walkTween = null;
      land();
      onArrive();
    },
  });
}

function cancelTourGuideWalk(ctx) {
  ctx.walkTween?.kill();
  ctx.walkTween = null;
  ctx.walking = false;
  ctx.cameraFollow = false;
}

/* While the guide walks, the camera walks with it — a few steps behind and a
   little to the side, the way a visitor follows a guide down the aisle. */
const followPosition = new THREE.Vector3();
const followTarget = new THREE.Vector3();

function followTourGuide(ctx, delta) {
  const guide = ctx.guide;
  if (!guide) return;
  const heading = guide.rotation.y;
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  const baseX = ctx.gallery.position.x + guide.position.x;
  const baseZ = guide.position.z;
  followPosition.set(baseX - fx * 7.2 + fz * 2.4, 3.1, baseZ - fz * 7.2 - fx * 2.4);
  followTarget.set(baseX + fx * 2, 1.15, baseZ + fz * 2);
  const damping = 1 - Math.pow(0.0009, delta);
  camera.position.lerp(followPosition, damping);
  controls.target.lerp(followTarget, damping);
  controls.update();
}


function setGuideWalkPose(ctx, phase, blend) {
  const data = ctx.guide?.userData;
  const bones = data?.bones;
  const rest = data?.restPose;
  if (!bones || !rest) return;
  const swing = Math.sin(phase) * 0.62 * blend;
  const lift = Math.max(0, Math.sin(phase)) * 0.55 * blend;
  const liftOther = Math.max(0, Math.sin(phase + Math.PI)) * 0.55 * blend;
  if (bones.leftUpLeg) bones.leftUpLeg.rotation.x = rest.leftUpLeg.x + swing;
  if (bones.rightUpLeg) bones.rightUpLeg.rotation.x = rest.rightUpLeg.x - swing;
  if (bones.leftLeg) bones.leftLeg.rotation.x = rest.leftLeg.x - liftOther;
  if (bones.rightLeg) bones.rightLeg.rotation.x = rest.rightLeg.x - lift;
  if (bones.leftArm) bones.leftArm.rotation.x = rest.leftArm.x - swing * 0.45;
  if (bones.rightArm) bones.rightArm.rotation.x = rest.rightArm.x + swing * 0.45;
}

function restoreGuidePose(ctx) {
  const data = ctx.guide?.userData;
  if (!data?.bones || !data.restPose) return;
  for (const [name, bone] of Object.entries(data.bones)) {
    if (data.restPose[name]) bone.rotation.copy(data.restPose[name]);
  }
}

/* Thanh.glb is ~7.8 MB, and both galleries use the same guide, so the file is
   fetched and parsed once and then cloned per room. */
let guideModelPromise = null;

function loadGuideModelOnce() {
  if (guideModelPromise) return guideModelPromise;
  guideModelPromise = (async () => {
    const [{ GLTFLoader }, { clone: cloneSkinnedModel }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/utils/SkeletonUtils.js'),
    ]);
    const gltf = await new Promise((resolve, reject) => {
      new GLTFLoader().load(`${import.meta.env.BASE_URL}models/Thanh.glb`, resolve, undefined, reject);
    });
    gltf.scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(gltf.scene);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) {
      throw new Error('Thanh.glb does not contain a valid human model.');
    }
    return {
      source: gltf.scene,
      cloneSkinnedModel,
      scale: 3.05 / size.y,
      center: bounds.getCenter(new THREE.Vector3()),
      minY: bounds.min.y,
    };
  })();
  return guideModelPromise;
}

/* Woman Casual by Quaternius, via Poly Pizza; CC0 1.0. */
let cashierGuideModelPromise = null;

function loadCashierGuideModelOnce() {
  if (cashierGuideModelPromise) return cashierGuideModelPromise;
  cashierGuideModelPromise = (async () => {
    const [{ GLTFLoader }, { clone: cloneSkinnedModel }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/utils/SkeletonUtils.js'),
    ]);
    const gltf = await new Promise((resolve, reject) => {
      new GLTFLoader().load(`${import.meta.env.BASE_URL}models/woman-casual.glb`, resolve, undefined, reject);
    });
    gltf.scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(gltf.scene);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) {
      throw new Error('woman-casual.glb does not contain a valid human model.');
    }
    return {
      source: gltf.scene,
      animations: gltf.animations,
      cloneSkinnedModel,
      scale: 3.05 / size.y,
      center: bounds.getCenter(new THREE.Vector3()),
      minY: bounds.min.y,
    };
  })();
  return cashierGuideModelPromise;
}

async function loadCashierGuideModel(exhibit) {
  const guide = guideGroups.get(exhibit.id);
  if (guide.userData.cashierGuideState === 'loading' || guide.userData.cashierGuideState === 'ready') return;
  guide.userData.cashierGuideState = 'loading';

  try {
    const model = await loadCashierGuideModelOnce();
    const instance = model.cloneSkinnedModel(model.source);
    instance.scale.setScalar(model.scale);
    instance.position.set(-model.center.x * model.scale, -model.minY * model.scale, -model.center.z * model.scale);
    instance.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    const modelRoot = new THREE.Group();
    modelRoot.add(instance);
    guide.add(modelRoot);
    guide.userData.person = modelRoot;
    const hologramContext = { hologramClouds: [] };
    makeHologram(hologramContext, instance, 0xc9f6ff);
    guide.userData.hologramClouds = hologramContext.hologramClouds;
    const idle = model.animations.find(clip => clip.name.includes('Idle'));
    if (idle) {
      const mixer = new THREE.AnimationMixer(instance);
      mixer.clipAction(idle).play();
      guide.userData.animationMixer = mixer;
    }
    guide.userData.cashierGuideState = 'ready';
  } catch (error) {
    guide.userData.cashierGuideState = 'error';
    cashierGuideModelPromise = null;
    console.error('Unable to load public/models/woman-casual.glb:', error);
    if (activeExhibit?.id === exhibit.id) {
      document.getElementById('checkout-dialogue').textContent =
        'Le guide en 3D n’a pas pu être chargé. Le dialogue reste disponible.';
    }
  }
}

async function loadTourGuideModel(ctx) {
  if (ctx.guideModelState !== 'idle') return;
  ctx.guideModelState = 'loading';

  let model;
  try {
    model = await loadGuideModelOnce();
  } catch (error) {
    ctx.guideModelState = 'error';
    guideModelPromise = null;
    console.error('Unable to load public/models/Thanh.glb:', error);
    if (activeTour === ctx) {
      document.getElementById('tour-guide-status').textContent =
        'Le personnage 3D n’a pas pu être chargé. L’explication reste disponible en texte.';
    }
    return;
  }

  const { source, cloneSkinnedModel, scale, center, minY } = model;
  const guide = ctx.guide;
  const instance = cloneSkinnedModel(source);
  instance.scale.setScalar(scale);
  instance.position.set(-center.x * scale, -minY * scale, -center.z * scale);
  const modelPivot = new THREE.Group();
  modelPivot.add(instance);
  guide.add(modelPivot);

  const bones = {};
  const faceMeshes = [];
  instance.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
      if (
        (object.name === 'Wolf3D_Head' || object.name === 'Wolf3D_Teeth') &&
        object.morphTargetDictionary?.mouthOpen !== undefined
      ) {
        faceMeshes.push({
          mesh: object,
          mouthOpenIndex: object.morphTargetDictionary.mouthOpen,
          jawOpenIndex: object.morphTargetDictionary.jawOpen,
        });
      }
    }
    if (object.isBone) {
      if (object.name === 'Head') bones.head = object;
      if (object.name === 'RightArm') bones.rightArm = object;
      if (object.name === 'LeftArm') bones.leftArm = object;
      if (object.name === 'LeftUpLeg') bones.leftUpLeg = object;
      if (object.name === 'LeftLeg') bones.leftLeg = object;
      if (object.name === 'RightUpLeg') bones.rightUpLeg = object;
      if (object.name === 'RightLeg') bones.rightLeg = object;
    }
  });

  guide.userData.modelPivot = modelPivot;
  guide.userData.faceMeshes = faceMeshes;
  guide.userData.speechMotion = { opening: 0 };
  guide.userData.bones = bones;
  guide.userData.restPose = Object.fromEntries(
    Object.entries(bones).map(([name, bone]) => [name, bone.rotation.clone()]),
  );
  makeHologram(ctx, instance, ctx.hologramColor);

  ctx.guideModelState = 'ready';
  if (activeTour === ctx && ctx.activeExhibit && !ctx.transitioning) speakTourExhibit(ctx);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();
let activeExhibit = null;
let hovering = false;
let voiceRecognition = null;
let voiceListening = false;
const paidExhibits = new Set();
let paymentTimeout = null;
let speechRunId = 0;

function isActiveExhibitPaid() {
  return Boolean(activeExhibit && paidExhibits.has(activeExhibit.id));
}

function moveTo(position, target, duration = 1.5) {
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(controls.target);
  controls.enabled = false;
  gsap.to(camera.position, { ...position, duration, ease: 'power2.inOut' });
  gsap.to(controls.target, {
    x: target.x,
    y: target.y,
    z: target.z,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => controls.update(),
    onComplete: () => { controls.enabled = true; },
  });
}

function stopGuideSpeaking(id) {
  speechRunId += 1;
  stopVoiceOver();
  const guide = guideGroups.get(id);
  const mouth = guide?.userData.mouth;
  if (mouth) {
    gsap.killTweensOf(mouth.scale);
    mouth.scale.y = 0.035;
  }
  if (guide) guide.userData.arms[1].rotation.z = 0;
  document.getElementById('exhibit-panel').classList.remove('speaking');
}

function speakGuide(message, afterSpeech = null) {
  if (!activeExhibit) return;
  const exhibit = activeExhibit;
  const status = document.getElementById('exhibit-status');
  stopGuideSpeaking(exhibit.id);
  const runId = ++speechRunId;
  const finish = () => {
    if (activeExhibit?.id === exhibit.id && afterSpeech) afterSpeech();
  };
  let usingBrowserVoice = false;
  const startGuideMotion = () => {
    if (runId !== speechRunId) return;
    status.textContent = usingBrowserVoice
      ? 'Voix du navigateur · votre guide vous souhaite la bienvenue…'
      : 'Votre guide vous souhaite la bienvenue…';
    const guide = guideGroups.get(exhibit.id);
    const mouth = guide?.userData.mouth;
    document.getElementById('exhibit-panel').classList.add('speaking');
    if (mouth) {
      gsap.to(mouth.scale, { y: 0.12, duration: 0.12, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to(guide.userData.arms[1].rotation, { z: -2.15, duration: 0.45, ease: 'back.out(1.7)' });
    }
  };
  status.textContent = 'Préparation de la voix…';
  playVoiceOver(message, {
    fallbackRate: 0.92,
    onFallback: () => {
      usingBrowserVoice = true;
      if (runId === speechRunId) {
        status.textContent = 'ElevenLabs indisponible · voix du navigateur en relais…';
      }
    },
    onStart: startGuideMotion,
    onEnd: () => {
      if (runId !== speechRunId) return;
      status.textContent = 'Accueil terminé. Vous pouvez explorer la salle.';
      stopGuideSpeaking(exhibit.id);
      finish();
    },
    onError: () => {
      if (runId !== speechRunId) return;
      status.textContent = 'Audio indisponible — le message de bienvenue est affiché ci-dessus.';
      stopGuideSpeaking(exhibit.id);
      finish();
    },
    onUnavailable: () => {
      if (runId !== speechRunId) return;
      status.textContent = 'La synthèse vocale est indisponible. Le message reste affiché ci-dessus.';
      stopGuideSpeaking(exhibit.id);
      finish();
    },
  });
}

function speakWelcome() {
  if (!activeExhibit) return;
  speakGuide(
    `Bienvenue dans la salle ${activeExhibit.number}, ${activeExhibit.title}. Je suis votre guide. ${activeExhibit.greeting}`,
  );
}

function setVoiceButtonListening(listening) {
  const button = document.getElementById('voice-chat');
  button.disabled = false;
  button.setAttribute('aria-pressed', String(listening));
  button.innerHTML = listening
    ? '<span aria-hidden="true">■</span> Terminer l’écoute'
    : '<span aria-hidden="true">◉</span> Parler avec le guide';
}

function stopVoiceRecognition() {
  if (voiceListening) voiceRecognition?.abort();
  voiceListening = false;
  setVoiceButtonListening(false);
}

function listenToVisitor() {
  if (!voiceRecognition || !activeExhibit) return;
  try {
    voiceListening = true;
    setVoiceButtonListening(true);
    document.getElementById('checkout-dialogue').textContent = 'À vous : dites « oui », « payer » ou posez une question sur la visite.';
    voiceRecognition.start();
  } catch (error) {
    voiceListening = false;
    setVoiceButtonListening(false);
    document.getElementById('checkout-dialogue').textContent = 'Le micro ne démarre pas. Autorisez son accès ou utilisez le bouton de paiement simulé.';
    document.getElementById('payment-status').textContent = `Micro indisponible : ${error.message}`;
  }
}

function answerVisitor(phrase) {
  const normalized = phrase.toLocaleLowerCase('fr-FR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const dialogue = document.getElementById('checkout-dialogue');
  const visitorTranscript = document.getElementById('visitor-transcript');
  visitorTranscript.textContent = `Vous : « ${phrase} »`;
  visitorTranscript.hidden = false;

  if (isActiveExhibitPaid()) {
    dialogue.textContent = 'Guide : Votre billet est déjà validé. Vous pouvez profiter de votre visite.';
    speakGuide('Votre billet est déjà validé. Je vous souhaite une excellente visite du musée.');
  } else if (/\b(oui|payer|paie|carte|acheter|prendre|billet|entree|visiter)\b/.test(normalized)) {
    dialogue.textContent = 'Guide : Très bien. L’entrée coûte 100 euros. Touchez le terminal ou le bouton pour simuler votre paiement.';
    speakGuide('Très bien. Le billet d’entrée coûte cent euros. Approchez votre carte du terminal, ou touchez le bouton pour lancer le paiement de démonstration.');
  } else if (/\b(prix|combien|cout|coute|tarif)\b/.test(normalized)) {
    dialogue.textContent = 'Guide : Le billet visiteur est à 100 euros. Le paiement présenté ici est une démonstration.';
    speakGuide('Le billet visiteur coûte cent euros. Cette caisse est une démonstration et ne débite aucune carte.');
  } else {
    dialogue.textContent = 'Guide : Je peux vous aider avec le billet à 100 euros. Dites « payer » pour continuer, ou touchez le bouton de paiement simulé.';
    speakGuide('Je peux vous aider avec le billet d’entrée à cent euros. Dites payer pour continuer, ou touchez le bouton de paiement simulé.');
  }
}

function startVoiceConversation() {
  if (!activeExhibit) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    document.getElementById('checkout-dialogue').textContent = 'La reconnaissance vocale n’est pas disponible dans ce navigateur. Vous pouvez tout de même régler avec le bouton de démonstration.';
    document.getElementById('payment-status').textContent = 'Essayez un navigateur compatible avec la reconnaissance vocale et autorisez le micro.';
    return;
  }

  stopVoiceRecognition();
  voiceRecognition = new Recognition();
  voiceRecognition.lang = 'fr-FR';
  voiceRecognition.interimResults = false;
  voiceRecognition.maxAlternatives = 1;
  voiceRecognition.onresult = event => {
    const phrase = event.results?.[0]?.[0]?.transcript?.trim();
    voiceListening = false;
    setVoiceButtonListening(false);
    if (phrase) answerVisitor(phrase);
  };
  voiceRecognition.onerror = event => {
    voiceListening = false;
    setVoiceButtonListening(false);
    if (event.error === 'aborted') return;
    const reason = event.error === 'not-allowed'
      ? 'Accès au micro refusé. Autorisez le micro dans le navigateur ou utilisez le paiement simulé.'
      : event.error === 'no-speech'
        ? 'Aucune parole détectée. Touchez à nouveau le micro et réessayez.'
        : `Micro indisponible (${event.error}). Vous pouvez utiliser le paiement simulé.`;
    document.getElementById('checkout-dialogue').textContent = reason;
  };
  voiceRecognition.onend = () => {
    if (voiceListening) {
      voiceListening = false;
      setVoiceButtonListening(false);
    }
  };

  document.getElementById('visitor-transcript').hidden = true;
  document.getElementById('checkout-dialogue').textContent = 'Le guide vous explique le billet…';
  speakGuide(
    'Bonjour ! Le billet d’entrée du musée coûte cent euros. Souhaitez-vous acheter votre billet ? Vous pouvez répondre oui, demander le prix, ou poser une question.',
    listenToVisitor,
  );
}

function updateTicketUI() {
  const payButton = document.getElementById('checkout-pay');
  const paymentStatus = document.getElementById('payment-status');
  const confirmation = document.getElementById('ticket-confirmation');
  const exhibitPaid = isActiveExhibitPaid();
  payButton.disabled = exhibitPaid || paymentTimeout !== null;
  payButton.innerHTML = exhibitPaid
    ? 'Billet validé <strong>100 €</strong> <span>SIMULATION</span>'
    : paymentTimeout !== null
      ? 'Validation en cours… <strong>100 €</strong> <span>SIMULATION</span>'
      : 'Payer <strong>100 €</strong> <span>SIMULATION</span>';
  confirmation.hidden = !exhibitPaid;
  paymentStatus.textContent = exhibitPaid
    ? 'Billet visiteur validé. Aucun débit bancaire réel n’a été effectué.'
    : paymentTimeout !== null
      ? 'Terminal de démonstration en cours de validation…'
      : 'Touchez l’écran de caisse 3D ou le bouton pour simuler le paiement.';
  cashierGroups.forEach((cashier, id) => {
    const paid = paidExhibits.has(id);
    cashier.ticket.visible = paid;
    if (paid) {
      cashier.paymentLight.color.set(0x7deebb);
      cashier.paymentLight.intensity = 3;
    } else {
      const exhibit = exhibitData.find(item => item.id === id);
      cashier.paymentLight.color.set(exhibit.color);
      cashier.paymentLight.intensity = 1.4;
    }
  });
}

function startPayment() {
  if (!activeExhibit || isActiveExhibitPaid() || paymentTimeout !== null) return;
  const purchasedExhibit = activeExhibit;
  const checkoutDialogue = document.getElementById('checkout-dialogue');
  document.getElementById('payment-status').textContent = 'Terminal de démonstration en cours de validation…';
  checkoutDialogue.textContent = 'Caisse : paiement de démonstration accepté. Préparation de votre billet…';
  paymentTimeout = window.setTimeout(() => {
    paymentTimeout = null;
    paidExhibits.add(purchasedExhibit.id);
    const cashier = cashierGroups.get(purchasedExhibit.id);
    if (cashier) {
      cashier.ticket.visible = true;
      gsap.fromTo(cashier.ticket.position, { y: 0.94 }, { y: 1.08, duration: 0.55, ease: 'back.out(1.8)' });
    }
    updateTicketUI();
    const tour = tourRooms.get(purchasedExhibit.id);
    checkoutDialogue.textContent = tour
      ? tour.entryDialogue
      : 'Guide : Votre billet est prêt. Bienvenue dans cette salle du musée !';
    speakGuide(tour
      ? tour.entrySpeech
      : `Paiement de démonstration validé. Votre billet pour la salle ${purchasedExhibit.number} est prêt. Bienvenue au musée NEW ERA 2046 !`);
    if (tour) {
      galleryEntryTimeout = window.setTimeout(() => {
        galleryEntryTimeout = null;
        if (activeExhibit?.id === tour.roomId && paidExhibits.has(tour.roomId)) enterRoomTour(tour.roomId);
      }, 1800);
    }
  }, 1100);
  updateTicketUI();
}

function closeExhibit(exhibit) {
  const group = exhibitGroups.get(exhibit.id);
  if (!group) return;
  if (paymentTimeout !== null) {
    window.clearTimeout(paymentTimeout);
    paymentTimeout = null;
  }
  if (galleryEntryTimeout !== null) {
    window.clearTimeout(galleryEntryTimeout);
    galleryEntryTimeout = null;
  }
  gsap.to(group.pivot.rotation, { y: 0, duration: 0.65, ease: 'power2.inOut' });
  group.guide.visible = false;
  cashierGroups.get(exhibit.id).root.visible = false;
  stopVoiceRecognition();
  stopGuideSpeaking(exhibit.id);
}

function updateTourProgress(ctx) {
  document.getElementById('tour-visited-count').textContent = String(ctx.visited.size);
  document.getElementById('tour-total').textContent = String(ctx.exhibits.length);
  document.getElementById('tour-position').textContent =
    `${String(ctx.index + 1).padStart(2, '0')} / ${String(ctx.exhibits.length).padStart(2, '0')}`;
  document.getElementById('tour-previous').disabled = ctx.index <= 0 || ctx.transitioning;
  document.getElementById('tour-next').disabled =
    ctx.index === ctx.exhibits.length - 1 || ctx.transitioning;
}

function stopTourGuideSpeaking(ctx) {
  if (!ctx) return;
  ctx.speechRunId += 1;
  stopVoiceOver();
  const { faceMeshes, speechMotion, bones, restPose } = ctx.guide?.userData ?? {};
  if (speechMotion) {
    gsap.killTweensOf(speechMotion);
    speechMotion.opening = 0;
  }
  faceMeshes?.forEach(({ mesh, mouthOpenIndex, jawOpenIndex }) => {
    if (Number.isInteger(mouthOpenIndex)) mesh.morphTargetInfluences[mouthOpenIndex] = 0;
    if (Number.isInteger(jawOpenIndex)) mesh.morphTargetInfluences[jawOpenIndex] = 0;
  });
  Object.entries(bones ?? {}).forEach(([name, bone]) => {
    gsap.killTweensOf(bone.rotation);
    if (restPose?.[name]) bone.rotation.copy(restPose[name]);
  });
}

function speakTourExhibit(ctx) {
  if (!ctx || activeTour !== ctx || !ctx.activeExhibit) return;
  const exhibit = ctx.activeExhibit;
  const guide = ctx.guide;
  const status = document.getElementById('tour-guide-status');
  const lead = exhibit.status === 'future'
    ? `Je m'appelle ${ctx.guideName}. Ce repère est imaginaire, je vous le raconte comme un futur possible.`
    : `Bonjour, je m'appelle ${ctx.guideName}. Voici ce que cette œuvre raconte.`;
  const message = `${lead} ${exhibit.description}`;

  if (ctx.guideModelState === 'loading') {
    status.textContent = 'Chargement du personnage humain…';
    return;
  }
  if (ctx.guideModelState !== 'ready') {
    status.textContent = 'Le personnage 3D est indisponible. Vous pouvez lire l’explication affichée.';
    return;
  }

  stopTourGuideSpeaking(ctx);
  const runId = ++ctx.speechRunId;
  let usingBrowserVoice = false;
  const startTourGuideMotion = () => {
    if (runId !== ctx.speechRunId) return;
    status.textContent = usingBrowserVoice
      ? `Voix du navigateur · ${ctx.guideName} vous explique cette œuvre…`
      : `${ctx.guideName} vous explique cette œuvre…`;
    const { faceMeshes, speechMotion, bones, restPose } = guide.userData;
    if (faceMeshes?.length && speechMotion) {
      gsap.to(speechMotion, {
        opening: 0.72,
        duration: 0.13,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        onUpdate: () => {
          faceMeshes.forEach(({ mesh, mouthOpenIndex, jawOpenIndex }) => {
            mesh.morphTargetInfluences[mouthOpenIndex] = speechMotion.opening;
            if (Number.isInteger(jawOpenIndex)) {
              mesh.morphTargetInfluences[jawOpenIndex] = speechMotion.opening * 0.65;
            }
          });
        },
      });
    }
    if (bones?.rightArm) {
      gsap.to(bones.rightArm.rotation, {
        x: restPose.rightArm.x + 0.12,
        z: restPose.rightArm.z - 0.2,
        duration: 0.45,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }
    if (bones?.head) {
      gsap.to(bones.head.rotation, {
        x: restPose.head.x + 0.035,
        duration: 0.7,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }
  };
  status.textContent = `${ctx.guideName} prépare la voix…`;
  playVoiceOver(message, {
    fallbackRate: 0.94,
    onFallback: () => {
      usingBrowserVoice = true;
      if (runId === ctx.speechRunId) {
        status.textContent = 'ElevenLabs indisponible · voix du navigateur en relais…';
      }
    },
    onStart: startTourGuideMotion,
    onEnd: () => {
      if (runId !== ctx.speechRunId) return;
      status.textContent = `Explication terminée · ${ctx.guideName} reste à votre disposition.`;
      stopTourGuideSpeaking(ctx);
    },
    onError: () => {
      if (runId !== ctx.speechRunId) return;
      status.textContent = 'La voix est indisponible. Vous pouvez lire l’explication affichée.';
      stopTourGuideSpeaking(ctx);
    },
    onUnavailable: () => {
      if (runId !== ctx.speechRunId) return;
      status.textContent = 'La synthèse vocale est indisponible. L’explication reste affichée.';
      stopTourGuideSpeaking(ctx);
    },
  });
}

function presentTourExhibit(ctx, index) {
  if (!ctx || activeTour !== ctx || ctx.transitioning) return;
  const exhibit = ctx.exhibits[index];
  if (!exhibit) return;

  stopTourGuideSpeaking(ctx);
  ctx.activeExhibit = exhibit;
  ctx.index = index;
  ctx.visited.add(exhibit.id);
  updateTourProgress(ctx);
  document.getElementById('tour-next').textContent =
    index === ctx.exhibits.length - 1 ? 'Parcours terminé' : 'Suivante →';
  if (ctx.visited.size === ctx.exhibits.length) observeRoom(ctx.roomId, 'tour');
  document.getElementById('tour-card-period').textContent = `${statusBadge(exhibit.status)} · ${exhibit.date}`;
  document.getElementById('tour-card-period').dataset.status = exhibit.status;
  document.getElementById('tour-card-guide').textContent = `GUIDE HUMAIN · ${ctx.guideName}`;
  document.getElementById('tour-card-title').textContent = exhibit.title;
  document.getElementById('tour-card-description').textContent = exhibit.description;
  document.getElementById('tour-exhibit-card').hidden = false;
  document.body.classList.toggle('tour-guide-left', exhibit.side === 1);
  document.getElementById('gallery-caption').textContent =
    `SALLE ${ctx.roomEntry.number} · ${exhibit.date}`;

  const guide = ctx.guide;
  const firstStop = !ctx.guideStopId;
  if (guide) guide.visible = true;
  ctx.guideStopId = exhibit.id;

  updateTourNavPath(ctx);
  ctx.transitioning = true;
  updateTourProgress(ctx);
  controls.enabled = false;
  controls.minDistance = 2;
  controls.maxDistance = 7;

  const settleOnExhibit = () => {
    if (activeTour !== ctx) return;
    controls.maxDistance = 7;
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);
    gsap.to(camera.position, {
      x: ctx.gallery.position.x + exhibit.side * 7.2,
      y: 1.82,
      z: exhibit.z + 7,
      duration: 1.5,
      ease: 'power3.inOut',
    });
    gsap.to(controls.target, {
      x: ctx.gallery.position.x + exhibit.side * 12.2,
      y: 2.2,
      z: exhibit.z,
      duration: 1.5,
      ease: 'power3.inOut',
      onUpdate: () => controls.update(),
      onComplete: () => {
        controls.enabled = true;
        ctx.transitioning = false;
        updateTourProgress(ctx);
        if (guide && firstStop) gsap.to(guide.position, { y: 0, duration: 0.55, ease: 'back.out(1.6)' });
        speakTourExhibit(ctx);
      },
    });
  };

  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(controls.target);
  walkTourGuideTo(ctx, exhibit, firstStop, settleOnExhibit);
}

function openTourExhibit(ctx, id) {
  const index = ctx.exhibits.findIndex(item => item.id === id);
  if (index >= 0) presentTourExhibit(ctx, index);
}

function readTourExhibit() {
  if (activeTour) speakTourExhibit(activeTour);
}

function enterRoomTour(roomId) {
  const ctx = tourRooms.get(roomId);
  if (!ctx || activeTour || activeExhibit?.id !== roomId || !paidExhibits.has(roomId)) return;
  if (galleryEntryTimeout !== null) {
    window.clearTimeout(galleryEntryTimeout);
    galleryEntryTimeout = null;
  }
  stopVoiceOver();
  stopGuideSpeaking(roomId);
  stopVoiceRecognition();
  activeTour = ctx;
  ctx.activeExhibit = null;
  ctx.index = -1;
  ctx.transitioning = false;
  room.visible = false;
  ctx.gallery.visible = true;
  guideGroups.forEach(guide => { guide.visible = false; });
  if (ctx.guide) ctx.guide.visible = false;
  ctx.guideStopId = null;
  cashierGroups.forEach(cashier => { cashier.root.visible = false; });
  scene.background.set(ctx.background);
  scene.fog.color.set(ctx.fogColor);
  scene.fog.density = ctx.fogDensity;
  applyLightTone(ctx.lightTone);
  document.body.classList.add('tour-active');
  const panel = document.getElementById('exhibit-panel');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  document.getElementById('tour-ui').setAttribute('aria-hidden', 'false');
  document.getElementById('tour-exhibit-card').hidden = true;
  document.getElementById('tour-heading-kicker').textContent = ctx.headingKicker;
  document.getElementById('tour-heading-title').innerHTML = ctx.headingTitle;
  document.body.classList.remove('tour-guide-left');
  document.getElementById('gallery-caption').textContent = ctx.caption;
  document.getElementById('tour-visited-count').textContent = String(ctx.visited.size);
  document.getElementById('tour-total').textContent = String(ctx.exhibits.length);
  controls.minPolarAngle = 1.16;
  controls.maxPolarAngle = 1.98;
  loadTourGuideModel(ctx);
  presentTourExhibit(ctx, 0);
}

function exitRoomTour() {
  const ctx = activeTour;
  if (!ctx) return;
  activeTour = null;
  ctx.transitioning = false;
  stopTourGuideSpeaking(ctx);
  ctx.gallery.visible = false;
  cancelTourGuideWalk(ctx);
  if (ctx.guide) ctx.guide.visible = false;
  ctx.guideStopId = null;
  room.visible = true;
  scene.background.set(0x080f25);
  scene.fog.color.set(0x080f25);
  scene.fog.density = 0.012;
  applyLightTone(defaultLightTone);
  document.body.classList.remove('tour-active');
  document.body.classList.remove('tour-guide-left');
  document.getElementById('tour-ui').setAttribute('aria-hidden', 'true');
  document.getElementById('tour-exhibit-card').hidden = true;
  ctx.activeExhibit = null;
  ctx.index = -1;
  controls.minDistance = 3.2;
  controls.maxDistance = 15;
  controls.minPolarAngle = Math.PI * 0.24;
  controls.maxPolarAngle = Math.PI * 0.49;
  const group = exhibitGroups.get(ctx.roomId);
  const guide = guideGroups.get(ctx.roomId);
  const cashier = cashierGroups.get(ctx.roomId);
  if (group) group.pivot.rotation.y = -1.38;
  if (guide) guide.visible = true;
  if (cashier) cashier.root.visible = true;
  document.getElementById('exhibit-panel').classList.add('open');
  document.getElementById('exhibit-panel').setAttribute('aria-hidden', 'false');
  document.getElementById('gallery-caption').textContent =
    `SALLE ${ctx.roomEntry.number} · ${ctx.roomEntry.short}`;
  document.getElementById('checkout-dialogue').textContent = ctx.exitDialogue;
  updateTicketUI();
  moveTo(
    { x: ctx.roomEntry.x + 0.2, y: 3.1, z: -2.2 },
    { x: ctx.roomEntry.x, y: 3.15, z: doorWallZ - 0.2 },
  );
}

function openExhibit(id) {
  const exhibit = exhibitData.find(item => item.id === id);
  if (!exhibit) return;
  if (activeTour) return;
  const hasPaidTour = tourRooms.has(id) && paidExhibits.has(id);
  if (activeExhibit?.id === id) {
    if (hasPaidTour) {
      enterRoomTour(id);
      return;
    }
    speakWelcome();
    return;
  }
  if (activeExhibit) closeExhibit(activeExhibit);

  observeRoom(id, 'room');
  activeExhibit = exhibit;
  if (hasPaidTour) {
    enterRoomTour(id);
    return;
  }
  const group = exhibitGroups.get(id);
  document.getElementById('gallery-welcome').classList.add('leaving');
  gsap.to(group.pivot.rotation, { y: -1.38, duration: 0.9, ease: 'power2.inOut' });
  group.guide.visible = true;
  loadCashierGuideModel(exhibit);
  group.guide.position.y = -0.45;
  gsap.to(group.guide.position, { y: 0, duration: 0.65, ease: 'back.out(1.5)' });
  const cashier = cashierGroups.get(id);
  cashier.root.visible = true;
  cashier.root.position.y = -0.35;
  gsap.to(cashier.root.position, { y: 0, duration: 0.55, ease: 'back.out(1.4)' });

  moveTo(
    { x: exhibit.x + 0.2, y: 3.1, z: -2.2 },
    { x: exhibit.x, y: 3.15, z: doorWallZ - 0.2 },
  );

  document.getElementById('exhibit-period').textContent = exhibit.period;
  document.getElementById('exhibit-title').textContent = `Bienvenue, visiteur !`;
  document.getElementById('exhibit-description').textContent = `Bonjour ! Je suis votre guide dans la salle ${exhibit.number}, ${exhibit.title}. ${exhibit.greeting}`;
  document.getElementById('exhibit-status').textContent = 'Ouverture de la salle…';
  document.getElementById('checkout-dialogue').textContent = paidExhibits.has(id)
    ? 'Guide : Votre billet est déjà validé. Profitez de votre visite !'
    : 'Le guide peut vous présenter le billet et répondre à votre voix.';
  document.getElementById('visitor-transcript').hidden = true;
  updateTicketUI();
  const panel = document.getElementById('exhibit-panel');
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  document.getElementById('gallery-caption').textContent = `SALLE ${exhibit.number} · ${exhibit.short}`;
  document.querySelectorAll('.room-link').forEach(button => button.classList.toggle('active', button.dataset.room === id));
  speakWelcome();
}

function returnToGallery() {
  if (activeExhibit) closeExhibit(activeExhibit);
  stopVoiceRecognition();
  stopVoiceOver();
  activeExhibit = null;
  document.getElementById('exhibit-panel').classList.remove('open');
  document.getElementById('exhibit-panel').setAttribute('aria-hidden', 'true');
  document.querySelectorAll('.room-link').forEach(button => button.classList.remove('active'));
  document.getElementById('gallery-caption').textContent = 'GALERIE CENTRALE · CHOISISSEZ UNE SALLE';
  moveTo({ x: 0, y: 2.8, z: 12.5 }, { x: 0, y: 1.5, z: -3 });
}

/* Drives the walk cycle and re-skins the particle cloud. The cloud is CPU
   skinned, so it has to be rebuilt every frame the guide moves. */
function animateTourGuide(ctx, delta) {
  const guide = ctx.guide;
  if (!guide?.visible) return;
  const target = ctx.walking ? 1 : 0;
  const ramp = delta * 4.5;
  ctx.walkBlend += THREE.MathUtils.clamp(target - ctx.walkBlend, -ramp, ramp);
  if (ctx.walking || ctx.walkBlend > 0.001) {
    ctx.walkPhase += delta * 6.4;
    setGuideWalkPose(ctx, ctx.walkPhase, ctx.walkBlend);
  } else if (ctx.walkBlend !== 0) {
    ctx.walkBlend = 0;
    restoreGuidePose(ctx);
  }
  if (!ctx.hologramClouds.length) return;
  guide.updateMatrixWorld(true);
  ctx.hologramClouds.forEach(updateHologramCloud);
}

let lastFrameTime = 0;
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  const delta = Math.min(0.05, elapsed - lastFrameTime);
  lastFrameTime = elapsed;
  exhibitData.forEach((exhibit, index) => {
    const guide = guideGroups.get(exhibit.id);
    if (guide?.visible) {
      guide.userData.animationMixer?.update(delta);
      guide.userData.person.position.y = Math.sin(elapsed * 1.4 + index) * 0.025;
      if (guide.userData.hologramClouds?.length) {
        guide.updateMatrixWorld(true);
        guide.userData.hologramClouds.forEach(updateHologramCloud);
      }
    }
    const art = roomArtGroups.get(exhibit.id);
    art.rotation.y = elapsed * 0.18 + index * 0.6;
  });
  for (const puff of coffeeSteam) {
    const phase = (elapsed * 0.42 + puff.userData.offset) % 1;
    puff.position.y = 1.3 + phase * 0.72;
    puff.position.x = 0.12 + Math.sin(phase * 5.2 + puff.userData.offset * 7) * 0.05;
    puff.scale.setScalar(0.5 + phase * 1.5);
    puff.material.opacity = 0.2 * (1 - phase);
  }
  if (activeTour) {
    animateTourNavPath(activeTour, elapsed);
    activeTour.animatedArtifacts.forEach((artifact, index) => {
      artifact.rotation.y = elapsed * (index === 0 ? 0.12 : 0.32) + index * 0.7;
      artifact.position.y = artifact.userData.baseY + Math.sin(elapsed * 1.25 + index) * 0.045;
    });
    animateTourGuide(activeTour, delta);
    if (activeTour.cameraFollow) followTourGuide(activeTour, delta);
  }
  controls.update();
  renderer.render(scene, camera);
}

/* --- défi Litha Espresso : le cas « durée indéterminée » ------------------
   La galerie est procédurale : rien à télécharger, donc rien à mesurer. C'est
   le second mode exigé par le défi, et le même composant npm le couvre. */
const galleryCoffee = new LithaCoffeeLoader({
  drink: 'lungo',
  messages: [
    'Ouverture de la grande galerie…',
    'Mise sous tension des vitrines.',
    'Le guide holographique se matérialise.',
  ],
  readyMessage: 'La galerie est ouverte. Bonne visite !',
  dismissLabel: 'Entrer',
});
galleryCoffee.start();

animate();
requestAnimationFrame(() => {
  loader.classList.add('hidden');
  galleryCoffee.finish();
});

/* Deep link from the wheel, the 404 cards and the collection page:
   /musee/?salle=health opens that room's door directly. */
const requestedRoom = new URLSearchParams(location.search).get('salle');
if (requestedRoom && exhibitData.some(item => item.id === requestedRoom)) {
  document.getElementById('gallery-welcome').classList.add('leaving');
  window.setTimeout(() => openExhibit(requestedRoom), 700);
}

document.getElementById('gallery-start').addEventListener('click', () => {
  document.getElementById('gallery-welcome').classList.add('leaving');
});
document.querySelectorAll('.room-link').forEach(button => button.addEventListener('click', () => openExhibit(button.dataset.room)));
document.getElementById('panel-close').addEventListener('click', returnToGallery);
document.getElementById('gallery-back').addEventListener('click', returnToGallery);
document.getElementById('repeat-welcome').addEventListener('click', speakWelcome);
document.getElementById('gallery-coffee-break').addEventListener('click', brewCoffee);
document.getElementById('voice-chat').addEventListener('click', () => {
  if (voiceListening) {
    stopVoiceRecognition();
    document.getElementById('checkout-dialogue').textContent = 'Écoute terminée. Vous pouvez continuer avec le paiement simulé.';
    return;
  }
  startVoiceConversation();
});
document.getElementById('checkout-pay').addEventListener('click', startPayment);
document.getElementById('tour-exit').addEventListener('click', exitRoomTour);
document.getElementById('tour-card-close').addEventListener('click', () => {
  document.getElementById('tour-exhibit-card').hidden = true;
});
document.getElementById('tour-card-listen').addEventListener('click', readTourExhibit);
document.getElementById('tour-previous').addEventListener('click', () => {
  if (activeTour) presentTourExhibit(activeTour, activeTour.index - 1);
});
document.getElementById('tour-next').addEventListener('click', () => {
  if (activeTour) presentTourExhibit(activeTour, activeTour.index + 1);
});

function setPointer(event) {
  pointer.x = event.clientX / innerWidth * 2 - 1;
  pointer.y = -(event.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

canvas.addEventListener('pointermove', event => {
  setPointer(event);
  let hit;
  if (activeTour) {
    hit = raycaster.intersectObjects(activeTour.artifactTargets, false).length > 0;
  } else {
    hit = raycaster.intersectObjects(selectable, false).length > 0;
  }
  if (hit !== hovering) {
    hovering = hit;
    canvas.style.cursor = hovering ? 'pointer' : 'grab';
  }
});
canvas.addEventListener('pointerleave', () => { hovering = false; canvas.style.cursor = 'grab'; });
canvas.addEventListener('click', event => {
  setPointer(event);
  if (activeTour) {
    const hit = raycaster.intersectObjects(activeTour.artifactTargets, false)[0];
    if (hit?.object.userData.exhibitId) openTourExhibit(activeTour, hit.object.userData.exhibitId);
    return;
  }
  const hit = raycaster.intersectObjects(selectable, false)[0];
  if (!hit) return;
  if (hit.object.userData.action === 'coffee') {
    brewCoffee();
    return;
  }
  if (hit.object.userData.action === 'checkout') {
    if (activeExhibit?.id === hit.object.userData.roomId) startPayment();
    return;
  }
  openExhibit(hit.object.userData.roomId);
});

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
});
