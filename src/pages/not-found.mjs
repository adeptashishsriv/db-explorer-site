import { Button } from '../components/ui.mjs';

// GitHub Pages serves /404.html for any address that does not exist.
export default {
  path: '/404.html',
  noindex: true,
  title: 'Page not found | AstroAdept AI Labs',
  description: 'This page does not exist on astroadept.com.',
  body: () => `
<section class="page-hero not-found">
  <div class="container">
    <h1>Page not found</h1>
    <p class="lead">There is nothing at this address. The page may have moved when we rebuilt the site.</p>
    <div class="actions">
      ${Button({ href: '/', label: 'Go to the home page' })}
      ${Button({ href: '/products/db-explorer/', label: 'Looking for DB Explorer?', variant: 'outline-light' })}
    </div>
  </div>
</section>`,
};
