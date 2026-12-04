/** GAÏA 2046 — the hall of the portals, then the two worlds loaded on demand. */

import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Hall } from './hall/Hall';
import { CameraDirector, Clock, TagProjector, Warp } from './scene/Director';
import { Effects } from './scene/Effects';
import { Hud } from './hud/Hud';
import { useGaia } from './state/store';
import { preloadWorld } from './lib/transit';
import { setAmbience } from './lib/audio';
import { HALL_HOME } from './hall/layout';
import { snap } from './lib/rig';

const EnvironmentWorld = lazy(() => (preloadWorld('environment') as Promise<{ EnvironmentWorld: ComponentType }>).then(m => ({ default: m.EnvironmentWorld })));
const EnergyWorld = lazy(() => (preloadWorld('energy') as Promise<{ EnergyWorld: ComponentType }>).then(m => ({ default: m.EnergyWorld })));

snap(HALL_HOME.pos, HALL_HOME.look);

export function App() {
  const world = useGaia(s => s.world);
  const quality = useGaia(s => s.quality);
  const sound = useGaia(s => s.sound);
  const reduced = useGaia(s => s.reduced);
  useEffect(() => { setAmbience(sound, world); }, [sound, world]);
  useEffect(() => { document.documentElement.classList.toggle('gaia-reduced', reduced); }, [reduced]);
  const high = quality === 'high';
  return (
    <>
      <Canvas
        className="gaia-canvas"
        shadows={high}
        dpr={high ? [1, 1.75] : [1, 1.25]}
        camera={{ fov: 45, near: 0.1, far: 1400, position: HALL_HOME.pos }}
        gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        onPointerMissed={() => useGaia.getState().setHover(null)}
        aria-label="Univers 3D de GAÏA 2046 : glissez pour regarder autour, touchez les portails et les cercles lumineux"
      >
        <Clock />
        <CameraDirector />
        <TagProjector />
        <Warp />
        {world === 'hall' && <Hall />}
        <Suspense fallback={null}>
          {world === 'environment' && <EnvironmentWorld />}
          {world === 'energy' && <EnergyWorld />}
        </Suspense>
        {high && <Effects />}
      </Canvas>
      <Hud />
      <div id="gaia-flash" className="gaia-flash" aria-hidden="true" />
    </>
  );
}
