/**
 * « Salle 05 · Du quotidien à l’exploit » — the chameleon product page.
 *
 * Niveau 1  one data-driven renderer; the sections, their order and their
 *           density come from the product data and the reader's level
 *           (sections.js + adapt.js), never from a branch on the product id.
 * Niveau 2  smart size guide, contextual accessories, Seconde Vie, field
 *           situation — all keyed on the real Decathlon fields.
 * Niveau 3  keyboard operation, semantic landmarks, a « lecture épurée » mode,
 *           a type-scale control and audio synthesis of the whole label.
 * Niveau 4  the adaptation engine in adapt.js, documented there.
 */
import { products } from './products.js';
import { curation } from './curation.js';
import { LEVELS, planSections } from './adapt.js';
import { sections, escape } from './sections.js';
import { observe } from '../casino/engine.js';
import { byId as catalogueById } from '../casino/catalogue.js';
import { playVoiceOver, stopVoiceOver } from '../voiceover.js';

const PREFS_KEY = 'newera.objets.v1';

const defaults = { level: 'pratiquant', reading: 'complet', scale: 100 };

function readPrefs() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }; }
  catch { return { ...defaults }; }
}
function writePrefs(prefs) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* storage unavailable */ }
}

export function mountCollection(root, { base = '/' } = {}) {
  const prefs = readPrefs();
  const params = new URLSearchParams(location.search);
  let current = products.find(product => product.id === params.get('objet')) ?? products[0];
  let speaking = false;

  root.innerHTML = `
    <header class="objets-header">
      <a class="objets-brand" href="${base}" aria-label="NEW ERA 2046, accueil">
        <span class="brand-mark"></span><span><strong>NEW ERA</strong><small>2046 · THE HUMAN LEGACY</small></span>
      </a>
      <nav class="objets-nav" aria-label="Navigation du musée">
        <a href="${base}">Accueil</a>
        <a href="${base}musee/">Le Musée</a>
        <a href="${base}#roulette">La Roue</a>
      </nav>
    </header>

    <main class="objets-main" id="contenu">
      <div class="objets-intro">
        <p class="eyebrow"><span></span> Salle 05 · Collection insolite</p>
        <h1>Du quotidien<br><em>à l’exploit</em></h1>
        <p class="objets-lead">
          Deux objets que rien ne rapproche, exposés côte à côte et traités avec les mêmes égards&nbsp;:
          une paire de chaussettes à trois euros et un vélo gravel à mille. Le cartel du musée
          <strong>change de forme avec l’objet</strong> — et avec vous.
        </p>
      </div>

      <div class="objets-controls">
        <div class="control-group" role="group" aria-labelledby="object-switch-label">
          <span class="control-label" id="object-switch-label">Objet exposé</span>
          <div class="segmented" id="object-switch"></div>
        </div>

        <div class="control-group" role="group" aria-labelledby="level-switch-label">
          <span class="control-label" id="level-switch-label">Votre niveau</span>
          <div class="segmented" id="level-switch"></div>
          <p class="control-hint" id="level-hint"></p>
        </div>

        <div class="control-group" role="group" aria-labelledby="reading-switch-label">
          <span class="control-label" id="reading-switch-label">Confort de lecture</span>
          <div class="segmented" id="reading-switch">
            <button type="button" data-reading="complet">Complet</button>
            <button type="button" data-reading="epure">Lecture épurée</button>
          </div>
          <div class="scale-row">
            <label for="type-scale">Taille du texte</label>
            <input type="range" id="type-scale" min="90" max="150" step="10" value="${prefs.scale}">
            <output id="type-scale-value">${prefs.scale} %</output>
          </div>
          <button type="button" class="text-button" id="objets-listen">Écouter ce cartel <span aria-hidden="true">♪</span></button>
          <p class="control-hint" id="objets-audio-status" role="status" aria-live="polite"></p>
        </div>
      </div>

      <article class="objets-exhibit" id="objets-exhibit" aria-live="polite"></article>
    </main>

    <footer class="objets-footer">
      <p>Données produit fournies par Decathlon Digital pour la Nuit de l’Info 2026. Le musée n’est pas une boutique&nbsp;: rien n’est en vente ici.</p>
      <a href="${base}">Retour à l’accueil <span aria-hidden="true">→</span></a>
    </footer>
  `;

  const exhibit = root.querySelector('#objets-exhibit');
  const objectSwitch = root.querySelector('#object-switch');
  const levelSwitch = root.querySelector('#level-switch');
  const readingSwitch = root.querySelector('#reading-switch');
  const levelHint = root.querySelector('#level-hint');
  const scaleInput = root.querySelector('#type-scale');
  const scaleValue = root.querySelector('#type-scale-value');
  const listenButton = root.querySelector('#objets-listen');
  const audioStatus = root.querySelector('#objets-audio-status');

  objectSwitch.innerHTML = products.map(product =>
    `<button type="button" data-object="${product.id}">${escape(product.nature)}</button>`).join('');
  levelSwitch.innerHTML = Object.values(LEVELS).map(level =>
    `<button type="button" data-level="${level.id}">${level.label}</button>`).join('');

  function renderExhibit() {
    const level = LEVELS[prefs.level] ?? LEVELS.pratiquant;
    const note = curation[current.id];
    const ctx = { level, base, label: level.label };
    const plan = planSections(current, level.id, sections);
    // « lecture épurée » keeps only the sections this reader needs most
    const visible = prefs.reading === 'epure' ? plan.slice(0, 5) : plan;

    exhibit.dataset.kind = current.kind;
    exhibit.dataset.density = prefs.reading === 'epure' ? 'airy' : level.density;

    exhibit.innerHTML = `
      <div class="exhibit-hero">
        <div class="exhibit-media">
          ${current.images.length ? `<img src="${escape(current.images[0])}" alt="${escape(current.name)}" loading="eager" width="640" height="640">` : ''}
          ${current.images.length > 1 ? `<ul class="exhibit-thumbs">${current.images.slice(1, 5).map((url, index) =>
            `<li><button type="button" data-image="${escape(url)}"><img src="${escape(url)}" alt="Vue ${index + 2} de ${escape(current.name)}" loading="lazy" width="120" height="120"></button></li>`).join('')}</ul>` : ''}
        </div>
        <div class="exhibit-label">
          <p class="exhibit-cartel">${note.cartel}</p>
          <h2>${escape(current.name)}</h2>
          <p class="exhibit-claim">${note.claim}</p>
          <p class="exhibit-thesis">${note.thesis}</p>
          <p class="exhibit-catchline">${escape(current.catchline).split('\n').join(' ')}</p>
          <p class="exhibit-plan">
            <strong>${visible.length} sections</strong> affichées pour un profil «&nbsp;${level.label.toLowerCase()}&nbsp;»,
            ordonnées par pertinence&nbsp;: ${visible.map(section => escape(section.title.toLowerCase())).join(' · ')}.
          </p>
        </div>
      </div>

      ${visible.map(section => `
        <section class="exhibit-section" id="section-${section.id}" aria-labelledby="heading-${section.id}">
          <div class="section-head">
            <h3 id="heading-${section.id}">${escape(section.title)}</h3>
            <span class="section-weight" title="Poids calculé pour ce profil et ce type d’objet">${section.weight.toFixed(2)}</span>
          </div>
          ${section.render(current, ctx)}
        </section>`).join('')}

      ${prefs.reading === 'epure' && plan.length > visible.length
        ? `<p class="section-note">${plan.length - visible.length} sections sont masquées par le mode lecture épurée. Repassez en «&nbsp;Complet&nbsp;» pour tout afficher.</p>`
        : ''}
    `;

    levelHint.textContent = level.hint;
    for (const button of objectSwitch.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.object === current.id));
    }
    for (const button of levelSwitch.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.level === prefs.level));
    }
    for (const button of readingSwitch.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.reading === prefs.reading));
    }
    document.title = `${current.name} — NEW ERA 2046`;
  }

  function applyScale() {
    root.style.setProperty('--objets-scale', `${prefs.scale / 100}`);
    scaleValue.textContent = `${prefs.scale} %`;
  }

  /* --- Audio playback shared with the gallery guide ---------------------- */
  function speakExhibit() {
    if (speaking) {
      stopVoiceOver();
      speaking = false;
      listenButton.innerHTML = 'Écouter ce cartel <span aria-hidden="true">♪</span>';
      audioStatus.textContent = 'Lecture interrompue.';
      return;
    }
    const note = curation[current.id];
    const level = LEVELS[prefs.level] ?? LEVELS.pratiquant;
    const body = planSections(current, level.id, sections)
      .slice(0, 4)
      .map(section => section.title)
      .join(', ');
    const message = `${current.name}. ${note.claim} ${note.thesis.replace(/&nbsp;/g, ' ')} `
      + `Cette fiche est présentée pour un profil ${level.label}. Sections lues à l’écran : ${body}.`;

    speaking = true;
    listenButton.innerHTML = 'Arrêter la lecture <span aria-hidden="true">■</span>';
    audioStatus.textContent = 'Préparation de la voix…';
    let usingBrowserVoice = false;
    playVoiceOver(message.replace(/<[^>]+>/g, ''), {
      fallbackRate: 0.95,
      onFallback: () => {
        usingBrowserVoice = true;
        audioStatus.textContent = 'ElevenLabs indisponible · voix du navigateur en relais…';
      },
      onStart: () => {
        audioStatus.textContent = usingBrowserVoice
          ? 'Lecture du cartel en cours · voix du navigateur…'
          : 'Lecture du cartel en cours…';
      },
      onEnd: () => {
        speaking = false;
        listenButton.innerHTML = 'Écouter ce cartel <span aria-hidden="true">♪</span>';
        audioStatus.textContent = 'Lecture terminée.';
      },
      onError: () => {
        speaking = false;
        listenButton.innerHTML = 'Écouter ce cartel <span aria-hidden="true">♪</span>';
        audioStatus.textContent = 'Audio indisponible — le texte reste affiché.';
      },
      onUnavailable: () => {
        speaking = false;
        listenButton.innerHTML = 'Écouter ce cartel <span aria-hidden="true">♪</span>';
        audioStatus.textContent = 'La synthèse vocale est indisponible. Le cartel reste lisible ci-dessous.';
      },
    });
  }

  /* --- wiring ------------------------------------------------------------ */
  objectSwitch.addEventListener('click', event => {
    const button = event.target.closest('button[data-object]');
    if (!button) return;
    current = products.find(product => product.id === button.dataset.object) ?? current;
    history.replaceState(null, '', `?objet=${current.id}`);
    renderExhibit();
    recordVisit();
  });

  levelSwitch.addEventListener('click', event => {
    const button = event.target.closest('button[data-level]');
    if (!button) return;
    prefs.level = button.dataset.level;
    writePrefs(prefs);
    renderExhibit();
  });

  readingSwitch.addEventListener('click', event => {
    const button = event.target.closest('button[data-reading]');
    if (!button) return;
    prefs.reading = button.dataset.reading;
    writePrefs(prefs);
    renderExhibit();
  });

  scaleInput.addEventListener('input', () => {
    prefs.scale = Number(scaleInput.value);
    writePrefs(prefs);
    applyScale();
  });

  listenButton.addEventListener('click', speakExhibit);

  exhibit.addEventListener('click', event => {
    const thumb = event.target.closest('button[data-image]');
    if (!thumb) return;
    const main = exhibit.querySelector('.exhibit-media > img');
    if (main) main.src = thumb.dataset.image;
  });

  /* Reading an object feeds the museum-wide recommender (défi Casino): the
     wheel learns that this visitor cares about everyday objects. */
  function recordVisit() {
    const entry = catalogueById[`object-${current.id}`];
    if (entry) observe(entry, 'collection');
  }

  applyScale();
  renderExhibit();
  recordVisit();
}
