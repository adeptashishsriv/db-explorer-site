// Company-wide settings. Everything here appears on more than one page.

export const site = {
  name: 'AstroAdept AI Labs',
  // Spelling used before the 2026 restructure. Kept in structured data so
  // search engines connect the two names.
  alternateName: 'Astro Adept AI Labs',
  url: 'https://astroadept.com',
  tagline: 'Building Intelligent Software for Tomorrow',
  description:
    'Discover AstroAdept AI Labs, building innovative software products, AI-powered tools, developer applications, and MCP integrations.',
  email: 'info@astroadept.com',
  ogImage: { src: '/images/brand/og-default.png', width: 1200, height: 630 },
  copyrightYear: 2026,
};

// Hosts reserved for future deployments. Nothing links to them until an entry
// in tools.mjs or mcp-servers.mjs has a URL on that host.
export const reservedHosts = {
  tools: 'tools.astroadept.com',
  mcp: 'mcp.astroadept.com',
};

// `children: 'products'` fills the dropdown from src/data/products.mjs.
export const primaryNav = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about/' },
  { label: 'Products', href: '/products/', children: 'products' },
  { label: 'AI Tools', href: '/ai-tools/' },
  { label: 'MCP Servers', href: '/mcp/' },
  { label: 'Open Source', href: '/open-source/' },
  { label: 'Contact', href: '/contact/' },
];
