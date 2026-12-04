/**
 * Salles intérieures du musée : on franchit une porte et l'on arrive dans
 * une galerie de zones, une par innovation. Un guide-hologramme accompagne
 * le visiteur ; les flèches (ou ← →) font passer d'une zone à l'autre.
 *
 * Chaque salle est construite à la première visite puis réutilisée.
 */

import * as THREE from 'three';
import gsap from 'gsap';
import * as artifacts from './artifacts.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createHoloGuide, createProjector, updateHolograms } from './hologram.js';
import { loadHumanAssets, createHuman } from './human.js';
import { ROOMS } from './zones.js';

const ORIGIN = new THREE.Vector3(0, 0, -120); // loin de la galerie centrale
const SPACING = 10;
const PEDESTAL_HEIGHT = 0.9;
const PEDESTAL_RADIUS = 1.6;
const CASE_HEIGHT = 3.1;

const $ = id => document.getElementById(id);

function signTexture(zone, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  const hex = `#${new THREE.Color(color).getHexString()}`;
  c.font = '700 260px Syne, sans-serif';
  c.textAlign = 'center';
  c.lineWidth = 3;
  c.strokeStyle = `${hex}aa`;
  c.strokeText(zone.year, 512, 290);
  c.fillStyle = '#ffffff';
  c.font = '600 56px Syne, sans-serif';
  c.fillText(zone.title, 512, 400, 960);
  c.fillStyle = hex;
  c.font = '600 26px "DM Sans", sans-serif';
  c.fillText(zone.tag === 'vision' ? 'VISION · SCÉNARIO IMAGINÉ' : 'FAIT HISTORIQUE', 512, 456);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Guide de la salle : un hologramme simplifié s'affiche tout de suite, puis
 * il est remplacé par l'hologramme humain dès que le modèle 3D est chargé.
 */
function createRoomGuide(color) {
  const root = new THREE.Group();
  const fallback = createHoloGuide(color);
  root.add(fallback.object);
  let impl = fallback;
  let speaking = false;

  loadHumanAssets().then(assets => {
    const human = createHuman(assets, { mode: 'hologram', color, height: 2.55 });
    human.object.position.y = 0.17;
    const light = new THREE.PointLight(color, 3, 6);
    light.position.set(0, 2.3, 1);
    root.remove(fallback.object);
    root.add(createProjector(color, 0.6), human.object, light);
    impl = human;
    impl.setSpeaking(speaking);
  }).catch(error => console.warn('Guide humain indisponible : hologramme simplifié conservé.', error));

  return {
    object: root,
    setSpeaking(on) { speaking = on; impl.setSpeaking(on); },
    setPhase(value) { impl.setPhase(value); },
    update(elapsed) { impl.update(elapsed); },
  };
}

/** Réduit un objet pour qu'il tienne dans sa vitrine. */
function fitInCase(object, radius, height) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const horizontal = Math.max(Math.abs(box.min.x), box.max.x, Math.abs(box.min.z), box.max.z) * 1.1;
  const factor = Math.min(1, radius / horizontal, height / Math.max(0.01, box.max.y));
  object.scale.multiplyScalar(factor);
}

