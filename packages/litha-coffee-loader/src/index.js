/**
 * @litha/coffee-loader — « Faites couler le café, pas les performances ! »
 *
 * A modal loading indicator shaped like a Litha Espresso machine: the coffee
 * pours, the glass fills, and when loading finishes the cup is ready to drink
 * before the modal goes away.
 *
 * Zero dependencies, no framework, no build step required at the consumer's
 * end. Works from a bundler (ESM), from a plain `<script>` (global build), and
 * with React / Vue / Angular, because it only ever touches its own DOM node.
 *
 * Both loading modes required by the brief are supported:
 *   - indeterminate: `start()` and let it pour until you `finish()`;
 *   - determinate:   `setProgress(0 … 1)` and it fills to that level.
 *
 * Accessibility is part of the brief, not an afterthought:
 *   - `role="status"` + `aria-live="polite"` for the message, and
 *     `role="progressbar"` with `aria-valuenow` once progress is known;
 *   - announcements are throttled, so a 0–100 % loop does not flood a screen
 *     reader with a hundred updates;
 *   - the decorative machine is `aria-hidden`;
 *   - focus is NOT stolen while loading (a loader must not interrupt what the
 *     user is doing); the dismiss button receives focus only once the coffee
 *     is ready, and only if `autoFocus` is on;
 *   - `prefers-reduced-motion` is honoured in CSS *and* re-checked in JS,
 *     because a CSS media block cannot cover what JS animates;
 *   - sound is off by default.
 *
 * @license MIT
 */
import { styles, STYLE_ID } from './styles.js';
import { machineSvg, drinkSpec, GLASS, DRINK_NAMES } from './machine.js';

const ANNOUNCE_STEP = 10;        // announce progress every 10 %
const MESSAGE_INTERVAL = 3200;   // ms between humorous messages
const FINISH_HOLD = 900;         // ms the "ready" state is shown before dismissal

export const DEFAULT_MESSAGES = [
  'Le café coule…',
  'Mouture en cours, patience.',
  'La crema se forme.',
  'Torréfaction aux granulés de bois.',
  'Encore quelques secondes de bonheur.',
  'Le meilleur code se compile à la pause-café.',
];

const DEFAULT_OPTIONS = {
  drink: 'espresso',
  title: 'LITHA ESPRESSO',
  messages: DEFAULT_MESSAGES,
  readyMessage: 'Votre café est prêt. Bonne dégustation !',
  dismissLabel: 'Déguster',
  colors: null,
  container: null,
  autoFocus: false,
  dismissOnFinish: true,
  closeOnBackdrop: false,
  sound: false,
  rotateMessages: true,
};

let stylesInjected = false;

function injectStyles(doc) {
  if (stylesInjected || doc.getElementById(STYLE_ID)) { stylesInjected = true; return; }
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = styles;
  doc.head.append(style);
  stylesInjected = true;
}

const clamp01 = value => Math.min(1, Math.max(0, Number(value) || 0));

export class LithaCoffeeLoader {
  /** @param {Partial<typeof DEFAULT_OPTIONS>} [options] */
  constructor(options = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    if (!DRINK_NAMES.includes(this.options.drink)) this.options.drink = 'espresso';

    this.state = 'idle';            // idle | pouring | ready
    this.mode = 'indeterminate';    // indeterminate | determinate
    this.progress = 0;
    this.element = null;
    this.messageTimer = null;
    this.finishTimer = null;
    this.messageIndex = 0;
    this.lastAnnounced = -1;
    this.audio = null;

    this.reducedMotion = typeof matchMedia === 'function'
      ? matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false, addEventListener: () => {} };

