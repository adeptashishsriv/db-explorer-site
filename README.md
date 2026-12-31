# AstroAdept AI Labs website

Source of [astroadept.com](https://astroadept.com): the company site, the DB Explorer product page and the blog.

The site is static HTML hosted on GitHub Pages. A small Node script with no dependencies builds the pages from data files and components. The built HTML is committed, because GitHub Pages serves this branch as it is.

## Everyday commands

Node 20 or newer. There is nothing to install.

| Command | What it does |
| --- | --- |
| `npm run build` | Rebuild the HTML, `sitemap.xml` and `llms.txt` from `src/` |
| `npm run serve` | Preview at http://localhost:4173 |
| `npm test` | Check metadata, links, images, headings, structured data and content |
| `npm run check:links` | Request every external link, including downloads (needs internet) |

Edit files in `src/`, then build and test. Do not edit generated HTML: the next build overwrites it, and `npm test` fails when the two differ.

## Structure

```
src/
  site.config.mjs     Company name, email, navigation
  data/               Catalogs: products, tools, mcp-servers, db-explorer
    schema.mjs        Fields and allowed values, checked on every build
  components/         Header, footer, cards, badges, icons, hero visual
  pages/              One file per page, listed in index.mjs
  content/            Privacy and data deletion text
  lib/                HTML helpers, structured data, sitemap and llms.txt
assets/               CSS and browser JavaScript
images/               brand/ and products/ are used by the new pages
scripts/              build, serve, check-links
tests/                Site tests, and the old home page used to check content was kept
blog/                 Hand-written pages; new posts come from Firebase (not generated)
```

Generated: `index.html`, `404.html`, `privacy-policy.html`, `data-deletion.html`, `sitemap.xml`, `llms.txt`, and the folders `about`, `ai-tools`, `contact`, `mcp`, `open-source`, `products`.

## Add a product

1. Put an 800 x 420 WebP image in `images/products/`.
2. Copy an entry in `src/data/products.mjs` and edit it. Use `null` for anything that does not apply.
3. Run `npm run build` and `npm test`.

The product then appears in the catalog, the category filter, the Products menu, the footer, the contact page and `llms.txt`. With `featured: true` it is also on the home page, and with `openSource` filled in it is on the open source page.

- `status`: Active, Beta, Coming Soon or Archived
- `category`: Developer Tools, AI Applications, Education, Creative Tools, Productivity, MCP Servers or Other
- For a page on this site, set `internalUrl`, create `src/pages/<name>.mjs`, and list it in `src/pages/index.mjs`. Otherwise set `externalUrl`.

## Satellite Tracker

`/products/satellite-tracker/` runs entirely in the visitor's browser. The page is `src/pages/satellite-tracker.mjs` and the scripts are in `assets/js/satellite-tracker/`:

- `orbit.js`: positions and visible passes, covered by `npm test`
- `globe.js`: the canvas globe
- `app.js`: the page itself
- `sgp4.js`: orbit model, bundled from [satellite.js](https://github.com/shashwatak/satellite-js) 7.2.0 (MIT)

Orbits are downloaded from [CelesTrak](https://celestrak.org) by each visitor and kept for 6 hours. CelesTrak blocks clients that download more than once every 2 hours, so do not shorten that much. `assets/data/cities.json` comes from GeoNames (CC BY 4.0, credited on the page) and `globe.json` from Natural Earth.

`assets/data/satellite-countries.json` says which country or operator owns each satellite. Newly launched satellites are missing from the country filter until you run `npm run update:countries` (at most once every 2 hours).

## Jewellery try-on demo

`/jewellery-tryon/` is a hand-written, self-contained demo; the build does not touch it. Nothing on the site links to it yet, and it is not in the sitemap.

- `pieces.js`: the sample catalogue, drawn in millimetres
- `model.webp`: the sample model, an AI-generated portrait (Meta AI). Its ear, nose and neck points are in `app.js`; measure them again if the picture changes
- `model-skin.webp`: marks the model's skin for the skin tone bar; it must match `model.webp`
- `cutout.js`: removes the background from a photo of a piece
- `editor.js`: the touch-up tools around `cutout.js`
- `app.js`: photo, face detection, placement, zoomed views, catalogue search and filters. `shopWhatsapp` near the top is the demo's number.

Cloudflare caches scripts and styles for 4 hours. After changing any of these files, raise its `?v=` number wherever it is used: `index.html`, `manage.html`, and the imports in `app.js`, `manage.js` and `editor.js`.

Photos are processed in the visitor's browser with MediaPipe Face Landmarker, loaded from jsDelivr and Google, and are never uploaded.

## Jewellery try-on for jewellers

The same page as a service: every jeweller has a catalogue and a login of their own.

| Address | Who | What |
| --- | --- | --- |
| `/jewellery-tryon/<shop>` | The jeweller's customers | That shop's catalogue on the model or their own photo |
| `/jewellery-tryon/<shop>/manage` | The jeweller | Sign in; add, edit and delete pieces |
| `/jewellery-tryon/manage` | Site owner | Add jewellers, change their emails, switch shops on and off |

- `route.js` reads the shop from the address, `shops.js` reads and writes Firestore, `manage.*` is the manage page.
- Data is in Firestore under `tryonShops/<shop>`; the emails that may sign in are in `tryonAccess/<shop>`. `firestore.rules` keeps shops apart, not the pages. Run `npm run test:tryon` after changing the rules.
- Pictures are kept in Firestore too (a small one per piece, and a sharp one of up to 800 KB fetched when it is tried on), because Cloud Storage needs a paid plan.
- Shops have no file on GitHub Pages: `404.html` forwards their addresses. It works, but links get no preview in WhatsApp. Two Cloudflare URL Rewrite rules on `astroadept.com` fix that, keeping the address unchanged:
  1. `starts_with(http.request.uri.path, "/jewellery-tryon/") and ends_with(http.request.uri.path, "/manage") and http.request.uri.path ne "/jewellery-tryon/manage"`: rewrite the path to `/jewellery-tryon/manage.html`
  2. `starts_with(http.request.uri.path, "/jewellery-tryon/") and not http.request.uri.path contains "." and not ends_with(http.request.uri.path, "/manage") and http.request.uri.path ne "/jewellery-tryon/"`: rewrite the path to `/jewellery-tryon/`

**Try it on this computer:** `npm run tryon` starts local copies of the login and database with two test shops. On localhost the pages never touch the real data.

**First-time setup**

1. Firebase Console, Authentication, Sign-in method: turn on Email/Password. Google can be on as well.
2. `firebase deploy --only firestore:rules`. This replaces the live rules, including the blog's, with `firestore.rules`.
3. Publish the site.

**Add a jeweller:** sign in at `/jewellery-tryon/manage`, choose Add a jeweller, and send them the `/manage` link. They choose "Create your password" (or Google) with the email you entered.

## Add an AI tool or MCP server

Add an entry to `src/data/tools.mjs` or `src/data/mcp-servers.mjs`; each file has an example. The first entry replaces the Coming Soon section with cards, search and category filters.

`tools.astroadept.com` and `mcp.astroadept.com` are reserved names only: no DNS or server exists for them yet. Deploy the service first, then add its public URL. These files are published, so never put keys, tokens or private endpoints in them.

## Release a new DB Explorer version

1. Upload the files to SourceForge.
2. In `src/data/db-explorer.mjs`, update `VERSION`, the date, label and sizes, and add release notes.
3. Run `npm run build`, `npm test` and `npm run check:links`.

Do this on the same day as the upload. Moving old files to `/Archive` on SourceForge breaks the download buttons until the site is updated.

## More

- [Deployment](docs/DEPLOYMENT.md)
- Blog posts: posts written on the site are only readable with JavaScript. To give one its own page, copy `blog/why-db-explorer.html`, add it to `STATIC_PAGES` in `blog/js/blog.js`, to `blog/index.html` and to `src/lib/feeds.mjs`. Later edits must be made in that page.
- Blog tests: `cd blog/tests && npm ci && npm test`
