/**
 * Turns the two raw Decathlon payloads in `data/decathlon/` into the compact,
 * renderer-ready dataset the « Objets » room consumes.
 *
 * The raw files are ~370 KB of commerce plumbing (SKUs, channels, partners,
 * price history). The exhibit only needs a few dozen fields, so this script
 * distils them once at authoring time rather than shipping the lot to the
 * browser. Re-run it with `npm run data:collection` after editing the source.
 *
 * Nothing here invents data. Every field below is copied from the provided
 * JSON; anything the museum adds on top is marked `demo: true` in
 * `src/collection/curation.js` and rendered with a visible "donnée de
 * démonstration" badge.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const read = name => JSON.parse(readFileSync(resolve(root, 'data/decathlon', name), 'utf8'));

/** Strip Decathlon's HTML and collapse the whitespace their CMS leaves behind. */
const text = value => String(value ?? '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/p>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/[ \t]+/g, ' ')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

/** `structurationValues` is a flat list of typed facets — group it by type. */
function facets(product) {
  const grouped = new Map();
  for (const value of product.structurationValues ?? []) {
    const key = value.structurationTypeLabel;
    if (!key) continue;
    if (!grouped.has(key)) grouped.set(key, []);
    const label = text(value.structurationValueLabel);
    if (label && !grouped.get(key).includes(label)) grouped.get(key).push(label);
  }
  return [...grouped].map(([label, values]) => ({ label, values }));
}

function sizes(product) {
  const seen = new Map();
  for (const model of product.models ?? []) {
    for (const sku of model.skus ?? []) {
      if (!sku.size) continue;
      const current = seen.get(sku.size);
      // a size counts as available if any colourway of it is in stock
      if (!current) seen.set(sku.size, { label: sku.size, available: Boolean(sku.availability), order: Number(sku.sizeValueSortOrder ?? 0) });
      else if (sku.availability) current.available = true;
    }
  }
  return [...seen.values()].sort((a, b) => a.order - b.order).map(({ label, available }) => ({ label, available }));
}

function colors(product) {
  return (product.availableColors ?? [])
    .flatMap(entry => entry.values ?? [])
    .map(value => ({ label: text(value.label), hex: value.hexa }))
    .filter(value => value.label && value.hex);
}

function prices(product) {
  const found = [];
  for (const model of product.models ?? []) {
    for (const sku of model.skus ?? []) {
      if (typeof sku.price === 'number') found.push(sku.price);
    }
  }
  if (!found.length) return null;
  return { min: Math.min(...found), max: Math.max(...found), currency: 'EUR' };
}

function images(product, limit = 5) {
  const urls = [];
  for (const model of product.models ?? []) {
    for (const image of model.medias?.images?.product ?? []) {
      if (image.url && !urls.includes(image.url)) urls.push(image.url);
      if (urls.length >= limit) return urls;
    }
  }
  return urls;
}

function compositions(product) {
  const seen = new Set();
  for (const model of product.models ?? []) {
    const value = text(model.composition);
    if (value) seen.add(value);
  }
  return [...seen];
}

function distil(product, extra) {
  return {
    ...extra,
    reference: product.supermodelId,
    name: text(product.webLabel),
    nature: text(product.commercialProductNature?.label ?? product.natureLabel),
    brand: text(product.brandLabel),
    catchline: text(product.catchline),
    description: text(product.description),
    designedFor: text(product.designedFor),
    benefits: (product.productBenefits ?? []).map(benefit => ({
      label: text(benefit.productBenefitLabel),
      value: text(benefit.productBenefitValue),
    })).filter(benefit => benefit.label),
    functionalities: (product.functionalities ?? []).map(entry => ({
      label: text(entry.functionalityTitle),
      value: text(entry.functionalityValue),
    })).filter(entry => entry.label && entry.value),
    facets: facets(product),
    sizes: sizes(product),
    colors: colors(product),
    price: prices(product),
    images: images(product),
    sports: (product.sports ?? []).map(sport => text(sport.sportLabel)).filter(Boolean),
    weight: text(product.communicationWeight),
    guarantee: text(product.guarantee),
    composition: compositions(product),
    care: (product.careInstructions ?? []).map(entry => text(entry.name)).filter(Boolean),
    careSymbols: (product.careSymbols ?? []).map(entry => text(entry.careSymbolLabel)).filter(Boolean),
    labTests: text(product.labTests),
    storage: text(product.storageAdv),
    usageRestriction: text(product.usageRestriction),
    notice: product.notice ?? null,
    sparePartsUrl: product.models?.[0]?.sparePartsUrl ?? null,
    productUrl: product.url ?? product.models?.[0]?.url ?? null,
    reviews: product.reviews ? { rating: product.reviews.notation, count: product.reviews.count } : null,
    climateImpact: product.climateImpactKgCO2e
      ? Object.fromEntries(Object.entries(product.climateImpactKgCO2e).map(([key, value]) => [key, Number(value)]))
      : null,
  };
}

/* `kind` drives the whole layout: the renderer picks sections, order and
   density from it. See src/collection/render.js. */
const products = [
  distil(read('chaussettes.json'), {
    id: 'chaussettes',
    kind: 'everyday',
    room: 'earth',
    exhibitNumber: '01',
    period: '2006—2026',
    status: 'history',
  }),
  distil(read('velo.json'), {
    id: 'velo-gravel',
    kind: 'technical',
    room: 'earth',
    exhibitNumber: '02',
    period: '2006—2026',
    status: 'history',
  }),
];

const banner = `/* Generated by tools/build-collection-data.mjs from data/decathlon/*.json.
   Do not edit by hand — run \`npm run data:collection\` instead.
   Source: https://github.com/Weamix/nuit_info_2026_decathlon_smart_description */\n`;

writeFileSync(
  resolve(root, 'src/collection/products.js'),
  `${banner}export const products = ${JSON.stringify(products, null, 2)};\n`,
);

const size = (JSON.stringify(products).length / 1024).toFixed(1);
console.log(`src/collection/products.js — ${products.length} products, ${size} KB`);
for (const product of products) {
  console.log(`  ${product.id.padEnd(14)} ${product.kind.padEnd(10)} ${product.benefits.length} bénéfices · ${product.sizes.length} tailles · ${product.facets.length} facettes · ${product.images.length} images`);
}
