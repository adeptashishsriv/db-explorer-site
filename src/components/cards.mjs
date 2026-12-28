import { esc, linkAttrs } from '../lib/html.mjs';
import { productHref } from '../data/products.mjs';
import { icon } from './icons.mjs';
import { Button, StatusBadge, TextLink } from './ui.mjs';

const featureList = (items) =>
  `<ul class="feature-list">${items.map((f) => `<li>${icon('check', 16)}<span>${esc(f)}</span></li>`).join('')}</ul>`;

/** Attributes read by assets/js/catalog.js. */
const catalogAttrs = (category, ...words) =>
  `data-category="${esc(category)}" data-search="${esc([category, ...words].join(' ').toLowerCase())}"`;

/** detailed: the catalog version, with the longer description and product type. */
export function ProductCard(p, { detailed = false, level = 3 } = {}) {
  const href = productHref(p);
  return `
<article class="card product-card" ${catalogAttrs(p.category, p.name, p.shortDescription)}>
  ${p.image ? `<img src="${esc(p.image.src)}" alt="${esc(p.image.alt)}" width="${p.image.width}" height="${p.image.height}" loading="lazy" decoding="async">` : ''}
  <div class="card-body">
    <div class="card-meta"><span>${esc(p.category)} / ${esc(p.subcategory)}</span>${StatusBadge(p.status)}</div>
    <h${level}>${href ? `<a ${linkAttrs(href)}>${esc(p.name)}</a>` : esc(p.name)}</h${level}>
    <p>${esc(p.shortDescription)}</p>
    ${detailed ? `<p>${esc(p.detailedDescription)}</p>` : ''}
    ${featureList(p.features)}
    ${detailed ? `<p class="card-note">${esc(p.type)}</p>` : ''}
    <div class="card-actions">
      ${p.internalUrl ? Button({ href: p.internalUrl, label: `Explore ${p.name}` }) : ''}
      ${p.externalUrl ? Button({ href: p.externalUrl, label: 'Visit Website', iconName: 'external', context: `for ${p.name}` }) : ''}
      ${p.downloadUrl ? Button({ href: p.downloadUrl, label: `Download ${p.name}`, variant: 'secondary', iconName: 'download' }) : ''}
      ${detailed && p.documentationUrl ? TextLink({ href: p.documentationUrl, label: 'Documentation', context: `for ${p.name}` }) : ''}
      ${detailed && p.repositoryUrl ? TextLink({ href: p.repositoryUrl, label: 'Source code', context: `for ${p.name}` }) : ''}
    </div>
  </div>
</article>`;
}

export const ToolCard = (t) => `
<article class="card" ${catalogAttrs(t.category, t.name, t.description)}>
  <div class="card-body">
    <div class="card-meta"><span>${esc(t.category)}</span>${StatusBadge(t.status)}</div>
    <h3>${esc(t.name)}</h3>
    <p>${esc(t.description)}</p>
    <div class="card-actions">
      ${t.appUrl ? Button({ href: t.appUrl, label: `Open ${t.name}` }) : ''}
      ${t.documentationUrl ? TextLink({ href: t.documentationUrl, label: 'Documentation', context: `for ${t.name}` }) : ''}
    </div>
  </div>
</article>`;

export const MCPCard = (s) => `
<article class="card" ${catalogAttrs(s.category, s.name, s.description, ...s.capabilities)}>
  <div class="card-body">
    <div class="card-meta"><span>${esc(s.category)}</span>${StatusBadge(s.status)}</div>
    <h3>${esc(s.name)}</h3>
    <p>${esc(s.description)}</p>
    <dl class="facts">
      ${s.version ? `<div><dt>Version</dt><dd>${esc(s.version)}</dd></div>` : ''}
      <div><dt>Capabilities</dt><dd>${esc(s.capabilities.join(', '))}</dd></div>
      <div><dt>Authentication</dt><dd>${esc(s.authentication)}</dd></div>
      ${s.endpointUrl ? `<div><dt>Endpoint</dt><dd><code>${esc(s.endpointUrl)}</code></dd></div>` : ''}
    </dl>
    <div class="card-actions">
      ${s.documentationUrl ? TextLink({ href: s.documentationUrl, label: 'Documentation', context: `for ${s.name}` }) : ''}
      ${s.repositoryUrl ? TextLink({ href: s.repositoryUrl, label: 'Source code', context: `for ${s.name}` }) : ''}
    </div>
  </div>
</article>`;
