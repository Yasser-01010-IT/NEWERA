/** ORBITAL MUSEUM 2046 — immersive 3D world. */

import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Universe } from './scene/Universe';
import { Hud } from './hud/Hud';
import { useWorld } from './state/store';
import { destinationById } from './data/destinations';
// @ts-ignore — module JavaScript du musée
import { setAmbient } from '../src/lib/audio.js';

export function App() {
  const sound = useWorld(s => s.settings.sound);
  const reduced = useWorld(s => s.settings.reducedMotion);
  useEffect(() => { setAmbient(sound); }, [sound]);
  useEffect(() => { document.documentElement.classList.toggle('ow-reduced', reduced); }, [reduced]);
  // Liens directs : /orbital/#jwst ouvre l'exposition ; l'adresse suit la visite.
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const st = useWorld.getState();
      if (!destinationById(id) || (st.mode === 'discover' && st.focusId === id)) return;
      st.endIntro();
      useWorld.setState({ tour: { status: 'off', index: 0 } }); // lien direct : pas de visite imposée
      // D'une exposition à l'autre : on démonte d'abord la précédente.
      if (st.mode === 'discover') { st.back(); setTimeout(() => useWorld.getState().discover(id), 60); }
      else st.discover(id);
    };
    open();
    window.addEventListener('hashchange', open);
    const unsub = useWorld.subscribe((s, prev) => {
      if (s.mode === prev.mode && s.focusId === prev.focusId) return;
      const hash = s.mode === 'discover' && s.focusId ? `#${s.focusId}` : '';
      if (location.hash !== hash) history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
    });
    return () => { window.removeEventListener('hashchange', open); unsub(); };
  }, []);
  return (
    <>
      <Canvas
        className="ow-canvas"
        dpr={[1, 1.75]}
        camera={{ fov: 42, near: 0.05, far: 900, position: [-30, 95, 190] }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        onPointerMissed={() => useWorld.getState().setHover(null)}
        aria-label="Univers 3D de l’Orbital Museum : glissez pour tourner, molette pour zoomer"
      >
        <Universe />
      </Canvas>
      <Hud />
    </>
  );
}
