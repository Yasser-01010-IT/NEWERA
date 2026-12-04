const p="litha-coffee-loader-styles",f=`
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
`,r={x:62,y:106,width:36,height:42,taper:5},m={espresso:{fillHeight:24,colour:"var(--litha-coffee)",crema:5},lungo:{fillHeight:36,colour:"var(--litha-coffee-light)",crema:4},cappuccino:{fillHeight:40,colour:"var(--litha-coffee-light)",crema:11}},y=Object.keys(m);function u(n){var t;return(t=m[n])!=null?t:m.espresso}const h=()=>{const{x:n,y:t,width:e,height:a,taper:s}=r;return`M${n} ${t}h${e}l-${s} ${a}h-${e-s*2}Z`};function b(n){const t=u(n),e=r.y+r.height,a=e-t.fillHeight;return`
<svg class="litha-machine" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
  <!-- machine body -->
  <rect x="28" y="10" width="104" height="76" rx="11" fill="var(--litha-steel)"/>
  <path d="M28 21a11 11 0 0 1 11-11h82a11 11 0 0 1 11 11v17H28Z" fill="var(--litha-green)"/>
  <rect x="42" y="17" width="34" height="13" rx="3.5" fill="rgba(255,255,255,.8)"/>
  <circle class="litha-led" cx="116" cy="24" r="4" fill="var(--litha-crema)"/>
  <rect x="40" y="48" width="80" height="26" rx="5" fill="rgba(0,0,0,.08)"/>
  <rect x="48" y="55" width="30" height="5" rx="2.5" fill="rgba(0,0,0,.18)"/>
  <rect x="48" y="64" width="18" height="4" rx="2" fill="rgba(0,0,0,.12)"/>

  <!-- group head and portafilter -->
  <rect x="70" y="86" width="20" height="8" rx="2.5" fill="#3a3a3a"/>
  <rect x="74" y="93" width="12" height="6" rx="2" fill="#2b2b2b"/>

  <!-- the stream: short, between the head and the top of the liquid -->
  <g class="litha-stream">
    <rect x="78.4" y="99" width="3.2" height="13" rx="1.6" fill="${t.colour}"/>
    <circle class="litha-drop" cx="80" cy="112" r="2.2" fill="${t.colour}"/>
  </g>

  <!-- glass -->
  <clipPath id="litha-glass-clip"><path d="${h()}"/></clipPath>
  <g clip-path="url(#litha-glass-clip)">
    <path d="${h()}" fill="rgba(255,255,255,.16)"/>
    <rect class="litha-fill" x="${r.x-2}" y="${e}" width="${r.width+4}" height="0" fill="${t.colour}"/>
    <rect class="litha-crema" x="${r.x-2}" y="${e}" width="${r.width+4}" height="${t.crema}" fill="var(--litha-crema)" opacity="0"/>
    <rect x="${r.x+4}" y="${r.y}" width="4" height="${r.height}" fill="rgba(255,255,255,.3)"/>
  </g>
  <path d="${h()}" fill="none" stroke="rgba(255,255,255,.72)" stroke-width="2.2" stroke-linejoin="round"/>
  <rect x="${r.x-10}" y="${e+2}" width="${r.width+20}" height="4" rx="2" fill="rgba(255,255,255,.26)"/>

  <!-- steam, only once the coffee is ready -->
  <g class="litha-steam" stroke="var(--litha-cream)" stroke-width="2.4" stroke-linecap="round" fill="none">
    <path d="M71 ${a-10}c-3.5-5 3.5-8.5 0-14"/>
    <path d="M80 ${a-13}c-3.5-5 3.5-8.5 0-14"/>
    <path d="M89 ${a-10}c-3.5-5 3.5-8.5 0-14"/>
  </g>

  <!-- beans, clear of the glass -->
  <g fill="var(--litha-coffee)" opacity=".5">
    <ellipse cx="34" cy="146" rx="7.5" ry="5.2" transform="rotate(-18 34 146)"/>
    <ellipse cx="48" cy="152" rx="7.5" ry="5.2" transform="rotate(16 48 152)"/>
    <ellipse cx="126" cy="148" rx="7.5" ry="5.2" transform="rotate(28 126 148)"/>
  </g>
</svg>`}/**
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
 */const x=10,v=3200,w=900,k=["Le café coule…","Mouture en cours, patience.","La crema se forme.","Torréfaction aux granulés de bois.","Encore quelques secondes de bonheur.","Le meilleur code se compile à la pause-café."],$={drink:"espresso",title:"LITHA ESPRESSO",messages:k,readyMessage:"Votre café est prêt. Bonne dégustation !",dismissLabel:"Déguster",colors:null,container:null,autoFocus:!1,dismissOnFinish:!0,closeOnBackdrop:!1,sound:!1,rotateMessages:!0};let d=!1;function M(n){if(d||n.getElementById(p)){d=!0;return}const t=n.createElement("style");t.id=p,t.textContent=f,n.head.append(t),d=!0}const c=n=>Math.min(1,Math.max(0,Number(n)||0));class g{constructor(t={}){var e,a;this.options={...$,...t},y.includes(this.options.drink)||(this.options.drink="espresso"),this.state="idle",this.mode="indeterminate",this.progress=0,this.element=null,this.messageTimer=null,this.finishTimer=null,this.messageIndex=0,this.lastAnnounced=-1,this.audio=null,this.reducedMotion=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):{matches:!1,addEventListener:()=>{}},this.onReducedMotionChange=()=>{var s;(s=this.element)==null||s.setAttribute("data-reduced-motion",String(this.reducedMotion.matches))},(a=(e=this.reducedMotion).addEventListener)==null||a.call(e,"change",this.onReducedMotionChange)}build(){var t,e,a;if(this.element)return this.element;const s=(e=(t=this.options.container)==null?void 0:t.ownerDocument)!=null?e:document;M(s);const i=s.createElement("div");if(i.className="litha-loader",i.setAttribute("data-state","idle"),i.setAttribute("data-mode",this.mode),i.setAttribute("data-reduced-motion",String(this.reducedMotion.matches)),i.hidden=!0,i.innerHTML=`
      <div class="litha-panel" role="status" aria-live="polite">
        <p class="litha-brand">${this.escape(this.options.title)}</p>
        ${b(this.options.drink)}
        <p class="litha-message"></p>
        <p class="litha-percent" aria-hidden="true">0 %</p>
        <div class="litha-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Progression du chargement">
          <span></span>
        </div>
        <button type="button" class="litha-dismiss">${this.escape(this.options.dismissLabel)}</button>
      </div>`,this.element=i,this.messageNode=i.querySelector(".litha-message"),this.percentNode=i.querySelector(".litha-percent"),this.barNode=i.querySelector(".litha-bar"),this.barFill=i.querySelector(".litha-bar > span"),this.fillNode=i.querySelector(".litha-fill"),this.cremaNode=i.querySelector(".litha-crema"),this.dismissNode=i.querySelector(".litha-dismiss"),this.dismissNode.addEventListener("click",()=>this.stop()),this.options.closeOnBackdrop&&i.addEventListener("click",l=>{l.target===i&&this.state==="ready"&&this.stop()}),this.options.colors)for(const[l,o]of Object.entries(this.options.colors))i.style.setProperty(`--litha-${l}`,o);return((a=this.options.container)!=null?a:s.body).append(i),i}escape(t){return String(t??"").replace(/[&<>"]/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[e])}start(){var t;return this.build(),window.clearTimeout(this.finishTimer),this.state="pouring",this.mode="indeterminate",this.progress=0,this.lastAnnounced=-1,this.messageIndex=0,this.element.hidden=!1,this.element.setAttribute("data-mode",this.mode),this.element.setAttribute("data-state",this.state),this.barNode.removeAttribute("aria-valuenow"),this.barNode.setAttribute("aria-valuetext","Chargement en cours, durée inconnue"),requestAnimationFrame(()=>{var e;return(e=this.element)==null?void 0:e.setAttribute("data-open","true")}),this.setMessage((t=this.options.messages[0])!=null?t:""),this.options.rotateMessages&&this.options.messages.length>1&&(this.messageTimer=window.setInterval(()=>{this.messageIndex=(this.messageIndex+1)%this.options.messages.length,this.setMessage(this.options.messages[this.messageIndex])},v)),this.renderFill(this.reducedMotion.matches?.5:.22),this.playSound("pour"),this}setProgress(t){this.element||this.start();const e=t>1?c(t/100):c(t);this.progress=e,this.mode!=="determinate"&&(this.mode="determinate",this.element.setAttribute("data-mode","determinate"),this.barNode.removeAttribute("aria-valuetext"));const a=Math.round(e*100);this.percentNode.textContent=`${a} %`,this.barFill.style.width=`${a}%`,this.barNode.setAttribute("aria-valuenow",String(a)),this.renderFill(e);const s=Math.floor(a/x);return s!==this.lastAnnounced&&(this.lastAnnounced=s,this.setMessage(`${this.options.messages[this.messageIndex%this.options.messages.length]} ${a} %`)),this}finish(){return this.element||this.build(),window.clearInterval(this.messageTimer),this.state="ready",this.mode=this.mode==="determinate"?"determinate":this.mode,this.element.setAttribute("data-state","ready"),this.mode==="determinate"&&this.setProgress(1),this.renderFill(1),this.setMessage(this.options.readyMessage),this.playSound("ready"),this.options.autoFocus&&this.dismissNode.focus(),this.options.dismissOnFinish&&(this.finishTimer=window.setTimeout(()=>this.stop(),w)),this}stop(){if(window.clearInterval(this.messageTimer),window.clearTimeout(this.finishTimer),this.state="idle",!this.element)return this;this.element.removeAttribute("data-open");const t=()=>{this.element&&(this.element.hidden=!0)};return this.reducedMotion.matches?t():window.setTimeout(t,280),this}destroy(){var t,e,a;return this.stop(),(e=(t=this.reducedMotion).removeEventListener)==null||e.call(t,"change",this.onReducedMotionChange),(a=this.element)==null||a.remove(),this.element=null,this}setMessage(t){this.messageNode&&(this.messageNode.textContent=t)}renderFill(t){if(!this.fillNode)return;const e=u(this.options.drink),a=r.y+r.height,s=e.fillHeight*c(t);if(this.fillNode.setAttribute("y",String(a-s)),this.fillNode.setAttribute("height",String(s)),this.cremaNode){const i=t>.1;this.cremaNode.setAttribute("opacity",i?"0.9":"0"),this.cremaNode.setAttribute("y",String(a-s)),this.cremaNode.setAttribute("height",String(Math.min(e.crema,s)))}}playSound(t){var e,a;if(this.options.sound)try{const s=(e=window.AudioContext)!=null?e:window.webkitAudioContext;if(!s)return;(a=this.audio)!=null||(this.audio=new s);const i=this.audio.currentTime,l=this.audio.createOscillator(),o=this.audio.createGain();l.type=t==="ready"?"sine":"triangle",l.frequency.setValueAtTime(t==="ready"?880:180,i),o.gain.setValueAtTime(1e-4,i),o.gain.exponentialRampToValueAtTime(.06,i+.02),o.gain.exponentialRampToValueAtTime(1e-4,i+(t==="ready"?.5:.18)),l.connect(o).connect(this.audio.destination),l.start(i),l.stop(i+.6)}catch{}}static async wrap(t,e){const a=new g(e).start();try{return await t}finally{a.finish()}}progressHandler(){return(t,e)=>{e&&this.setProgress(t/e)}}}export{g};
