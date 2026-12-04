/**
 * VIDEO TIME FREEZE : la vidéo se fige, un schéma interactif apparaît,
 * le visiteur explore les points d'intérêt, puis reprend exactement
 * à l'instant où le film s'était arrêté.
 */

import { html, $, $$, esc } from '../../lib/dom.js';
import { HOTSPOT_SETS } from '../../data/hotspots.js';
import { exploreHotspot } from '../../lib/progress.js';
import { diagramSvg } from './diagrams.js';
import { blip } from '../../lib/audio.js';

export function openTimeFreeze(host, setId, { time, label, onResume }) {
  const set = HOTSPOT_SETS[setId];
  if (!set) { onResume(); return () => {}; }
  const seconds = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
  const layer = html(`
    <div class="om-freeze" role="dialog" aria-modal="true" aria-label="Time Freeze : ${esc(set.title)}">
      <div class="om-freeze-frost" aria-hidden="true"></div>
      <header class="om-freeze-head">
        <span class="om-freeze-tag">❄ TIME FREEZE · ${seconds}</span>
        <h3>${esc(label || set.title)}</h3>
        <p>Le temps est suspendu. Touchez les points lumineux pour explorer l’engin.</p>
      </header>
      <div class="om-freeze-body">
        <div class="om-freeze-diagram">
          ${diagramSvg(set.diagram)}
          ${set.hotspots.map((h, i) => `
            <button class="om-hotspot" style="left:${h.x}%;top:${h.y}%" data-index="${i}" aria-label="${esc(h.title)}">
              <span aria-hidden="true">${i + 1}</span>
            </button>`).join('')}
        </div>
        <aside class="om-freeze-panel" aria-live="polite">
          <p class="om-muted">Choisissez un point d’intérêt (${set.hotspots.length} à découvrir).</p>
        </aside>
      </div>
      <footer class="om-freeze-foot">
        <span class="om-freeze-progress"></span>
        <button class="om-btn gold" data-resume>▶ Reprendre le film à ${seconds}</button>
      </footer>
    </div>`);
  host.append(layer);

  const panel = $('.om-freeze-panel', layer);
  const progress = $('.om-freeze-progress', layer);
  const seen = new Set();
  const updateProgress = () => { progress.textContent = `${seen.size} / ${set.hotspots.length} points explorés`; };
  updateProgress();

  const show = index => {
    const h = set.hotspots[index];
    seen.add(h.id);
    exploreHotspot(h.id);
    blip(1200, 0.05);
    $$('.om-hotspot', layer).forEach(b => b.classList.toggle('active', Number(b.dataset.index) === index));
    $(`.om-hotspot[data-index="${index}"]`, layer).classList.add('seen');
    panel.innerHTML = `
      <p class="om-eyebrow">POINT ${index + 1}</p>
      <h4>${esc(h.title)}</h4>
      <ul>${h.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <a class="om-source" href="${h.source.url}" target="_blank" rel="noopener">Source : ${esc(h.source.label)} ↗</a>`;
    updateProgress();
  };

  layer.addEventListener('click', event => {
    const spot = event.target.closest('.om-hotspot');
    if (spot) show(Number(spot.dataset.index));
    if (event.target.closest('[data-resume]')) close();
  });
  const onKey = event => { if (event.key === 'Escape') close(); };
  layer.addEventListener('keydown', onKey);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    layer.classList.add('thaw');
    setTimeout(() => layer.remove(), 380);
    onResume();
  }
  $('.om-hotspot', layer).focus();
  return close;
}
