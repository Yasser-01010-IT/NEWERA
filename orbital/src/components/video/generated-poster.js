/**
 * Affiches générées (canvas) pour les films du « futur imaginé » :
 * pas de fausse photo, une illustration clairement synthétique.
 */

function seeded(seed) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const SCENES = {
  'moon-future'(ctx, w, h, rand) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#02040b'); sky.addColorStop(1, '#0b1430');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    stars(ctx, w, h * 0.7, rand, 220);
    // Terre au loin
    const earth = ctx.createRadialGradient(w * 0.78, h * 0.22, 2, w * 0.78, h * 0.22, h * 0.09);
    earth.addColorStop(0, '#9fd7ff'); earth.addColorStop(0.7, '#2c6fd1'); earth.addColorStop(1, 'rgba(44,111,209,0)');
    ctx.fillStyle = earth; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.22, h * 0.09, 0, Math.PI * 2); ctx.fill();
    // Sol lunaire
    ctx.fillStyle = '#6d6f78';
    ctx.beginPath(); ctx.moveTo(0, h * 0.68);
    for (let x = 0; x <= w; x += w / 24) ctx.lineTo(x, h * 0.68 + Math.sin(x * 0.01) * 12 + rand() * 10);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    ctx.fillStyle = '#4e5059';
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(rand() * w, h * 0.75 + rand() * h * 0.22, 10 + rand() * 40, 4 + rand() * 10, 0, 0, Math.PI * 2); ctx.fill(); }
    // Habitats en dôme
    [[0.3, 70], [0.44, 50], [0.56, 90]].forEach(([x, r]) => {
      const g = ctx.createLinearGradient(0, h * 0.68 - r, 0, h * 0.7);
      g.addColorStop(0, '#f3f6fb'); g.addColorStop(1, '#8c93a6');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(w * x, h * 0.7, r, r * 0.7, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 120, .9)'; ctx.fillRect(w * x - 6, h * 0.7 - r * 0.25, 12, 6);
    });
  },
  'mars-future'(ctx, w, h, rand) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1a0d12'); sky.addColorStop(0.55, '#7a3a2a'); sky.addColorStop(1, '#c9774a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    stars(ctx, w, h * 0.35, rand, 80);
    ctx.fillStyle = 'rgba(255, 240, 220, .85)';
    ctx.beginPath(); ctx.arc(w * 0.2, h * 0.28, 16, 0, Math.PI * 2); ctx.fill();
    [['#8e3f25', 0.6], ['#a24c2c', 0.7], ['#b85d35', 0.82]].forEach(([color, base]) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h * base);
      for (let x = 0; x <= w; x += w / 16) ctx.lineTo(x, h * base - rand() * 50 - Math.sin(x * 0.006) * 30);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    });
    // Habitat et silhouettes
    ctx.fillStyle = '#e9ecf2';
    ctx.beginPath(); ctx.ellipse(w * 0.62, h * 0.82, 80, 48, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(w * 0.62 + 60, h * 0.82 - 22, 60, 22);
    ctx.fillStyle = '#1b2747';
    [0.42, 0.46].forEach(x => { ctx.fillRect(w * x, h * 0.84 - 30, 9, 26); ctx.beginPath(); ctx.arc(w * x + 4.5, h * 0.84 - 34, 6, 0, Math.PI * 2); ctx.fill(); });
  },
};

function stars(ctx, w, h, rand, n) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.7})`;
    ctx.fillRect(rand() * w, rand() * h, rand() < 0.1 ? 2 : 1, rand() < 0.1 ? 2 : 1);
  }
}

const cacheUrls = new Map();

/** Renvoie une URL data: de l'affiche générée (mise en cache). */
export function generatedPoster(id, w = 1280, h = 720) {
  if (cacheUrls.has(id)) return cacheUrls.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  (SCENES[id] ?? SCENES['moon-future'])(ctx, w, h, seeded(id));
  // Filigrane honnête
  ctx.fillStyle = 'rgba(255, 143, 107, .9)';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('FUTUR IMAGINÉ · ILLUSTRATION GÉNÉRÉE', 28, h - 28);
  const url = canvas.toDataURL('image/jpeg', 0.86);
  cacheUrls.set(id, url);
  return url;
}
