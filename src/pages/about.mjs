import { featuredProducts } from '../data/products.mjs';
import { breadcrumbList, organization } from '../lib/structured-data.mjs';
import { icon } from '../components/icons.mjs';
import { Button, CTASection, HeroSection, SectionHeading } from '../components/ui.mjs';

const crumbs = [{ label: 'About', href: '/about/' }];

const focus = [
  ['sparkles', 'Artificial Intelligence'],
  ['code', 'Software Engineering'],
  ['terminal', 'Developer Productivity'],
  ['book', 'Open Source'],
  ['cloud', 'Cloud Solutions'],
  ['network', 'Agentic AI'],
];

const names = new Intl.ListFormat('en').format(featuredProducts.map((p) => p.name));

export default {
  path: '/about/',
  updated: '2026-12-28',
  title: 'About | AstroAdept AI Labs',
  description: 'AstroAdept AI Labs is a technology-focused company building practical software products, developer tools, and AI-powered solutions.',
  jsonLd: [breadcrumbList(crumbs), organization],
  body: () => `
${HeroSection({ title: 'About AstroAdept AI Labs', text: 'We turn complex problems into software people can use.', crumbs })}
<section class="section">
  <div class="container split">
    ${SectionHeading({ title: 'Who We Are' })}
    <div class="prose">
      <p>AstroAdept AI Labs is a technology-focused company dedicated to building practical software products, developer tools, and AI-powered solutions.</p>
      <p>Our products today are ${names}.</p>
      ${Button({ href: '/products/', label: 'Explore Our Products', variant: 'secondary' })}
    </div>
  </div>
</section>
<section class="section section-dark">
  <div class="container two-col statements">
    <div><h2>Our Mission</h2><p>To simplify complex challenges through thoughtful engineering, intelligent technology, and accessible software.</p></div>
    <div><h2>Our Vision</h2><p>To create an ecosystem of innovative software products that empower developers, businesses, and everyday users.</p></div>
  </div>
</section>
<section class="section">
  <div class="container split">
    ${SectionHeading({ title: 'Our Focus Areas' })}
    <ul class="focus-list">${focus.map(([i, name]) => `<li>${icon(i, 24)}<span>${name}</span></li>`).join('')}</ul>
  </div>
</section>
${CTASection({ title: "Let's Build Something Intelligent", text: 'Ask about a product or share feedback on what we have made.', action: { href: '/contact/', label: 'Contact Us' } })}`,
};