function buildRoom(roomId, exhibit) {
  const data = ROOMS[roomId];
  const color = exhibit.color;
  const group = new THREE.Group();
  group.position.copy(ORIGIN);
  group.visible = false;

  const length = (data.zones.length - 1) * SPACING + 18;
  const startX = -9;
  const centerX = startX + length / 2;

  // Coque de la salle
  const wall = new THREE.MeshStandardMaterial({ color: 0x070d1d, roughness: 0.85, metalness: 0.15 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(length, 20), new THREE.MeshStandardMaterial({ color: 0x060b18, roughness: 0.16, metalness: 0.75, envMapIntensity: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(centerX, 0, 2);
  floor.receiveShadow = true;
  const ceiling = floor.clone();
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 7.5;
  ceiling.material = wall;
  group.add(floor, ceiling);
  [[0, -5, length], [Math.PI, 12, length]].forEach(([rot, z, w]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, 7.5), wall);
    panel.rotation.y = rot;
    panel.position.set(centerX, 3.75, z);
    group.add(panel);
  });
  [[Math.PI / 2, startX], [-Math.PI / 2, startX + length]].forEach(([rot, x]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(17, 7.5), wall);
    panel.rotation.y = rot;
    panel.position.set(x, 3.75, 3.5);
    group.add(panel);
  });

  // Lignes lumineuses : chemin au sol et frise au plafond
  const neon = new THREE.MeshBasicMaterial({ color });
  const path = new THREE.Mesh(new THREE.BoxGeometry(length - 4, 0.02, 0.05), neon);
  path.position.set(centerX, 0.01, 3.2);
  const frieze = path.clone();
  frieze.position.set(centerX, 7.2, -4.9);
  group.add(path, frieze);
  for (let x = startX + 2; x < startX + length - 1; x += 3) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 6.8, 0.04), new THREE.MeshBasicMaterial({ color: 0x1b2c50 }));
    strip.position.set(x, 3.75, -4.95);
    group.add(strip);
  }

  // Poussière lumineuse en suspension
  const dustCount = 260;
  const positions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    positions[i * 3] = startX + Math.random() * length;
    positions[i * 3 + 1] = Math.random() * 7;
    positions[i * 3 + 2] = -4 + Math.random() * 14;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color, size: 0.05, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(dust);

  // Zones
  const pedestalMaterial = new THREE.MeshStandardMaterial({ color: 0x0f1a33, roughness: 0.22, metalness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.1,
    envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1,
  });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a75a, metalness: 1, roughness: 0.25 });
  const zones = data.zones.map((zone, index) => {
    const x = index * SPACING;
    const zoneGroup = new THREE.Group();
    zoneGroup.position.x = x;
    group.add(zoneGroup);

    const isVision = zone.tag === 'vision';
    const zoneColor = isVision ? 0xb69bff : color;
    if (isVision) {
      zoneGroup.add(createProjector(zoneColor, PEDESTAL_RADIUS));
    } else {
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(PEDESTAL_RADIUS, PEDESTAL_RADIUS + 0.15, PEDESTAL_HEIGHT, 64), pedestalMaterial);
      pedestal.position.y = PEDESTAL_HEIGHT / 2;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(PEDESTAL_RADIUS + 0.02, 0.025, 8, 96), neon);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = PEDESTAL_HEIGHT;
      // Vitrine de verre, cerclée de laiton
      const vitrine = new THREE.Mesh(new THREE.CylinderGeometry(PEDESTAL_RADIUS - 0.05, PEDESTAL_RADIUS - 0.05, CASE_HEIGHT, 64, 1, true), glass);
      vitrine.position.y = PEDESTAL_HEIGHT + CASE_HEIGHT / 2;
      vitrine.renderOrder = 2;
      const lid = new THREE.Mesh(new THREE.TorusGeometry(PEDESTAL_RADIUS - 0.05, 0.035, 8, 96), brass);
      lid.rotation.x = Math.PI / 2;
      lid.position.y = PEDESTAL_HEIGHT + CASE_HEIGHT;
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.03), brass);
      plaque.position.set(0, PEDESTAL_HEIGHT * 0.55, PEDESTAL_RADIUS + 0.1);
      plaque.rotation.x = -0.2;
      zoneGroup.add(pedestal, ring, vitrine, lid, plaque);
    }

    const build = artifacts[zone.model];
    const artifact = build();
    if (!isVision) fitInCase(artifact.object, PEDESTAL_RADIUS - 0.25, CASE_HEIGHT - 0.25);
    const holder = new THREE.Group();
    holder.position.y = isVision ? 0.2 : PEDESTAL_HEIGHT;
    holder.add(artifact.object);
    zoneGroup.add(holder);

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: signTexture(zone, zoneColor), transparent: true, depthWrite: false }));
    sign.position.set(0, 4.9, -4.8);
    zoneGroup.add(sign);

    // Faisceau lumineux tombant du plafond + projecteur
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, PEDESTAL_RADIUS + 0.4, 7.5 - PEDESTAL_HEIGHT, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: zoneColor, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    shaft.position.y = PEDESTAL_HEIGHT + (7.5 - PEDESTAL_HEIGHT) / 2;
    const spot = new THREE.SpotLight(0xffffff, 2.2, 14, 0.42, 0.6, 1.2);
    spot.position.set(0, 7.4, 1.2);
    spot.target.position.set(0, PEDESTAL_HEIGHT, 0);
    const fill = new THREE.PointLight(zoneColor, 4, 9);
    fill.position.set(0.5, 4.5, 2.5);
    zoneGroup.add(shaft, spot, spot.target, fill);

    return { x, artifact, holder };
  });

  const guide = createRoomGuide(color);
  group.add(guide.object);

  return {
    group,
    data,
    zones,
    guide,
    update(elapsed, current) {
      zones.forEach((zone, i) => {
        // On n'anime que les zones proches, pour la fluidité
        if (Math.abs(i - current) > 1) return;
        zone.artifact.update?.(elapsed);
        if (zone.artifact.spin !== false) zone.holder.rotation.y = elapsed * 0.35;
      });
      guide.update(elapsed);
      dust.position.y = Math.sin(elapsed * 0.25) * 0.2;
    },
  };
}

