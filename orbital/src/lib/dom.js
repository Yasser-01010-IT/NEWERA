/** Petits utilitaires DOM, sans framework. */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Échappe un texte avant de l'insérer dans un gabarit HTML (saisies du visiteur). */
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ESCAPES[char]);

/** Crée un élément à partir d'un gabarit HTML (un seul élément racine). */
export function html(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
}

/** Formate une date ISO en français (ex. « 14 juillet 2015 »). */
export function formatDate(iso) {
  if (!iso) return '';
  const [year, month, day] = iso.split('-').map(Number);
  if (!month) return String(year);
  const date = new Date(Date.UTC(year, month - 1, day || 1));
  const text = date.toLocaleDateString('fr-FR', { day: day ? 'numeric' : undefined, month: 'long', year: 'numeric', timeZone: 'UTC' });
  return day === 1 ? text.replace(/^1 /, '1er ') : text;
}

/** Petite notification en bas d'écran (lue par les lecteurs d'écran). */
export function toast(message, tone = 'info') {
  const host = $('#om-toasts');
  if (!host) return;
  const item = html(`<div class="om-toast" data-tone="${tone}" role="status">${esc(message)}</div>`);
  host.append(item);
  setTimeout(() => item.classList.add('out'), 3600);
  setTimeout(() => item.remove(), 4200);
}
