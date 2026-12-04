/**
 * Almost invisible interface: logo and location, zones, timeline, return,
 * sound and reduced motion. Plus the layer of floating labels.
 */

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { PERIOD_LABEL, YEAR_MAX, YEAR_MIN, periodOf, useGaia } from '../state/store';
import { useTagList } from '../lib/tags';
import { exitWorld, goStation } from '../lib/transit';
import { stationsOf } from '../lib/stations';
import { CO2_MAUNA_LOA, MILESTONES, SOLAR_GW, WIND_GW, measured } from '../lib/data';
import { FOCUS_LABEL, unfocus } from '../lib/focus';

const MUSEUM_URL = `${import.meta.env.BASE_URL}musee/?room=earth`;

/* ── Étiquettes flottantes ─────────────────────────────────────────────── */
function TagLayer() {
  const tags = useTagList();
  return (
    <div className="gaia-tags" aria-hidden="true">
      {tags.map(t => (
        <div key={t.id} className="gaia-tag" style={{ ['--tone' as string]: t.tone ?? '#A3E635' }} ref={el => { t.el = el; }}>
          <i />
          <b>{t.text}</b>
          {t.sub !== undefined && <small>{t.sub}</small>}
        </div>
      ))}
    </div>
  );
}

/* ── Nombre animé ──────────────────────────────────────────────────────── */
function Num({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const obj = useRef({ v: value });
  useEffect(() => {
    const tw = gsap.to(obj.current, { v: value, duration: 0.8, ease: 'power2.out', onUpdate: () => setShown(Math.round(obj.current.v)) });
    return () => { tw.kill(); };
  }, [value]);
  return <>{shown.toLocaleString('fr-FR')}</>;
}

/* ── Frise 2006 → 2046 ─────────────────────────────────────────────────── */
function Timeline() {
  const year = useGaia(s => s.year);
  const world = useGaia(s => s.world);
  const setYear = useGaia(s => s.setYear);
  const period = periodOf(year);
  const pct = ((year - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 100;
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const m = MILESTONES.find(x => x.year === year && x.world === world);
    if (!m) return;
    setToast(m.text);
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [year, world]);

  let data: React.ReactNode;
  if (world === 'environment') {
    const co2 = measured(CO2_MAUNA_LOA, year);
    data = co2
      ? <>CO₂ <b><Num value={co2.value} /></b> ppm <em>{co2.year} · NOAA Mauna Loa</em></>
      : <em>{period === 'projection' ? 'Scénario illustratif' : 'Futur imaginé : aucune mesure'}</em>;
  } else {
    const s = measured(SOLAR_GW, year);
    const w = measured(WIND_GW, year);
    data = s && w
      ? <>☀ <b><Num value={s.value} /></b> GW · ≋ <b><Num value={w.value} /></b> GW <em>monde {s.year} · IRENA</em></>
      : year <= 2026
        ? <em>Capacités mondiales IRENA affichées à partir de 2010</em>
        : <em>{period === 'projection' ? 'Scénario illustratif' : 'Futur imaginé : aucune mesure'}</em>;
  }

  return (
    <div className={`gaia-timeline p-${period}`}>
      {toast && <p className="gaia-toast" role="status">{toast}</p>}
      <div className="gaia-tl-head">
        <span className="gaia-tl-year">{year}</span>
        <span className="gaia-tl-period">{PERIOD_LABEL[period]}</span>
        <span className="gaia-tl-data">{data}</span>
      </div>
      <div className="gaia-tl-track">
        <span className="seg history" style={{ width: `${(20 / 40) * 100}%` }} />
        <span className="seg projection" style={{ width: `${(9 / 40) * 100}%` }} />
        <span className="seg fiction" style={{ width: `${(11 / 40) * 100}%` }} />
        <span className="gaia-tl-thumb" style={{ left: `${pct}%` }} />
        <input
          type="range" min={YEAR_MIN} max={YEAR_MAX} step={1} value={year}
          onChange={e => setYear(Number(e.target.value))}
          aria-label="Année"
          aria-valuetext={`${year}, ${PERIOD_LABEL[period]}`}
        />
      </div>
      <div className="gaia-tl-ticks" aria-hidden="true">
        <span>2006</span><span>2026</span><span>2035</span><span>2046</span>
      </div>
    </div>
  );
}

/* ── Interface principale ──────────────────────────────────────────────── */
export function Hud() {
  const world = useGaia(s => s.world);
  const transit = useGaia(s => s.transit);
  const station = useGaia(s => s.station);
  const focus = useGaia(s => s.focus);
  const sound = useGaia(s => s.sound);
  const reduced = useGaia(s => s.reduced);
  const melt = useGaia(s => s.melt);
  const { toggleSound, toggleReduced, setMelt } = useGaia.getState();
  const [hint, setHint] = useState(true);

  useEffect(() => {
    setHint(true);
    const t = window.setTimeout(() => setHint(false), world === 'hall' ? 14000 : 9000);
    return () => window.clearTimeout(t);
  }, [world]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const st = useGaia.getState();
      if (st.focus) unfocus();
      else if (st.world !== 'hall') void exitWorld();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const inWorld = world !== 'hall';
  const stations = inWorld ? stationsOf(world) : [];
  const here = stations.find(s => s.id === station);
  const busy = Boolean(transit);

  return (
    <div className={`gaia-hud w-${world} ${busy ? 'busy' : ''}`}>
      <TagLayer />

      <header className="gaia-top">
        <a className="gaia-logo" href={MUSEUM_URL} aria-label="GAÏA 2046, retour au musée NEW ERA">
          <span className="gaia-mark" aria-hidden="true" />
          GAÏA <b>2046</b>
        </a>
        <p className="gaia-where" aria-live="polite">
          {world === 'hall' ? 'Hall des portails' : world === 'environment' ? 'Environnement' : 'Énergie'}
          {inWorld && here && <> · <span>{focus ? FOCUS_LABEL[focus] ?? here.label : here.label}</span></>}
        </p>
        <div className="gaia-tools">
          <button className={`gaia-icon ${sound ? 'on' : ''}`} onClick={toggleSound} aria-pressed={sound} title={sound ? 'Couper le son' : 'Activer le son'}>
            {sound ? '♪' : '♪̸'}<span className="sr">{sound ? 'Couper le son' : 'Activer le son'}</span>
          </button>
          <button className={`gaia-icon ${reduced ? 'on' : ''}`} onClick={toggleReduced} aria-pressed={reduced} title="Animations réduites">
            ◐<span className="sr">Animations réduites</span>
          </button>
          {inWorld ? (
            <button className="gaia-back" onClick={() => void exitWorld()} disabled={busy}>← Hall des portails</button>
          ) : (
            <a className="gaia-back" href={MUSEUM_URL}>← Musée</a>
          )}
        </div>
      </header>

      {inWorld && (
        <nav className="gaia-zones" aria-label="Zones">
          {stations.map(s => (
            <button key={s.id} className={s.id === station ? 'on' : ''} onClick={() => goStation(s.id)} disabled={busy} aria-current={s.id === station ? 'location' : undefined}>
              <i />{s.label}
            </button>
          ))}
        </nav>
      )}

      {focus && !busy && (
        <button className="gaia-unfocus" onClick={unfocus}>← Revenir</button>
      )}

      {focus === 'glacier' && !busy && (
        <label className="gaia-melt">
          <span>Fonte <em>simulation illustrative</em></span>
          <input type="range" min={0} max={1} step={0.01} value={melt} onChange={e => setMelt(Number(e.target.value))} />
        </label>
      )}

      {inWorld && !busy && <Timeline />}

      {hint && !busy && (
        <p className="gaia-hint">
          {world === 'hall'
            ? 'Choisissez un portail : survolez-le, puis touchez-le pour le traverser.'
            : 'Touchez les cercles lumineux · glissez pour regarder autour · faites défiler les années en bas.'}
        </p>
      )}
    </div>
  );
}
