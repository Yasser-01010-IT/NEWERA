/**
 * Lecteur cinématique.
 *
 * Deux moteurs derrière la même interface :
 *  - « video » : le vrai fichier MP4 de public/media/ s'il est présent ;
 *  - « aperçu » : tant que le fichier manque, un film-storyboard (affiche
 *    animée + narration minutée) joue la même durée, avec les mêmes
 *    sous-titres et les mêmes moments Time Freeze.
 * Contrôles personnalisés, sous-titres, plein écran, badge de classification.
 */

import { html, $, esc } from '../../lib/dom.js';
import { getPrefs, setPref, reducedMotion, A11Y_CHANGE } from '../../lib/accessibility.js';
import { CLASSIFICATIONS } from '../../data/media-manifest.js';
import { watchFilm } from '../../lib/progress.js';
import { openTimeFreeze } from './time-freeze.js';
import { generatedPoster } from './generated-poster.js';

const availability = new Map();
/** Le fichier vidéo existe-t-il vraiment ? (un serveur statique renvoie souvent du HTML à la place) */
function hasVideo(src) {
  if (!availability.has(src)) {
    availability.set(src, fetch(src, { method: 'HEAD' })
      .then(res => res.ok && (res.headers.get('content-type') || '').startsWith('video/'))
      .catch(() => false));
  }
  return availability.get(src);
}

const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Moteur « aperçu » : une horloge qui imite un élément <video>. */
function previewEngine(duration) {
  let time = 0;
  let playing = false;
  let last = 0;
  let raf = 0;
  const listeners = { time: [], ended: [], state: [] };
  const emit = (type, value) => listeners[type].forEach(fn => fn(value));
  const tick = now => {
    if (!playing) return;
    time = Math.min(duration, time + (now - last) / 1000);
    last = now;
    emit('time', time);
    if (time >= duration) { playing = false; emit('state', false); emit('ended'); return; }
    raf = requestAnimationFrame(tick);
  };
  return {
    kind: 'preview',
    duration,
    get time() { return time; },
    get playing() { return playing; },
    play() { if (playing) return; if (time >= duration) time = 0; playing = true; last = performance.now(); emit('state', true); raf = requestAnimationFrame(tick); },
    pause() { playing = false; cancelAnimationFrame(raf); emit('state', false); },
    seek(t) { time = Math.max(0, Math.min(duration, t)); emit('time', time); },
    on(type, fn) { listeners[type].push(fn); },
    destroy() { cancelAnimationFrame(raf); },
  };
}

function videoEngine(video) {
  const listeners = { time: [], ended: [], state: [] };
  video.addEventListener('timeupdate', () => listeners.time.forEach(fn => fn(video.currentTime)));
  video.addEventListener('ended', () => listeners.ended.forEach(fn => fn()));
  video.addEventListener('play', () => listeners.state.forEach(fn => fn(true)));
  video.addEventListener('pause', () => listeners.state.forEach(fn => fn(false)));
  return {
    kind: 'video',
    get duration() { return video.duration || 0; },
    get time() { return video.currentTime; },
    get playing() { return !video.paused; },
    play() { video.play().catch(() => {}); },
    pause() { video.pause(); },
    seek(t) { video.currentTime = t; },
    on(type, fn) { listeners[type].push(fn); },
    destroy() { video.pause(); video.removeAttribute('src'); video.load(); },
  };
}

