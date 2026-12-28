import { site } from '../site.config.mjs';
import { featuredProducts } from '../data/products.mjs';
import { tools } from '../data/tools.mjs';
import { mcpServers } from '../data/mcp-servers.mjs';
import { organization, website } from '../lib/structured-data.mjs';
import { icon } from '../components/icons.mjs';
import { Button, CTASection, SectionHeading, StatusBadge } from '../components/ui.mjs';
import { ProductCard } from '../components/cards.mjs';
import { OrbitVisual } from '../components/orbit.mjs';

const capabilities = [
  ['box', 'Software Products', 'Building practical software applications that solve real-world problems.'],
  ['sparkles', 'Artificial Intelligence', 'Developing AI-powered applications, intelligent assistants, and automation solutions.'],
  ['terminal', 'Developer Tools', 'Creating tools that improve developer productivity, database management, and software engineering.'],
  ['network', 'MCP & Agentic AI', 'Exploring Model Context Protocol servers and agent-oriented integrations.'],
];

const approach = [
  ['Innovation', 'We try new technology early, and ship it only where it makes the product better.'],
  ['Practical Engineering', 'We favor simple designs that are easy to run, maintain and understand.'],
  ['Open Collaboration', 'We share what we build where we can, and let feedback shape what comes next.'],
];

const directory = (title, text, href, label, entries) => `
<article class="directory-card">
  ${entries.length ? '' : StatusBadge('Coming Soon')}
  <h3>${title}</h3>
  <p>${text}</p>
  ${Button({ href, label, variant: 'outline-light' })}
</article>`;

export default {
  path: '/',
  updated: '2026-12-28',
  title: `${site.name} | AI Products, Developer Tools & Software Solutions`,
  description: site.description,
  jsonLd: [organization, website],
  // Old links to sections of the former DB Explorer home page, such as
  // /#download, continue on the product page. The home page itself never redirects.
  headExtra: `<script>if(/^#(features|demo|screenshots|databases|release-notes|faq|download)$/.test(location.hash))location.replace('/products/db-explorer/'+location.hash)</script>`,
  body: () => `
<section class="home-hero">
  <div class="container home-hero-grid">
    <div>
      <h1>Building Intelligent Software for a Smarter Future</h1>
      <p class="lead">AstroAdept AI Labs develops innovative software products, AI-powered tools, and modern digital solutions that simplify complex challenges.</p>
      <div class="actions">
        ${Button({ href: '/products/', label: 'Explore Our Products' })}
        ${Button({ href: '/about/', label: 'About the Company', variant: 'outline-light' })}
      </div>
    </div>
    ${OrbitVisual(featuredProducts)}
  </div>
</section>

<section class="section">
  <div class="container">
    ${SectionHeading({ title: 'What We Do' })}
    <div class="capabilities">
      ${capabilities.map(([i, name, text]) => `<div class="capability">${icon(i, 28)}<h3>${name.replace('&', '&amp;')}</h3><p>${text}</p></div>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="container">
    ${SectionHeading({ title: 'Featured Products', text: 'Software we have built and released, for developers, students and anyone planning a celebration.' })}
    <div class="card-grid">${featuredProducts.map((p) => ProductCard(p)).join('')}</div>
  </div>
</section>

<section class="section section-dark">
  <div class="container">
    ${SectionHeading({ title: 'Exploring the Next Generation of AI Tools', text: 'We are building a growing ecosystem of AI-powered tools and Model Context Protocol integrations designed to make intelligent applications more accessible and useful.' })}
    <div class="directory-grid">
      ${directory('AI Tools', 'Focused utilities that put AI to work on one task at a time.', '/ai-tools/', 'Explore AI Tools', tools)}
      ${directory('MCP Servers', 'Servers that let AI applications use data and tools through one open protocol.', '/mcp/', 'Explore MCP Servers', mcpServers)}
    </div>
  </div>
</section>

<section class="section">
  <div class="container split">
    ${SectionHeading({ title: 'Our Approach', text: 'Three habits that guide every product we work on.' })}
    <dl class="pillars">
      ${approach.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join('\n      ')}
    </dl>
  </div>
</section>
${CTASection({ title: "Let's Build Something Intelligent", text: 'Explore our products, discover our technology, or tell us what you think of them.', action: { href: '/contact/', label: 'Contact Us' } })}`,
};
