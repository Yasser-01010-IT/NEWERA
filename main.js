import './style.css';
import * as THREE from 'three';
THREE.ColorManagement.enabled = false; // compatibilité three r152+ : rendu identique à l'origine
import { OrbitControls } from 'three/addons/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';

const canvas = document.querySelector('.experience-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080f25);
scene.fog = new THREE.FogExp2(0x080f25, 0.018);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(1.1, 0.8, 3.5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.useLegacyLights = true; // compatibilité three r155+
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.7;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.04;
controls.minDistance = 2.2;
controls.maxDistance = 5;
controls.maxPolarAngle = Math.PI * 0.62;
controls.target.set(0, 0.15, 0);

const ambient = new THREE.HemisphereLight(0x55d6ff, 0x080f25, 1.1);
scene.add(ambient);
const keyLight = new THREE.PointLight(0x55d6ff, 18, 12);
keyLight.position.set(2, 3, 2);
scene.add(keyLight);
const violetLight = new THREE.PointLight(0x8b75db, 12, 10);
violetLight.position.set(-3, 1, -2);
scene.add(violetLight);

const draco = new DRACOLoader();
draco.setDecoderPath('draco/');
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);
loader.load('models/room.glb', (gltf) => {
  const room = gltf.scene;
  room.scale.setScalar(1.1);
  room.position.set(0.5, -1.25, 0);
  room.rotation.y = -0.35;
  room.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.add(room);
  document.getElementById('loader-wrapper').classList.add('loaded');
}, undefined, () => document.getElementById('loader-wrapper').classList.add('loaded'));

const stars = new THREE.BufferGeometry();
const positions = [];
for (let i = 0; i < 900; i++) positions.push((Math.random() - 0.5) * 28, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 18 - 4);
stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
const starField = new THREE.Points(stars, new THREE.PointsMaterial({ color: 0x55d6ff, size: 0.012, transparent: true, opacity: 0.55 }));
scene.add(starField);

function animate() {
  requestAnimationFrame(animate);
  starField.rotation.y += 0.00012;
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const periodData = {
  foundations: {
    date: '2006—2026',
    title: 'Les fondations du progrès',
    text: 'Des technologies mobiles à l’intelligence artificielle générative, deux décennies de découvertes ont profondément changé notre manière de communiquer, de soigner et de comprendre le monde.',
    events: [
      { year: '2007', title: 'Le smartphone entre dans une nouvelle ère', detail: 'L’iPhone est annoncé en janvier puis commercialisé aux États-Unis en juin.', status: 'history' },
      { year: '2012', title: 'Une particule compatible avec le boson de Higgs', detail: 'Le CERN annonce l’observation d’une nouvelle particule dans les expériences ATLAS et CMS.', status: 'history' },
      { year: '2015', title: 'L’Accord de Paris sur le climat', detail: 'Près de 200 parties adoptent un accord mondial pour limiter le réchauffement climatique.', status: 'history' },
      { year: '2020', title: 'Premières autorisations de vaccins contre la COVID-19', detail: 'Des vaccins sont autorisés dans plusieurs pays après une mobilisation scientifique sans précédent.', status: 'history' },
      { year: '2021', title: 'Le télescope James-Webb prend son envol', detail: 'Le télescope spatial est lancé le 25 décembre pour observer les premières galaxies et les exoplanètes.', status: 'history' },
      { year: '2022', title: 'Les premières images du télescope Webb', detail: 'La NASA et ses partenaires dévoilent les premières images scientifiques en couleur du télescope.', status: 'history' },
      { year: '2023', title: 'L’IA générative se diffuse auprès du grand public', detail: 'Les assistants génératifs entrent rapidement dans les usages quotidiens, créatifs et professionnels.', status: 'history' },
      { year: '2024', title: 'Un signal d’alerte climatique mondial', detail: 'Copernicus confirme 2024 comme l’année la plus chaude enregistrée dans ses relevés.', status: 'history' },
    ],
  },
  acceleration: {
    date: '2026—2036',
    title: 'L’accélération de l’innovation',
    text: 'Une période prospective où la recherche, les infrastructures et les décisions collectives pourraient accélérer les transitions énergétiques, médicales et numériques.',
    events: [
      { year: '2027', title: 'Des assistants de recherche interconnectés', detail: 'Des institutions pilotes partagent des outils d’aide à la recherche sous contrôle humain.', status: 'future' },
      { year: '2028', title: 'Des quartiers testent des réseaux énergétiques flexibles', detail: 'Stockage local et demande ajustable coordonnent mieux la production renouvelable.', status: 'future' },
      { year: '2030', title: 'La prévention devient plus personnalisée', detail: 'Des services de santé expérimentent des parcours préventifs adaptés aux besoins individuels.', status: 'future' },
      { year: '2032', title: 'Des matériaux conçus pour être réemployés', detail: 'Le design circulaire pourrait faciliter la réparation, le réemploi et le recyclage des produits.', status: 'future' },
      { year: '2034', title: 'La coopération robotique s’étend dans l’espace', detail: 'Des missions robotiques coordonnées pourraient préparer de nouvelles explorations lunaires.', status: 'future' },
      { year: '2036', title: 'Une charte commune pour les données sensibles', detail: 'Des accords internationaux pourraient renforcer la transparence et les droits des personnes.', status: 'future' },
    ],
  },
  horizons: {
    date: '2036—2046',
    title: 'Les horizons du futur',
    text: 'Ces repères imaginaires invitent à réfléchir aux futurs possibles : des villes régénératives, une mémoire collective accessible et une exploration spatiale plus responsable.',
    events: [
      { year: '2037', title: 'Des villes restaurent les écosystèmes urbains', detail: 'Des corridors de biodiversité et des bâtiments sobres pourraient redessiner certains quartiers.', status: 'future' },
      { year: '2039', title: 'Une archive mondiale des récits humains', detail: 'Des collections ouvertes pourraient préserver les témoignages de communautés du monde entier.', status: 'future' },
      { year: '2041', title: 'Des habitats expérimentent les boucles fermées', detail: 'Des prototypes spatiaux et terrestres testent le réemploi de l’eau, de l’air et des matériaux.', status: 'future' },
      { year: '2043', title: 'Un accord pour protéger les environnements spatiaux', detail: 'Des règles partagées pourraient limiter les débris et préserver les sites d’exploration.', status: 'future' },
      { year: '2045', title: 'Des savoirs transmis entre générations', detail: 'Des outils accessibles pourraient relier archives, apprentissage et mémoire culturelle.', status: 'future' },
      { year: '2046', title: 'Une capsule pour les générations futures', detail: 'Le musée imagine une collection collaborative de messages et de découvertes à transmettre.', status: 'future' },
    ],
  },
};
function renderPeriod(key) {
  const data = periodData[key];
  const eventCards = data.events.map(event => `
    <article class="timeline-event" data-status="${event.status}">
      <strong class="event-year">${event.year}</strong>
      <div class="event-copy">
        <div class="event-heading">
          <h4>${event.title}</h4>
          <span class="event-status">${event.status === 'history' ? 'Archive' : 'Prospective'}</span>
        </div>
        <p>${event.detail}</p>
      </div>
    </article>
  `).join('');
  document.getElementById('timeline-panel').innerHTML = `
    <div class="timeline-intro">
      <small>${data.date}</small>
      <h3>${data.title}</h3>
      <p>${data.text}</p>
      <div class="timeline-legend">
        <span class="legend-history">Événement historique</span>
        <span class="legend-future">Scénario imaginaire</span>
      </div>
    </div>
    <div class="timeline-events">${eventCards}</div>
  `;
}
renderPeriod('foundations');
document.querySelectorAll('.period').forEach(button => button.addEventListener('click', () => {
  const eventCount = periodData[button.dataset.period].events.length;
  button.querySelector('.period-count').textContent = `${eventCount} repères`;
  document.querySelectorAll('.period').forEach(item => { item.classList.remove('active'); item.setAttribute('aria-selected', 'false'); });
  button.classList.add('active');
  button.setAttribute('aria-selected', 'true');
  renderPeriod(button.dataset.period);
}));
document.querySelectorAll('.period').forEach(button => {
  button.insertAdjacentHTML('beforeend', `<span class="period-count">${periodData[button.dataset.period].events.length} repères</span>`);
});

const modalContent = {
  mission: ['NOTRE MANIFESTE', 'Préserver la mémoire du progrès', 'NEW ERA 2046 rassemble les réussites humaines avec une lecture exigeante : conserver les faits, expliquer leur contexte et ouvrir le débat sur les choix futurs.'],
  ai: ['SALLE 01', 'Intelligence artificielle', 'Cette salle explore les systèmes capables d’aider à apprendre, créer, diagnostiquer et transformer le travail. Une présentation conceptuelle et non vérifiée pour chaque exposition.'],
  health: ['SALLE 02', 'Santé & médecine', 'Médecine personnalisée, diagnostic assisté et recherche collaborative : une immersion dans les inventions qui pourraient prolonger une vie saine.'],
  space: ['SALLE 03', 'Exploration spatiale', 'Des missions robotiques aux habitats lunaires prospectifs, découvrez les étapes imaginées et historiques de notre présence hors de la Terre.'],
  earth: ['SALLE 04', 'Environnement & énergie', 'Énergies renouvelables, agriculture régénérative et économie circulaire : les pistes technologiques conçues pour préserver le vivant.'],
  ideal: ['SCÉNARIO PROSPECTIF', 'Futur idéal', 'Une société inclusive utilise les technologies pour réduire les inégalités, régénérer les écosystèmes et garantir l’accès à la santé et à l’éducation.'],
  realistic: ['SCÉNARIO PROSPECTIF', 'Futur réaliste', 'Les progrès arrivent par étapes, avec des écarts persistants mais une amélioration continue des services publics, du travail et des infrastructures.'],
  critical: ['SCÉNARIO PROSPECTIF', 'Futur critique', 'Une automatisation mal encadrée, des données concentrées et une fracture numérique obligent l’humanité à repenser ses institutions.']
};
const modal = document.getElementById('museum-modal');
function openModal(key) {
  const [eyebrow, title, text] = modalContent[key];
  document.getElementById('modal-content').innerHTML = `<p class="eyebrow">${eyebrow}</p><h2 id="modal-title">${title}</h2><p>${text}</p><div class="modal-facts"><span>Statut</span><strong>Expérience conceptuelle</strong></div>`;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  document.getElementById('modal-close').focus();
}
function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('modal-open'); }
document.querySelectorAll('[data-modal]').forEach(button => button.addEventListener('click', () => openModal(button.dataset.modal)));
document.getElementById('mission-button').addEventListener('click', () => openModal('mission'));
document.getElementById('modal-close').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });

