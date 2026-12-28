import { products } from '../data/products.mjs';
import { absolute, breadcrumbList } from '../lib/structured-data.mjs';
import { productHref } from '../data/products.mjs';
import { CatalogFilter, CTASection, HeroSection } from '../components/ui.mjs';
import { ProductCard } from '../components/cards.mjs';

const crumbs = [{ label: 'Products', href: '/products/' }];

export default {
  path: '/products/',
  updated: '2026-12-28',
  title: 'Products | AstroAdept AI Labs',
  description: 'Browse software from AstroAdept AI Labs: DB Explorer for databases, Sur Sangam Sangeet Kala Kendra for music education, and Toran Cards for invitations.',
  scripts: [{ src: '/assets/js/catalog.js' }],
  jsonLd: [
    breadcrumbList(crumbs),
    {
      '@type': 'ItemList',
      name: 'AstroAdept AI Labs products',
      itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: absolute(productHref(p) ?? '/products/') })),
    },
  ],
  body: () => `
${HeroSection({ title: 'Products', text: 'Everything AstroAdept AI Labs has built, in one catalog.', crumbs })}
<section class="section">
  <div class="container">
    ${CatalogFilter({ target: 'product-catalog', label: 'products', categories: products.map((p) => p.category) })}
    <div class="card-grid" id="product-catalog">${products.map((p) => ProductCard(p, { detailed: true, level: 2 })).join('')}</div>
  </div>
</section>
${CTASection({ title: 'Questions about a product?', text: 'Ask about anything in the catalog, report a problem or suggest an improvement.', action: { href: '/contact/', label: 'Contact Us' } })}`,
};
