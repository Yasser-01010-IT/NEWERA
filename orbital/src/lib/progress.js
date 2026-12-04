/**
 * Progression du visiteur : passeport, salles visitées, films, missions,
 * quiz, badges. Tout est stocké localement, sans inscription.
 *
 * Chaque badge rapporte aussi des jetons Chronos dans le musée NEW ERA.
 */

import { load, save, remove } from './storage.js';
import { addChips } from '../../../casino/wallet.js';
import { toast } from './dom.js';

const KEY = 'orbital.passport.v1';
export const CHANGE = 'orbital:progress';

export const BADGES = [
  { id: 'ticket', icon: '🎫', title: 'Embarquement', text: 'Votre billet temporel est validé.' },
  { id: 'first-room', icon: '🚪', title: 'Premier pas', text: 'Première salle d’exposition visitée.' },
  { id: 'all-rooms', icon: '🏛️', title: 'Grand voyageur', text: 'Les quatre salles visitées.' },
  { id: 'timeline', icon: '🕰️', title: 'Chrononaute', text: '10 années explorées sur la chronologie.' },
  { id: 'cinephile', icon: '🎬', title: 'Cinéphile', text: '3 films de l’exposition regardés.' },
  { id: 'time-freeze', icon: '❄️', title: 'Maître du temps', text: '5 points d’intérêt explorés avec le Time Freeze.' },
  { id: 'universe', icon: '🛰️', title: 'Navigateur orbital', text: '5 objets découverts dans l’univers 3D.' },
  { id: 'mission-orbit', icon: '🌍', title: 'Contrôleur orbital', text: 'Mission A réussie.' },
  { id: 'mission-landing', icon: '🌕', title: 'Alunissage', text: 'Mission B réussie.' },
  { id: 'mission-habitat', icon: '🔴', title: 'Architecte martien', text: 'Mission C : habitat viable.' },
  { id: 'quiz', icon: '🧠', title: 'Savant de l’espace', text: '6 bonnes réponses aux quiz.' },
  { id: 'inventor', icon: '💡', title: 'Inventeur', text: 'Une invention créée au laboratoire.' },
  { id: 'nova', icon: '✨', title: 'Ami de NOVA', text: '3 questions posées à NOVA.' },
];

const CERTIFICATE_THRESHOLD = 7;

function fresh() {
  return {
    explorer: null, // { name, avatar, id, issuedAt }
    rooms: [],
    years: [],
    films: [],
    hotspots: [],
    objects: [],
    missions: {}, // id → meilleur score
    quiz: {}, // questionId → true/false
    inventions: [],
    novaQuestions: 0,
    badges: [],
    history: [], // { at, label }
  };
}

let state = { ...fresh(), ...load(KEY, {}) };

function commit(label) {
  if (label) state.history = [{ at: new Date().toISOString(), label }, ...state.history].slice(0, 40);
  save(KEY, state);
  window.dispatchEvent(new CustomEvent(CHANGE, { detail: state }));
}

export const getState = () => state;
export const certificateUnlocked = () => state.badges.length >= CERTIFICATE_THRESHOLD;
export const CERTIFICATE_BADGES = CERTIFICATE_THRESHOLD;

export function award(id) {
  if (state.badges.includes(id)) return false;
  const badge = BADGES.find(item => item.id === id);
  if (!badge) return false;
  state.badges.push(id);
  addChips(20, `Badge ${badge.title}`);
  commit(`Badge obtenu : ${badge.title}`);
  toast(`${badge.icon} Badge « ${badge.title} » · +20 jetons Chronos`, 'gold');
  return true;
}

function addUnique(list, value) {
  if (state[list].includes(value)) return false;
  state[list].push(value);
  return true;
}

export function createExplorer({ name, avatar, id }) {
  state.explorer = { name, avatar, id, issuedAt: new Date().toISOString() };
  commit(`Billet émis pour ${name}`);
  award('ticket');
}

export function visitRoom(roomId, title) {
  if (!addUnique('rooms', roomId)) return;
  commit(`Salle visitée : ${title}`);
  award('first-room');
  if (state.rooms.length >= 4) award('all-rooms');
}

export function exploreYear(year) {
  if (!addUnique('years', year)) return;
  commit();
  if (state.years.length >= 10) award('timeline');
}

export function watchFilm(filmId, title) {
  if (!addUnique('films', filmId)) return;
  commit(`Film regardé : ${title}`);
  if (state.films.length >= 3) award('cinephile');
}

export function exploreHotspot(id) {
  if (!addUnique('hotspots', id)) return;
  commit();
  if (state.hotspots.length >= 5) award('time-freeze');
}

export function discoverObject(id) {
  if (!addUnique('objects', id)) return;
  commit();
  if (state.objects.length >= 5) award('universe');
}

export function completeMission(id, score, success, label) {
  const best = state.missions[id] ?? 0;
  state.missions[id] = Math.max(best, score);
  commit(`${label} : ${success ? 'réussite' : 'tentative'} (${score} pts)`);
  if (success) award(`mission-${id}`);
}

export function answerQuiz(questionId, correct) {
  if (questionId in state.quiz) return;
  state.quiz[questionId] = correct;
  commit();
  if (Object.values(state.quiz).filter(Boolean).length >= 6) award('quiz');
}

export function addInvention(card) {
  state.inventions = [card, ...state.inventions].slice(0, 12);
  commit(`Invention créée : ${card.name}`);
  award('inventor');
}

export function countNovaQuestion() {
  state.novaQuestions += 1;
  commit();
  if (state.novaQuestions >= 3) award('nova');
}

export function resetProgress() {
  remove(KEY);
  state = fresh();
  commit();
}
