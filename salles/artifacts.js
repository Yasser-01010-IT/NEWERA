/**
 * Modèles 3D des innovations, construits en code (aucun fichier à charger).
 *
 * Convention : chaque fonction renvoie { object, update?, spin? }.
 *  - object : groupe centré en x/z, posé sur y = 0 (le dessus du socle) ;
 *  - update(elapsed) : animation propre (hélices, rotation de l'hélice d'ADN…) ;
 *  - spin : false pour désactiver la rotation lente de présentation.
 * Les objets historiques sont « matériels » ; les visions du futur sont des
 * hologrammes (voir hologram.js).
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createHoloMaterial } from './hologram.js';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.3, ...extra });
const glow = (color, intensity = 1.2) => std(color, { emissive: color, emissiveIntensity: intensity });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ── Électronique ─────────────────────────────────────────────────────────

/** Transistor (boîtier TO-92 géant) : le composant à la base de toute l'électronique. */
export function transistor() {
  const g = new THREE.Group();
  const epoxy = std(0x14161c, { roughness: 0.6 });
  const body = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.2, 40, 1, false, 0, Math.PI), epoxy, 0, 1.75);
  const face = mesh(new THREE.PlaneGeometry(1.1, 1.2), std(0x1b1e26, { roughness: 0.5 }), 0, 1.75);
  face.rotation.y = -Math.PI / 2; // face plate du boîtier, côté opposé à la partie arrondie
  face.material.side = THREE.DoubleSide;
  face.material.map = canvasTexture(256, 280, (c, w, h) => {
    c.fillStyle = '#1b1e26'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b8c4d6'; c.font = 'bold 44px monospace'; c.textAlign = 'center';
    c.fillText('NPN', w / 2, h / 2 - 10); c.font = '28px monospace'; c.fillText('1947', w / 2, h / 2 + 34);
  });
  g.add(body, face);
  const metal = std(0xd9dde4, { metalness: 0.95, roughness: 0.2 });
  [-0.32, 0, 0.32].forEach(z => g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 10), metal, 0.25, 0.6, z)));
  // Électrons qui circulent
  const electrons = [];
  for (let i = 0; i < 6; i += 1) {
    const e = mesh(new THREE.SphereGeometry(0.05, 10, 8), glow(0x55d6ff, 2.5));
    electrons.push(e);
    g.add(e);
  }
  return {
    object: g,
    update(t) {
      electrons.forEach((e, i) => {
        const k = (t * 0.6 + i / electrons.length) % 1;
        e.position.set(0.25, 0.05 + k * 1.15, i % 2 ? -0.32 : 0.32);
      });
    },
  };
}

/** Intel 4004 (1971) : boîtier céramique blanc, 16 broches dorées. */
export function microchip() {
  const g = new THREE.Group();
  const body = mesh(new THREE.BoxGeometry(2.4, 0.22, 0.95), std(0xf1ede4, { roughness: 0.55, metalness: 0.05 }), 0, 1.2);
  const top = mesh(new THREE.PlaneGeometry(2.36, 0.91), new THREE.MeshStandardMaterial({ roughness: 0.5 }), 0, 1.312);
  top.rotation.x = -Math.PI / 2;
  top.material.map = canvasTexture(512, 200, (c, w, h) => {
    c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c99a2e'; c.fillRect(w / 2 - 40, h / 2 - 34, 80, 68);
    c.fillStyle = '#7a5a12'; c.fillRect(w / 2 - 22, h / 2 - 18, 44, 36);
    c.fillStyle = '#2b2b2b'; c.font = 'bold 30px sans-serif';
    c.fillText('intel', 26, 50); c.font = '26px monospace'; c.fillText('C4004', 26, 160);
    c.fillText('2300 transistors', w - 260, 160);
  });
  g.add(body, top);
  const gold = std(0xe2b84a, { metalness: 1, roughness: 0.25 });
  for (let i = 0; i < 8; i += 1) {
    const x = -1.05 + i * 0.3;
    for (const side of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.1, 0.04, 0.22), gold, x, 1.16, side * 0.58));
      g.add(mesh(new THREE.BoxGeometry(0.1, 0.42, 0.04), gold, x, 0.95, side * 0.68));
    }
  }
  g.rotation.x = 0.35;
  return { object: g };
}