const menuToggle = document.getElementById('menu-toggle');
const navigation = document.getElementById('museum-nav');
menuToggle.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  menuToggle.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.museum-nav a').forEach(link => link.addEventListener('click', () => {
  navigation.classList.remove('open');
  menuToggle.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

const chatReplies = [
  ['invention', 'Les réponses varient selon les critères, mais l’informatique personnelle et les réseaux numériques ont profondément transformé notre quotidien.'],
  ['médecine', 'En 2046, une trajectoire prospective associe médecine personnalisée, prévention assistée et protection renforcée des données médicales.'],
  ['spatial', 'Les grandes étapes incluent les premiers pas sur la Lune, les observatoires orbitaux et, prospectivement, les habitats lunaires.'],
];
function respond(question) {
  const lower = question.toLowerCase();
  const match = chatReplies.find(([key]) => lower.includes(key));
  return match ? match[1] : 'Cette question ouvre une nouvelle piste d’archives. Dans cette expérience simulée, je relie toujours chaque découverte à son contexte humain, scientifique et éthique.';
}
const chatWindow = document.getElementById('chat-window');
function sendChat(question) {
  if (!question.trim()) return;
  chatWindow.insertAdjacentHTML('beforeend', `<div class="chat-message user">${question.replace(/[<>]/g, '')}</div>`);
  const reply = respond(question);
  window.setTimeout(() => {
    chatWindow.insertAdjacentHTML('beforeend', `<div class="chat-message assistant">${reply}</div>`);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }, 180);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}
