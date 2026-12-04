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