export function mountPlayer(host, film) {
  const cls = CLASSIFICATIONS[film.classification] ?? CLASSIFICATIONS.official;
  const poster = film.poster ?? generatedPoster(film.id);
  const root = html(`
    <figure class="om-player" data-state="idle" style="--poster:url('${poster}')">
      <div class="om-player-screen">
        <div class="om-player-poster" aria-hidden="true"><img src="${poster}" alt=""></div>
        <div class="om-player-grain" aria-hidden="true"></div>
        <span class="om-class-badge" data-tone="${cls.tone}">${esc(cls.label)}</span>
        <span class="om-player-mode" hidden>APERÇU · vidéo à venir</span>
        <p class="om-captions" aria-live="off"></p>
        <button class="om-player-big" aria-label="Lire « ${esc(film.title)} »"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>
        <div class="om-player-freeze-host"></div>
      </div>
      <div class="om-player-bar">
        <button class="om-pbtn" data-act="toggle" aria-label="Lecture"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5v14l11-7z"/><path class="i-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>
        <div class="om-progress" role="slider" tabindex="0" aria-label="Position dans le film" aria-valuemin="0" aria-valuemax="${film.duration}" aria-valuenow="0">
          <div class="om-progress-fill"></div>
          ${(film.freeze ?? []).map(f => `<button class="om-freeze-mark" style="left:${(f.time / film.duration) * 100}%" data-freeze="${f.time}" aria-label="Time Freeze à ${fmt(f.time)} : ${esc(f.label)}">❄</button>`).join('')}
        </div>
        <span class="om-ptime"><span data-cur>0:00</span> / <span data-dur>${fmt(film.duration)}</span></span>
        <button class="om-pbtn" data-act="cc" aria-label="Sous-titres" aria-pressed="${getPrefs().captions}">CC</button>
        <button class="om-pbtn" data-act="fs" aria-label="Plein écran"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
      </div>
      <figcaption>
        <strong>${esc(film.title)}</strong>
        <span>${esc(film.credit)}</span>
        ${film.freeze?.length ? '<span class="om-freeze-hint">❄ Contient un moment Time Freeze</span>' : ''}
      </figcaption>
    </figure>`);
  host.append(root);

  const screen = $('.om-player-screen', root);
  const captions = $('.om-captions', root);
  const fill = $('.om-progress-fill', root);
  const progress = $('.om-progress', root);
  const cur = $('[data-cur]', root);
  let engine = null;
  let watched = false;
  let frozen = false;
  const fired = new Set();
  let lastCue = -1;

  const speak = text => {
    if (!getPrefs().voice || !('speechSynthesis' in window) || engine?.kind !== 'preview') return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = 1.02;
    speechSynthesis.speak(u);
  };

  const onTime = t => {
    const d = engine.duration || film.duration;
    fill.style.width = `${(t / d) * 100}%`;
    progress.setAttribute('aria-valuenow', String(Math.round(t)));
    cur.textContent = fmt(t);
    const index = film.cues.findIndex(([a, b]) => t >= a && t < b);
    if (index !== lastCue) {
      lastCue = index;
      captions.textContent = index >= 0 ? film.cues[index][2] : '';
      captions.classList.toggle('on', index >= 0);
      if (index >= 0) speak(film.cues[index][2]);
    }
    if (engine.kind === 'preview') root.style.setProperty('--kb', String(t / d));
    if (!watched && t / d > 0.8) { watched = true; watchFilm(film.id, film.title); }
    for (const f of film.freeze ?? []) {
      if (!fired.has(f.time) && t >= f.time && t < f.time + 1.5 && !frozen) {
        fired.add(f.time);
        freeze(f);
        break;
      }
    }
  };

  function freeze(f) {
    frozen = true;
    engine.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const at = f.time;
    engine.seek(at);
    root.dataset.state = 'frozen';
    openTimeFreeze(document.body, f.set, {
      time: at,
      label: f.label,
      onResume() {
        frozen = false;
        engine.seek(at); // reprise à la position exacte
        root.dataset.state = 'playing';
        engine.play();
      },
    });
  }

  async function ensureEngine() {
    if (engine) return engine;
    root.dataset.state = 'loading';
    if (await hasVideo(film.src)) {
      const video = html(`<video class="om-video" playsinline preload="auto" poster="${poster}"></video>`);
      video.src = film.src;
      screen.prepend(video);
      engine = videoEngine(video);
    } else {
      engine = previewEngine(film.duration);
      $('.om-player-mode', root).hidden = false;
      root.classList.add('is-preview');
      if (reducedMotion()) root.classList.add('still');
    }
    engine.on('time', onTime);
    engine.on('state', playing => { root.dataset.state = frozen ? 'frozen' : playing ? 'playing' : 'paused'; });
    engine.on('ended', () => {
      root.dataset.state = 'ended';
      if (!watched) { watched = true; watchFilm(film.id, film.title); }
      fired.clear();
    });
    return engine;
  }

  const toggle = async () => {
    const e = await ensureEngine();
    if (frozen) return;
    if (e.playing) e.pause(); else e.play();
  };

  root.addEventListener('click', async event => {
    const act = event.target.closest('[data-act]')?.dataset.act;
    if (event.target.closest('.om-player-big') || act === 'toggle') toggle();
    if (act === 'cc') {
      const on = !getPrefs().captions;
      setPref('captions', on);
    }
    if (act === 'fs') {
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen?.().catch(() => {});
    }
    const mark = event.target.closest('[data-freeze]');
    if (mark) {
      event.stopPropagation();
      const e = await ensureEngine();
      const f = film.freeze.find(x => x.time === Number(mark.dataset.freeze));
      fired.add(f.time);
      e.seek(f.time);
      freeze(f);
    }
  });

  const seekFromPointer = async event => {
    if (event.target.closest('[data-freeze]')) return;
    const e = await ensureEngine();
    const rect = progress.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const t = ratio * (e.duration || film.duration);
    film.freeze?.forEach(f => { if (f.time < t) fired.add(f.time); else fired.delete(f.time); });
    e.seek(t);
  };
  progress.addEventListener('pointerdown', seekFromPointer);
  progress.addEventListener('keydown', async event => {
    const e = await ensureEngine();
    if (event.key === 'ArrowRight') { e.seek(e.time + 5); event.preventDefault(); }
    if (event.key === 'ArrowLeft') { e.seek(e.time - 5); event.preventDefault(); }
  });
  screen.addEventListener('keydown', event => { if (event.key === ' ') { event.preventDefault(); toggle(); } });

  const syncCC = () => $('[data-act="cc"]', root).setAttribute('aria-pressed', String(getPrefs().captions));
  window.addEventListener(A11Y_CHANGE, syncCC);

  return () => {
    window.removeEventListener(A11Y_CHANGE, syncCC);
    engine?.destroy();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  };
}
