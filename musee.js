import './musee.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
    greeting: 'Bienvenue dans la salle consacrée à la santé et à la médecine. Explorons ensemble les découvertes qui prennent soin de la vie.',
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

const aiGallery = new THREE.Group();
aiGallery.visible = false;
aiGallery.position.x = exhibitData[0].x;
scene.add(aiGallery);

const aiExhibitData = [
  {
    id: 'turing',
    date: '1950 · LES PREMIÈRES QUESTIONS',
    title: 'Une machine peut-elle penser ?',
    description: 'En 1950, Alan Turing propose un jeu d’imitation pour interroger la capacité d’une machine à converser comme un humain. Son article ouvre un débat scientifique et philosophique qui continue aujourd’hui.',
    guideName: 'Thanh',
    accent: 0x68d8f3,
    z: 2,
    side: -1,
  },
  {
    id: 'dartmouth',
    date: '1956 · NAISSANCE D’UN DOMAINE',
    title: 'Le nom « intelligence artificielle »',
    description: 'Lors de l’atelier de Dartmouth, John McCarthy popularise l’expression « intelligence artificielle ». Les chercheurs imaginent alors comment faire raisonner, apprendre et résoudre des problèmes à des programmes.',
    guideName: 'Thanh',
    accent: 0x9a8cff,
    z: -5,
    side: 1,
  },
  {
    id: 'deep-blue',
    date: '1997 · UN MATCH HISTORIQUE',
    title: 'Deep Blue contre Kasparov',
    description: 'L’ordinateur Deep Blue d’IBM remporte un match contre le champion du monde Garry Kasparov. Cette victoire spectaculaire repose sur une recherche massive de coups et des connaissances spécialisées, pas sur une pensée humaine.',
    guideName: 'Thanh',
    accent: 0xf2bd72,
    z: -12,
    side: -1,
  },
  {
    id: 'deep-learning',
    date: '2012 · APPRENDRE À RECONNAÎTRE',
    title: 'Les réseaux profonds progressent',
    description: 'AlexNet, un réseau de neurones entraîné sur ImageNet avec des processeurs graphiques, marque un tournant dans la reconnaissance d’images. La puissance de calcul et les grands ensembles de données changent l’échelle de l’apprentissage profond.',
    guideName: 'Thanh',
    accent: 0x83e2b0,
    z: -19,
    side: 1,
  },
  {
    id: 'transformers',
    date: '2017 · L’ATTENTION EN CONTEXTE',
    title: 'Les Transformers',
    description: 'Des chercheurs de Google présentent une architecture fondée sur le mécanisme d’attention. Les Transformers deviennent ensuite une base majeure pour de nombreux modèles de langage et systèmes génératifs.',
    guideName: 'Thanh',
    accent: 0x69b9ff,
    z: -26,
    side: -1,
  },
  {
    id: 'generative-ai',
    date: '2022—AUJOURD’HUI · CRÉER AVEC L’IA',
    title: 'L’IA générative entre dans le quotidien',
    description: 'Les assistants conversationnels et générateurs d’images deviennent accessibles au grand public. Ils produisent textes, images ou sons à partir d’instructions, tout en soulevant des questions de fiabilité, de droits et de transparence.',
    guideName: 'Thanh',
    accent: 0xe58ff5,
    z: -33,
    side: 1,
  },
  {
    id: 'responsible-ai',
    date: 'AUJOURD’HUI · CHOISIR AVEC DISCERNEMENT',
    title: 'Une technologie, des responsabilités',
    description: 'Biais, confidentialité, impact environnemental et vérification des sources comptent autant que les capacités d’un modèle. Comprendre ses limites aide les personnes et les organisations à décider quand lui faire confiance.',
    guideName: 'Thanh',
    accent: 0x83e2cf,
    z: -40,
    side: -1,
  },
];

const aiArtifactTargets = [];
const aiAnimatedArtifacts = [];
const aiVisitedExhibits = new Set();
const aiGuideGroups = new Map();
let aiGuideModelState = 'idle';
let activeAiExhibit = null;
let aiTourActive = false;
let aiTourIndex = -1;
let aiTourTransitioning = false;
let aiSpeechRunId = 0;
let galleryEntryTimeout = null;

