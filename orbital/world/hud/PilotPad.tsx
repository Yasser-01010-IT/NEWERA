/** Ingenuity flight controls: buttons (touch / mouse) and keyboard. */

import { useEffect, useState, type PointerEvent } from 'react';
import { sequence } from '../state/sequence';
import { input, pilot, takeControl } from '../exhibits/ingenuityPilot';

export function PilotPad() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setShown(sequence.time >= 11 || pilot.active);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const keys: Record<string, [keyof typeof input, number]> = {
      ArrowLeft: ['x', -1], KeyA: ['x', -1], ArrowRight: ['x', 1], KeyD: ['x', 1],
      ArrowUp: ['z', -1], KeyW: ['z', -1], ArrowDown: ['z', 1], KeyS: ['z', 1],
      Space: ['y', 1], ShiftLeft: ['y', -1], ShiftRight: ['y', -1], PageUp: ['y', 1], PageDown: ['y', -1],
    };
    const down = (e: KeyboardEvent) => {
      const k = keys[e.code];
      if (!k || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
      e.preventDefault();
      input[k[0]] = k[1];
      takeControl();
    };
    const up = (e: KeyboardEvent) => {
      const k = keys[e.code];
      if (k && input[k[0]] === k[1]) input[k[0]] = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      Object.assign(input, { x: 0, y: 0, z: 0 });
      pilot.active = false;
    };
  }, []);

  if (!shown) return null;
  const hold = (axis: keyof typeof input, value: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture?.(e.pointerId); input[axis] = value; takeControl(); },
    onPointerUp: () => { input[axis] = 0; },
    onPointerCancel: () => { input[axis] = 0; },
    onLostPointerCapture: () => { input[axis] = 0; },
  });
  return (
    <div className="ow-pilot" role="group" aria-label="Commandes de vol d’Ingenuity">
      <p>À vous de piloter</p>
      <div className="ow-pilot-pad">
        <button {...hold('z', -1)} aria-label="Avancer" className="up">▲</button>
        <button {...hold('x', -1)} aria-label="Gauche" className="left">◀</button>
        <button {...hold('x', 1)} aria-label="Droite" className="right">▶</button>
        <button {...hold('z', 1)} aria-label="Reculer" className="down">▼</button>
      </div>
      <div className="ow-pilot-alt">
        <button {...hold('y', 1)} aria-label="Monter">Monter</button>
        <button {...hold('y', -1)} aria-label="Descendre">Descendre</button>
      </div>
      <small>Clavier : flèches / ZQSD-WASD · Espace monte · Maj descend</small>
    </div>
  );
}