/** Smartphone (2007) : écran tactile d'icônes. */
export function smartphone() {
  const g = new THREE.Group();
  const shell = mesh(new RoundedBoxGeometry(1.15, 2.2, 0.13, 6, 0.14), std(0x15161a, { metalness: 0.7, roughness: 0.25 }), 0, 1.6);
  const screen = mesh(new THREE.PlaneGeometry(0.98, 1.55), new THREE.MeshBasicMaterial(), 0, 1.66, 0.067);
  screen.material.map = canvasTexture(256, 400, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#163a7a'); bg.addColorStop(1, '#05091a');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    const colors = ['#4cd964', '#ff9500', '#5ac8fa', '#ff2d55', '#ffcc00', '#af52de', '#34aadc', '#ff3b30'];
    for (let i = 0; i < 16; i += 1) {
      c.fillStyle = colors[i % colors.length];
      const x = 22 + (i % 4) * 58;
      const y = 50 + Math.floor(i / 4) * 70;
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y, 42, 42, 10); else c.rect(x, y, 42, 42);
      c.fill();
    }
    c.fillStyle = '#fff'; c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('9:41', w / 2, 28);
  });
  const button = mesh(new THREE.CircleGeometry(0.07, 24), std(0x2a2b30), 0, 0.72, 0.067);
  g.add(shell, screen, button);
  g.rotation.x = -0.12;
  return { object: g };
}

/** Profil latéral de voiture de sport, extrudé (réutilisé pour la Tesla volante). */
function carBody(material) {
  const s = new THREE.Shape();
  s.moveTo(-1.85, 0.28);
  s.lineTo(-1.9, 0.55);
  s.quadraticCurveTo(-1.6, 0.72, -1.1, 0.74);
  s.lineTo(-0.35, 0.8);
  s.quadraticCurveTo(0.05, 1.12, 0.45, 1.12);
  s.quadraticCurveTo(0.95, 1.1, 1.2, 0.8);
  s.quadraticCurveTo(1.75, 0.74, 1.88, 0.55);
  s.lineTo(1.85, 0.28);
  s.lineTo(-1.85, 0.28);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 4, curveSegments: 18 });
  geometry.translate(0, 0, -0.7);
  return mesh(geometry, material);
}

function wheels(group, material) {
  for (const x of [-1.15, 1.2]) {
    for (const z of [-0.78, 0.78]) {
      const wheel = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 28), material, x, 0.33, z);
      wheel.rotation.x = Math.PI / 2;
      group.add(wheel);
    }
  }
}

/** Tesla Roadster (2008) et sa batterie lithium-ion. */
export function roadster() {
  const g = new THREE.Group();
  g.add(carBody(std(0xb3141f, { metalness: 0.75, roughness: 0.22 })));
  const glass = mesh(new THREE.BoxGeometry(0.9, 0.26, 1.3), std(0x0b1220, { metalness: 0.9, roughness: 0.05 }), 0.42, 0.98, 0);
  g.add(glass);
  wheels(g, std(0x111111, { roughness: 0.8 }));
  for (const z of [-0.5, 0.5]) g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), glow(0xfff4d6, 2), 1.92, 0.55, z));
  // Cellules de batterie lumineuses sous le plancher
  const cells = new THREE.Group();
  const cellMaterial = glow(0x6ee7ff, 0.9);
  for (let x = 0; x < 9; x += 1) {
    for (let z = 0; z < 4; z += 1) {
      const cell = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), cellMaterial, -1 + x * 0.25, 0.14, -0.45 + z * 0.3);
      cells.add(cell);
    }
  }
  g.add(cells);
  g.scale.setScalar(0.85);
  return {
    object: g,
    update(t) { cellMaterial.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.4; },
  };
}

