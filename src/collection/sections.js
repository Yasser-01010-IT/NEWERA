/**
 * The section registry — the heart of the « Description Produit Caméléon ».
 *
 * There is ONE renderer. A section declares whether the product carries the
 * data it needs (`available`), how much it matters for each kind of object
 * (`kindBoost`), and how to draw itself. `planSections` in adapt.js then
 * filters and orders them for the reader. A pair of socks and a gravel bike
 * therefore produce genuinely different pages — different sections, different
 * order, different density — from a single code path and no `if (isBike)`.
 */
import { vulgarise, frameBenefit, rankReviews } from './adapt.js';
import { curation, accessories, demoReviews } from './curation.js';

const escape = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const paragraphs = (value, ctx) => escape(value)
  .split(/\n+/)
  .filter(Boolean)
  .map(line => `<p>${vulgarise(line, ctx.level.vulgarise)}</p>`)
  .join('');

const DEMO_BADGE = '<span class="demo-badge" title="Donnée ajoutée par le musée, absente du jeu de données Decathlon">donnée de démonstration</span>';

export const sections = [
  {
    id: 'situation',
    title: 'Mise en situation',
    available: () => true,
    kindBoost: { everyday: 0.05, technical: 0.05 },
    render(product, ctx) {
      const note = curation[product.id];
      const sports = product.sports.slice(0, 6);
      return `
        <p class="section-lead">${note.situation}</p>
        ${paragraphs(product.designedFor, ctx)}
        ${sports.length ? `<ul class="chip-list" aria-label="Sports concernés">${sports.map(sport => `<li>${escape(sport)}</li>`).join('')}</ul>` : ''}
        ${product.usageRestriction ? `<p class="section-warning"><strong>Limite d’usage&nbsp;:</strong> ${escape(product.usageRestriction)}</p>` : ''}`;
    },
  },

  {
    id: 'benefits',
    title: 'Ce que l’objet fait',
    available: product => product.benefits.length > 0,
    kindBoost: { everyday: 0.1, technical: 0 },
    render(product, ctx) {
      return `<ul class="benefit-list">${product.benefits.map(benefit => {
        const framed = frameBenefit(benefit, ctx.level.id);
        return `<li>
          <small>${framed.lead}</small>
          <strong>${vulgarise(escape(framed.label), ctx.level.vulgarise)}</strong>
          <p>${vulgarise(escape(framed.value), ctx.level.vulgarise)}</p>
        </li>`;
      }).join('')}</ul>`;
    },
  },

  {
    id: 'essentials',
    title: 'Cartel',
    available: () => true,
    kindBoost: {},
    render(product) {
      const rows = [
        ['Nature', product.nature],
        ['Marque', product.brand],
        ['Référence', product.reference],
        ['Masse', product.weight],
        ['Garantie', product.guarantee ? `${product.guarantee.split('\n')[0]}${/^\d+$/.test(product.guarantee.trim()) ? ' an(s)' : ''}` : null],
        ['Prix public', product.price ? (product.price.min === product.price.max ? `${product.price.min} €` : `${product.price.min} – ${product.price.max} €`) : null],
        ['Couleurs', product.colors.map(color => color.label).join(', ')],
      ].filter(([, value]) => value);
      return `<dl class="cartel-list">${rows.map(([label, value]) =>
        `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
    },
  },

  {
    id: 'sizes',
    title: 'Guide des tailles',
    available: product => product.sizes.length > 0,
    kindBoost: { everyday: 0.05, technical: 0.05 },
    render(product) {
      const available = product.sizes.filter(size => size.available).length;
      const advice = product.kind === 'technical'
        ? 'Sur un vélo, la taille se choisit à l’entrejambe plutôt qu’à la taille de vêtement. En cas d’hésitation entre deux tailles, la plus petite offre un vélo plus maniable, la plus grande une position plus allongée.'
        : 'Les chaussettes sont vendues par plages de pointures. Si vous êtes à la limite haute d’une plage, prenez la plage supérieure&nbsp;: le tissu se tasse au lavage.';
      return `
        <ul class="size-grid" aria-label="Tailles disponibles">
          ${product.sizes.map(size => `
            <li class="${size.available ? 'in-stock' : 'out-of-stock'}">
              <strong>${escape(size.label)}</strong>
              <span>${size.available ? 'disponible' : 'indisponible'}</span>
            </li>`).join('')}
        </ul>
        <p class="section-note">${available} taille${available > 1 ? 's' : ''} disponible${available > 1 ? 's' : ''} sur ${product.sizes.length}. La disponibilité est lue dans le jeu de données fourni, et n’est pas mise à jour en direct.</p>
        <p class="section-advice"><strong>Conseil du musée&nbsp;:</strong> ${advice}</p>`;
    },
  },

  {
    id: 'specs',
    title: 'Caractéristiques',
    available: product => product.facets.length > 0,
    kindBoost: { everyday: -0.1, technical: 0.2 },
    render(product, ctx) {
      return `<dl class="facet-list">${product.facets.map(facet => `
        <div>
          <dt>${vulgarise(escape(facet.label), ctx.level.vulgarise)}</dt>
          <dd>${facet.values.map(value => vulgarise(escape(value), ctx.level.vulgarise)).join(' · ')}</dd>
        </div>`).join('')}</dl>`;
    },
  },

  {
    id: 'functionalities',
    title: 'Conception',
    available: product => product.functionalities.length > 0,
    kindBoost: { everyday: 0, technical: 0.15 },
    render(product, ctx) {
      return product.functionalities.map(entry => `
        <article class="functionality">
          <h4>${vulgarise(escape(entry.label), ctx.level.vulgarise)}</h4>
          ${paragraphs(entry.value, ctx)}
        </article>`).join('');
    },
  },

  {
    id: 'secondLife',
    title: 'Seconde vie & réparabilité',
    available: () => true,
    kindBoost: { everyday: 0, technical: 0.1 },
    render(product, ctx) {
      const note = curation[product.id];
      return `
        <p class="section-lead">${note.secondLife}</p>
        <ul class="repair-list">
          ${product.guarantee ? `<li><strong>Garantie</strong><span>${escape(product.guarantee)}</span></li>` : ''}
          ${product.sparePartsUrl ? `<li><strong>Pièces détachées</strong><span>Référencées par le fabricant pour ce modèle.</span></li>` : '<li><strong>Pièces détachées</strong><span>Aucune&nbsp;: l’objet n’est pas réparable.</span></li>'}
          ${product.notice ? `<li><strong>Notice d’entretien</strong><span><a href="${escape(product.notice)}" rel="noopener noreferrer" target="_blank">Document du fabricant (PDF, site externe)</a></span></li>` : ''}
          ${product.storage ? `<li><strong>Stockage</strong><span>${escape(product.storage)}</span></li>` : ''}
        </ul>
        <p class="section-note">Cette question est traitée plus largement en <a href="${ctx.base}musee/?salle=earth">salle 04 · Environnement &amp; énergie</a>.</p>`;
    },
  },

  {
    id: 'care',
    title: 'Entretien',
    available: product => product.care.length > 0 || product.careSymbols.length > 0,
    kindBoost: { everyday: 0.1, technical: -0.05 },
    render(product) {
      return `
        ${product.care.length ? `<ul class="care-list">${product.care.map(entry => `<li>${escape(entry)}</li>`).join('')}</ul>` : ''}
        ${product.careSymbols.length ? `<ul class="chip-list" aria-label="Symboles d’entretien">${product.careSymbols.map(entry => `<li>${escape(entry)}</li>`).join('')}</ul>` : ''}`;
    },
  },

  {
    id: 'climate',
    title: 'Empreinte climatique',
    available: product => Boolean(product.climateImpact),
    kindBoost: {},
    render(product) {
      const impact = product.climateImpact;
      const stages = [['production', 'Production'], ['transport', 'Transport'], ['use', 'Usage'], ['endOfLife', 'Fin de vie']];
      const total = impact.total || 1;
      return `
        <p class="section-lead">Décomposition publiée par le fabricant, en kilogrammes équivalent CO₂ pour un exemplaire.</p>
        <ul class="impact-bars">
          ${stages.map(([key, label]) => {
            const value = impact[key] ?? 0;
            const share = Math.max(0, Math.min(1, value / total));
            return `<li>
              <span class="impact-label">${label}</span>
              <span class="impact-track"><span class="impact-fill" style="inline-size:${(share * 100).toFixed(1)}%"></span></span>
              <span class="impact-value">${value.toFixed(3)} kg<span class="sr-only"> équivalent CO2, soit ${(share * 100).toFixed(0)} % du total</span></span>
            </li>`;
          }).join('')}
        </ul>
        <p class="section-note">Total&nbsp;: <strong>${impact.total.toFixed(3)} kg CO₂e</strong>. Les pourcentages sont aussi écrits pour les lecteurs d’écran&nbsp;: les barres ne portent aucune information seules.</p>`;
    },
  },

  {
    id: 'reviews',
    title: 'Avis de visiteurs',
    available: product => Boolean(demoReviews[product.id]?.length),
    kindBoost: {},
    render(product, ctx) {
      const ranked = rankReviews(demoReviews[product.id], ctx.level.id, product.reviews?.rating ?? 4);
      return `
        ${product.reviews ? `<p class="section-lead">Note agrégée publiée par le fabricant&nbsp;: <strong>${product.reviews.rating.toFixed(2)} / 5</strong> sur ${product.reviews.count.toLocaleString('fr-FR')} avis.</p>` : ''}
        <p class="section-note">Les avis individuels ci-dessous sont écrits par le musée ${DEMO_BADGE} — le jeu de données fourni ne contient que la note agrégée. Ils sont triés par pertinence pour un profil « ${ctx.level.label.toLowerCase()} ».</p>
        <ol class="review-list">
          ${ranked.map(review => `
            <li>
              <div class="review-head">
                <strong>${escape(review.author)}</strong>
                <span class="review-rating" aria-label="${review.rating} sur 5">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)} <span aria-hidden="true">${review.rating}/5</span></span>
              </div>
              <p>${escape(review.text)}</p>
              <small class="review-why">Remonté ici parce que&nbsp;: ${escape(review.why)} · score ${review.score.toFixed(2)}</small>
            </li>`).join('')}
        </ol>`;
    },
  },

  {
    id: 'accessories',
    title: 'Dans la même vitrine',
    available: product => Boolean(accessories[product.id]?.length),
    kindBoost: {},
    render(product, ctx) {
      return `
        <p class="section-note">Chaque suggestion indique la donnée du produit qui l’a déclenchée ${DEMO_BADGE}.</p>
        <ul class="accessory-list">
          ${accessories[product.id].map(item => `
            <li>
              <strong>${escape(item.title)}</strong>
              <p>parce que ${escape(item.because)}.</p>
              <a href="${ctx.base}musee/?salle=${item.room}">Voir la salle liée <span aria-hidden="true">→</span></a>
            </li>`).join('')}
        </ul>`;
    },
  },

  {
    id: 'source',
    title: 'Provenance des données',
    available: () => true,
    kindBoost: {},
    render(product) {
      return `
        <p class="section-note">
          Toutes les données factuelles de cette fiche proviennent du jeu fourni par Decathlon Digital
          (<code>${product.id === 'chaussettes' ? 'chaussettes.json' : 'velo.json'}</code>, conservé dans
          <code>data/decathlon/</code>) et distillées par <code>tools/build-collection-data.mjs</code>.
          Le texte de cartel, le glossaire, les suggestions et les avis individuels sont écrits par le musée
          et portent le marqueur ${DEMO_BADGE}.
        </p>
        ${product.productUrl ? `<p class="section-note">Fiche d’origine&nbsp;: <code>${escape(product.productUrl)}</code></p>` : ''}`;
    },
  },
];

export { escape };
