import { site } from '../site.config.mjs';
import { products, productHref } from '../data/products.mjs';
import { databases, links, release } from '../data/db-explorer.mjs';
import { absolute } from './structured-data.mjs';

// Blog pages are written by hand, so they are listed here for the sitemap.
const blogPages = [
  { path: '/blog/', updated: '2026-12-29' },
  { path: links.partiqlGuide, updated: '2026-12-28' },
  { path: links.whyPost, updated: '2026-12-29' },
  { path: links.radarPost, updated: '2026-12-29' },
];

export const sitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages.filter((p) => !p.noindex), ...blogPages]
  .map((p) => `  <url><loc>${absolute(p.path).replace(/&/g, '&amp;')}</loc><lastmod>${p.updated}</lastmod></url>`)
  .join('\n')}
</urlset>
`;

/** Summary for AI assistants: https://llmstxt.org */
export const llms = () => `# ${site.name}

> ${site.name} (also written ${site.alternateName}) is a software company that builds software products, developer tools and AI-powered solutions. astroadept.com is a software site, not an astrology site.

## Products

${products.map((p) => `- [${p.name}](${absolute(productHref(p) ?? '/products/')}): ${p.shortDescription}`).join('\n')}

## DB Explorer facts

- Current version: ${release.version} (${release.label})
- Price: free
- License: open source (Apache License 2.0); source code available on request from ${site.email}
- Platforms: Windows, macOS, Linux
- Requirements: none on Windows 64-bit (Java is included in the Windows download); Java 17 or newer on macOS and Linux
- Databases: ${databases.slice(0, -1).join(', ')}, and any JDBC-compatible database via custom drivers
- AI providers: OpenAI, Claude, Gemini, DeepSeek, or a custom provider
- Main features: multi-tab SQL editor, schema explorer, ER diagrams (PNG and Mermaid export), schema comparison with SQL sync scripts, execution plans, health dashboard, data export
- [Windows 64-bit download, Java included](${release.windows.url})
- [Download for macOS, Linux or any system with Java 17+](${release.other.url})
- [SourceForge project](${links.project})

## Pages

- [Home](${site.url}/): what the company does and its featured products
- [Products](${site.url}/products/): the full catalog
- [DB Explorer](${site.url}/products/db-explorer/): features, screenshots, supported databases, downloads and FAQ
- [AI Tools](${site.url}/ai-tools/): directory of AI tools
- [MCP Servers](${site.url}/mcp/): what the Model Context Protocol is and our plans for it
- [Open Source](${site.url}/open-source/): open source projects and licenses
- [About](${site.url}/about/) and [Contact](${site.url}/contact/)
- [Blog](${site.url}/blog/): articles on databases and SQL
- [How to Query DynamoDB with PartiQL from a Free Desktop Client](${absolute(links.partiqlGuide)}): connection steps, PartiQL examples and avoiding full table scans
- [Why DB Explorer?](${absolute(links.whyPost)}): the reasons for using one client across databases
- [Arduino radar model](${absolute(links.radarPost)}): a hands-on project with an ultrasonic sensor and a servo motor
- [Privacy policy](${site.url}/privacy-policy.html)
`;