/** Puce d'IA / carte graphique : le moteur des grands modèles. */
export function aiChip() {
  const g = new THREE.Group();
  const board = mesh(new THREE.BoxGeometry(2.6, 0.08, 1.3), std(0x0f5132, { roughness: 0.6 }), 0, 1.2);
  const traces = mesh(new THREE.PlaneGeometry(2.56, 1.26), new THREE.MeshBasicMaterial({ transparent: true }), 0, 1.245);
  traces.rotation.x = -Math.PI / 2;
  traces.material.map = canvasTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255, 210, 120, .55)'; c.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const y = 10 + i * 6;
      c.beginPath(); c.moveTo(0, y); c.lineTo(160 + (i % 7) * 10, y); c.lineTo(200 + (i % 5) * 8, h / 2); c.stroke();
    }
  });
  const die = mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), glow(0x76b900, 1.6), -0.2, 1.27, 0);
  g.add(board, traces, die);
  const memoryMaterial = std(0x1d1d22, { metalness: 0.6 });
  [[-0.75, -0.35], [-0.75, 0.35], [0.35, -0.35], [0.35, 0.35]].forEach(([x, z]) => g.add(mesh(new THREE.BoxGeometry(0.28, 0.05, 0.28), memoryMaterial, x, 1.27, z)));
  const fins = std(0xaeb6c2, { metalness: 0.9, roughness: 0.3 });
  for (let i = 0; i < 9; i += 1) g.add(mesh(new THREE.BoxGeometry(0.03, 0.35, 1.1), fins, 0.7 + i * 0.07, 1.45, 0));
  const fan = new THREE.Group();
  fan.position.set(1.0, 1.66, 0);
  const bladeMaterial = std(0x22252b);
  for (let i = 0; i < 7; i += 1) {
    const blade = mesh(new THREE.BoxGeometry(0.42, 0.02, 0.1), bladeMaterial);
    blade.rotation.y = (i / 7) * Math.PI * 2;
    blade.position.set(Math.cos(blade.rotation.y) * 0.2, 0, -Math.sin(blade.rotation.y) * 0.2);
    fan.add(blade);
  }
  g.add(fan);
  return { object: g, update(t) { fan.rotation.y = t * 9; die.material.emissiveIntensity = 1.2 + Math.sin(t * 5) * 0.5; } };
}

/** Vision 2026 : la Tesla volante, projetée en hologramme. */
export function flyingCar() {
  const g = new THREE.Group();
  const holo = createHoloMaterial(0xb69bff, 1.2);
  const car = new THREE.Group();
  car.add(carBody(holo));
  wheels(car, holo);
  const rotors = [];
  for (const x of [-1.5, 1.5]) {
    for (const z of [-1.25, 1.25]) {
      const duct = mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 40), holo, x, 0.95, z);
      duct.rotation.x = Math.PI / 2;
      const blades = new THREE.Group();
      blades.position.set(x, 0.95, z);
      for (let i = 0; i < 3; i += 1) {
        const blade = mesh(new THREE.BoxGeometry(0.75, 0.015, 0.08), holo);
        blade.rotation.y = (i / 3) * Math.PI;
        blades.add(blade);
      }
      rotors.push(blades);
      car.add(duct, blades);
    }
  }
  // Traînées de poussée sous la voiture
  const thrust = new THREE.MeshBasicMaterial({ color: 0xb69bff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
  rotors.forEach(r => car.add(mesh(new THREE.ConeGeometry(0.38, 0.9, 20, 1, true), thrust, r.position.x, 0.42, r.position.z)));
  car.scale.setScalar(0.8);
  g.add(car);
  return {
    object: g,
    update(t) {
      car.position.y = 0.55 + Math.sin(t * 1.4) * 0.18;
      car.rotation.z = Math.sin(t * 0.9) * 0.04;
      rotors.forEach((r, i) => { r.rotation.y = t * 14 * (i % 2 ? 1 : -1); });
    },
  };
}

// ── Intelligence artificielle ────────────────────────────────────────────

/** Roi d'échecs : Deep Blue bat Kasparov (1997). */
export function chessKing() {
  const g = new THREE.Group();
  const profile = [[0, 0], [0.6, 0], [0.6, 0.12], [0.45, 0.25], [0.32, 0.35], [0.24, 1.1], [0.38, 1.25], [0.2, 1.35], [0.32, 1.65], [0.12, 1.8], [0, 1.8]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const marble = std(0x1a2a52, { metalness: 0.5, roughness: 0.2, emissive: 0x0a1a40, emissiveIntensity: 0.4 });
  g.add(mesh(new THREE.LatheGeometry(profile, 40), marble, 0, 0.3));
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.4, 0.08), marble, 0, 2.28));
  g.add(mesh(new THREE.BoxGeometry(0.28, 0.08, 0.08), marble, 0, 2.32));
  const board = mesh(new THREE.BoxGeometry(1.8, 0.08, 1.8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 0, 0.24);
  board.material.map = canvasTexture(256, 256, (c) => {
    for (let i = 0; i < 64; i += 1) { c.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#1c2a48' : '#c9d3e6'; c.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32); }
  });
  g.add(board);
  return { object: g };
}

/** Plateau de go : AlphaGo bat Lee Sedol (2016). */
export function goBoard() {
  const g = new THREE.Group();
  const board = mesh(new THREE.BoxGeometry(2.2, 0.22, 2.2), std(0xd8a85a, { roughness: 0.7, metalness: 0 }), 0, 1.0);
  const grid = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ transparent: true }), 0, 1.115);
  grid.rotation.x = -Math.PI / 2;
  grid.material.map = canvasTexture(512, 512, (c, w) => {
    c.strokeStyle = '#3b2a12'; c.lineWidth = 2;
    for (let i = 0; i < 19; i += 1) { const p = 12 + i * (w - 24) / 18; c.beginPath(); c.moveTo(p, 12); c.lineTo(p, w - 12); c.moveTo(12, p); c.lineTo(w - 12, p); c.stroke(); }
  });
  g.add(board, grid);
  const black = std(0x111111, { roughness: 0.3 });
  const white = std(0xf4f4f4, { roughness: 0.3 });
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i += 1) {
    const stone = mesh(new THREE.SphereGeometry(0.05, 14, 8), i % 2 ? white : black, -1 + Math.floor(rand() * 19) * (2 / 18), 1.13, -1 + Math.floor(rand() * 19) * (2 / 18));
    stone.scale.y = 0.45;
    g.add(stone);
  }
  g.rotation.x = 0.25;
  return { object: g };
}

