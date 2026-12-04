/**
 * Schémas techniques vectoriels du Time Freeze (viewBox 100 × 100).
 * Simplifiés mais fidèles à l'architecture réelle des engins.
 */

const STROKE = 'stroke="#9fe9ff" stroke-width=".5" fill="none"';

const jwst = `
  <defs>
    <linearGradient id="dg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe8a3"/><stop offset=".6" stop-color="#d9a740"/><stop offset="1" stop-color="#8a6420"/></linearGradient>
    <linearGradient id="dg-kapton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d8ff"/><stop offset="1" stop-color="#8f7ab8"/></linearGradient>
  </defs>
  <!-- Pare-soleil : 5 couches en losange -->
  ${[0, 1, 2, 3, 4].map(i => `<path d="M${8 + i} ${78 - i * 0.8} L50 ${68 - i * 0.8} L${92 - i} ${78 - i * 0.8} L50 ${88 - i * 0.8} Z" fill="url(#dg-kapton)" opacity="${0.35 + i * 0.12}" stroke="#d9c8ff" stroke-width=".25"/>`).join('')}
  <!-- Mât et module d'instruments (ISIM) -->
  <rect x="44" y="50" width="12" height="14" rx="1" fill="#1b2747" ${STROKE}/>
  <path d="M46 54h8M46 57h8M46 60h8" stroke="#4fe3ff" stroke-width=".4"/>
  <!-- Miroir primaire : 18 hexagones -->
  ${(() => {
    const hex = (cx, cy, r) => `<path d="${Array.from({ length: 6 }, (_, k) => `${k ? 'L' : 'M'}${(cx + r * Math.cos(Math.PI / 6 + k * Math.PI / 3)).toFixed(2)} ${(cy + r * Math.sin(Math.PI / 6 + k * Math.PI / 3)).toFixed(2)}`).join(' ')}Z" fill="url(#dg-gold)" stroke="#5a4210" stroke-width=".3"/>`;
    const r = 4.6;
    const w = r * Math.sqrt(3);
    const cells = [];
    for (let ring = -2; ring <= 2; ring++) {
      const count = 5 - Math.abs(ring);
      for (let k = 0; k < count; k++) {
        if (ring === 0 && k === 2) continue; // trou central
        cells.push(hex(50 + (k - (count - 1) / 2) * w, 30 + ring * r * 1.5, r * 0.96));
      }
    }
    return cells.join('');
  })()}
  <!-- Miroir secondaire sur trépied -->
  <path d="M50 30 L50 8 M38 38 L50 8 M62 38 L50 8" stroke="#9fe9ff" stroke-width=".5"/>
  <circle cx="50" cy="8" r="2" fill="url(#dg-gold)"/>
`;

const falcon9 = `
  <defs>
    <linearGradient id="dg-body" x1="0" x2="1"><stop offset="0" stop-color="#8d96a8"/><stop offset=".45" stop-color="#f3f6fb"/><stop offset="1" stop-color="#9aa3b5"/></linearGradient>
    <linearGradient id="dg-flame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset=".4" stop-color="#ffb347"/><stop offset="1" stop-color="#ff5e3a" stop-opacity="0"/></linearGradient>
  </defs>
  <!-- Flamme de freinage -->
  <path d="M45 92 Q50 104 55 92 Z" fill="url(#dg-flame)"/>
  <!-- Corps du premier étage -->
  <rect x="44" y="10" width="12" height="80" rx="1" fill="url(#dg-body)" stroke="#5c6680" stroke-width=".3"/>
  <rect x="44" y="12" width="12" height="3" fill="#1c2233"/>
  <text x="50" y="52" font-size="3.2" font-family="monospace" fill="#2a3350" text-anchor="middle" transform="rotate(-90 50 52)">FALCON 9</text>
  <!-- Ailerons en grille -->
  ${[-1, 1].map(s => `<g transform="translate(${50 + s * 9} 16)"><rect x="-3" y="-2.5" width="6" height="5" fill="none" stroke="#c9d1e0" stroke-width=".4"/>${[-1.5, 0, 1.5].map(o => `<path d="M${o} -2.5v5M-3 ${o}h6" stroke="#c9d1e0" stroke-width=".25"/>`).join('')}</g>`).join('')}
  <!-- Jambes d'atterrissage déployées -->
  <path d="M45 80 L28 93 M55 80 L72 93 M44.5 86 L33 92 M55.5 86 L67 92" stroke="#2a3350" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M26 93h5M69 93h5" stroke="#9fe9ff" stroke-width=".8"/>
  <!-- Moteurs -->
  <path d="M45 90 h10 l1.5 2.5 h-13 Z" fill="#3a4258"/>
`;

const orion = `
  <defs>
    <linearGradient id="dg-cm" x1="0" x2="1"><stop offset="0" stop-color="#7a8399"/><stop offset=".5" stop-color="#e6ebf5"/><stop offset="1" stop-color="#7a8399"/></linearGradient>
    <linearGradient id="dg-panel" x1="0" x2="1"><stop offset="0" stop-color="#1f3a8a"/><stop offset="1" stop-color="#3b6fd8"/></linearGradient>
  </defs>
  <!-- Tour de sauvetage / pointe -->
  <path d="M50 4 L50 10" stroke="#9fe9ff" stroke-width=".6"/>
  <!-- Module d'équipage (capsule conique) -->
  <path d="M43 12 L57 12 L66 36 L34 36 Z" fill="url(#dg-cm)" stroke="#4f5870" stroke-width=".4"/>
  <rect x="47" y="18" width="2.5" height="2" fill="#0b1630"/><rect x="51" y="18" width="2.5" height="2" fill="#0b1630"/>
  <!-- Bouclier thermique / adaptateur -->
  <rect x="33" y="36" width="34" height="3" fill="#4a3424"/>
  <!-- Module de service européen (ESM) -->
  <rect x="38" y="39" width="24" height="30" fill="#e8ecf3" stroke="#4f5870" stroke-width=".4"/>
  <path d="M38 45h24M38 63h24" stroke="#b9c1d1" stroke-width=".4"/>
  <text x="50" y="56" font-size="3.2" font-family="monospace" fill="#2a3350" text-anchor="middle">ESA · ESM</text>
  <!-- Panneaux solaires en X (4 ailes) -->
  ${[-1, 1].map(s => `<g>${[0, 1, 2].map(k => `<rect x="${s < 0 ? 4 + k * 10.5 : 63 + k * 10.5}" y="54" width="10" height="8" fill="url(#dg-panel)" stroke="#9fe9ff" stroke-width=".25"/>`).join('')}<path d="M${s < 0 ? 35 : 62} 58h${s < 0 ? 3 : 1}" stroke="#9fe9ff" stroke-width=".6"/></g>`).join('')}
  <!-- Moteur principal -->
  <path d="M46 69 h8 l2 8 h-12 Z" fill="#3a4258"/>
`;

const DIAGRAMS = { jwst, falcon9, orion };

export const diagramSvg = id => `<svg class="om-diagram" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true">${DIAGRAMS[id] ?? ''}</svg>`;