function makeAiExhibitScreen(exhibit) {
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 640;
  const context = screenCanvas.getContext('2d');
  const color = `#${exhibit.accent.toString(16).padStart(6, '0')}`;
  const gradient = context.createLinearGradient(0, 0, 1024, 640);
  gradient.addColorStop(0, '#142743');
  gradient.addColorStop(0.55, '#09172d');
  gradient.addColorStop(1, '#071020');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 640);
  context.strokeStyle = `${color}66`;
  context.lineWidth = 2;
  context.strokeRect(18, 18, 988, 604);
  context.fillStyle = color;
  context.fillRect(40, 45, 54, 4);
  context.font = '600 27px Arial';
  context.fillText('NEW ERA 2046  /  ARCHIVES DE L’IA', 40, 91);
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

function addAiNetworkSculpture() {
  const sculpture = new THREE.Group();
  sculpture.position.set(0, 3.8, -23);
  aiGallery.add(sculpture);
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
  aiAnimatedArtifacts.push(sculpture);
}

function addAiGallery() {
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x0d182a, roughness: 0.62, metalness: 0.32 });
  const wallPanel = new THREE.MeshStandardMaterial({ color: 0x15243a, roughness: 0.4, metalness: 0.58 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x9b8055, roughness: 0.3, metalness: 0.82 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1526, roughness: 0.23, metalness: 0.64 });

  box(aiGallery, [34, 0.5, 64], [0, -0.3, -16], materials.floor);
  box(aiGallery, [0.55, 10.5, 64], [-17, 4.9, -16], wallMaterial);
  box(aiGallery, [0.55, 10.5, 64], [17, 4.9, -16], wallMaterial);
  box(aiGallery, [34, 10.5, 0.55], [0, 4.9, -48], wallMaterial);
  box(aiGallery, [14, 8.5, 0.55], [-10, 4.25, 14.9], wallMaterial);
  box(aiGallery, [14, 8.5, 0.55], [10, 4.25, 14.9], wallMaterial);
  box(aiGallery, [6, 1.3, 0.55], [0, 8.9, 14.9], wallPanel);

  for (let z = 12; z >= -45; z -= 3) {
    box(aiGallery, [32, 0.012, 0.035], [0, -0.035, z], materials.trim);
  }
  for (const x of [-14, -10, -6, 0, 6, 10, 14]) {
    box(aiGallery, [0.025, 0.018, 60], [x, -0.03, -16], materials.trim);
  }

  for (const z of [8, 1, -6, -13, -20, -27, -34, -41]) {
    for (const x of [-15.1, 15.1]) {
      box(aiGallery, [0.46, 9.5, 0.58], [x, 4.7, z], wallPanel, true);
      box(aiGallery, [0.52, 0.055, 0.68], [x, 8.9, z], materials.cyan);
    }
  }

  for (const x of [-13, -9, -5, 0, 5, 9, 13]) {
    box(aiGallery, [0.16, 0.14, 59], [x, 10.08, -16], wallPanel);
  }
  for (const z of [10, 2, -6, -14, -22, -30, -38, -46]) {
    box(aiGallery, [33, 0.12, 0.16], [0, 10.08, z], wallPanel);
    box(aiGallery, [4.6, 0.035, 0.44], [0, 9.95, z], materials.cyan);
  }

  const entryArch = new THREE.Group();
  entryArch.position.set(0, 0, 14.48);
  aiGallery.add(entryArch);
  for (const x of [-3.15, 3.15]) {
    box(entryArch, [0.15, 7.2, 0.2], [x, 3.6, 0], bronze);
    box(entryArch, [0.38, 0.06, 0.28], [x, 7.13, 0], materials.cyan);
  }
  box(entryArch, [6.4, 0.16, 0.2], [0, 7.2, 0], bronze);

  for (const exhibit of aiExhibitData) {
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
      makeAiExhibitScreen(exhibit),
    );
    sign.position.set(signX, 2.88, exhibit.z);
    sign.rotation.y = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    sign.userData.exhibitId = exhibit.id;
    aiGallery.add(sign);
    aiArtifactTargets.push(sign);

    const screenFrame = box(aiGallery, [4.86, 3.15, 0.12], [exhibit.side * 14.38, 2.88, exhibit.z], wallPanel);
    screenFrame.rotation.y = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const topRail = box(aiGallery, [5.02, 0.06, 0.08], [exhibit.side * 14.39, 4.55, exhibit.z], accent);
    topRail.rotation.y = exhibit.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const plinthX = exhibit.side * 8.2;
    box(aiGallery, [1.55, 0.14, 1.4], [plinthX, 0.12, exhibit.z], glass);
    box(aiGallery, [1.18, 0.78, 1.06], [plinthX, 0.56, exhibit.z], wallPanel);
    box(aiGallery, [1.3, 0.035, 1.18], [plinthX, 0.97, exhibit.z], accent);
    const artifact = new THREE.Group();
    artifact.position.set(plinthX, 1.13, exhibit.z);
    const sculpture = exhibit.id === 'turing'
      ? new THREE.Mesh(new THREE.TorusKnotGeometry(0.37, 0.11, 72, 10), accent)
      : exhibit.id === 'deep-blue'
        ? new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 1), accent)
        : exhibit.id === 'deep-learning'
          ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), accent)
          : exhibit.id === 'transformers'
            ? new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 12, 48), accent)
            : new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 1), accent);
    artifact.add(sculpture);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.018, 8, 52),
      new THREE.MeshBasicMaterial({ color: exhibit.accent, transparent: true, opacity: 0.6 }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.18;
    artifact.add(halo);
    artifact.userData.baseY = artifact.position.y;
    aiGallery.add(artifact);
    aiAnimatedArtifacts.push(artifact);
    const exhibitLight = new THREE.PointLight(exhibit.accent, 2.2, 6);
    exhibitLight.position.set(plinthX, 2.3, exhibit.z);
    aiGallery.add(exhibitLight);

    const guide = new THREE.Group();
    guide.position.set(exhibit.side * 10.8, -0.45, exhibit.z + 1.2);
    guide.rotation.y = -exhibit.side * Math.PI / 6;
    aiGallery.add(guide);
    guide.visible = false;
    aiGuideGroups.set(exhibit.id, guide);
  }

  const centralPlinth = box(aiGallery, [6.2, 0.34, 5.3], [0, 0.04, -23], glass);
  centralPlinth.material = wallPanel;
  box(aiGallery, [5.8, 0.04, 4.9], [0, 0.23, -23], materials.cyan);
  addAiNetworkSculpture();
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
  addCashier(exhibit);
  addRoomArt(exhibit);
}

