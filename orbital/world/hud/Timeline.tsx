/**
 * Floating 2006 → 2046 timeline. Selecting a year lights up the matching
 * markers, dims the others, tints the nebula and flies the camera to the
 * period.
 */

import { useMemo } from 'react';
import { DESTINATIONS, KIND_LABEL, kindOfYear } from '../data/destinations';
import { useWorld } from '../state/store';

const FIRST = 2006;
const LAST = 2046;

export function Timeline() {
  const year = useWorld(s => s.year);
  const setYear = useWorld(s => s.setYear);
  const mode = useWorld(s => s.mode);
  const years = useMemo(() => {
    const set = new Set<number>();
    DESTINATIONS.forEach(d => d.years.forEach(y => set.add(y)));
    return [...set].sort((a, b) => a - b);
  }, []);
  const pct = (y: number) => ((y - FIRST) / (LAST - FIRST)) * 100;
  const step = (dir: number) => {
    const cur = year ?? (dir > 0 ? FIRST - 1 : LAST + 1);
    const next = dir > 0 ? years.find(y => y > cur) : [...years].reverse().find(y => y < cur);
    if (next) setYear(next);
  };
  if (mode === 'intro') return null;
  const kind = year ? kindOfYear(year) : null;

  return (
    <nav className={`ow-timeline ${mode === 'discover' ? 'compact' : ''}`} aria-label="Frise chronologique 2006 à 2046">
      <button className="ow-tl-step" onClick={() => step(-1)} aria-label="Année précédente">‹</button>
      <div className="ow-tl-track">
        <div className="ow-tl-band history" style={{ left: 0, width: `${pct(2026.5)}%` }}><span>Histoire</span></div>
        <div className="ow-tl-band projection" style={{ left: `${pct(2026.5)}%`, width: `${pct(2035.5) - pct(2026.5)}%` }}><span>Projections</span></div>
        <div className="ow-tl-band imagined" style={{ left: `${pct(2035.5)}%`, width: `${100 - pct(2035.5)}%` }}><span>Futur imaginé</span></div>
        {years.map(y => (
          <button
            key={y}
            className={`ow-tl-dot ${year === y ? 'on' : ''}`}
            data-kind={kindOfYear(y)}
            style={{ left: `${pct(y)}%` }}
            onClick={() => setYear(year === y ? null : y)}
            aria-label={`${y} · ${KIND_LABEL[kindOfYear(y)]}`}
            aria-pressed={year === y}
          ><span>{y}</span></button>
        ))}
        {[2006, 2016, 2026, 2036, 2046].map(y => <i key={y} className="ow-tl-tick" style={{ left: `${pct(y)}%` }}>{y}</i>)}
        {year && (
          <div key={year} className="ow-tl-bubble" data-kind={kind ?? ''} style={{ left: `${pct(year)}%` }} aria-live="polite">
            <b>{year}</b><small>{kind ? KIND_LABEL[kind] : ''}</small>
          </div>
        )}
      </div>
      <button className="ow-tl-step" onClick={() => step(1)} aria-label="Année suivante">›</button>
      {year && <button className="ow-tl-clear" onClick={() => setYear(null)} aria-label="Afficher toutes les années">Tout</button>}
    </nav>
  );
}
