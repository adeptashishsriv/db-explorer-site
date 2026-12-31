import { Button } from '../components/ui.mjs';

// GitHub Pages serves /404.html for any address that does not exist.
export default {
  path: '/404.html',
  noindex: true,
  title: 'Page not found | AstroAdept AI Labs',
  description: 'This page does not exist on astroadept.com.',
  // Jewellers' shops have no file of their own: /jewellery-tryon/<shop> and /jewellery-tryon/<shop>/manage
  // are forwarded to the page that shows them, which puts the short address back.
  headExtra: `<script>
    (function () {
      var m = /^\\/jewellery-tryon\\/([a-z0-9-]+)(\\/manage)?\\/?$/i.exec(location.pathname);
      if (m) location.replace('/jewellery-tryon/' + (m[2] || m[1] === 'manage' ? 'manage.html' : '') + (m[1] === 'manage' ? '' : '?shop=' + m[1].toLowerCase()));
    })();
  </script>`,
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
