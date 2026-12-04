/**
 * Minimal interface over the universe: logo, discovery indicator,
 * voice / settings / destinations controls, recenter, legend, intro,
 * discover-mode overlay, subtitles and film.
 */

import React, { useEffect, useRef, useState } from 'react';
import { DESTINATIONS, KIND_LABEL, destinationById } from '../data/destinations';
import { tourRunning, useWorld } from '../state/store';
import { TourGuide, TourTrack, TourWelcome, useTourController } from './Tour';
import { speak, stop } from '../lib/narrator';
import { HotspotLayer } from './HotspotLayer';
import { PilotPad } from './PilotPad';
import { recordDiscovery } from '../lib/progress';
import { CountUp } from './Infographic';
import { Timeline } from './Timeline';
import { FilmOverlay } from './FilmOverlay';
import { asset } from '../lib/asset';

const MUSEUM_URL = asset('musee/?salle=space');

function Icon({ name }: { name: 'voice' | 'mute' | 'settings' | 'list' | 'recenter' | 'help' | 'back' | 'play' | 'pause' | 'film' }) {
  const paths: Record<string, React.ReactElement> = {
    voice: <><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    mute: <><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M17 9l5 5M22 9l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    settings: <><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    list: <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
    recenter: <><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    help: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></>,
    back: <path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
    play: <path d="M8 5v14l11-7z" fill="currentColor" />,
    pause: <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />,
    film: <><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10 9v6l5-3z" fill="currentColor" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

/* ── Narration des chapitres ─────────────────────────────────────────── */
function useNarration() {
  const mode = useWorld(s => s.mode);
  const focusId = useWorld(s => s.focusId);
  const chapter = useWorld(s => s.chapter);
  const voice = useWorld(s => s.settings.voice);
  useEffect(() => {
    const d = destinationById(focusId);
    if (mode !== 'discover' || !d) { stop(); useWorld.getState().setSubtitle(null); return; }
    const c = d.chapters[chapter];
    if (!c) return;
    speak(c.narration, {
      voice,
      onStart: () => useWorld.getState().setSubtitle(c.narration),
      onEnd: () => { if (useWorld.getState().chapter === chapter) useWorld.getState().setSubtitle(null); },
    });
  }, [mode, focusId, chapter, voice]);
  useEffect(() => {
    if (mode === 'discover' && focusId) recordDiscovery(focusId);
  }, [mode, focusId]);
}

/* ── Mode découverte : titre, année, faits visuels, chapitres ────────── */
function DiscoverOverlay() {
  const focusId = useWorld(s => s.focusId);
  const chapter = useWorld(s => s.chapter);
  const playing = useWorld(s => s.playing);
  const { back, setChapter, togglePlay, setFilm } = useWorld.getState();
  const [sources, setSources] = useState(false);
  const d = destinationById(focusId);
  if (!d) return null;
  return (
    <div className="ow-discover" style={{ ['--c' as string]: d.color }}>
      <header className="ow-discover-head">
        <span className="ow-kind" data-kind={d.kind}>{KIND_LABEL[d.kind]}</span>
        <p className="ow-discover-year"><CountUp value={d.year} duration={1100} /></p>
        <h1>{d.title}</h1>
        <p className="ow-discover-sub">{d.subtitle}</p>
      </header>
      <ul className="ow-facts" aria-label="Chiffres clés">
        {d.facts.map((f, i) => (
          <li key={f.label} style={{ ['--d' as string]: `${0.3 + i * 0.18}s` }}>
            <span className="ow-fact-icon" aria-hidden="true">{f.icon}</span>
            <b><CountUp value={f.value} decimals={f.decimals} prefix={f.prefix} suffix={f.suffix} duration={1500 + i * 200} /></b>
            <small>{f.label}</small>
          </li>
        ))}
      </ul>
      <div className="ow-sequence" role="group" aria-label="Séquence animée">
        <button className="ow-round" onClick={back} aria-label="Retour à l’univers (Échap)" title="Retour à l’univers (Échap)"><Icon name="back" /></button>
        <button className="ow-round" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Lecture'}><Icon name={playing ? 'pause' : 'play'} /></button>
        <ol className="ow-chapters">
          {d.chapters.map((c, i) => (
            <li key={c.id}>
              <button className={i === chapter ? 'on' : i < chapter ? 'done' : ''} onClick={() => setChapter(i)} aria-current={i === chapter ? 'step' : undefined}>
                <i style={i === chapter ? { animationDuration: `${c.duration}s`, animationPlayState: playing ? 'running' : 'paused' } : undefined} />
                {c.label}
              </button>
            </li>
          ))}
        </ol>
        {d.film && (
          <button className="ow-film-btn" onClick={() => setFilm(d.film!)} title={d.filmNote}>
            <Icon name="film" /><span>Film</span>
          </button>
        )}
      </div>
      <div className="ow-sources">
        <button onClick={() => setSources(!sources)} aria-expanded={sources}>Sources</button>
        {sources && <ul>{d.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.label} ↗</a></li>)}</ul>}
      </div>
      {!tourRunning(useWorld.getState().tour.status) && <p className="ow-hint">Touchez les points numérotés sur l’objet · glissez pour tourner autour</p>}
    </div>
  );
}

