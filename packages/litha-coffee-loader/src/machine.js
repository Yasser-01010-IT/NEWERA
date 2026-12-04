/**
 * The espresso machine, as inline SVG.
 *
 * SVG rather than canvas: it scales crisply, the glass fill is a single `y` /
 * `height` pair driven straight from the progress value, and every animation
 * can be expressed in CSS — which means `prefers-reduced-motion` works
 * declaratively and the component keeps zero dependencies.
 *
 * The whole drawing is `aria-hidden`: it carries no information that is not
 * also in the message, the percentage and the live region.
 *
 * Layout, in the SVG's own 160×160 user units:
 *
 *      10 ┌──────────────┐   machine body
 *      86 └──────┬───────┘
 *      98        ╎           group head + stream
 *     106     ╭─────╮        glass, filling from the bottom
 *     148     ╰───╯
 */

/** Glass geometry. The fill is clipped to this trapezoid. */
export const GLASS = { x: 62, y: 106, width: 36, height: 42, taper: 5 };

const DRINKS = {
  espresso: { fillHeight: 24, colour: 'var(--litha-coffee)', crema: 5 },
  lungo: { fillHeight: 36, colour: 'var(--litha-coffee-light)', crema: 4 },
  cappuccino: { fillHeight: 40, colour: 'var(--litha-coffee-light)', crema: 11 },
};

export const DRINK_NAMES = Object.keys(DRINKS);

export function drinkSpec(drink) {
  return DRINKS[drink] ?? DRINKS.espresso;
}

const glassPath = () => {
  const { x, y, width, height, taper } = GLASS;
  return `M${x} ${y}h${width}l-${taper} ${height}h-${width - taper * 2}Z`;
};

export function machineSvg(drink) {
  const spec = drinkSpec(drink);
  const bottom = GLASS.y + GLASS.height;
  const liquidTop = bottom - spec.fillHeight;

  return `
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
    <rect x="78.4" y="99" width="3.2" height="13" rx="1.6" fill="${spec.colour}"/>
    <circle class="litha-drop" cx="80" cy="112" r="2.2" fill="${spec.colour}"/>
  </g>

  <!-- glass -->
  <clipPath id="litha-glass-clip"><path d="${glassPath()}"/></clipPath>
  <g clip-path="url(#litha-glass-clip)">
    <path d="${glassPath()}" fill="rgba(255,255,255,.16)"/>
    <rect class="litha-fill" x="${GLASS.x - 2}" y="${bottom}" width="${GLASS.width + 4}" height="0" fill="${spec.colour}"/>
    <rect class="litha-crema" x="${GLASS.x - 2}" y="${bottom}" width="${GLASS.width + 4}" height="${spec.crema}" fill="var(--litha-crema)" opacity="0"/>
    <rect x="${GLASS.x + 4}" y="${GLASS.y}" width="4" height="${GLASS.height}" fill="rgba(255,255,255,.3)"/>
  </g>
  <path d="${glassPath()}" fill="none" stroke="rgba(255,255,255,.72)" stroke-width="2.2" stroke-linejoin="round"/>
  <rect x="${GLASS.x - 10}" y="${bottom + 2}" width="${GLASS.width + 20}" height="4" rx="2" fill="rgba(255,255,255,.26)"/>

  <!-- steam, only once the coffee is ready -->
  <g class="litha-steam" stroke="var(--litha-cream)" stroke-width="2.4" stroke-linecap="round" fill="none">
    <path d="M71 ${liquidTop - 10}c-3.5-5 3.5-8.5 0-14"/>
    <path d="M80 ${liquidTop - 13}c-3.5-5 3.5-8.5 0-14"/>
    <path d="M89 ${liquidTop - 10}c-3.5-5 3.5-8.5 0-14"/>
  </g>

  <!-- beans, clear of the glass -->
  <g fill="var(--litha-coffee)" opacity=".5">
    <ellipse cx="34" cy="146" rx="7.5" ry="5.2" transform="rotate(-18 34 146)"/>
    <ellipse cx="48" cy="152" rx="7.5" ry="5.2" transform="rotate(16 48 152)"/>
    <ellipse cx="126" cy="148" rx="7.5" ry="5.2" transform="rotate(28 126 148)"/>
  </g>
</svg>`;
}
