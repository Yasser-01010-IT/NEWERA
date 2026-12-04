/**
 * The component's stylesheet, as a string.
 *
 * It is injected once into the document head the first time a loader is
 * created, which keeps the package to a single file at the consumer's end —
 * no CSS import, no bundler plugin, no framework.
 *
 * Everything themeable is a custom property on `.litha-loader`, so recolouring
 * is a one-line change (`colors` option, or your own CSS).
 */
export const STYLE_ID = 'litha-coffee-loader-styles';

export const styles = `
.litha-loader {
  --litha-green: #165C2E;
  --litha-green-dark: #0d3a1d;
  --litha-cream: #f6f1e7;
  --litha-coffee: #4a2c17;
  --litha-coffee-light: #7b4a26;
  --litha-crema: #c89a6a;
  --litha-steel: #d8d4cc;
  --litha-text: #ffffff;
  --litha-backdrop: rgba(9, 24, 15, .78);
  --litha-radius: 18px;
  --litha-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;

  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  font-family: var(--litha-font);
  color: var(--litha-text);
  background: var(--litha-backdrop);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  opacity: 0;
  transition: opacity .28s ease;
}
.litha-loader[data-open="true"] { opacity: 1; }
.litha-loader[hidden] { display: none; }

.litha-panel {
  width: min(360px, 100%);
  padding: 28px 26px 24px;
  border-radius: var(--litha-radius);
  background: linear-gradient(170deg, var(--litha-green), var(--litha-green-dark));
  box-shadow: 0 30px 70px rgba(0, 0, 0, .45);
  text-align: center;
  transform: translateY(10px) scale(.98);
  transition: transform .32s cubic-bezier(.2, .8, .3, 1);
}
.litha-loader[data-open="true"] .litha-panel { transform: none; }

.litha-brand { margin: 0 0 18px; font-size: 11px; letter-spacing: .24em; text-transform: uppercase; opacity: .72; }
.litha-machine { display: block; width: 190px; height: 190px; margin: 0 auto; }
.litha-message { margin: 18px 0 0; min-height: 2.8em; font-size: 14px; line-height: 1.55; }
.litha-percent { margin: 10px 0 0; font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: .02em; }
.litha-bar { margin: 12px 0 0; height: 4px; border-radius: 4px; background: rgba(255, 255, 255, .18); overflow: hidden; }
.litha-bar > span { display: block; height: 100%; width: 0%; border-radius: 4px; background: var(--litha-crema); transition: width .3s ease; }
.litha-loader[data-mode="indeterminate"] .litha-percent,
.litha-loader[data-mode="indeterminate"] .litha-bar { display: none; }

.litha-dismiss {
  margin: 16px 0 0; padding: 10px 22px;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 999px;
  background: rgba(255, 255, 255, .1); color: inherit;
  font: inherit; font-size: 13px; cursor: pointer; transition: background .2s;
}
.litha-dismiss:hover { background: rgba(255, 255, 255, .2); }
.litha-loader:not([data-state="ready"]) .litha-dismiss { display: none; }
.litha-loader :focus-visible { outline: 2px solid var(--litha-cream); outline-offset: 3px; }

/* --- the machine ------------------------------------------------------- */
.litha-stream { transform-origin: 50% 0; }
.litha-fill { transition: y .45s linear, height .45s linear; }
.litha-steam > * { opacity: 0; }

/* pouring */
.litha-loader[data-state="pouring"] .litha-stream { animation: litha-pour .9s ease-in-out infinite; }
.litha-loader[data-state="pouring"] .litha-drop { animation: litha-drip 1.1s linear infinite; }
.litha-loader[data-state="pouring"] .litha-led { animation: litha-blink 1.4s ease-in-out infinite; }
.litha-loader[data-state="pouring"][data-mode="indeterminate"] .litha-fill { animation: litha-swell 2.6s ease-in-out infinite; }

/* ready */
.litha-loader[data-state="ready"] .litha-steam > * { animation: litha-steam 2.6s ease-in-out infinite; }
.litha-loader[data-state="ready"] .litha-steam > :nth-child(2) { animation-delay: .5s; }
.litha-loader[data-state="ready"] .litha-steam > :nth-child(3) { animation-delay: 1s; }
.litha-loader[data-state="ready"] .litha-stream { opacity: 0; }
.litha-loader[data-state="ready"] .litha-panel { --litha-crema: #e3b57f; }

@keyframes litha-pour { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(.9); } }
@keyframes litha-drip { 0% { opacity: 0; transform: translateY(0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translateY(26px); } }
@keyframes litha-blink { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
@keyframes litha-swell { 0%, 100% { transform: translateY(2px); } 50% { transform: translateY(-2px); } }
@keyframes litha-steam {
  0% { opacity: 0; transform: translateY(0) scaleX(1); }
  30% { opacity: .55; }
  100% { opacity: 0; transform: translateY(-16px) scaleX(1.5); }
}

/* --- reduced motion ----------------------------------------------------- */
@media (prefers-reduced-motion: reduce) {
  .litha-loader, .litha-panel, .litha-fill, .litha-bar > span { transition: none; }
  .litha-loader[data-state] :is(.litha-stream, .litha-drop, .litha-led, .litha-fill, .litha-steam > *) { animation: none !important; }
  .litha-loader[data-state="pouring"] .litha-stream { opacity: .85; }
}
/* The media block above cannot reach anything driven from JS, so the component
   checks matchMedia too and sets this attribute. Keep both. */
.litha-loader[data-reduced-motion="true"] :is(.litha-stream, .litha-drop, .litha-led, .litha-fill, .litha-steam > *) { animation: none !important; }
.litha-loader[data-reduced-motion="true"] :is(.litha-panel, .litha-fill, .litha-bar > span) { transition: none; }

@media (max-width: 380px) {
  .litha-panel { padding: 22px 18px 18px; }
  .litha-machine { width: 150px; height: 150px; }
}
`;
