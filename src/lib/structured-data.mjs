import { site } from '../site.config.mjs';

export const absolute = (path) => new URL(path, site.url).href;
export const ORG_ID = `${site.url}/#organization`;

export const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: site.name,
  alternateName: site.alternateName,
  url: `${site.url}/`,
  logo: absolute('/images/astro-adept-ai-labs.png'),
  description: site.description,
  email: site.email,
};

export const website = {
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  url: `${site.url}/`,
  name: site.name,
  alternateName: site.alternateName,
  publisher: { '@id': ORG_ID },
  inLanguage: 'en',
};

/** crumbs: [{ label, href }], starting after Home. */
export const breadcrumbList = (crumbs) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [{ label: 'Home', href: '/' }, ...crumbs].map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: c.label,
    item: absolute(c.href),
  })),
});
