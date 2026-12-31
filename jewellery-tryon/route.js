// Works out which shop this address belongs to. Loaded before the page is drawn.
// /jewellery-tryon/ is the sample catalogue (shop undefined), /jewellery-tryon/<shop> a jeweller's.
// GitHub Pages has no page at a shop's address, so 404.html forwards here with ?shop=.
(() => {
  const base = '/jewellery-tryon/';
  const part = location.pathname.slice(base.length).split('/')[0].toLowerCase();
  const own = ['', 'index.html', 'manage', 'manage.html'];
  const shop = new URLSearchParams(location.search).get('shop')?.toLowerCase() ?? (own.includes(part) ? undefined : part);
  const managing = /\/manage(\.html)?\/?$/.test(location.pathname);
  window.TRYON = { base, shop };
  if (!shop) return;
  document.documentElement.classList.add('shop');
  if (!managing) document.title = 'Jewellery try-on'; // until the shop's name has loaded
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(shop)) history.replaceState(null, '', `${base}${shop}${managing ? '/manage' : ''}`);
})();
