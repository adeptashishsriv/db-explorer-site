import { databases, faq, features, links, metaDescription, release, releaseNotes, screenshots, shortcuts, steps, videoId } from '../data/db-explorer.mjs';
import { esc, inlineLinks, linkAttrs, plainText } from '../lib/html.mjs';
import { ORG_ID, absolute, breadcrumbList, organization } from '../lib/structured-data.mjs';
import { icon } from '../components/icons.mjs';
import { Breadcrumbs, SectionHeading } from '../components/ui.mjs';

const path = '/products/db-explorer/';
const pageUrl = absolute(path);
const crumbs = [{ label: 'Products', href: '/products/' }, { label: 'DB Explorer', href: path }];

const themes = [
  ['midnight', 'Midnight', '#3b82f6'],
  ['ocean', 'Ocean Blue', '#0ea5e9'],
  ['forest', 'Forest Green', '#22c55e'],
  ['sunset', 'Sunset Purple', '#a855f7'],
  ['rose', 'Cherry Rose', '#f43f5e'],
  ['light', 'Light', '#f8fafc'],
];

const sections = [
  ['Features', 'features'],
  ['Demo', 'demo'],
  ['Screenshots', 'screenshots'],
  ['Databases', 'databases'],
  ["What's New", 'release-notes'],
  ['Docs', 'documentation'],
  ['FAQ', 'faq'],
];

const documentation = [
  ['User handbook (PDF)', 'The full guide to connections, the editor, exports and AI configuration.', links.handbook],
  ['Query DynamoDB with PartiQL', 'Connection steps, copy-ready examples and how to avoid full table scans.', links.partiqlGuide],
  ['Why DB Explorer?', 'The reasons for using one client across all your databases.', links.whyPost],
  ['Blog', 'Articles on databases, SQL and developer tooling.', links.blog],
  ['SourceForge project', 'All files, earlier versions and the release README.', links.project],
  ['Forum', 'Community space for DB Explorer on SourceForge.', links.forum],
];

const downloadButtons = `
<div class="dbx-downloads">
  <a class="dbx-btn dbx-btn-primary" ${linkAttrs(release.windows.url)} data-dl="windows">${icon('download', 20)}Download for Windows</a>
  <a class="dbx-btn" ${linkAttrs(release.other.url)} data-dl="other">${icon('download', 20)}Download for macOS or Linux</a>
</div>`;

const productBar = `
<div class="dbx-bar">
  <div class="container dbx-bar-inner">
    <a class="dbx-bar-name" href="#top"><img src="/images/products/db-explorer-logo.webp" alt="" width="32" height="32">DB Explorer</a>
    <nav aria-label="DB Explorer sections"><ul>${sections.map(([label, id]) => `<li><a href="#${id}">${esc(label)}</a></li>`).join('')}</ul></nav>
    <div class="dbx-bar-tools">
      <div class="dbx-menu">
        <button type="button" class="dbx-tool" aria-expanded="false" aria-controls="themeDropdown" aria-label="Change page theme" data-menu>${icon('sun', 18)}</button>
        <div class="dbx-dropdown" id="themeDropdown" hidden>
          ${themes.map(([id, name, color]) => `<button type="button" class="theme-option" data-theme="${id}" aria-pressed="false"><span class="swatch" style="background:${color}"></span>${name}</button>`).join('\n          ')}
        </div>
      </div>
      <div class="dbx-menu">
        <button type="button" class="dbx-tool" id="authToggle" aria-expanded="false" aria-controls="authDropdown" data-menu>Sign In</button>
        <div class="dbx-dropdown" id="authDropdown" hidden>
          <button type="button" data-provider="google">Google</button>
          <button type="button" data-provider="github">GitHub</button>
          <button type="button" data-provider="facebook">Facebook</button>
          <button type="button" id="authSignOut" hidden>Sign Out</button>
          <p id="authMessage" role="status"></p>
        </div>
      </div>
      <a class="dbx-btn dbx-btn-primary dbx-btn-small" href="#download">Download</a>
    </div>
  </div>
</div>`;