document.getElementById('chat-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = document.getElementById('chat-input');
  sendChat(input.value);
  input.value = '';
});
document.querySelectorAll('.chat-suggestions button').forEach(button => button.addEventListener('click', () => sendChat(button.textContent)));

const sections = [...document.querySelectorAll('main section[id], section.hero[id]')];
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      document.querySelectorAll('.nav-link').forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
    }
  });
}, { rootMargin: '-35% 0px -55% 0px' });
sections.forEach(section => observer.observe(section));

document.querySelectorAll('[data-museum-route]').forEach(link => {
  link.href = `${import.meta.env.BASE_URL}musee/`;
});
import './style.css';
import './src/casino/casino.css';
import './src/casse/entropie.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import { LithaCoffeeLoader } from '@newera2046/litha-coffee-loader';
import { mountWheel } from './src/casino/wheel.js';
import { createEntropieGame } from './src/casse/entropie.js';
import { observe } from './src/casino/engine.js';
import { byId as catalogueById } from './src/casino/catalogue.js';

const canvas = document.querySelector('.experience-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080f25);
scene.fog = new THREE.FogExp2(0x080f25, 0.018);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(1.1, 0.8, 3.5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.7;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.04;
controls.minDistance = 2.2;
controls.maxDistance = 5;
controls.maxPolarAngle = Math.PI * 0.62;
controls.target.set(0, 0.15, 0);

const ambient = new THREE.HemisphereLight(0x55d6ff, 0x080f25, 1.1);
scene.add(ambient);
const keyLight = new THREE.PointLight(0x55d6ff, 18, 12);
keyLight.position.set(2, 3, 2);
scene.add(keyLight);
const violetLight = new THREE.PointLight(0x8b75db, 12, 10);
violetLight.position.set(-3, 1, -2);
scene.add(violetLight);

/* --- défi Litha Espresso : le loader café, sur un vrai chargement ---------
   `room.glb` est un modèle Draco de ~336 ko, et GLTFLoader expose
   `loaded / total` : c'est le cas « progression réelle de 0 à 100 % » demandé
   par le défi, avec de vraies données plutôt qu'une barre simulée.
   Le composant vient du registre npm (@newera2046/litha-coffee-loader) : il
   ne connaît rien de ce projet, et ce projet ne connaît que son API. */
const coffee = new LithaCoffeeLoader({
  drink: 'espresso',
  messages: [
    'Préparation du musée…',
    'Décompression des archives 2006—2046.',
    'La crema se forme.',
    'Encore quelques secondes avant 2046.',
  ],
  readyMessage: 'Le musée est prêt. Bonne visite !',
  dismissLabel: 'Entrer',
});
coffee.start();
const coffeeProgress = coffee.progressHandler();

/* The original CSS spinner stays as the hard fallback: it is hidden in both
   the success and the failure path, so a failed model never leaves a
   permanent spinner on screen. Do not change that. */
const draco = new DRACOLoader();
draco.setDecoderPath('draco/');
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);
loader.load('models/room.glb', (gltf) => {
  const room = gltf.scene;
  room.scale.setScalar(1.1);
  room.position.set(0.5, -1.25, 0);
  room.rotation.y = -0.35;
  room.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.add(room);
  document.getElementById('loader-wrapper').classList.add('loaded');
  coffee.finish();
}, (event) => {
  if (event.total) coffeeProgress(event.loaded, event.total);
}, () => {
  document.getElementById('loader-wrapper').classList.add('loaded');
  coffee.finish();
});

const stars = new THREE.BufferGeometry();
const positions = [];
for (let i = 0; i < 900; i++) positions.push((Math.random() - 0.5) * 28, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 18 - 4);
stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
const starField = new THREE.Points(stars, new THREE.PointsMaterial({ color: 0x55d6ff, size: 0.012, transparent: true, opacity: 0.55 }));
scene.add(starField);

function animate() {
  requestAnimationFrame(animate);
  starField.rotation.y += 0.00012;
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const periodData = {
  foundations: {
    date: '2006—2026',
    title: 'Les fondations du progrès',
    text: 'Des technologies mobiles à l’intelligence artificielle générative, deux décennies de découvertes ont profondément changé notre manière de communiquer, de soigner et de comprendre le monde.',
    events: [
      { year: '2007', title: 'Le smartphone entre dans une nouvelle ère', detail: 'L’iPhone est annoncé en janvier puis commercialisé aux États-Unis en juin.', status: 'history' },
      { year: '2012', title: 'Une particule compatible avec le boson de Higgs', detail: 'Le CERN annonce l’observation d’une nouvelle particule dans les expériences ATLAS et CMS.', status: 'history' },
      { year: '2015', title: 'L’Accord de Paris sur le climat', detail: 'Près de 200 parties adoptent un accord mondial pour limiter le réchauffement climatique.', status: 'history' },
      { year: '2020', title: 'Premières autorisations de vaccins contre la COVID-19', detail: 'Des vaccins sont autorisés dans plusieurs pays après une mobilisation scientifique sans précédent.', status: 'history' },
      { year: '2021', title: 'Le télescope James-Webb prend son envol', detail: 'Le télescope spatial est lancé le 25 décembre pour observer les premières galaxies et les exoplanètes.', status: 'history' },
      { year: '2022', title: 'Les premières images du télescope Webb', detail: 'La NASA et ses partenaires dévoilent les premières images scientifiques en couleur du télescope.', status: 'history' },
      { year: '2023', title: 'L’IA générative se diffuse auprès du grand public', detail: 'Les assistants génératifs entrent rapidement dans les usages quotidiens, créatifs et professionnels.', status: 'history' },
      { year: '2024', title: 'Un signal d’alerte climatique mondial', detail: 'Copernicus confirme 2024 comme l’année la plus chaude enregistrée dans ses relevés.', status: 'history' },
    ],
  },
  acceleration: {
    date: '2026—2036',
    title: 'L’accélération de l’innovation',
    text: 'Une période prospective où la recherche, les infrastructures et les décisions collectives pourraient accélérer les transitions énergétiques, médicales et numériques.',
    events: [
      { year: '2027', title: 'Des assistants de recherche interconnectés', detail: 'Des institutions pilotes partagent des outils d’aide à la recherche sous contrôle humain.', status: 'future' },
      { year: '2028', title: 'Des quartiers testent des réseaux énergétiques flexibles', detail: 'Stockage local et demande ajustable coordonnent mieux la production renouvelable.', status: 'future' },
      { year: '2030', title: 'La prévention devient plus personnalisée', detail: 'Des services de santé expérimentent des parcours préventifs adaptés aux besoins individuels.', status: 'future' },
      { year: '2032', title: 'Des matériaux conçus pour être réemployés', detail: 'Le design circulaire pourrait faciliter la réparation, le réemploi et le recyclage des produits.', status: 'future' },
      { year: '2034', title: 'La coopération robotique s’étend dans l’espace', detail: 'Des missions robotiques coordonnées pourraient préparer de nouvelles explorations lunaires.', status: 'future' },
      { year: '2036', title: 'Une charte commune pour les données sensibles', detail: 'Des accords internationaux pourraient renforcer la transparence et les droits des personnes.', status: 'future' },
    ],
  },
  horizons: {
    date: '2036—2046',
    title: 'Les horizons du futur',
    text: 'Ces repères imaginaires invitent à réfléchir aux futurs possibles : des villes régénératives, une mémoire collective accessible et une exploration spatiale plus responsable.',
    events: [
      { year: '2037', title: 'Des villes restaurent les écosystèmes urbains', detail: 'Des corridors de biodiversité et des bâtiments sobres pourraient redessiner certains quartiers.', status: 'future' },
      { year: '2039', title: 'Une archive mondiale des récits humains', detail: 'Des collections ouvertes pourraient préserver les témoignages de communautés du monde entier.', status: 'future' },
      { year: '2041', title: 'Des habitats expérimentent les boucles fermées', detail: 'Des prototypes spatiaux et terrestres testent le réemploi de l’eau, de l’air et des matériaux.', status: 'future' },
      { year: '2043', title: 'Un accord pour protéger les environnements spatiaux', detail: 'Des règles partagées pourraient limiter les débris et préserver les sites d’exploration.', status: 'future' },
      { year: '2045', title: 'Des savoirs transmis entre générations', detail: 'Des outils accessibles pourraient relier archives, apprentissage et mémoire culturelle.', status: 'future' },
      { year: '2046', title: 'Une capsule pour les générations futures', detail: 'Le musée imagine une collection collaborative de messages et de découvertes à transmettre.', status: 'future' },
    ],
  },
};
function renderPeriod(key) {
  const data = periodData[key];
  const eventCards = data.events.map(event => `
    <article class="timeline-event" data-status="${event.status}">
      <strong class="event-year">${event.year}</strong>
      <div class="event-copy">
        <div class="event-heading">
          <h4>${event.title}</h4>
          <span class="event-status">${event.status === 'history' ? 'Archive' : 'Prospective'}</span>
        </div>
        <p>${event.detail}</p>
      </div>
    </article>
  `).join('');
  document.getElementById('timeline-panel').innerHTML = `
    <div class="timeline-intro">
      <small>${data.date}</small>
      <h3>${data.title}</h3>
      <p>${data.text}</p>
      <div class="timeline-legend">
        <span class="legend-history">Événement historique</span>
        <span class="legend-future">Scénario imaginaire</span>
      </div>
    </div>
    <div class="timeline-events">${eventCards}</div>
  `;
}
renderPeriod('foundations');
const PERIOD_TO_CATALOGUE = {
  foundations: 'period-foundations', acceleration: 'period-acceleration', horizons: 'period-horizons',
};
document.querySelectorAll('.period').forEach(button => button.addEventListener('click', () => {
  const periodEntry = catalogueById[PERIOD_TO_CATALOGUE[button.dataset.period]];
  if (periodEntry) observe(periodEntry, 'exhibit');
  const eventCount = periodData[button.dataset.period].events.length;
  button.querySelector('.period-count').textContent = `${eventCount} repères`;
  document.querySelectorAll('.period').forEach(item => { item.classList.remove('active'); item.setAttribute('aria-selected', 'false'); });
  button.classList.add('active');
  button.setAttribute('aria-selected', 'true');
  renderPeriod(button.dataset.period);
}));
document.querySelectorAll('.period').forEach(button => {
  button.insertAdjacentHTML('beforeend', `<span class="period-count">${periodData[button.dataset.period].events.length} repères</span>`);
});

const modalContent = {
  mission: ['NOTRE MANIFESTE', 'Préserver la mémoire du progrès', 'NEW ERA 2046 rassemble les réussites humaines avec une lecture exigeante : conserver les faits, expliquer leur contexte et ouvrir le débat sur les choix futurs.'],
  ai: ['SALLE 01', 'Intelligence artificielle', 'Cette salle explore les systèmes capables d’aider à apprendre, créer, diagnostiquer et transformer le travail. Une présentation conceptuelle et non vérifiée pour chaque exposition.'],
  health: ['SALLE 02', 'Santé & médecine', 'Médecine personnalisée, diagnostic assisté et recherche collaborative : une immersion dans les inventions qui pourraient prolonger une vie saine.'],
  space: ['SALLE 03', 'Exploration spatiale', 'Des missions robotiques aux habitats lunaires prospectifs, découvrez les étapes imaginées et historiques de notre présence hors de la Terre.'],
  earth: ['SALLE 04', 'Environnement & énergie', 'Énergies renouvelables, agriculture régénérative et économie circulaire : les pistes technologiques conçues pour préserver le vivant.'],
  ideal: ['SCÉNARIO PROSPECTIF', 'Futur idéal', 'Une société inclusive utilise les technologies pour réduire les inégalités, régénérer les écosystèmes et garantir l’accès à la santé et à l’éducation.'],
  realistic: ['SCÉNARIO PROSPECTIF', 'Futur réaliste', 'Les progrès arrivent par étapes, avec des écarts persistants mais une amélioration continue des services publics, du travail et des infrastructures.'],
  critical: ['SCÉNARIO PROSPECTIF', 'Futur critique', 'Une automatisation mal encadrée, des données concentrées et une fracture numérique obligent l’humanité à repenser ses institutions.']
};
const modal = document.getElementById('museum-modal');
function openModal(key) {
  const [eyebrow, title, text] = modalContent[key];
  document.getElementById('modal-content').innerHTML = `<p class="eyebrow">${eyebrow}</p><h2 id="modal-title">${title}</h2><p>${text}</p><div class="modal-facts"><span>Statut</span><strong>Expérience conceptuelle</strong></div>`;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  document.getElementById('modal-close').focus();
}
function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('modal-open'); }
/* Every real interaction on this page feeds the recommender behind the wheel
   (défi Casino). The ids map onto catalogue.js entries; anything without a
   catalogue entry — the manifesto, for instance — is simply not observed. */
const MODAL_TO_CATALOGUE = {
  ai: 'room-ai', health: 'room-health', space: 'room-space', earth: 'room-earth',
  ideal: 'scenario-ideal', realistic: 'scenario-realistic', critical: 'scenario-critical',
};
function observeModal(key) {
  const entry = catalogueById[MODAL_TO_CATALOGUE[key]];
  if (entry) observe(entry, key.startsWith('scenario') || MODAL_TO_CATALOGUE[key]?.startsWith('scenario') ? 'exhibit' : 'room');
}

document.querySelectorAll('[data-modal]').forEach(button => button.addEventListener('click', () => {
  observeModal(button.dataset.modal);
  openModal(button.dataset.modal);
}));
document.getElementById('mission-button').addEventListener('click', () => openModal('mission'));
document.getElementById('modal-close').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });

