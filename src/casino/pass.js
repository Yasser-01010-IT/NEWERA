/**
 * « Votre carte de visiteur » — the détournement required by the Brandak défi.
 *
 * The pack's « Je participe à… » card is an announcement card: a badge you
 * post once. A museum has its own version of that object — the visitor pass
 * handed out at the door — so the same layout is repurposed as a personal
 * record of the visit: the rooms opened, the chips earned, the dominant
 * interest the recommender has learnt.
 *
 * It is generated entirely from the visitor's own state (engine.js), drawn to
 * a canvas in the museum's palette and typefaces, and downloadable as a PNG,
 * which is what makes it a share object rather than a decoration.
 */
import { onChange, LABELS } from './engine.js';
import { catalogue } from './catalogue.js';

const CARD = { width: 1000, height: 560 };

const PALETTE = {
  navy: '#080f25',
  cyan: '#55d6ff',
  violet: '#8b75db',
  muted: '#aab7ca',
  line: 'rgba(170,183,202,.22)',
};

function dominantInterest(profile) {
  const ranked = Object.entries(profile)
    .filter(([key]) => !['history', 'future'].includes(key))
    .sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] < 0.02) return null;
  return LABELS[ranked[0][0]] ?? ranked[0][0];
}

function visitorTitle(state) {
  const seen = Object.keys(state.seen).length;
  if (seen === 0) return 'Visiteur · première entrée';
  if (seen < 3) return 'Visiteur · en exploration';
  if (seen < 6) return 'Visiteur · habitué des salles';
  if (seen < catalogue.length) return 'Visiteur · archiviste';
  return 'Visiteur · gardien de la mémoire';
}