/** Bulles de conversation : l'IA générative grand public (2022). */
export function chatBubbles() {
  const g = new THREE.Group();
  const bubble = (text, color, x, y, w) => {
    const b = mesh(new RoundedBoxGeometry(w, 0.5, 0.12, 4, 0.18), glow(color, 0.35), x, y, 0);
    const label = mesh(new THREE.PlaneGeometry(w - 0.16, 0.36), new THREE.MeshBasicMaterial({ transparent: true }), x, y, 0.065);
    label.material.map = canvasTexture(512, 110, (c, cw, ch) => {
      c.fillStyle = '#ffffff'; c.font = '44px sans-serif'; c.textBaseline = 'middle'; c.fillText(text, 16, ch / 2);
    });
    g.add(b, label);
    return b;
  };
  const items = [
    bubble('Explique-moi le transistor', 0x8b75db, 0.35, 2.4, 2.1),
    bubble('Bien sûr ! Imagine un robinet…', 0x1f6fb2, -0.25, 1.75, 2.3),
    bubble('▍', 0x1f6fb2, -0.95, 1.12, 0.6),
  ];
  return { object: g, spin: false, update(t) { items.forEach((b, i) => { b.position.z = Math.sin(t * 1.2 + i) * 0.06; }); } };
}

/** Vision 2040 : réseau de neurones collaboratif, en hologramme. */
export function neuralNet() {
  const g = new THREE.Group();
  const holo = createHoloMaterial(0x55d6ff, 1.3);
  const layers = [4, 6, 6, 3];
  const nodes = layers.map((count, l) => Array.from({ length: count }, (_, i) => new THREE.Vector3(-1.2 + l * 0.8, 0.8 + (i - (count - 1) / 2) * 0.38 + 0.8, 0)));
  nodes.flat().forEach(p => g.add(mesh(new THREE.SphereGeometry(0.1, 16, 12), holo, p.x, p.y, p.z)));
  const points = [];
  for (let l = 0; l < nodes.length - 1; l += 1) nodes[l].forEach(a => nodes[l + 1].forEach(b => points.push(a, b)));
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0x55d6ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending });
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), lineMaterial));
  return { object: g, update(t) { lineMaterial.opacity = 0.2 + Math.abs(Math.sin(t * 2)) * 0.3; } };
}