    this.onReducedMotionChange = () => {
      this.element?.setAttribute('data-reduced-motion', String(this.reducedMotion.matches));
    };
    this.reducedMotion.addEventListener?.('change', this.onReducedMotionChange);
  }

  /* --- DOM ------------------------------------------------------------- */

  build() {
    if (this.element) return this.element;
    const doc = (this.options.container?.ownerDocument) ?? document;
    injectStyles(doc);

    const root = doc.createElement('div');
    root.className = 'litha-loader';
    root.setAttribute('data-state', 'idle');
    root.setAttribute('data-mode', this.mode);
    root.setAttribute('data-reduced-motion', String(this.reducedMotion.matches));
    root.hidden = true;
    root.innerHTML = `
      <div class="litha-panel" role="status" aria-live="polite">
        <p class="litha-brand">${this.escape(this.options.title)}</p>
        ${machineSvg(this.options.drink)}
        <p class="litha-message"></p>
        <p class="litha-percent" aria-hidden="true">0 %</p>
        <div class="litha-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Progression du chargement">
          <span></span>
        </div>
        <button type="button" class="litha-dismiss">${this.escape(this.options.dismissLabel)}</button>
      </div>`;

    this.element = root;
    this.messageNode = root.querySelector('.litha-message');
    this.percentNode = root.querySelector('.litha-percent');
    this.barNode = root.querySelector('.litha-bar');
    this.barFill = root.querySelector('.litha-bar > span');
    this.fillNode = root.querySelector('.litha-fill');
    this.cremaNode = root.querySelector('.litha-crema');
    this.dismissNode = root.querySelector('.litha-dismiss');

    this.dismissNode.addEventListener('click', () => this.stop());
    if (this.options.closeOnBackdrop) {
      root.addEventListener('click', event => { if (event.target === root && this.state === 'ready') this.stop(); });
    }

    if (this.options.colors) {
      for (const [key, value] of Object.entries(this.options.colors)) {
        root.style.setProperty(`--litha-${key}`, value);
      }
    }

    (this.options.container ?? doc.body).append(root);
    return root;
  }

  escape(value) {
    return String(value ?? '').replace(/[&<>"]/g, char =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
  }

  /* --- public API ------------------------------------------------------ */

  /** Show the loader and start pouring. Indeterminate until `setProgress`. */
  start() {
    this.build();
    window.clearTimeout(this.finishTimer);
    this.state = 'pouring';
    this.mode = 'indeterminate';
    this.progress = 0;
    this.lastAnnounced = -1;
    this.messageIndex = 0;

    this.element.hidden = false;
    this.element.setAttribute('data-mode', this.mode);
    this.element.setAttribute('data-state', this.state);
    this.barNode.removeAttribute('aria-valuenow');
    this.barNode.setAttribute('aria-valuetext', 'Chargement en cours, durée inconnue');
    // let the browser paint `hidden = false` before the opening transition
    requestAnimationFrame(() => this.element?.setAttribute('data-open', 'true'));

    this.setMessage(this.options.messages[0] ?? '');
    if (this.options.rotateMessages && this.options.messages.length > 1) {
      this.messageTimer = window.setInterval(() => {
        this.messageIndex = (this.messageIndex + 1) % this.options.messages.length;
        this.setMessage(this.options.messages[this.messageIndex]);
      }, MESSAGE_INTERVAL);
    }
    this.renderFill(this.reducedMotion.matches ? 0.5 : 0.22);
    this.playSound('pour');
    return this;
  }

  /**
   * Switch to determinate mode and fill the glass to `value`.
   * @param {number} value 0 … 1 (values above 1 are treated as percentages)
   */
  setProgress(value) {
    if (!this.element) this.start();
    const normalised = value > 1 ? clamp01(value / 100) : clamp01(value);
    this.progress = normalised;
    if (this.mode !== 'determinate') {
      this.mode = 'determinate';
      this.element.setAttribute('data-mode', 'determinate');
      this.barNode.removeAttribute('aria-valuetext');
    }

    const whole = Math.round(normalised * 100);
    this.percentNode.textContent = `${whole} %`;
    this.barFill.style.width = `${whole}%`;
    this.barNode.setAttribute('aria-valuenow', String(whole));
    this.renderFill(normalised);

    // throttle: a screen reader should not read all 100 steps
    const bucket = Math.floor(whole / ANNOUNCE_STEP);
    if (bucket !== this.lastAnnounced) {
      this.lastAnnounced = bucket;
      this.setMessage(`${this.options.messages[this.messageIndex % this.options.messages.length]} ${whole} %`);
    }
    return this;
  }

  /** The coffee is ready: steam, a distinct state, then dismissal. */
  finish() {
    if (!this.element) this.build();
    window.clearInterval(this.messageTimer);
    this.state = 'ready';
    this.mode = this.mode === 'determinate' ? 'determinate' : this.mode;
    this.element.setAttribute('data-state', 'ready');
    if (this.mode === 'determinate') this.setProgress(1);
    this.renderFill(1);
    this.setMessage(this.options.readyMessage);
    this.playSound('ready');

    if (this.options.autoFocus) this.dismissNode.focus();
    if (this.options.dismissOnFinish) {
      this.finishTimer = window.setTimeout(() => this.stop(), FINISH_HOLD);
    }
    return this;
  }

  /** Hide and remove the modal. Safe to call at any time, including twice. */
  stop() {
    window.clearInterval(this.messageTimer);
    window.clearTimeout(this.finishTimer);
    this.state = 'idle';
    if (!this.element) return this;
    this.element.removeAttribute('data-open');
    const remove = () => { if (this.element) this.element.hidden = true; };
    if (this.reducedMotion.matches) remove();
    else window.setTimeout(remove, 280);
    return this;
  }

  /** Remove the node and detach every listener. */
  destroy() {
    this.stop();
    this.reducedMotion.removeEventListener?.('change', this.onReducedMotionChange);
    this.element?.remove();
    this.element = null;
    return this;
  }

  /* --- internals -------------------------------------------------------- */

  setMessage(text) {
    if (this.messageNode) this.messageNode.textContent = text;
  }

  /** Map a 0–1 value onto the glass rectangle. */
  renderFill(ratio) {
    if (!this.fillNode) return;
    const spec = drinkSpec(this.options.drink);
    const bottom = GLASS.y + GLASS.height;
    const height = spec.fillHeight * clamp01(ratio);
    this.fillNode.setAttribute('y', String(bottom - height));
    this.fillNode.setAttribute('height', String(height));
    if (this.cremaNode) {
      const show = ratio > 0.1;
      this.cremaNode.setAttribute('opacity', show ? '0.9' : '0');
      this.cremaNode.setAttribute('y', String(bottom - height));
      this.cremaNode.setAttribute('height', String(Math.min(spec.crema, height)));
    }
  }

  /** Optional, off by default, and silently skipped where unsupported. */
  playSound(kind) {
    if (!this.options.sound) return;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.audio ??= new AudioContextClass();
      const now = this.audio.currentTime;
      const oscillator = this.audio.createOscillator();
      const gain = this.audio.createGain();
      oscillator.type = kind === 'ready' ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(kind === 'ready' ? 880 : 180, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'ready' ? 0.5 : 0.18));
      oscillator.connect(gain).connect(this.audio.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.6);
    } catch { /* autoplay policy, or no audio device: never block loading */ }
  }

  /* --- convenience ------------------------------------------------------ */

  /**
   * Run a promise behind the loader.
   * @example await LithaCoffeeLoader.wrap(fetch(url), { drink: 'lungo' })
   */
  static async wrap(promise, options) {
    const loader = new LithaCoffeeLoader(options).start();
    try {
      return await promise;
    } finally {
      loader.finish();
    }
  }

  /**
   * Drive the loader from an XHR/fetch-style progress callback.
   * @returns {(loaded: number, total: number) => void}
   */
  progressHandler() {
    return (loaded, total) => {
      if (!total) return;
      this.setProgress(loaded / total);
    };
  }
}

export default LithaCoffeeLoader;
export { DRINK_NAMES };