const menuToggle = document.getElementById('menu-toggle');
const navigation = document.getElementById('museum-nav');
menuToggle.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  menuToggle.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.museum-nav a').forEach(link => link.addEventListener('click', () => {
  navigation.classList.remove('open');
  menuToggle.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

const chatReplies = [
  ['invention', 'Les réponses varient selon les critères, mais l’informatique personnelle et les réseaux numériques ont profondément transformé notre quotidien.'],
  ['médecine', 'En 2046, une trajectoire prospective associe médecine personnalisée, prévention assistée et protection renforcée des données médicales.'],
  ['spatial', 'Les grandes étapes incluent les premiers pas sur la Lune, les observatoires orbitaux et, prospectivement, les habitats lunaires.'],
];
function respond(question) {
  const lower = question.toLowerCase();
  const match = chatReplies.find(([key]) => lower.includes(key));
  return match ? match[1] : 'Cette question ouvre une nouvelle piste d’archives. Dans cette expérience simulée, je relie toujours chaque découverte à son contexte humain, scientifique et éthique.';
}
const chatWindow = document.getElementById('chat-window');
function sendChat(question) {
  if (!question.trim()) return;
  chatWindow.insertAdjacentHTML('beforeend', `<div class="chat-message user">${question.replace(/[<>]/g, '')}</div>`);
  const reply = respond(question);
  window.setTimeout(() => {
    chatWindow.insertAdjacentHTML('beforeend', `<div class="chat-message assistant">${reply}</div>`);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }, 180);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}
