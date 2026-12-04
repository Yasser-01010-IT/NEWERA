/** The universe scene: bodies, backdrop, markers, objects, exhibitions, camera. */

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { tourRunning, useWorld } from '../state/store';
import { TOUR_IDS } from '../data/tour';
import { BODIES, DESTINATIONS } from '../data/destinations';
import { Earth, Moon, ProceduralPlanet, Sun } from './Bodies';
import { Nebula, StarField, AsteroidBelt, Orbits, Trajectories } from './Space';
import { Markers } from './Markers';
import { Props } from './Props';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { ExhibitStage } from '../exhibits/ExhibitStage';

const select = (id: string) => () => {
  const { mode, focusId, focus, discover, tour } = useWorld.getState();
  if (mode === 'discover') return;
  if (tourRunning(tour.status) && TOUR_IDS[tour.index] !== id) return; // visite guidée : une étape à la fois
  if (focusId === id && mode === 'focus') discover(id); else focus(id);
};
const hover = (id: string) => (on: boolean) => useWorld.getState().setHover(on ? id : null);
const has = (id: string) => DESTINATIONS.some(d => d.id === id);

/**
 * En mode découverte, le système solaire s'efface (après le début du vol) :
 * seul l'objet exposé reste devant un fond d'étoiles assombri.
 */
function SolarSystem({ children }: { children: ReactNode }) {
  const discovering = useWorld(s => s.mode === 'discover');
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!discovering) { setHidden(false); return; }
    const t = setTimeout(() => setHidden(true), 650);
    return () => clearTimeout(t);
  }, [discovering]);
  return <group visible={!hidden}>{children}</group>;
}

export function Universe() {
  const bloom = useWorld(s => s.settings.bloom);
  return (
    <>
      <color attach="background" args={['#01020a']} />
      <ambientLight intensity={0.06} />
      <Nebula />
      <StarField />
      <SolarSystem>
      <Sun position={BODIES.sun.position} radius={BODIES.sun.radius} />
      <Suspense fallback={null}>
        <Earth position={BODIES.earth.position} radius={BODIES.earth.radius} onSelect={select('earth')} onHover={hover('earth')} />
        <Moon position={BODIES.moon.position} radius={BODIES.moon.radius} onSelect={select('moon')} onHover={hover('moon')} />
      </Suspense>
      <ProceduralPlanet type="mars" glow="#ff9a6b" position={BODIES.mars.position} radius={BODIES.mars.radius} onSelect={has('mars') ? select('mars') : undefined} onHover={hover('mars')} />
      <ProceduralPlanet type="jupiter" glow="#f3d3a0" position={BODIES.jupiter.position} radius={BODIES.jupiter.radius} />
      <ProceduralPlanet type="pluto" glow="#c8b9ff" position={BODIES.pluto.position} radius={BODIES.pluto.radius} onSelect={select('pluto')} onHover={hover('pluto')} />
      <AsteroidBelt />
      <Orbits />
      <Trajectories />
      <Props />
      <Markers />
      </SolarSystem>
      <ExhibitStage />
      <CameraRig />
      {bloom && <Effects />}
    </>
  );
}
