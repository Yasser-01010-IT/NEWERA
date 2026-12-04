/** Entry point of the Orbital Museum: immersive 3D universe only. */

import { createRoot } from 'react-dom/client';
import { App } from './App';
import { webglAvailable, asset } from './lib/asset';
import '../src/styles/orbital.css';
import './world.css';

const root = document.getElementById('root')!;
if (webglAvailable()) {
  createRoot(root).render(<App />);
} else {
  // Pas de 3D possible sur cet appareil : message clair et retour au musée.
  root.innerHTML = `
    <div class="ow-nogl">
      <h1>ORBITAL MUSEUM <b>2046</b></h1>
      <p>Cet univers est entièrement en 3D. Votre navigateur ne permet pas l’affichage 3D (WebGL désactivé ou non pris en charge).</p>
      <p>Essayez avec un navigateur récent (Chrome, Edge, Firefox, Safari) ou activez l’accélération matérielle.</p>
      <a href="${asset('musee/?salle=space')}">← Retour au musée NEW ERA</a>
    </div>`;
}
