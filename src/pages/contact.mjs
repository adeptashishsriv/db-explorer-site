import { site } from '../site.config.mjs';
import { products } from '../data/products.mjs';
import { ORG_ID, breadcrumbList } from '../lib/structured-data.mjs';
import { esc, mailto } from '../lib/html.mjs';
import { icon } from '../components/icons.mjs';
import { HeroSection } from '../components/ui.mjs';

const crumbs = [{ label: 'Contact', href: '/contact/' }];

const inquiries = (subjects) => `
<ul class="inquiry-list">${subjects.map(([label, subject]) => `<li><a href="${esc(mailto(site.email, subject))}"><span>${esc(label)}</span>${icon('mail', 18)}</a></li>`).join('')}</ul>`;

// The site is static, with no server to receive a form. Email is the contact
// method; each option opens a message with a subject already filled in.
export default {
  path: '/contact/',
  updated: '2026-12-28',
  title: 'Contact | AstroAdept AI Labs',
  description: 'Contact AstroAdept AI Labs by email about our products, open source software, AI tools or MCP servers.',
  jsonLd: [breadcrumbList(crumbs), { '@type': 'ContactPage', name: 'Contact AstroAdept AI Labs', url: `${site.url}/contact/`, about: { '@id': ORG_ID } }],
  body: () => `
${HeroSection({ title: 'Contact Us', text: 'Questions about a product, feedback or a problem to report: email reaches us directly.', crumbs })}
<section class="section">
  <div class="container">
    <div class="email-panel">
      <div><h2>Email us</h2><p>Write to this address, or choose a topic below to start a message with the subject filled in.</p></div>
      <a class="email-address" href="mailto:${site.email}">${site.email}</a>
    </div>
    <div class="two-col">
      <div id="products"><h2>Ask about a product</h2>${inquiries([...products.map((p) => [p.name, `Product inquiry: ${p.name}`]), ['AI tools or MCP servers', 'AI tools and MCP inquiry']])}</div>
      <div id="feedback"><h2>Something else</h2>${inquiries([['Report a problem', 'Problem report'], ['Suggest a feature', 'Feature suggestion'], ['Open source', 'Open source question'], ['Data deletion', 'Data Deletion Request']])}</div>
    </div>
  </div>
</section>`,
};
