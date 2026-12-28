import { mcpServers } from '../data/mcp-servers.mjs';
import { breadcrumbList } from '../lib/structured-data.mjs';
import { CatalogFilter, ComingSoon, CTASection, HeroSection, SectionHeading } from '../components/ui.mjs';
import { MCPCard } from '../components/cards.mjs';

const crumbs = [{ label: 'MCP Servers', href: '/mcp/' }];

/** Takes the catalog as an argument so tests can render it with entries. */
export const mcpCatalog = (entries) =>
  entries.length
    ? `${SectionHeading({ title: 'Available servers' })}
    ${CatalogFilter({ target: 'mcp-catalog', label: 'servers', categories: entries.map((s) => s.category), search: true })}
    <div class="card-grid" id="mcp-catalog">${entries.map(MCPCard).join('')}</div>`
    : ComingSoon({
        title: 'Our MCP servers are being planned',
        text: 'No servers are available yet. Each one will be listed here when it is ready to connect to.',
        pointsTitle: 'Each listing will show',
        points: ['What it can do, and which data it can reach', 'How to sign in and what access it needs', 'Version, documentation and source where published'],
        action: { href: '/contact/', label: 'Suggest a server' },
      });

export default {
  path: '/mcp/',
  updated: '2026-12-28',
  title: 'MCP Servers | AstroAdept AI Labs',
  description: 'What the Model Context Protocol is, how MCP servers connect AI applications to data and tools, and what AstroAdept AI Labs plans to build.',
  scripts: mcpServers.length ? [{ src: '/assets/js/catalog.js' }] : [],
  jsonLd: [breadcrumbList(crumbs)],
  body: () => `
${HeroSection({ title: 'MCP Servers', text: 'The Model Context Protocol gives AI applications one standard way to reach the data and tools they need.', crumbs })}

<section class="section">
  <div class="container split">
    ${SectionHeading({ title: 'What is MCP?' })}
    <div class="prose">
      <p>MCP, the Model Context Protocol, is an open standard for connecting AI applications to other systems. An assistant on its own only knows its training data and what you type. With MCP, it can also read a file, query a database or call an API that you have allowed.</p>
      <p>A useful comparison is a common plug: build a connection once, and any application that supports the protocol can use it.</p>
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="container">
    ${SectionHeading({ title: 'How an MCP server helps', text: 'The server sits between the AI application and your system, and decides what is exposed.' })}
    <ol class="flow">
      <li><h3>AI application</h3><p>An assistant, editor or agent that supports MCP. It asks the server what is available.</p></li>
      <li><h3>MCP server</h3><p>Offers tools to call, resources to read and reusable prompts, and handles each request.</p></li>
      <li><h3>Your system</h3><p>A database, file store or API. It is reached only through the operations the server offers.</p></li>
    </ol>
  </div>
</section>

<section class="section">
  <div class="container">
    ${SectionHeading({ title: 'Why it matters' })}
    <div class="two-col">
      <div><h3>For developers</h3><p>Write one integration instead of a separate plugin for each assistant. Tools describe their own inputs, so applications can discover and call them.</p></div>
      <div><h3>For technology leaders</h3><p>Access is defined in one place that you can review. You can change the AI application without rebuilding every connection behind it.</p></div>
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="container">${mcpCatalog(mcpServers)}</div>
</section>
${CTASection({ title: 'Which server should come first?', text: 'Suggest a data source or tool you would like our planned MCP servers to support.', action: { href: '/contact/', label: 'Contact Us' } })}`,
};
