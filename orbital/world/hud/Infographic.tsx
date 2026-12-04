/**
 * Visual information engine: count-ups, progress rings, before/after
 * comparisons, animated steps, infrared light diagram. Attached to the
 * 3D object (Html overlay), never a long paragraph.
 */

import { useEffect, useState } from 'react';
import type { Infographic as Info } from '../data/destinations';
import { useWorld } from '../state/store';

export function useCountUp(to: number, duration = 1200, deps: unknown[] = []) {
  const reduced = useWorld(s => s.settings.reducedMotion);
  const [value, setValue] = useState(reduced ? to : 0);
  useEffect(() => {
    if (reduced) { setValue(to); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(to * (1 - Math.pow(1 - t, 4)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, duration, reduced, ...deps]);
  return value;
}

export const formatNumber = (n: number, decimals = 0) =>
  n.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export function CountUp({ value, decimals = 0, prefix = '', suffix = '', duration }: { value: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  // Les années ne se comptent pas depuis 0 : elles « défilent » sur la dernière décennie.
  const isYear = Number.isInteger(value) && value > 1900 && value < 2100 && !suffix;
  const v = useCountUp(isYear ? 30 : value, duration);
  const shown = isYear ? Math.round(value - 30 + v) : v;
  return <>{prefix}{formatNumber(shown, decimals)}{suffix}</>;
}

function Ring({ value, max, suffix, color }: { value: number; max: number; suffix?: string; color: string }) {
  const v = useCountUp(value, 1400);
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 90 90" className="ow-ring" aria-hidden="true">
      <circle cx="45" cy="45" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="6" />
      <circle cx="45" cy="45" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - v / max)} transform="rotate(-90 45 45)" />
      <text x="45" y="52" textAnchor="middle">{Math.round(v)}{suffix ?? ''}</text>
    </svg>
  );
}

function LightDiagram({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 220 110" className="ow-light" aria-hidden="true">
      <defs>
        <linearGradient id="spec" x1="0" x2="1">
          <stop offset="0" stopColor="#7b5cff" /><stop offset=".25" stopColor="#3fa9ff" /><stop offset=".45" stopColor="#4dff9a" />
          <stop offset=".6" stopColor="#ffe14d" /><stop offset=".75" stopColor="#ff5a3d" /><stop offset="1" stopColor="#6b1010" />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="200" height="14" rx="7" fill="url(#spec)" />
      <rect x="10" y="10" width="96" height="14" rx="7" fill="none" stroke="#fff" strokeOpacity=".7" />
      <text x="58" y="38" textAnchor="middle">visible</text>
      <rect x="106" y="10" width="104" height="14" rx="7" fill="none" stroke={color} strokeWidth="2" />
      <text x="158" y="38" textAnchor="middle" fill={color}>infrarouge · Webb</text>
      <path className="ow-wave" d="M10 76 q10 -18 20 0 t20 0 t20 0 t20 0" fill="none" stroke="#3fa9ff" strokeWidth="2.5" />
      <path className="ow-arrow" d="M96 76 h22 m-6 -6 l6 6 l-6 6" fill="none" stroke="#fff" strokeWidth="2" />
      <path className="ow-wave long" d="M126 76 q20 -22 40 0 t40 0" fill="none" stroke={color} strokeWidth="2.5" />
      <text x="50" y="104" textAnchor="middle">lumière émise</text>
      <text x="166" y="104" textAnchor="middle">étirée par l’expansion</text>
    </svg>
  );
}

export function Infographic({ info, color }: { info: Info; color: string }) {
  return (
    <div className="ow-info" style={{ ['--c' as string]: color }} role="status">
      {info.type === 'stat' && (
        <p className="ow-info-big"><CountUp value={info.value} decimals={info.decimals} suffix={info.suffix} /></p>
      )}
      {info.type === 'ring' && <Ring value={info.value} max={info.max} suffix={info.suffix} color={color} />}
      {info.type === 'compare' && (
        <ul className="ow-compare">
          {info.items.map((item, i) => (
            <li key={item.label} data-tone={item.tone ?? ''} style={{ ['--w' as string]: `${Math.max(3, item.value * 100)}%`, ['--d' as string]: `${i * 0.25}s` }}>
              <span>{item.label}</span><i /><b>{item.display}</b>
            </li>
          ))}
        </ul>
      )}
      {info.type === 'steps' && (
        <ol className="ow-steps">
          {info.items.map((item, i) => <li key={item} style={{ ['--d' as string]: `${i * 0.22}s` }}><b>{i + 1}</b>{item}</li>)}
        </ol>
      )}
      {info.type === 'light' && <LightDiagram color={color} />}
      <p className="ow-info-caption">{info.caption}</p>
    </div>
  );
}
