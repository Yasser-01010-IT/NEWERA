/**
 * NOVA, the automatic guide. It offers the tour on arrival, then chains the
 * 11 stops in chronological order: flight → animated exhibit → next
 * stop. At every moment, one sentence says where to look and where to click.
 */

import { useEffect, useRef, useState } from 'react';
import { destinationById, KIND_LABEL } from '../data/destinations';
import { TOUR } from '../data/tour';
import { tourRunning, useWorld } from '../state/store';
import { sequence } from '../state/sequence';
import { speak } from '../lib/narrator';
import { pilot } from '../exhibits/ingenuityPilot';

const TRAVEL_MS = 3600;
const NEXT_SECONDS = 9;

/* ── Pilote automatique de la visite ─────────────────────────────────── */
export function useTourController() {
  const status = useWorld(s => s.tour.status);
  const index = useWorld(s => s.tour.index);

  // Vol vers l'étape, NOVA parle, puis l'exposition s'ouvre toute seule.
  useEffect(() => {
    if (status !== 'travel') return;
    const stop = TOUR[index];
    const st = useWorld.getState();
    const line = stop.chapter ? `${stop.chapter}. ${stop.travel}` : stop.travel;
    const speakTimer = setTimeout(() => speak(line, { voice: useWorld.getState().settings.voice }), 200);
    const enterTimer = setTimeout(() => {
      const now = useWorld.getState();
      if (now.tour.status !== 'travel' || now.tour.index !== index) return;
      if (!(now.mode === 'discover' && now.focusId === stop.id)) now.discover(stop.id);
      now.setTourStatus('exhibit');
    }, st.settings.reducedMotion ? 1500 : TRAVEL_MS);
    return () => { clearTimeout(speakTimer); clearTimeout(enterTimer); };
  }, [status, index]);

  // Pendant l'exposition : fin de séquence → étape suivante ; sortie → pause.
  useEffect(() => {
    if (status !== 'exhibit') return;
    const timer = setInterval(() => {
      const st = useWorld.getState();
      if (st.mode !== 'discover' || st.focusId !== TOUR[index].id) { st.setTourStatus('paused'); return; }
      if (sequence.total > 0 && sequence.time >= sequence.total - 0.05) st.setTourStatus('next');
    }, 250);
    return () => clearInterval(timer);
  }, [status, index]);

  // Étape finie mais le visiteur ressort de l'exposition → pause aussi.
  useEffect(() => {
    if (status !== 'next') return;
    const timer = setInterval(() => {
      const st = useWorld.getState();
      if (st.mode !== 'discover') st.setTourStatus('paused');
    }, 250);
    return () => clearInterval(timer);
  }, [status]);
}

/* ── Avatar holographique ────────────────────────────────────────────── */
function Nova({ big = false }: { big?: boolean }) {
  return (
    <span className={`ow-nova ${big ? 'big' : ''}`} aria-hidden="true">
      <i /><i /><b />
    </span>
  );
}

/* ── Accueil : la visite est proposée en premier ─────────────────────── */
export function TourWelcome() {
  const mode = useWorld(s => s.mode);
  const status = useWorld(s => s.tour.status);
  const voice = useWorld(s => s.settings.voice);
  const { startTour, endTour, setSetting } = useWorld.getState();
  const [withVoice, setWithVoice] = useState(true);
  const [left, setLeft] = useState(12);
  // NOVA apparaît dès l'ouverture de la porte, pendant que la caméra arrive de l'espace.
  const visible = status === 'offer' && (mode === 'intro' || mode === 'universe');
  const counting = visible && mode === 'universe';

  // Démarrage automatique si le visiteur ne choisit rien.
  // Salutation de NOVA à l'arrivée (si le navigateur autorise la voix).
  const greeted = useRef(false);
  useEffect(() => {
    if (!visible || greeted.current) return;
    greeted.current = true;
    const t = setTimeout(() => speak('Bonjour, je suis NOVA, votre guide. Touchez le bouton Commencer la visite : je vous emmène de deux mille six à deux mille quarante-six.', { voice: true }), 900);
    return () => clearTimeout(t);
  }, [visible]);

  useEffect(() => {
    if (!counting) return;
    setLeft(12);
    const timer = setInterval(() => setLeft(l => l - 1), 1000);
    return () => clearInterval(timer);
  }, [counting]);
  useEffect(() => { if (counting && left <= 0) startTour(0); }, [counting, left, startTour]);

  if (!visible) return null;
  const begin = () => {
    if (withVoice !== voice) setSetting('voice', withVoice);
    startTour(0);
  };
  return (
    <section className="ow-welcome" role="dialog" aria-labelledby="ow-welcome-title">
      <Nova big />
      <p className="ow-welcome-kicker">PORTE 03 · ORBITAL MUSEUM 2046 · VISITE GUIDÉE ≈ 5 MIN</p>
      <h2 id="ow-welcome-title">Bonjour, je suis NOVA.</h2>
      <p className="ow-welcome-text">Je vous emmène de <b>2006</b> à <b>2046</b>, dans l’ordre.<br />Vous n’avez rien à chercher : suivez-moi.</p>
      <ol className="ow-welcome-parts">
        <li data-kind="history"><b>1</b> Histoire vérifiée<small>2006 → 2026</small></li>
        <li data-kind="projection"><b>2</b> Projections<small>2027 → 2035</small></li>
        <li data-kind="imagined"><b>3</b> Futur imaginé<small>2036 → 2046</small></li>
      </ol>
      <button className="ow-welcome-start" onClick={begin} autoFocus>
        <span className="ow-welcome-ring" style={{ ['--p' as string]: counting ? `${(left / 12) * 100}%` : '100%' }} />
        ▶ Commencer la visite
        <small>{counting ? `démarrage automatique dans ${Math.max(0, left)} s` : 'touchez ici pour commencer'}</small>
      </button>
      <label className="ow-welcome-voice">
        <input type="checkbox" checked={withVoice} onChange={e => setWithVoice(e.target.checked)} />
        Avec la voix de NOVA
      </label>
      <button className="ow-welcome-free" onClick={endTour}>Je préfère explorer librement</button>
    </section>
  );
}

