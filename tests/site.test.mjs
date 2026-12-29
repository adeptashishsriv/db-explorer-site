import { execFileSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { outdated, render, root } from '../scripts/build.mjs';
import { site } from '../src/site.config.mjs';
import { validate } from '../src/data/schema.mjs';
import { products, productHref } from '../src/data/products.mjs';
import { faq, release } from '../src/data/db-explorer.mjs';
import { toolsCatalog } from '../src/pages/ai-tools.mjs';
import { mcpCatalog } from '../src/pages/mcp.mjs';
import * as orbit from '../assets/js/satellite-tracker/orbit.js';

const files = render();
const generated = [...files].filter(([f]) => f.endsWith('.html'));
const blog = readdirSync(join(root, 'blog')).filter((f) => f.endsWith('.html')).map((f) => [`blog/${f}`, readFileSync(join(root, 'blog', f), 'utf8')]);
const indexable = generated.filter(([, h]) => !h.includes('content="noindex"'));
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const one = (html, re, what) => {
  const found = all(html, re);
  assert.equal(found.length, 1, `expected one ${what}, found ${found.length}`);
  return found[0];
};
const decode = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);
const toText = (html) => decode(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const jsonLd = (html) => all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((s) => JSON.parse(s));

test('committed files match the source', () => assert.deepEqual(outdated(), []));

test('every page has complete, unique metadata', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [file, html] of indexable) {
    const title = one(html, /<title>([^<]+)<\/title>/g, `title in ${file}`);
    const description = one(html, /<meta name="description" content="([^"]+)"/g, `description in ${file}`);
    const canonical = one(html, /<link rel="canonical" href="([^"]+)"/g, `canonical in ${file}`);
    assert.equal(canonical, `${site.url}/${file.replace(/index\.html$/, '')}`);
    for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card', 'twitter:title', 'twitter:image']) {
      assert.match(html, new RegExp(`<meta (property|name)="${p}" content="[^"]+"`), `${p} in ${file}`);
    }
    assert.ok(!titles.has(title) && !descriptions.has(description), `duplicate title or description in ${file}`);
    titles.add(title);
    descriptions.add(description);
  }
});

test('headings start with a single h1 and never skip a level', () => {
  for (const [file, html] of generated) {
    const levels = all(html.slice(html.indexOf('<main')), /<h([1-6])\b/g).map(Number);
    assert.equal(levels.filter((l) => l === 1).length, 1, `h1 count in ${file}`);
    levels.reduce((prev, l) => (assert.ok(l <= prev + 1, `h${prev} followed by h${l} in ${file}`), l), 0);
  }
});

test('images have alt text, dimensions and a file', () => {
  for (const [file, html] of generated) {
    for (const tag of all(html, /(<img\b[^>]*>)/g)) {
      for (const attr of ['alt', 'width', 'height']) assert.match(tag, new RegExp(`\\b${attr}="`), `${attr} missing in ${file}: ${tag}`);
      const sources = [...all(tag, /\bsrc="([^"]+)"/g), ...all(tag, /srcset="([^"]+)"/g).flatMap((s) => s.split(',').map((c) => c.trim().split(' ')[0]))];
      for (const src of sources) assert.ok(existsSync(join(root, src)), `${src} in ${file}`);
    }
  }
});

test('ids are unique and ARIA references resolve', () => {
  for (const [file, html] of generated) {
    const ids = all(html, /\sid="([^"]+)"/g);
    assert.equal(new Set(ids).size, ids.length, `duplicate id in ${file}`);
    for (const ref of all(html, /aria-controls="([^"]+)"/g)) assert.ok(ids.includes(ref), `${ref} in ${file}`);
  }
});

