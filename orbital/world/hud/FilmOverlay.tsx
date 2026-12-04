/**
 * Optional cinematic sequence. Reuses the museum player (classification,
 * subtitles, Time Freeze). At the end, fades back to the 3D map: the canvas
 * never unmounts, so the visitor's position is preserved.
 */

import { useEffect, useRef, useState } from 'react';
import { useWorld } from '../state/store';
// @ts-ignore — modules JavaScript du musée
import { mountPlayer } from '../../src/components/video/player.js';
// @ts-ignore
import { filmById } from '../../src/data/media-manifest.js';

export function FilmOverlay({ id }: { id: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const close = () => {
    setClosing(true);
    window.setTimeout(() => useWorld.getState().setFilm(null), 500);
  };
  useEffect(() => {
    const film = filmById(id);
    if (!film || !host.current) return undefined;
    useWorld.getState().togglePlay?.();
    const cleanup = mountPlayer(host.current, film);
    const player = host.current.querySelector('.om-player') as HTMLElement | null;
    const observer = new MutationObserver(() => { if (player?.dataset.state === 'ended') close(); });
    if (player) observer.observe(player, { attributes: true, attributeFilter: ['data-state'] });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.om-freeze')) close(); };
    window.addEventListener('keydown', onKey);
    (host.current.querySelector('.om-player-big') as HTMLElement | null)?.focus();
    return () => {
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
      cleanup?.();
      if (!useWorld.getState().playing) useWorld.getState().togglePlay();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <div className={`ow-film ${closing ? 'out' : ''}`} role="dialog" aria-modal="true" aria-label="Séquence cinématique">
      <div className="ow-film-inner">
        <button className="ow-film-close" onClick={close}>Revenir à l’univers ✕</button>
        <div ref={host} />
      </div>
    </div>
  );
}