/**
 * @param {object} deps
 * @param {THREE.Scene} deps.scene
 * @param {THREE.Camera} deps.camera
 * @param {object} deps.controls OrbitControls
 * @param {Function} deps.moveTo (position, target, duration) → animation caméra
 * @param {Function} deps.say (texte) → fait parler le guide
 * @param {THREE.Object3D[]} deps.hideWhenInside objets de la galerie à masquer
 * @param {Function} deps.onChallenge (roomId) → ouvre la Table du Bluff
 * @param {Function} deps.onExit (roomId) → retour devant la porte
 */
export function createInteriors({ scene, renderer, camera, controls, moveTo, say, hideWhenInside, onChallenge, onExit }) {
  const built = new Map();
  // Reflets réalistes (métal, verre) dans les salles : environnement de studio précalculé
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const el = {
    ui: $('room-ui'),
    fade: $('room-fade'),
    kicker: $('room-kicker'),
    title: $('room-title'),
    dots: $('room-dots'),
    prev: $('room-prev'),
    next: $('room-next'),
    exit: $('room-exit'),
    tag: $('zone-tag'),
    year: $('zone-year'),
    name: $('zone-title'),
    who: $('zone-who'),
    text: $('zone-text'),
    facts: $('zone-facts'),
    counter: $('zone-counter'),
    guideName: $('zone-guide'),
    replay: $('zone-replay'),
    challenge: $('zone-challenge'),
  };

  let active = null; // { roomId, exhibit, room, index }
  let busy = false;

  const fade = on => new Promise(resolve => {
    el.fade.classList.toggle('on', on);
    setTimeout(resolve, 450);
  });

  function cameraFor(index) {
    const x = ORIGIN.x + index * SPACING;
    return {
      // Cadrage décalé : l'innovation à droite de la fiche, le guide à côté
      position: { x: x - 2.4, y: 3.2, z: ORIGIN.z + 8.4 },
      target: { x: x - 1.0, y: 2.3, z: ORIGIN.z },
    };
  }

  function placeGuide(index) {
    active.room.guide.object.position.set(index * SPACING + 3.1, 0, 1.6);
    active.room.guide.object.rotation.y = -0.45;
  }

  function renderZone(announce = true) {
    const { room, index, exhibit, roomId } = active;
    const zone = room.data.zones[index];
    el.tag.textContent = zone.tag === 'vision' ? 'VISION · SCÉNARIO IMAGINÉ' : 'FAIT HISTORIQUE';
    el.tag.dataset.tag = zone.tag;
    el.year.textContent = zone.year;
    el.name.textContent = zone.title;
    el.who.textContent = zone.who;
    el.text.textContent = zone.speech;
    el.facts.replaceChildren(...zone.facts.map(fact => Object.assign(document.createElement('li'), { textContent: fact })));
    el.counter.textContent = `ZONE ${String(index + 1).padStart(2, '0')} / ${String(room.data.zones.length).padStart(2, '0')}`;
    el.prev.disabled = index === 0;
    el.next.disabled = index === room.data.zones.length - 1;
    el.prev.setAttribute('aria-label', index > 0 ? `Zone précédente : ${room.data.zones[index - 1].title}` : 'Première zone');
    el.next.setAttribute('aria-label', index < room.data.zones.length - 1 ? `Zone suivante : ${room.data.zones[index + 1].title}` : 'Dernière zone');
    el.dots.querySelectorAll('button').forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    el.challenge.innerHTML = roomId === 'ai'
      ? 'Table centrale du Bluff <span aria-hidden="true">♠</span>'
      : `Défier ${room.data.guide} au Bluff <span aria-hidden="true">♠</span>`;
    el.ui.style.setProperty('--room-color', `#${new THREE.Color(exhibit.color).getHexString()}`);
    if (announce) say(zone.speech);
  }

  function renderDots() {
    const { room } = active;
    el.dots.replaceChildren(...room.data.zones.map((zone, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.title = `${zone.year} · ${zone.title}`;
      dot.setAttribute('aria-label', `Aller à la zone ${i + 1} : ${zone.title}`);
      dot.innerHTML = `<span>${zone.year}</span>`;
      dot.addEventListener('click', () => goTo(i));
      return dot;
    }));
  }

  async function enter(roomId, exhibit) {
    if (busy || !ROOMS[roomId]) return;
    busy = true;
    window.speechSynthesis?.cancel();
    await fade(true);

    if (active) active.room.group.visible = false;
    if (!built.has(roomId)) {
      const room = buildRoom(roomId, exhibit);
      scene.add(room.group);
      built.set(roomId, room);
    }
    const room = built.get(roomId);
    active = { roomId, exhibit, room, index: 0 };
    hideWhenInside.forEach(object => { object.visible = false; });
    scene.environment = environment;
    room.group.visible = true;
    placeGuide(0);

    // Entrée : la caméra part un peu en arrière puis avance vers la 1re zone
    const view = cameraFor(0);
    camera.position.set(view.position.x - 3, view.position.y + 0.6, view.position.z + 3);
    controls.target.set(view.target.x, view.target.y, view.target.z);
    controls.update();

    el.kicker.textContent = `SALLE ${exhibit.number} · ${exhibit.short}`;
    el.title.textContent = exhibit.title;
    el.guideName.textContent = room.data.guide;
    renderDots();
    renderZone(false);
    document.body.classList.add('in-room');
    el.ui.classList.add('open');
    el.ui.setAttribute('aria-hidden', 'false');

    await fade(false);
    moveTo(view.position, view.target, 1.6);
    say(`${room.data.intro} ${room.data.zones[0].speech}`);
    busy = false;
    el.next.focus({ preventScroll: true });
  }

  function goTo(index) {
    if (!active || busy) return;
    const count = active.room.data.zones.length;
    const target = Math.max(0, Math.min(count - 1, index));
    if (target === active.index) return;
    active.index = target;

    // L'hologramme se désagrège, se déplace, puis se reforme dans la nouvelle zone
    const { guide } = active.room;
    const phase = { value: 1 };
    gsap.killTweensOf(phase);
    gsap.timeline()
      .to(phase, { value: 0, duration: 0.35, ease: 'power2.in', onUpdate: () => guide.setPhase(phase.value) })
      .add(() => placeGuide(target))
      .to(phase, { value: 1, duration: 0.6, delay: 0.5, ease: 'power2.out', onUpdate: () => guide.setPhase(phase.value) });

    const view = cameraFor(target);
    moveTo(view.position, view.target, 1.4);
    renderZone(true);
  }

  async function exit({ silent = false } = {}) {
    if (!active || busy) return;
    busy = true;
    const { roomId, room } = active;
    window.speechSynthesis?.cancel();
    room.guide.setSpeaking(false);
    if (!silent) await fade(true);
    room.group.visible = false;
    scene.environment = null;
    hideWhenInside.forEach(object => { object.visible = true; });
    document.body.classList.remove('in-room');
    el.ui.classList.remove('open');
    el.ui.setAttribute('aria-hidden', 'true');
    active = null;
    busy = false;
    onExit(roomId, silent);
    if (!silent) await fade(false);
  }

  el.prev.addEventListener('click', () => goTo(active.index - 1));
  el.next.addEventListener('click', () => goTo(active.index + 1));
  el.exit.addEventListener('click', () => exit());
  el.replay.addEventListener('click', () => active && say(active.room.data.zones[active.index].speech));
  el.challenge.addEventListener('click', () => active && onChallenge(active.roomId));

  return {
    enter,
    exit,
    goTo,
    isActive: () => Boolean(active),
    activeRoom: () => active?.roomId ?? null,
    hasRoom: roomId => Boolean(ROOMS[roomId]),
    setSpeaking(on) {
      el.ui.classList.toggle('speaking', Boolean(on && active));
      active?.room.guide.setSpeaking(on);
    },
    /** Navigation clavier : ← → pour les zones, Échap pour sortir. */
    handleKey(event) {
      if (!active) return false;
      if (event.key === 'ArrowRight') goTo(active.index + 1);
      else if (event.key === 'ArrowLeft') goTo(active.index - 1);
      else if (event.key === 'Escape') exit();
      else return false;
      return true;
    },
    update(elapsed) {
      updateHolograms(elapsed);
      if (active) active.room.update(elapsed, active.index);
    },
  };
}