test('internal links, assets and anchors resolve', () => {
  const pages = new Map([...generated, ...blog]);
  for (const [file, html] of pages) {
    for (const raw of all(html, /\b(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(raw) || raw.includes('${')) continue;
      const url = new URL(decode(raw), `https://x/${file}`);
      let target = url.pathname.slice(1);
      if (target === '' || target.endsWith('/')) target += 'index.html';
      assert.ok(pages.has(target) || (existsSync(join(root, target)) && statSync(join(root, target)).isFile()), `${raw} in ${file}`);
      if (url.hash && pages.has(target)) assert.ok(pages.get(target).includes(`id="${url.hash.slice(1)}"`), `${raw} in ${file}`);
    }
  }
});

test('external links open safely in a new tab', () => {
  for (const [file, html] of generated.filter(([f]) => !/privacy|deletion/.test(f))) {
    for (const tag of all(html, /(<a\b[^>]*href="https?:[^>]*>)/g)) {
      assert.match(tag, /target="_blank" rel="noopener noreferrer"/, `${tag} in ${file}`);
    }
  }
});

test('structured data parses, and the FAQ matches the visible FAQ', () => {
  for (const [, html] of indexable) jsonLd(html);
  const html = files.get('products/db-explorer/index.html');
  const graph = jsonLd(html)[0]['@graph'];
  const visible = toText(html);
  const questions = graph.find((n) => n['@type'] === 'FAQPage').mainEntity;
  assert.equal(questions.length, faq.length);
  for (const q of questions) {
    assert.ok(visible.includes(q.name), q.name);
    assert.ok(visible.replace(/ ([.,])/g, '$1').includes(q.acceptedAnswer.text), q.acceptedAnswer.text);
  }
  assert.equal(graph.find((n) => n['@type'] === 'SoftwareApplication').softwareVersion, release.version);
});

test('no personal name appears on the site', () => {
  for (const [file, html] of [...files, ...blog]) assert.doesNotMatch(html, /ashish|srivastava/i, file);
});

test('sitemap lists every indexable page and the blog', () => {
  const locs = all(files.get('sitemap.xml'), /<loc>([^<]+)<\/loc>/g);
  assert.equal(new Set(locs).size, locs.length);
  for (const [file] of indexable) assert.ok(locs.includes(`${site.url}/${file.replace(/index\.html$/, '')}`), file);
  assert.ok(locs.includes(`${site.url}/blog/`));
  assert.ok(!locs.some((l) => l.includes('404')));
});

test('every blog page has one heading, and is in the sitemap or marked noindex', async () => {
  const { STATIC_PAGES } = await import('../blog/js/blog.js');
  const listing = blog.find(([f]) => f === 'blog/index.html')[1];
  for (const [file, html] of blog.filter(([f]) => f !== 'blog/post.html')) {
    assert.equal(all(html, /(<h1\b)/g).length, 1, `h1 in ${file}`);
    const url = `${site.url}/${file.replace(/index\.html$/, '')}`;
    if (/<meta name="robots" content="noindex">/.test(html)) continue;
    assert.ok(files.get('sitemap.xml').includes(`<loc>${url}</loc>`), `${file} in the sitemap`);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), `canonical in ${file}`);
    jsonLd(html);
  }
  for (const page of Object.values(STATIC_PAGES)) assert.ok(listing.includes(`href="${page}"`), `${page} on the blog home page`);
});

test('the home page presents the company and all three products', () => {
  const html = files.get('index.html');
  assert.match(html, /<h1>Building Intelligent Software for a Smarter Future<\/h1>/);
  assert.match(html, /<title>AstroAdept AI Labs \|/);
  for (const page of ['index.html', 'products/index.html']) {
    for (const p of products) assert.ok(files.get(page).includes(`href="${productHref(p)}"`), `${p.name} on ${page}`);
  }
});

test('the home page forwards old section links and nothing else', () => {
  const script = files.get('index.html').match(/<script>(if\(.*?)<\/script>/)[1];
  const visit = (hash) => {
    let to = null;
    new Function('location', script)({ hash, replace: (url) => (to = url) });
    return to;
  };
  const target = files.get('products/db-explorer/index.html');
  // Every section the old navigation linked to.
  for (const hash of new Set(all(legacy, /href="(#[a-z-]+)"/g))) {
    assert.equal(visit(hash), `/products/db-explorer/${hash}`);
    assert.ok(target.includes(`id="${hash.slice(1)}"`), hash);
  }
  for (const hash of ['', '#', '#main', '#features-x']) assert.equal(visit(hash), null);
});

// The home page as it was before the restructure.
const legacy = readFileSync(join(root, 'tests/fixtures/legacy-home.html'), 'utf8');

test('all content of the old DB Explorer page is preserved', () => {
  const normalize = (s) => s.replaceAll('Astro Adept', 'AstroAdept').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
  const page = normalize(toText(files.get('products/db-explorer/index.html')));
  const body = legacy.slice(legacy.indexOf('<!-- Hero -->'), legacy.indexOf('<!-- Footer -->'));
  const blocks = all(body, /<(?:h[1-3]|p|li|span|strong)\b[^>]*>([\s\S]*?)<\/(?:h[1-3]|p|li|span|strong)>/g);
  // Text changed on purpose, because it was out of date or about the old site identity.
  const changed = [/v3\.3\.2/, /^Released December 2026$/, /db-explorer-3\.3\.2\.jar/, /^(✨ New|🔧 Improved)$/, /astrology/, /official website of DB Explorer/];
  const missing = blocks
    .map((b) => normalize(toText(b.replace(/<br>/g, ' '))))
    .filter((t) => t && !changed.some((re) => re.test(t)) && !page.includes(t));
  assert.ok(blocks.length > 90, `only ${blocks.length} text blocks read from the old page`);
  assert.deepEqual(missing, []);

  const html = files.get('products/db-explorer/index.html');
  assert.ok(html.includes('_NXphANViKM'), 'demo video');
  for (const theme of all(legacy, /class="theme-option" data-theme="([a-z]+)"/g)) assert.ok(html.includes(`data-theme="${theme}"`), theme);
  for (const provider of ['google', 'github', 'facebook']) assert.ok(html.includes(`data-provider="${provider}"`), provider);
});

test('legal text is unchanged', () => {
  assert.ok(files.get('privacy-policy.html').includes('<strong>Company</strong> (referred to as'));
  assert.ok(files.get('data-deletion.html').includes('Data Deletion Request'));
});

test('hosting files are in place', () => {
  assert.equal(readFileSync(join(root, 'CNAME'), 'utf8').trim(), 'astroadept.com');
  assert.ok(existsSync(join(root, 'googlebb83b32c001f6742.html')));
  assert.match(readFileSync(join(root, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/astroadept\.com\/sitemap\.xml/);
});

test('invalid catalog entries stop the build', () => {
  const [good] = products;
  assert.throws(() => validate('product', [{ ...good, status: 'Live' }]), /invalid value for "status"/);
  assert.throws(() => validate('product', [{ ...good, image: undefined }]), /missing field "image"/);
  assert.throws(() => validate('product', [{ ...good, extra: 1 }]), /unknown field "extra"/);
  assert.throws(() => validate('product', [good, good]), /duplicate id/);
  assert.throws(() => validate('product', [{ ...good, externalUrl: 'javascript:alert(1)' }]), /externalUrl/);
});

test('empty tool and MCP catalogs say coming soon; entries become searchable cards', () => {
  assert.match(toolsCatalog([]), /Coming Soon/);
  assert.match(mcpCatalog([]), /Coming Soon/);
  const tool = validate('tool', [{ id: 't', name: 'Sample <Tool>', description: 'Does things', category: 'Text', status: 'Beta', appUrl: 'https://tools.astroadept.com/t', documentationUrl: null }]);
  const tools = toolsCatalog(tool);
  assert.match(tools, /type="search"/);
  assert.match(tools, /Sample &lt;Tool&gt;/);
  assert.match(tools, /href="https:\/\/tools\.astroadept\.com\/t"/);
  const server = validate('mcpServer', [{ id: 's', name: 'Sample', description: 'Does things', category: 'Data', status: 'Beta', version: '0.1.0', capabilities: ['Tools'], authentication: 'OAuth 2.1', endpointUrl: 'https://mcp.astroadept.com/s', documentationUrl: null, repositoryUrl: null }]);
  for (const text of ['0.1.0', 'OAuth 2.1', 'https://mcp.astroadept.com/s', 'badge-beta']) assert.ok(mcpCatalog(server).includes(text), text);
});

// The space station's orbit on 2026-12-29, from CelesTrak.
const stationRecord = {"OBJECT_NAME": "ISS (ZARYA)", "OBJECT_ID": "1998-067A", "EPOCH": "2026-12-29T10:36:28.315296", "MEAN_MOTION": 15.50043346, "ECCENTRICITY": 0.0006433, "INCLINATION": 51.6327, "RA_OF_ASC_NODE": 53.6515, "ARG_OF_PERICENTER": 180.3438, "MEAN_ANOMALY": 179.7547, "EPHEMERIS_TYPE": 0, "CLASSIFICATION_TYPE": "U", "NORAD_CAT_ID": 25544, "ELEMENT_SET_NO": 999, "REV_AT_EPOCH": 60202, "BSTAR": 0.00010797, "MEAN_MOTION_DOT": 5.721e-05, "MEAN_MOTION_DDOT": 0};
const stationTime = 1798561268000;

test('satellite tracker: the station is where an independent tracker put it', () => {
  const [station] = orbit.loadSatellites([stationRecord], stationTime);
  const ground = orbit.groundPoint(orbit.stateAt(station, stationTime).position, stationTime);
  // Reading from wheretheiss.at at the same second.
  assert.ok(Math.abs(ground.lat - -49.8882) < 0.05, `latitude ${ground.lat}`);
  assert.ok(Math.abs(ground.lon - -41.8063) < 0.05, `longitude ${ground.lon}`);
  assert.ok(Math.abs(ground.altitude - 432.5) < 1, `altitude ${ground.altitude}`);
});

test('satellite tracker: every listed pass is dark, sunlit and above the horizon', () => {
  const [station] = orbit.loadSatellites([stationRecord], stationTime);
  const toronto = { lat: 43.7, lon: -79.42 };
  const passes = orbit.visiblePasses(station, toronto, orbit.nightFrames(toronto, stationTime, 240));
  assert.ok(passes.length > 0);
  for (const pass of passes) {
    assert.ok(pass.end > pass.start && pass.end - pass.start < 12 * 60000);
    for (const view of pass.path) assert.ok(view.sunlit && view.dark && view.elevation >= orbit.MIN_ELEVATION - 0.01);
    assert.ok(pass.peak.elevation >= Math.max(pass.first.elevation, pass.last.elevation));
  }
  // Midsummer nights in Tromso are never dark.
  const tromso = { lat: 69.65, lon: 18.96 };
  assert.equal(orbit.nightFrames(tromso, Date.UTC(2027, 5, 21), 24).length, 0);
});

test('satellite tracker: each satellite belongs to one country, and India has its own', () => {
  const countries = JSON.parse(readFileSync(join(root, 'assets/data/satellite-countries.json'), 'utf8'));
  const ids = Object.values(countries).flat();
  assert.equal(new Set(ids).size, ids.length);
  // Cartosat-3, Astrosat, and the GSLV rocket body on the bright list.
  for (const id of [44804, 40930, 54149]) assert.ok(countries.India.includes(id), String(id));
});

test('satellite tracker: city data is complete', () => {
  const { zones, cities } = JSON.parse(readFileSync(join(root, 'assets/data/cities.json'), 'utf8'));
  for (const [name, country, , lat, lon, zone] of cities) {
    assert.ok(name && /^[A-Z]{2}$/.test(country) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && zones[zone], name);
  }
  for (const zone of zones) new Intl.DateTimeFormat('en', { timeZone: zone });
});

test('satellite tracker: scripts have no syntax errors', () => {
  for (const file of ['app', 'globe', 'orbit']) {
    execFileSync(process.execPath, ['--check', join(root, `assets/js/satellite-tracker/${file}.js`)]);
  }
});
