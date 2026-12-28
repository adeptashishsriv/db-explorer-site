// Small shared building blocks.
import { esc, linkAttrs } from '../lib/html.mjs';
import { icon } from './icons.mjs';

const newTab = (href) => (/^https?:/.test(href) ? '<span class="sr-only"> (opens in a new tab)</span>' : '');

const srContext = (context) => (context ? `<span class="sr-only"> ${esc(context)}</span>` : '');

/** variant: primary | secondary | light | outline-light */
export const Button = ({ href, label, variant = 'primary', iconName, context = '' }) => `
<a class="btn btn-${variant}" ${linkAttrs(href)}>${iconName ? icon(iconName, 18) : ''}<span>${esc(label)}</span>${srContext(context)}${newTab(href)}</a>`;

export const TextLink = ({ href, label, iconName, context = '' }) => `
<a class="text-link" ${linkAttrs(href)}>${esc(label)}${srContext(context)}${newTab(href)}${icon(iconName ?? (/^https?:/.test(href) ? 'external' : 'arrow'), 16)}</a>`;

export const StatusBadge = (status) =>
  `<span class="badge badge-${status.toLowerCase().replace(/\s+/g, '-')}">${esc(status)}</span>`;

export const SectionHeading = ({ title, text = '', level = 2, id = '' }) => `
<div class="section-heading">
  <h${level}${id ? ` id="${id}"` : ''}>${esc(title)}</h${level}>
  ${text ? `<p>${esc(text)}</p>` : ''}
</div>`;

export const Breadcrumbs = (crumbs) => `
<nav class="breadcrumbs" aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    ${crumbs
      .map((c, i) => (i === crumbs.length - 1 ? `<li><span aria-current="page">${esc(c.label)}</span></li>` : `<li><a href="${esc(c.href)}">${esc(c.label)}</a></li>`))
      .join('\n    ')}
  </ol>
</nav>`;

/** Dark banner at the top of every inner page. */
export const HeroSection = ({ title, text, crumbs, actions = '' }) => `
<section class="page-hero">
  <div class="container">
    ${Breadcrumbs(crumbs)}
    <h1>${esc(title)}</h1>
    <p class="lead">${esc(text)}</p>
    ${actions ? `<div class="actions">${actions}</div>` : ''}
  </div>
</section>`;

export const CTASection = ({ title, text, action }) => `
<section class="cta">
  <div class="container cta-inner">
    <div>
      <h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
    </div>
    ${Button({ ...action, variant: 'light' })}
  </div>
</section>`;

export const ComingSoon = ({ title, text, pointsTitle, points, action }) => `
<div class="coming-soon">
  <div>
    ${StatusBadge('Coming Soon')}
    <h2>${esc(title)}</h2>
    <p>${esc(text)}</p>
    ${Button(action)}
  </div>
  <div>
    <h3>${esc(pointsTitle)}</h3>
    <ul class="check-list">
    ${points.map((p) => `<li>${icon('check', 18)}<span>${esc(p)}</span></li>`).join('\n    ')}
    </ul>
  </div>
</div>`;

/**
 * Category buttons and optional search for a card grid. Hidden until
 * catalog.js runs, so without JavaScript every card is simply shown.
 */
export function CatalogFilter({ target, label, categories, search = false }) {
  const unique = [...new Set(categories)];
  return `
<div class="catalog-filter" data-catalog-filter="${target}" hidden>
  ${search ? `<div class="search-field">${icon('search', 18)}<label class="sr-only" for="${target}-search">Search ${esc(label)}</label><input type="search" id="${target}-search" placeholder="Search ${esc(label)}"></div>` : ''}
  <div class="chips" role="group" aria-label="Filter ${esc(label)} by category">
    <button type="button" class="chip" data-category="" aria-pressed="true">All</button>
    ${unique.map((c) => `<button type="button" class="chip" data-category="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('\n    ')}
  </div>
  <p class="catalog-count" role="status" data-noun="${esc(label)}"></p>
</div>`;
}
