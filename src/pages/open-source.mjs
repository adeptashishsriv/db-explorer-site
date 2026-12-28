import { site } from '../site.config.mjs';
import { openSourceProducts, productHref } from '../data/products.mjs';
import { breadcrumbList } from '../lib/structured-data.mjs';
import { esc, mailto } from '../lib/html.mjs';
import { Button, CTASection, HeroSection, StatusBadge, TextLink } from '../components/ui.mjs';

const crumbs = [{ label: 'Open Source', href: '/open-source/' }];

const project = (p) => `
<article class="project">
  <div>
    <div class="card-meta"><span>${esc(p.category)}</span>${StatusBadge(p.status)}</div>
    <h2>${esc(p.name)}</h2>
    <p>${esc(p.detailedDescription)}</p>
    <div class="actions">
      ${p.downloadUrl ? Button({ href: p.downloadUrl, label: `Download ${p.name}`, iconName: 'download' }) : ''}
      ${productHref(p) ? Button({ href: productHref(p), label: `Explore ${p.name}`, variant: 'secondary' }) : ''}
    </div>
  </div>
  <dl class="facts facts-panel">
    <div><dt>License</dt><dd>${esc(p.openSource.license)}</dd></div>
    <div><dt>Source code</dt><dd>${p.repositoryUrl
      ? TextLink({ href: p.repositoryUrl, label: 'View repository', context: `for ${p.name}` })
      : `${esc(p.openSource.sourceAccess)}${TextLink({ href: mailto(site.email, `${p.name}: source code request`), label: 'Request the source', iconName: 'mail', context: `for ${p.name}` })}`}</dd></div>
    <div><dt>Contributing</dt><dd>${esc(p.openSource.contributing)}</dd></div>
  </dl>
</article>`;

export default {
  path: '/open-source/',
  updated: '2026-12-28',
  title: 'Open Source | AstroAdept AI Labs',
  description: 'Open source software from AstroAdept AI Labs, starting with DB Explorer, a free desktop database client. License, source and download details.',
  jsonLd: [breadcrumbList(crumbs)],
  body: () => `
${HeroSection({ title: 'Open Source', text: 'Software we make available for anyone to use and learn from.', crumbs })}
<section class="section"><div class="container">${openSourceProducts.map(project).join('')}</div></section>
${CTASection({ title: 'Found a problem or have an idea?', text: 'Reports and suggestions help decide what gets fixed and built next.', action: { href: '/contact/', label: 'Get in Touch' } })}`,
};