/** Draw the pass. Returns the canvas, so the caller can show or download it. */
export function drawPass(state, canvas = document.createElement('canvas')) {
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const context = canvas.getContext('2d');
  const { width, height } = CARD;

  /* background */
  context.fillStyle = PALETTE.navy;
  context.fillRect(0, 0, width, height);
  const glowA = context.createRadialGradient(width * 0.82, height * 0.2, 10, width * 0.82, height * 0.2, 420);
  glowA.addColorStop(0, 'rgba(85,214,255,.22)');
  glowA.addColorStop(1, 'rgba(85,214,255,0)');
  context.fillStyle = glowA;
  context.fillRect(0, 0, width, height);
  const glowB = context.createRadialGradient(width * 0.12, height * 0.9, 10, width * 0.12, height * 0.9, 420);
  glowB.addColorStop(0, 'rgba(139,117,219,.25)');
  glowB.addColorStop(1, 'rgba(139,117,219,0)');
  context.fillStyle = glowB;
  context.fillRect(0, 0, width, height);

  /* grid + frame, the museum's own furniture */
  context.strokeStyle = 'rgba(85,214,255,.06)';
  context.lineWidth = 1;
  for (let x = 0; x < width; x += 50) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke(); }
  for (let y = 0; y < height; y += 50) { context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke(); }
  context.strokeStyle = PALETTE.line;
  context.strokeRect(26, 26, width - 52, height - 52);

  /* perforated stub, the way a real ticket is torn */
  context.setLineDash([6, 10]);
  context.beginPath();
  context.moveTo(width - 232, 26);
  context.lineTo(width - 232, height - 26);
  context.stroke();
  context.setLineDash([]);

  const left = 72;
  context.textBaseline = 'alphabetic';

  context.fillStyle = PALETTE.cyan;
  context.font = '600 16px Syne, "DM Sans", sans-serif';
  context.fillText('NEW ERA 2046 · CARTE DE VISITEUR'.split('').join(' '), left, 96);

  context.fillStyle = '#ffffff';
  context.font = '700 54px Syne, "DM Sans", sans-serif';
  context.fillText(visitorTitle(state), left, 162);

  const interest = dominantInterest(state.profile);
  context.fillStyle = PALETTE.muted;
  context.font = '400 20px "DM Sans", sans-serif';
  context.fillText(
    interest ? `Intérêt dominant relevé par le musée : ${interest}` : 'Aucun intérêt dominant relevé pour l’instant.',
    left, 202,
  );

  /* the three figures */
  const seen = Object.keys(state.seen).length;
  const figures = [
    [String(state.chips), 'JETONS DE MÉMOIRE'],
    [`${seen} / ${catalogue.length}`, 'REPÈRES EXPLORÉS'],
    [String(state.interactions), 'INTERACTIONS'],
  ];
  figures.forEach(([value, label], index) => {
    const x = left + index * 200;
    context.fillStyle = index === 0 ? PALETTE.cyan : '#ffffff';
    context.font = '700 44px Syne, "DM Sans", sans-serif';
    context.fillText(value, x, 320);
    context.fillStyle = PALETTE.muted;
    context.font = '500 12px "DM Sans", sans-serif';
    context.fillText(label.split('').join(' '), x, 346);
  });

  /* which rooms were opened */
  context.fillStyle = PALETTE.muted;
  context.font = '500 12px "DM Sans", sans-serif';
  context.fillText('S A L L E S   O U V E R T E S', left, 408);
  const rooms = catalogue.filter(item => item.kind === 'salle');
  rooms.forEach((room, index) => {
    const x = left + index * 150;
    const visited = Boolean(state.seen[room.id]);
    context.strokeStyle = visited ? room.accent : PALETTE.line;
    context.lineWidth = visited ? 2 : 1;
    context.strokeRect(x, 424, 132, 46);
    if (visited) {
      context.fillStyle = `${room.accent}1f`;
      context.fillRect(x, 424, 132, 46);
    }
    context.fillStyle = visited ? room.accent : 'rgba(170,183,202,.5)';
    context.font = '500 13px "DM Sans", sans-serif';
    const name = room.title.length > 17 ? `${room.title.slice(0, 16)}…` : room.title;
    context.fillText(name, x + 12, 445);
    context.fillStyle = visited ? '#ffffff' : 'rgba(170,183,202,.4)';
    context.font = '400 11px "DM Sans", sans-serif';
    context.fillText(visited ? 'visitée' : 'non visitée', x + 12, 462);
  });

  /* stub */
  const stubX = width - 232;
  context.save();
  context.translate(stubX + 116, height / 2);
  context.rotate(-Math.PI / 2);
  context.textAlign = 'center';
  context.fillStyle = '#ffffff';
  context.font = '700 30px Syne, "DM Sans", sans-serif';
  context.fillText('THE HUMAN LEGACY', 0, -10);
  context.fillStyle = PALETTE.violet;
  context.font = '500 14px "DM Sans", sans-serif';
  context.fillText('ENTRÉE LIBRE · 2006 — 2046', 0, 18);
  context.restore();

  context.textAlign = 'center';
  context.fillStyle = PALETTE.cyan;
  context.font = '600 15px Syne, "DM Sans", sans-serif';
  context.fillText(new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }), stubX + 116, height - 72);
  context.textAlign = 'left';

  return canvas;
}

export function mountPass(root) {
  if (!root) return;
  root.innerHTML = `
    <h3 id="pass-label">Votre carte de visiteur</h3>
    <p class="roulette-note">
      Le musée délivre une carte à chaque visiteur, comme un billet d’entrée. Elle se remplit au fil
      de la visite&nbsp;: salles ouvertes, jetons gagnés, intérêt dominant relevé par le moteur de
      recommandation. Elle est générée sur votre appareil et n’est envoyée nulle part.
    </p>
    <canvas class="visitor-pass" id="visitor-pass" role="img" aria-labelledby="pass-label" aria-describedby="pass-summary"></canvas>
    <p class="sr-only" id="pass-summary"></p>
    <button type="button" class="text-button" id="pass-download">Télécharger la carte (PNG) <span aria-hidden="true">↓</span></button>
  `;

  const canvas = root.querySelector('#visitor-pass');
  const summary = root.querySelector('#pass-summary');

  onChange(state => {
    drawPass(state, canvas);
    const seen = Object.keys(state.seen).length;
    summary.textContent = `Carte de visiteur : ${visitorTitle(state)}, ${state.chips} jetons de mémoire, `
      + `${seen} repères explorés sur ${catalogue.length}, ${state.interactions} interactions.`;
  });

  root.querySelector('#pass-download').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'newera-2046-carte-de-visiteur.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
}