document.getElementById('chat-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = document.getElementById('chat-input');
  sendChat(input.value);
  input.value = '';
});
document.querySelectorAll('.chat-suggestions button').forEach(button => button.addEventListener('click', () => sendChat(button.textContent)));

const sections = [...document.querySelectorAll('main section[id], section.hero[id]')];
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      document.querySelectorAll('.nav-link').forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
    }
  });
}, { rootMargin: '-35% 0px -55% 0px' });
sections.forEach(section => observer.observe(section));

document.querySelectorAll('[data-collection-route]').forEach(link => {
  link.href = `${import.meta.env.BASE_URL}collection/`;
});

/* --- défi « All in sur l'expérience utilisateur » : la roue des mémoires --- */
mountWheel(document.getElementById('roulette-root'), { base: import.meta.env.BASE_URL });

/* --- défi Capgemini « Casse-site » : Entropie 2046 ------------------------ */
const entropie = createEntropieGame();
document.getElementById('entropie-start').addEventListener('click', () => entropie.start());

/* A spin can send the visitor to a timeline period or a Future Lab scenario;
   `?focus=` opens the right one on arrival. */
const focus = new URLSearchParams(location.search).get('focus');
if (focus) {
  const period = document.querySelector(`.period[data-period="${CSS.escape(focus)}"]`);
  if (period) period.click();
  else if (modalContent[focus]) openModal(focus);
}

document.querySelectorAll('[data-museum-route]').forEach(link => {
  link.href = `${import.meta.env.BASE_URL}musee/`;
});