function Subtitles() {
  const subtitle = useWorld(s => s.subtitle);
  const captions = useWorld(s => s.settings.captions);
  if (!subtitle || !captions) return null;
  return <p className="ow-subtitles" aria-live="polite">{subtitle}</p>;
}

/* ── Panneaux : réglages, destinations, aide ─────────────────────────── */
function Settings() {
  const settings = useWorld(s => s.settings);
  const setSetting = useWorld(s => s.setSetting);
  const rows: [keyof typeof settings, string][] = [
    ['voice', 'Narration vocale (français)'],
    ['captions', 'Sous-titres'],
    ['reducedMotion', 'Réduire les animations'],
    ['sound', 'Ambiance sonore'],
    ['bloom', 'Effets lumineux (bloom)'],
  ];
  return (
    <section className="ow-panel" aria-label="Réglages">
      <h2>Réglages</h2>
      {rows.map(([key, label]) => (
        <label key={key} className="ow-switch">
          <input type="checkbox" checked={settings[key]} onChange={e => setSetting(key, e.target.checked)} />
          <span />{label}
        </label>
      ))}
    </section>
  );
}

function DestinationList() {
  const discovered = useWorld(s => s.discovered);
  const focus = useWorld(s => s.focus);
  return (
    <section className="ow-panel ow-list" aria-label="Destinations">
      <h2>Destinations</h2>
      <ul>
        {DESTINATIONS.map(d => (
          <li key={d.id}>
            <button onClick={() => focus(d.id)} style={{ ['--c' as string]: d.color }}>
              <i /><span>{d.title}<small>{d.subtitle}</small></span>
              <em data-kind={d.kind}>{d.year}</em>{discovered.includes(d.id) && <b aria-label="découvert">✓</b>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Help() {
  return (
    <section className="ow-panel" aria-label="Aide à la navigation">
      <h2>Naviguer</h2>
      <ul className="ow-help">
        <li><b>Glisser</b> tourner · <b>Molette / pincer</b> zoomer</li>
        <li><b>Clic</b> sur une balise : s’approcher</li>
        <li><b>Double-clic</b> ou « Découvrir » : entrer</li>
        <li><b>Échap</b> revenir · <b>R</b> recentrer</li>
        <li><b>Frise</b> : choisir une année</li>
      </ul>
      <p className="ow-legend-note"><span className="dash" /> orbites stylisées · <span className="glow" /> trajectoires de missions (tracé illustratif). Tailles et distances non réalistes.</p>
    </section>
  );
}

/* ── Intro ───────────────────────────────────────────────────────────── */
function Intro() {
  const mode = useWorld(s => s.mode);
  const offer = useWorld(s => s.tour.status === 'offer'); // NOVA accueille à la place du titre
  const [gone, setGone] = useState(false);
  useEffect(() => { if (mode !== 'intro') { const t = setTimeout(() => setGone(true), 1400); return () => clearTimeout(t); } }, [mode]);
  if (gone || offer) return null;
  return (
    <div className={`ow-intro ${mode !== 'intro' ? 'out' : ''}`} aria-hidden={mode !== 'intro'}>
      <p className="ow-intro-kicker">PORTE 03 · MUSÉE NEW ERA</p>
      <h1><span>ORBITAL MUSEUM</span><b>2046</b></h1>
      <p className="ow-intro-sub">Vous n’allez pas lire l’univers. Vous allez y entrer.</p>
    </div>
  );
}

export function Hud() {
  useNarration();
  useTourController();
  const tourStatus = useWorld(s => s.tour.status);
  const guided = tourRunning(tourStatus) || tourStatus === 'offer';
  const mode = useWorld(s => s.mode);
  const panel = useWorld(s => s.panel);
  const discovered = useWorld(s => s.discovered);
  const voice = useWorld(s => s.settings.voice);
  const film = useWorld(s => s.film);
  const focusIdHud = useWorld(s => s.focusId);
  const { setPanel, recenter, setSetting, back } = useWorld.getState();
  const hintShown = useRef(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (mode === 'universe' && !hintShown.current && tourStatus === 'off') {
      hintShown.current = true;
      setHint(true);
      const t = setTimeout(() => setHint(false), 7000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [mode, tourStatus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea')) return;
      if (e.key === 'Escape') {
        if (useWorld.getState().film) return;
        if (useWorld.getState().panel !== 'none') setPanel('none');
        else back();
      }
      if (e.key === 'r' || e.key === 'R') recenter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back, recenter, setPanel]);

  return (
    <div className={`ow-hud ${guided ? 'touring' : ''}`}>
      <Intro />
      <header className="ow-top">
        <a className="ow-logo" href={MUSEUM_URL} aria-label="Retour au musée NEW ERA">
          <span className="ow-logo-mark" aria-hidden="true"><i /><b /></span>
          <span><strong>ORBITAL MUSEUM</strong><small>2046 · ← NEW ERA</small></span>
        </a>
        <div className="ow-tools">
          <span className="ow-progress" title="Destinations découvertes" aria-label={`${discovered.length} destinations découvertes sur ${DESTINATIONS.length}`}>
            <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" /><circle cx="18" cy="18" r="15" className="fill" style={{ strokeDasharray: `${(discovered.length / DESTINATIONS.length) * 94.2} 94.2` }} /></svg>
            <b>{discovered.length}</b><small>/{DESTINATIONS.length}</small>
          </span>
          <button className="ow-round" onClick={() => setSetting('voice', !voice)} aria-pressed={voice} aria-label="Narration vocale" title="Narration vocale"><Icon name={voice ? 'voice' : 'mute'} /></button>
          {(tourStatus === 'off' || tourStatus === 'done') && mode !== 'intro' && (
            <button className="ow-tour-btn" onClick={() => useWorld.getState().startTour(0)} title="Visite guidée de 2006 à 2046">▶ Visite guidée</button>
          )}
          {!guided && <button className="ow-round" onClick={() => setPanel('list')} aria-expanded={panel === 'list'} aria-label="Liste des destinations" title="Destinations"><Icon name="list" /></button>}
          <button className="ow-round" onClick={() => setPanel('help')} aria-expanded={panel === 'help'} aria-label="Aide à la navigation" title="Aide"><Icon name="help" /></button>
          <button className="ow-round" onClick={() => setPanel('settings')} aria-expanded={panel === 'settings'} aria-label="Réglages son et mouvement" title="Réglages"><Icon name="settings" /></button>
        </div>
      </header>
      {panel === 'settings' && <Settings />}
      {panel === 'list' && <DestinationList />}
      {panel === 'help' && <Help />}

      {mode !== 'intro' && mode !== 'discover' && !guided && (
        <button className="ow-recenter" onClick={recenter} aria-label="Recentrer la caméra (R)"><Icon name="recenter" /><span>Recentrer</span></button>
      )}
      {mode !== 'intro' && mode !== 'discover' && !guided && (
        <p className="ow-legend" aria-hidden="true"><span className="dash" />orbites stylisées <span className="glow" />trajectoires illustrées · échelle non réaliste</p>
      )}
      {hint && <p className="ow-nav-hint">Glissez pour explorer · cliquez sur une balise · double-clic pour entrer</p>}

      {mode === 'discover' && <HotspotLayer />}
      {mode === 'discover' && focusIdHud === 'mars' && <PilotPad />}
      {mode === 'discover' && <DiscoverOverlay />}
      <Subtitles />
      {!guided && <Timeline />}
      <TourTrack />
      <TourGuide />
      <TourWelcome />
      {film && <FilmOverlay id={film} />}
    </div>
  );
}
