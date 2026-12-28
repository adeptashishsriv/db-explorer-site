// Requests every external link on the site and reports failures. Needs a network
// connection, so it is separate from `npm test`. Run it after a release.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { render, root } from './build.mjs';

const html = [...render()].filter(([f]) => f.endsWith('.html'));
for (const f of readdirSync(join(root, 'blog')).filter((n) => n.endsWith('.html'))) html.push([`blog/${f}`, readFileSync(join(root, 'blog', f), 'utf8')]);

const links = new Map();
for (const [file, content] of html) {
  for (const [, url] of content.matchAll(/<(?:a|iframe)\b[^>]*?\b(?:href|src)="(https?:\/\/[^"$]+)"/g)) {
    links.set(url, [...(links.get(url) ?? []), file]);
  }
}

async function check(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // SourceForge answers a plain client but blocks browser-like user agents.
      const res = await fetch(url, { headers: { 'user-agent': 'curl/8' }, signal: AbortSignal.timeout(20000) });
      await res.body?.cancel();
      return res.status;
    } catch (err) {
      if (attempt) return err.cause?.code ?? err.name;
    }
  }
}

const results = await Promise.all([...links].map(async ([url, files]) => ({ url, files, status: await check(url) })));
// 401 and 403 mean the site refuses automated requests, not that the page is gone.
const refused = results.filter((r) => r.status === 401 || r.status === 403);
const failed = results.filter((r) => !(r.status >= 200 && r.status < 400) && !refused.includes(r));
for (const r of results) console.log(`${r.status}  ${r.url}`);
if (refused.length) console.log(`\nCheck by hand, automated requests refused:\n${refused.map((r) => `  ${r.url}`).join('\n')}`);
if (failed.length) {
  console.error(`\n${failed.length} failed:\n${failed.map((r) => `  ${r.status} ${r.url} (in ${[...new Set(r.files)].join(', ')})`).join('\n')}`);
  process.exitCode = 1;
}
