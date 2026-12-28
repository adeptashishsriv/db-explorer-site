import { tools } from '../data/tools.mjs';
import { breadcrumbList } from '../lib/structured-data.mjs';
import { CatalogFilter, ComingSoon, CTASection, HeroSection } from '../components/ui.mjs';
import { ToolCard } from '../components/cards.mjs';

const crumbs = [{ label: 'AI Tools', href: '/ai-tools/' }];

/** Takes the catalog as an argument so tests can render it with entries. */
export const toolsCatalog = (entries) =>
  entries.length
    ? `${CatalogFilter({ target: 'tool-catalog', label: 'tools', categories: entries.map((t) => t.category), search: true })}
    <div class="card-grid" id="tool-catalog">${entries.map(ToolCard).join('')}</div>`
    : ComingSoon({
        title: 'The first tools are in the works',
        text: 'Nothing is ready to use here yet. When a tool is released, this page will list it with its status, documentation and a link to open it.',
        pointsTitle: 'What to expect',
        points: ['One clear job per tool', 'An honest status on every listing', 'Documentation alongside each release'],
        action: { href: '/products/', label: 'See available products' },
      });

export default {
  path: '/ai-tools/',
  updated: '2026-12-28',
  title: 'AI Tools | AstroAdept AI Labs',
  description: 'The directory of AI tools from AstroAdept AI Labs. The first tools are in development and will be listed here when they are released.',
  scripts: tools.length ? [{ src: '/assets/js/catalog.js' }] : [],
  jsonLd: [breadcrumbList(crumbs)],
  body: () => `
${HeroSection({ title: 'AI Tools', text: 'A directory for the AI utilities we are building: small, focused and easy to pick up.', crumbs })}
<section class="section"><div class="container">${toolsCatalog(tools)}</div></section>
${CTASection({ title: 'Is there a tool you wish existed?', text: 'Describe the task you would like help with. It may shape what we build first.', action: { href: '/contact/', label: 'Suggest a Tool' } })}`,
};