/* ── Bulle du guide : une seule consigne à la fois ───────────────────── */
export function TourGuide() {
  const status = useWorld(s => s.tour.status);
  const index = useWorld(s => s.tour.index);
  const mode = useWorld(s => s.mode);
  const part = useWorld(s => s.part);
  const film = useWorld(s => s.film);
  const { tourNext, startTour, endTour, setChapter, discover, setTourStatus } = useWorld.getState();
  const [left, setLeft] = useState(NEXT_SECONDS);
  const [held, setHeld] = useState(false);
  const heldRef = useRef(false);

  // Compte à rebours vers l'étape suivante (suspendu si le visiteur explore).
  useEffect(() => {
    if (status !== 'next') return;
    setLeft(NEXT_SECONDS);
    setHeld(false);
    heldRef.current = false;
    const timer = setInterval(() => {
      const st = useWorld.getState();
      if (st.part !== null || st.film || pilot.active) { heldRef.current = true; setHeld(true); }
      if (heldRef.current) return;
      setLeft(l => l - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [status, index]);
  useEffect(() => { if (status === 'next' && !held && left <= 0) tourNext(); }, [status, held, left, tourNext]);

  if (status === 'done') {
    return (
      <aside className="ow-guide center" aria-live="polite">
        <Nova />
        <div>
          <p className="ow-guide-step">VISITE TERMINÉE · 11 / 11</p>
          <p className="ow-guide-text">Bravo ! Vous avez traversé 40 ans d’exploration spatiale. Maintenant, explorez librement : cliquez sur n’importe quelle balise.</p>
          <div className="ow-guide-actions">
            <button className="primary" onClick={endTour}>Explorer librement</button>
            <button onClick={() => startTour(0)}>Recommencer la visite</button>
          </div>
        </div>
      </aside>
    );
  }
  if (!tourRunning(status) || film) return null;

  const stop = TOUR[index];
  const d = destinationById(stop.id)!;
  const nextStop = TOUR[index + 1];
  const nextD = nextStop ? destinationById(nextStop.id) : null;
  const placement = mode === 'discover' ? 'side' : 'center';

  let text = stop.travel;
  let actions: React.ReactNode = null;
  if (status === 'travel') {
    text = stop.travel;
  } else if (status === 'exhibit') {
    text = part ? 'Bien ! Touchez un autre point numéroté, ou laissez la séquence continuer.' : stop.look;
  } else if (status === 'next') {
    text = nextD ? `Étape terminée. Prochaine destination : ${nextStop!.when} · ${nextD.title}.` : 'Dernière étape terminée !';
    actions = (
      <div className="ow-guide-actions">
        <button className="primary" onClick={tourNext}>
          {nextD ? 'Suivant ▸' : 'Terminer ▸'}
          {!held && <small>{Math.max(0, left)} s</small>}
        </button>
        <button onClick={() => setChapter(0)}>Revoir</button>
      </div>
    );
    if (held) text = 'Prenez votre temps. Quand vous êtes prêt, touchez « Suivant ».';
  } else if (status === 'paused') {
    text = `Visite en pause sur « ${d.title} ».`;
    actions = (
      <div className="ow-guide-actions">
        <button className="primary" onClick={() => { discover(stop.id); setTourStatus('exhibit'); }}>Reprendre ▸</button>
        <button onClick={endTour}>Quitter la visite</button>
      </div>
    );
  }

  return (
    <aside className={`ow-guide ${placement}`} aria-live="polite" style={{ ['--c' as string]: d.color }}>
      <Nova />
      <div>
        <p className="ow-guide-step">
          ÉTAPE {index + 1} / {TOUR.length} · {stop.when}
          {d.kind !== 'history' && <em data-kind={d.kind}> · {KIND_LABEL[d.kind]}</em>}
        </p>
        {status === 'travel' && stop.chapter && <p className="ow-guide-chapter">{stop.chapter}</p>}
        <p className="ow-guide-text">{text}</p>
        {actions}
      </div>
    </aside>
  );
}

/* ── Fil chronologique de la visite (remplace la frise pendant le tour) ─ */
export function TourTrack() {
  const status = useWorld(s => s.tour.status);
  const index = useWorld(s => s.tour.index);
  const { startTour, tourPrev, tourNext, endTour } = useWorld.getState();
  if (!tourRunning(status)) return null;
  return (
    <nav className="ow-tour-track" aria-label="Étapes de la visite guidée">
      <button className="ow-tl-step" onClick={tourPrev} disabled={index === 0} aria-label="Étape précédente">‹</button>
      <ol>
        {TOUR.map((s, i) => {
          const d = destinationById(s.id)!;
          return (
            <li key={s.id} data-kind={d.kind} className={i === index ? 'on' : i < index ? 'done' : ''}>
              <button onClick={() => startTour(i)} aria-current={i === index ? 'step' : undefined} aria-label={`Étape ${i + 1} : ${s.when}, ${d.title}`}>
                <i />
                <span>{s.when}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <button className="ow-tl-step" onClick={tourNext} aria-label="Étape suivante">›</button>
      <button className="ow-tl-clear" onClick={endTour}>Quitter</button>
    </nav>
  );
}