const screenshot = (s) => `
<figure>
  <a href="/images/products/${s.base}-1918.webp" aria-label="Open full-size screenshot: ${esc(s.label)}">
    <img src="/images/products/${s.base}-800.webp" srcset="/images/products/${s.base}-800.webp 800w, /images/products/${s.base}-1918.webp ${s.width}w" sizes="(min-width: 900px) 560px, 92vw" alt="${esc(s.alt)}" width="${s.width}" height="${s.height}" loading="lazy" decoding="async">
  </a>
  <figcaption>${esc(s.label)}</figcaption>
</figure>`;

export default {
  path,
  updated: '2026-12-28',
  title: 'DB Explorer: Free SQL Client for PostgreSQL, MySQL, Oracle, SQL Server and DynamoDB',
  description: metaDescription,
  ogImage: { src: '/images/app-screen-shot.jpg', width: 1918, height: 1006 },
  styles: ['/assets/css/db-explorer.css'],
  scripts: [{ src: '/assets/js/db-explorer.js' }, { src: '/assets/js/db-explorer-auth.js', module: true }],
  // Applied before first paint so a saved theme does not flash.
  headExtra: `<script>try{document.documentElement.dataset.theme=localStorage.getItem('db-explorer-theme')||'midnight'}catch(e){}</script>`,
  jsonLd: [
    organization,
    breadcrumbList(crumbs),
    {
      '@type': 'SoftwareApplication',
      '@id': `${pageUrl}#software`,
      name: 'DB Explorer',
      alternateName: ['DB Explorer by AstroAdept AI Labs', 'DB Explorer by Astro Adept AI Labs'],
      url: pageUrl,
      description: metaDescription,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Windows, macOS, Linux',
      softwareVersion: release.version,
      dateModified: release.date,
      softwareRequirements: 'Windows 64-bit: none, Java is included. macOS and Linux: Java 17 or newer',
      downloadUrl: release.latestUrl,
      image: absolute('/images/db-explorer-logo.png'),
      screenshot: ['/images/app-screen-shot.jpg', '/images/schema-screenshot.jpg', '/images/ai-setup.jpg'].map(absolute),
      featureList: [
        'AI SQL generation with OpenAI, Claude, Gemini and DeepSeek',
        'PostgreSQL, MySQL, Oracle, SQL Server, SQLite and DynamoDB support',
        'Custom JDBC drivers',
        'ER diagrams with PNG and Mermaid export',
        'Schema comparison with SQL sync scripts',
        'Execution plans',
        'Live database health dashboard',
        'CSV, INSERT, UPDATE and DDL export',
      ],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      author: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
      sameAs: [links.project],
    },
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plainText(a) } })),
    },
  ],
  body: () => `
<div class="dbx" id="top">
${productBar}

<section class="dbx-hero">
  <div class="container">
    ${Breadcrumbs(crumbs)}
    <p class="dbx-version">v${release.version} — Free &amp; Cross-Platform</p>
    <h1><span class="sr-only">DB Explorer: </span>The database tool you'll actually enjoy using</h1>
    <p class="lead">DB Explorer is a free, open source desktop SQL client from AstroAdept AI Labs. Connect to PostgreSQL, MySQL, Oracle, SQL Server, SQLite and DynamoDB, write SQL with AI assistance, explore schemas visually, and monitor health — all from one clean interface.</p>
    ${downloadButtons}
    <p class="dbx-note">Windows 64-bit: Java included, nothing else to install (${release.windows.size}). macOS and Linux: needs Java 17+ (${release.other.size}).</p>
    <img class="dbx-hero-shot" src="/images/products/db-explorer-app-1918.webp" srcset="/images/products/db-explorer-app-800.webp 800w, /images/products/db-explorer-app-1918.webp 1918w" sizes="(min-width: 1180px) 1080px, 92vw" alt="DB Explorer with a schema tree, a SQL query and its execution plan, and the AI SQL generator" width="1918" height="1006" fetchpriority="high">
  </div>
</section>

<section class="section" id="features">
  <div class="container">
    ${SectionHeading({ title: "Everything you need, nothing you don't", text: 'Built for developers, DBAs, and data analysts who work with databases daily.' })}
    <div class="dbx-features">
      ${features.map((f) => `<article>${icon(f.icon, 24)}<h3>${esc(f.name)}</h3><p>${esc(f.text)}</p><p class="dbx-tag">${esc(f.tag)}</p></article>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section dbx-alt" id="demo">
  <div class="container">
    ${SectionHeading({ title: 'Watch it in action', text: "A quick walkthrough of DB Explorer's key features." })}
    <div class="dbx-video"><a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" rel="noopener noreferrer" data-video="${videoId}"><img src="/images/products/db-explorer-app-800.webp" alt="" width="800" height="420" loading="lazy" decoding="async"><span class="dbx-play">Play the demo video</span></a></div>
  </div>