for (const exhibit of exhibitData) {
  addDoor(exhibit);
}
addAiGallery();

async function loadAiGuideModel() {
  if (aiGuideModelState !== 'idle') return;
  aiGuideModelState = 'loading';
  let GLTFLoader;
  let cloneSkinnedModel;
  try {
    [{ GLTFLoader }, { clone: cloneSkinnedModel }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/utils/SkeletonUtils.js'),
    ]);
  } catch (error) {
    aiGuideModelState = 'error';
    console.error('Unable to prepare the Thanh.glb loader:', error);
    document.getElementById('ai-guide-status').textContent =
      'Le chargement du personnage 3D a échoué. L’explication reste disponible en texte.';
    return;
  }

  const loader = new GLTFLoader();
  loader.load(`${import.meta.env.BASE_URL}models/Thanh.glb`, gltf => {
    gltf.scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(gltf.scene);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) {
      aiGuideModelState = 'error';
      console.error('Thanh.glb does not contain a valid human model.');
      document.getElementById('ai-guide-status').textContent =
        'Le modèle Thanh.glb ne contient pas de personnage 3D valide.';
      return;
    }

    const scale = 3.05 / size.y;
    const center = bounds.getCenter(new THREE.Vector3());
    aiGuideGroups.forEach(guide => {
      const model = cloneSkinnedModel(gltf.scene);
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      const modelPivot = new THREE.Group();
      modelPivot.add(model);
      guide.add(modelPivot);

      const bones = {};
      const faceMeshes = [];
      model.traverse(object => {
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
        }
      });

      guide.userData.modelPivot = modelPivot;
      guide.userData.faceMeshes = faceMeshes;
      guide.userData.speechMotion = { opening: 0 };
      guide.userData.bones = bones;
      guide.userData.restPose = Object.fromEntries(
        Object.entries(bones).map(([name, bone]) => [name, bone.rotation.clone()]),
      );
    });

    aiGuideModelState = 'ready';
    if (aiTourActive && activeAiExhibit && !aiTourTransitioning) speakAiExhibit();
  }, undefined, error => {
    aiGuideModelState = 'error';
    console.error('Unable to load public/models/Thanh.glb:', error);
    document.getElementById('ai-guide-status').textContent =
      'Le modèle Thanh.glb ne peut pas être chargé. L’explication reste disponible en texte.';
  });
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
  const runId = ++speechRunId;
  const finish = () => {
    if (activeExhibit?.id === exhibit.id && afterSpeech) afterSpeech();
  };

  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    status.textContent = 'La synthèse vocale n’est pas disponible sur ce navigateur. Le message est affiché ci-dessus.';
    finish();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = 'fr-FR';
  utterance.rate = 0.92;
  utterance.pitch = 1;
  const frenchVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase().startsWith('fr'));
  if (frenchVoice) utterance.voice = frenchVoice;

  utterance.onstart = () => {
    if (runId !== speechRunId) return;
    status.textContent = 'Votre guide vous souhaite la bienvenue…';
    const guide = guideGroups.get(exhibit.id);
    const mouth = guide?.userData.mouth;
    document.getElementById('exhibit-panel').classList.add('speaking');
    if (mouth) {
      gsap.to(mouth.scale, { y: 0.12, duration: 0.12, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to(guide.userData.arms[1].rotation, { z: -2.15, duration: 0.45, ease: 'back.out(1.7)' });
    }
  };
  utterance.onend = () => {
    if (runId !== speechRunId) return;
    status.textContent = 'Accueil terminé. Vous pouvez explorer la salle.';
    stopGuideSpeaking(exhibit.id);
    finish();
  };
  utterance.onerror = event => {
    if (runId === speechRunId && event.error !== 'canceled') {
      status.textContent = 'Audio indisponible — le message de bienvenue est affiché ci-dessus.';
      stopGuideSpeaking(exhibit.id);
      finish();
    }
  };

  status.textContent = 'Préparation de l’accueil audio…';
  window.speechSynthesis.speak(utterance);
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
    checkoutDialogue.textContent = purchasedExhibit.id === 'ai'
      ? 'Guide : Votre billet est prêt. Vous entrez dans la grande galerie d’intelligence artificielle.'
      : 'Guide : Votre billet est prêt. Bienvenue dans cette salle du musée !';
    speakGuide(purchasedExhibit.id === 'ai'
      ? 'Paiement de démonstration validé. Votre billet est prêt. Suivez-moi dans la grande galerie d’intelligence artificielle.'
      : `Paiement de démonstration validé. Votre billet pour la salle ${purchasedExhibit.number} est prêt. Bienvenue au musée NEW ERA 2046 !`);
    if (purchasedExhibit.id === 'ai') {
      galleryEntryTimeout = window.setTimeout(() => {
        galleryEntryTimeout = null;
        if (activeExhibit?.id === 'ai' && paidExhibits.has('ai')) enterAiGallery();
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

function updateTourProgress() {
  document.getElementById('tour-visited-count').textContent = String(aiVisitedExhibits.size);
  document.getElementById('ai-tour-position').textContent =
    `${String(aiTourIndex + 1).padStart(2, '0')} / ${String(aiExhibitData.length).padStart(2, '0')}`;
  document.getElementById('ai-tour-previous').disabled = aiTourIndex === 0 || aiTourTransitioning;
  document.getElementById('ai-tour-next').disabled =
    aiTourIndex === aiExhibitData.length - 1 || aiTourTransitioning;
}

function stopAiGuideSpeaking() {
  aiSpeechRunId += 1;
  window.speechSynthesis?.cancel();
  aiGuideGroups.forEach(guide => {
    const { faceMeshes, speechMotion, bones, restPose } = guide.userData;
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
      bone.rotation.copy(restPose[name]);
    });
  });
}

function speakAiExhibit() {
  if (!activeAiExhibit || !aiTourActive) return;
  const exhibit = activeAiExhibit;
  const guide = aiGuideGroups.get(exhibit.id);
  const status = document.getElementById('ai-guide-status');
  const message = `Bonjour, je m'appelle ${exhibit.guideName}. Voici ce que cette œuvre raconte. ${exhibit.description}`;

  if (aiGuideModelState === 'loading') {
    status.textContent = 'Chargement du personnage humain…';
    return;
  }
  if (aiGuideModelState !== 'ready') {
    status.textContent = 'Le personnage 3D est indisponible. Vous pouvez lire l’explication affichée.';
    return;
  }

  stopAiGuideSpeaking();
  const runId = ++aiSpeechRunId;
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    status.textContent = 'La voix n’est pas disponible sur ce navigateur. L’explication reste affichée ici.';
    return;
  }

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = 'fr-FR';
  utterance.rate = 0.94;
  const frenchVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase().startsWith('fr'));
  if (frenchVoice) utterance.voice = frenchVoice;
  utterance.onstart = () => {
    if (runId !== aiSpeechRunId) return;
    status.textContent = `${exhibit.guideName} vous explique cette œuvre…`;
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
    if (bones.rightArm) {
      gsap.to(bones.rightArm.rotation, {
        x: restPose.rightArm.x + 0.12,
        z: restPose.rightArm.z - 0.2,
        duration: 0.45,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }
    if (bones.head) {
      gsap.to(bones.head.rotation, {
        x: restPose.head.x + 0.035,
        duration: 0.7,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }
  };
  utterance.onend = () => {
    if (runId !== aiSpeechRunId) return;
    status.textContent = `Explication terminée · ${exhibit.guideName} reste à votre disposition.`;
    stopAiGuideSpeaking();
  };
  utterance.onerror = event => {
    if (runId !== aiSpeechRunId || event.error === 'canceled') return;
    status.textContent = 'La voix est indisponible. Vous pouvez lire l’explication affichée.';
    stopAiGuideSpeaking();
  };
  status.textContent = `${exhibit.guideName} prépare son explication…`;
  window.speechSynthesis.speak(utterance);
}

function presentAiExhibit(index) {
  if (!aiTourActive || aiTourTransitioning) return;
  const exhibit = aiExhibitData[index];
  if (!exhibit) return;

  stopAiGuideSpeaking();
  activeAiExhibit = exhibit;
  aiTourIndex = index;
  aiVisitedExhibits.add(exhibit.id);
  updateTourProgress();
  document.getElementById('ai-tour-next').textContent =
    index === aiExhibitData.length - 1 ? 'Parcours terminé' : 'Suivante →';
  document.getElementById('ai-card-period').textContent = `ARCHIVES · ${exhibit.date}`;
  document.getElementById('ai-card-guide').textContent = `GUIDE HUMAIN · ${exhibit.guideName}`;
  document.getElementById('ai-card-title').textContent = exhibit.title;
  document.getElementById('ai-card-description').textContent = exhibit.description;
  document.getElementById('ai-exhibit-card').hidden = false;
  document.body.classList.toggle('ai-guide-left', exhibit.side === 1);
  document.getElementById('gallery-caption').textContent = `SALLE 01 · ${exhibit.date}`;

  aiGuideGroups.forEach(guide => { guide.visible = false; });
  const guide = aiGuideGroups.get(exhibit.id);
  if (guide) {
    guide.visible = true;
    guide.position.y = -0.5;
    gsap.killTweensOf(guide.position);
  }

  aiTourTransitioning = true;
  updateTourProgress();
  controls.enabled = false;
  controls.minDistance = 2;
  controls.maxDistance = 7;
  const cameraX = aiGallery.position.x + exhibit.side * 7.2;
  const targetX = aiGallery.position.x + exhibit.side * 12.2;
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(controls.target);
  gsap.to(camera.position, {
    x: cameraX,
    y: 1.82,
    z: exhibit.z + 7,
    duration: 1.65,
    ease: 'power3.inOut',
  });
  gsap.to(controls.target, {
    x: targetX,
    y: 2.2,
    z: exhibit.z,
    duration: 1.65,
    ease: 'power3.inOut',
    onUpdate: () => controls.update(),
    onComplete: () => {
      controls.enabled = true;
      aiTourTransitioning = false;
      updateTourProgress();
      if (guide) gsap.to(guide.position, { y: 0, duration: 0.55, ease: 'back.out(1.6)' });
      speakAiExhibit();
    },
  });
}

function openAiExhibit(id) {
  const index = aiExhibitData.findIndex(item => item.id === id);
  if (index >= 0) presentAiExhibit(index);
}

function readAiExhibit() {
  if (!activeAiExhibit || !aiTourActive) return;
  speakAiExhibit();
}

function enterAiGallery() {
  if (aiTourActive || activeExhibit?.id !== 'ai' || !paidExhibits.has('ai')) return;
  if (galleryEntryTimeout !== null) {
    window.clearTimeout(galleryEntryTimeout);
    galleryEntryTimeout = null;
  }
  window.speechSynthesis?.cancel();
  stopGuideSpeaking('ai');
  stopVoiceRecognition();
  aiTourActive = true;
  activeAiExhibit = null;
  aiTourIndex = -1;
  aiTourTransitioning = false;
  room.visible = false;
  aiGallery.visible = true;
  guideGroups.forEach(guide => { guide.visible = false; });
  aiGuideGroups.forEach(guide => { guide.visible = false; });
  cashierGroups.forEach(cashier => { cashier.root.visible = false; });
  scene.background.set(0x071426);
  scene.fog.color.set(0x071426);
  scene.fog.density = 0.0058;
  document.body.classList.add('ai-tour-active');
  const panel = document.getElementById('exhibit-panel');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  document.getElementById('ai-tour-ui').setAttribute('aria-hidden', 'false');
  document.getElementById('ai-exhibit-card').hidden = true;
  document.body.classList.remove('ai-guide-left');
  document.getElementById('gallery-caption').textContent = 'SALLE 01 · GRANDE GALERIE D’INTELLIGENCE ARTIFICIELLE';
  document.getElementById('tour-visited-count').textContent = String(aiVisitedExhibits.size);
  controls.minPolarAngle = 1.16;
  controls.maxPolarAngle = 1.98;
  loadAiGuideModel();
  presentAiExhibit(0);
}

function exitAiGallery() {
  if (!aiTourActive) return;
  aiTourActive = false;
  aiTourTransitioning = false;
  stopAiGuideSpeaking();
  aiGallery.visible = false;
  aiGuideGroups.forEach(guide => { guide.visible = false; });
  room.visible = true;
  scene.background.set(0x080f25);
  scene.fog.color.set(0x080f25);
  scene.fog.density = 0.012;
  document.body.classList.remove('ai-tour-active');
  document.body.classList.remove('ai-guide-left');
  document.getElementById('ai-tour-ui').setAttribute('aria-hidden', 'true');
  document.getElementById('ai-exhibit-card').hidden = true;
  activeAiExhibit = null;
  aiTourIndex = -1;
  controls.minDistance = 3.2;
  controls.maxDistance = 15;
  controls.minPolarAngle = Math.PI * 0.24;
  controls.maxPolarAngle = Math.PI * 0.49;
  const group = exhibitGroups.get('ai');
  const guide = guideGroups.get('ai');
  const cashier = cashierGroups.get('ai');
  if (group) group.pivot.rotation.y = -1.38;
  if (guide) guide.visible = true;
  if (cashier) cashier.root.visible = true;
  document.getElementById('exhibit-panel').classList.add('open');
  document.getElementById('exhibit-panel').setAttribute('aria-hidden', 'false');
  document.getElementById('gallery-caption').textContent = 'SALLE 01 · IA & CONNAISSANCE';
  document.getElementById('checkout-dialogue').textContent = 'Guide : Votre billet est validé. La grande galerie vous attend.';
  updateTicketUI();
  moveTo(
    { x: exhibitData[0].x + 0.2, y: 3.1, z: -2.2 },
    { x: exhibitData[0].x, y: 3.15, z: doorWallZ - 0.2 },
  );
}

function openExhibit(id) {
  const exhibit = exhibitData.find(item => item.id === id);
  if (!exhibit) return;
  if (aiTourActive) return;
  if (activeExhibit?.id === id) {
    if (id === 'ai' && paidExhibits.has('ai')) {
      enterAiGallery();
      return;
    }
    speakWelcome();
    return;
  }
  if (activeExhibit) closeExhibit(activeExhibit);

  activeExhibit = exhibit;
  if (id === 'ai' && paidExhibits.has('ai')) {
    enterAiGallery();
    return;
  }
  const group = exhibitGroups.get(id);
  document.getElementById('gallery-welcome').classList.add('leaving');
  gsap.to(group.pivot.rotation, { y: -1.38, duration: 0.9, ease: 'power2.inOut' });
  group.guide.visible = true;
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
  exhibitData.forEach((exhibit, index) => {
    const guide = guideGroups.get(exhibit.id);
    if (guide?.visible) {
      guide.userData.person.position.y = Math.sin(elapsed * 1.4 + index) * 0.025;
    }
    const art = roomArtGroups.get(exhibit.id);
    art.rotation.y = elapsed * 0.18 + index * 0.6;
  });
  aiAnimatedArtifacts.forEach((artifact, index) => {
    artifact.rotation.y = elapsed * (index === 0 ? 0.12 : 0.32) + index * 0.7;
    artifact.position.y = artifact.userData.baseY + Math.sin(elapsed * 1.25 + index) * 0.045;
  });
  controls.update();
  renderer.render(scene, camera);
}

animate();
requestAnimationFrame(() => loader.classList.add('hidden'));

document.getElementById('gallery-start').addEventListener('click', () => {
  document.getElementById('gallery-welcome').classList.add('leaving');
});
document.querySelectorAll('.room-link').forEach(button => button.addEventListener('click', () => openExhibit(button.dataset.room)));
document.getElementById('panel-close').addEventListener('click', returnToGallery);
document.getElementById('gallery-back').addEventListener('click', returnToGallery);
document.getElementById('repeat-welcome').addEventListener('click', speakWelcome);
document.getElementById('voice-chat').addEventListener('click', () => {
  if (voiceListening) {
    stopVoiceRecognition();
    document.getElementById('checkout-dialogue').textContent = 'Écoute terminée. Vous pouvez continuer avec le paiement simulé.';
    return;
  }
  startVoiceConversation();
});
document.getElementById('checkout-pay').addEventListener('click', startPayment);
document.getElementById('tour-exit').addEventListener('click', exitAiGallery);
document.getElementById('ai-card-close').addEventListener('click', () => {
  document.getElementById('ai-exhibit-card').hidden = true;
});
document.getElementById('ai-card-listen').addEventListener('click', readAiExhibit);
document.getElementById('ai-tour-previous').addEventListener('click', () => presentAiExhibit(aiTourIndex - 1));
document.getElementById('ai-tour-next').addEventListener('click', () => presentAiExhibit(aiTourIndex + 1));

function setPointer(event) {
  pointer.x = event.clientX / innerWidth * 2 - 1;
  pointer.y = -(event.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

canvas.addEventListener('pointermove', event => {
  setPointer(event);
  let hit;
  if (aiTourActive) {
    hit = raycaster.intersectObjects(aiArtifactTargets, false).length > 0;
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
  if (aiTourActive) {
    const hit = raycaster.intersectObjects(aiArtifactTargets, false)[0];
    if (hit) openAiExhibit(hit.object.userData.exhibitId);
    return;
  }
  const hit = raycaster.intersectObjects(selectable, false)[0];
  if (!hit) return;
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
