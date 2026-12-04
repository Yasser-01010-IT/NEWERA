/** Numbered points of interest on the exhibited object, positioned in screen space. */

import { useEffect, useRef } from 'react';
import { destinationById } from '../data/destinations';
import { useWorld } from '../state/store';
import { hotspotScreen } from '../state/projection';
import { Infographic } from './Infographic';

export function HotspotLayer() {
  const focusId = useWorld(s => s.focusId);
  const part = useWorld(s => s.part);
  const setPart = useWorld(s => s.setPart);
  // Pendant la visite guidée, le point ① est mis en évidence tant que rien n'est ouvert.
  const guiding = useWorld(s => (s.tour.status === 'exhibit' || s.tour.status === 'next') && s.part === null && s.chapter >= 1);
  const d = destinationById(focusId);
  const items = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      Object.entries(items.current).forEach(([id, el]) => {
        const p = hotspotScreen.get(id);
        if (!el) return;
        if (!p || !p.visible) { el.style.visibility = 'hidden'; return; }
        el.style.visibility = 'visible';
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!d) return null;
  return (
    <div className="ow-hotspots" style={{ ['--c' as string]: d.color }}>
      {d.parts.map((p, i) => (
        <div key={`${d.id}-${p.id}`} className="ow-hotspot-pos" ref={el => { items.current[p.id] = el; }} style={{ visibility: 'hidden' }}>
          <button
            className={`ow-hotspot ${part === p.id ? 'active' : ''} ${guiding && i === 0 ? 'guide' : ''}`}
            onClick={() => setPart(part === p.id ? null : p.id)}
            aria-pressed={part === p.id}
            aria-label={p.label}
          >
            <b>{i + 1}</b><span>{p.label}</span>{guiding && i === 0 && <em className="ow-touch">Touchez-moi</em>}
          </button>
          {part === p.id && <div className="ow-info-anchor"><Infographic info={p.info} color={d.color} /></div>}
        </div>
      ))}
    </div>
  );
}
