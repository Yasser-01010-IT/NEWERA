/* Entry point for « Salle 05 · Du quotidien à l'exploit » (défi Decathlon). */
import '../style.css';
import '../src/collection/collection.css';
import { mountCollection } from '../src/collection/render.js';

mountCollection(document.getElementById('objets-root'), { base: import.meta.env.BASE_URL });
