/** Entry point of GAÏA 2046: the two portals and their 3D worlds. */

import { createRoot } from 'react-dom/client';
import { App } from './App';
import gsap from 'gsap';
import './gaia.css';

// Tests automatisés (navigateur sans écran, très lent) : minutage réel.
if (new URLSearchParams(location.search).has('nolag')) gsap.ticker.lagSmoothing(0);

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

const root = document.getElementById('root')!;
if (webglAvailable()) {
  createRoot(root).render(<App />);
} else {
  root.innerHTML = `
    <div class="gaia-nogl">
      <h1>GAÏA <b>2046</b></h1>
      <p>Cette salle est entièrement en 3D, et votre navigateur ne permet pas l’affichage 3D (WebGL désactivé ou non pris en charge).</p>
      <p>Essayez avec un navigateur récent ou activez l’accélération matérielle.</p>
      <a href="${import.meta.env.BASE_URL}musee/?room=earth">← Retour au musée NEW ERA</a>
    </div>`;
}