// ── Santé & médecine ─────────────────────────────────────────────────────

/** Boîte de Petri : la pénicilline de Fleming (1928). */
export function petriDish() {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1 });
  g.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.22, 48, 1, true), glass, 0, 1.1));
  g.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.02, 48), glass, 0, 1.0));
  const agar = mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 48), std(0xe8d48a, { roughness: 0.9, metalness: 0 }), 0, 1.05);
  g.add(agar);
  const mold = mesh(new THREE.SphereGeometry(0.25, 20, 12), std(0x5c8f4a, { roughness: 1 }), 0.25, 1.1, -0.1);
  mold.scale.y = 0.3;
  g.add(mold);
  const halo = mesh(new THREE.RingGeometry(0.3, 0.6, 40), new THREE.MeshBasicMaterial({ color: 0x80e6d3, transparent: true, opacity: 0.35 }), 0.25, 1.1, -0.1);
  halo.rotation.x = -Math.PI / 2;
  g.add(halo);
  const bacteria = std(0xf2f2e8, { roughness: 1 });
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.4;
    const r = 0.7 + (i % 3) * 0.1;
    const b = mesh(new THREE.SphereGeometry(0.06, 8, 6), bacteria, Math.cos(a) * r, 1.1, Math.sin(a) * r);
    b.scale.y = 0.4;
    g.add(b);
  }
  g.rotation.x = 0.45;
  return { object: g };
}

/** Double hélice d'ADN : le génome humain (2003). */
export function dnaHelix() {
  const g = new THREE.Group();
  const helix = new THREE.Group();
  const a = glow(0x80e6d3, 0.8);
  const b = glow(0x8b75db, 0.8);
  const rung = std(0xdfe8f2);
  for (let i = 0; i < 26; i += 1) {
    const y = 0.3 + i * 0.1;
    const angle = i * 0.45;
    const p1 = new THREE.Vector3(Math.cos(angle) * 0.5, y, Math.sin(angle) * 0.5);
    const p2 = p1.clone().multiply(new THREE.Vector3(-1, 1, -1));
    helix.add(mesh(new THREE.SphereGeometry(0.08, 12, 10), a, p1.x, p1.y, p1.z));
    helix.add(mesh(new THREE.SphereGeometry(0.08, 12, 10), b, p2.x, p2.y, p2.z));
    if (i % 2 === 0) {
      const bar = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), rung, 0, y, 0);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -angle;
      helix.add(bar);
    }
  }
  g.add(helix);
  return { object: g, spin: false, update(t) { helix.rotation.y = t * 0.6; } };
}

/** Flacon de vaccin et brin d'ARN messager (2020). */
export function vaccine() {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.3, roughness: 0.05 });
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 32), glass, 0, 1.0));
  g.add(mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.7, 32), glow(0x80e6d3, 0.5), 0, 0.78));
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 32), std(0x9aa5b4, { metalness: 0.9 }), 0, 1.68));
  g.add(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 32), std(0xff6b6b), 0, 1.8));
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.9) * 0.9, 0.6 + i * 0.13, Math.sin(i * 0.9) * 0.9)));
  const strand = mesh(new THREE.TubeGeometry(curve, 120, 0.035, 8), glow(0xffd166, 1.4));
  g.add(strand);
  return { object: g };
}

/** Vision 2040 : nanorobots soignants autour d'une cellule (hologramme). */
export function nanobots() {
  const g = new THREE.Group();
  const holo = createHoloMaterial(0x80e6d3, 1.1);
  g.add(mesh(new THREE.IcosahedronGeometry(0.75, 3), holo, 0, 1.6));
  const bots = [];
  const botHolo = createHoloMaterial(0xffffff, 1.4);
  for (let i = 0; i < 8; i += 1) {
    const bot = mesh(new THREE.OctahedronGeometry(0.11), botHolo);
    bots.push(bot);
    g.add(bot);
  }
  return {
    object: g,
    update(t) {
      bots.forEach((bot, i) => {
        const a = t * (0.8 + i * 0.05) + i;
        bot.position.set(Math.cos(a) * 1.15, 1.6 + Math.sin(a * 1.7) * 0.5, Math.sin(a) * 1.15);
        bot.rotation.y = t * 3;
      });
    },
  };
}