</section>

<section class="section" id="screenshots">
  <div class="container">
    ${SectionHeading({ title: 'See it in action', text: 'A clean, focused interface that stays out of your way.' })}
    <div class="dbx-screenshots">${screenshots.map(screenshot).join('')}</div>
  </div>
</section>

<section class="section dbx-alt" id="databases">
  <div class="container">
    ${SectionHeading({ title: 'Connect to any database', text: 'First-class support for major databases, plus any JDBC-compatible system via custom drivers.' })}
    <ul class="dbx-databases">${databases.map((d) => `<li>${icon(d === 'Any JDBC' ? 'plug' : 'database', 24)}${esc(d)}</li>`).join('')}</ul>
  </div>
</section>

<section class="section" id="how-it-works">
  <div class="container">
    ${SectionHeading({ title: 'How it works' })}
    <ol class="dbx-steps">${steps.map((s) => `<li><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
    <div class="dbx-shortcuts">
      <div><h3>Designed for speed</h3><p>Keep your hands on the keyboard.</p></div>
      <dl>${shortcuts.map(([keys, action]) => `<div><dt>${keys.map((k) => `<kbd>${esc(k)}</kbd>`).join(' + ')}</dt><dd>${esc(action)}</dd></div>`).join('')}</dl>
    </div>
  </div>
</section>

<section class="section dbx-alt" id="release-notes">
  <div class="container">
    ${SectionHeading({ title: 'Latest releases', text: `Current version ${release.version}, released ${release.label}` })}
    <div class="dbx-releases">${releaseNotes.map((r) => `<article><h3>${esc(r.title)}</h3><ul>${r.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></article>`).join('')}</div>
  </div>
</section>

<section class="section" id="download">
  <div class="container dbx-download">
    <h2>Ready to try it?</h2>
    <p>Free, no sign-up and no installer. Download it, unzip it and connect to your first database.</p>
    ${downloadButtons}
    <p class="dbx-note">On macOS or Linux, get Java from <a ${linkAttrs(links.java)}>Eclipse Temurin</a>, then run <code>java -jar ${release.jar}</code>. Already have Java on Windows? The <a ${linkAttrs(release.other.url)}>smaller download</a> works there too.</p>
    <dl class="dbx-requirements">
      <div><dt>Requirements</dt><dd>Windows 64-bit: none<br>macOS, Linux: Java 17+</dd></div>
      <div><dt>Platforms</dt><dd>Windows · macOS · Linux</dd></div>
      <div><dt>Install</dt><dd>No installer needed</dd></div>
      <div><dt>Price</dt><dd>Free</dd></div>
    </dl>
  </div>
</section>

<section class="section dbx-alt" id="documentation">
  <div class="container">
    ${SectionHeading({ title: 'Documentation' })}
    <ul class="dbx-docs">${documentation.map(([name, text, href]) => `<li><a ${linkAttrs(href)}><strong>${esc(name)}</strong><span>${esc(text)}</span></a></li>`).join('')}</ul>
  </div>
</section>

<section class="section" id="faq">
  <div class="container">
    ${SectionHeading({ title: 'Frequently Asked Questions', text: 'Everything you need to know about DB Explorer' })}
    <div class="dbx-faq">${faq.map(({ q, a }) => `<details><summary><h3>${esc(q)}</h3>${icon('chevron', 20)}</summary><p>${inlineLinks(a)}</p></details>`).join('\n    ')}</div>
  </div>
</section>
<canvas id="themeCanvas" aria-hidden="true"></canvas>
</div>`,
};