// ── Environnement & énergie ──────────────────────────────────────────────

/** Globe et couche d'ozone : le Protocole de Montréal (1987). */
export function ozoneGlobe() {
  const g = new THREE.Group();
  const earth = mesh(new THREE.SphereGeometry(0.85, 48, 32), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 0, 1.6);
  earth.material.map = canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#123e7a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3f8f5a';
    [[80, 70, 60, 40], [130, 150, 40, 60], [250, 80, 70, 45], [280, 160, 40, 45], [390, 90, 80, 50], [420, 190, 35, 20]].forEach(([x, y, rx, ry]) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0.4, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = '#e8f4ff'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 18, w, 18);
  });
  const ozone = mesh(new THREE.SphereGeometry(1.08, 48, 32), new THREE.MeshBasicMaterial({ color: 0x8ee7aa, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 1.6);
  g.add(earth, ozone);
  return { object: g, update(t) { ozone.material.opacity = 0.09 + Math.sin(t * 1.5) * 0.05; } };
}

/** Champ de panneaux solaires sous un soleil. */
export function solarPanels() {
  const g = new THREE.Group();
  const cells = new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.25 });
  cells.map = canvasTexture(256, 128, (c, w, h) => {
    c.fillStyle = '#0d2a6b'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#9fb7e6'; c.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  });
  const frame = std(0x9aa5b4, { metalness: 0.9 });
  for (let i = 0; i < 3; i += 1) {
    const panel = mesh(new THREE.BoxGeometry(0.95, 0.04, 0.55), [frame, frame, cells, frame, frame, frame], -1.05 + i * 1.05, 0.8, 0);
    panel.rotation.x = -0.5;
    g.add(panel, mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), frame, -1.05 + i * 1.05, 0.4, 0.05));
  }
  const sun = mesh(new THREE.SphereGeometry(0.32, 24, 16), glow(0xffd166, 2.2), 0.8, 2.3, -0.4);
  g.add(sun);
  return { object: g, spin: false, update(t) { sun.scale.setScalar(1 + Math.sin(t * 2) * 0.06); } };
}

/** Chambre de fusion du NIF : 192 lasers convergent sur une capsule (2022). */
export function fusionChamber() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.9, 32, 24, 0, Math.PI * 1.5), std(0x9aa5b4, { metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide }), 0, 1.6));
  const core = mesh(new THREE.SphereGeometry(0.12, 20, 16), glow(0xfff1b8, 3), 0, 1.6);
  g.add(core);
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0x7ad7ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 12; i += 1) {
    const dir = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + 0.5) / 12), i * 2.4);
    const beam = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 6), beamMaterial);
    beam.position.copy(dir.clone().multiplyScalar(0.85)).add(new THREE.Vector3(0, 1.6, 0));
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(beam);
  }
  return { object: g, update(t) { core.scale.setScalar(1 + Math.abs(Math.sin(t * 4)) * 0.7); } };
}

/** Vision 2046 : ville régénérative, en hologramme. */
export function greenCity() {
  const g = new THREE.Group();
  const holo = createHoloMaterial(0x8ee7aa, 1.15);
  const heights = [1.4, 0.8, 1.9, 1.1, 0.6, 1.6, 0.9];
  heights.forEach((h, i) => {
    const x = -1.1 + (i % 4) * 0.7;
    const z = i < 4 ? -0.3 : 0.4;
    g.add(mesh(new THREE.BoxGeometry(0.4, h, 0.4), holo, x, 0.4 + h / 2, z));
    g.add(mesh(new THREE.ConeGeometry(0.16, 0.35, 10), holo, x, 0.6 + h, z));
  });
  const turbine = new THREE.Group();
  turbine.position.set(1.2, 2.3, 0.5);
  for (let i = 0; i < 3; i += 1) {
    const blade = mesh(new THREE.BoxGeometry(0.05, 0.6, 0.02), holo, 0, 0.3, 0);
    const arm = new THREE.Group();
    arm.rotation.z = (i / 3) * Math.PI * 2;
    arm.add(blade);
    turbine.add(arm);
  }
  g.add(turbine, mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.9, 8), holo, 1.2, 1.35, 0.5));
  return { object: g, update(t) { turbine.rotation.z = t * 2; } };
}
