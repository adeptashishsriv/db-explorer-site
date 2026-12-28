// Generates the site's HTML, sitemap.xml and llms.txt from src/.
//   node scripts/build.mjs           write files
//   node scripts/build.mjs --check   exit 1 if committed files are out of date
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Layout } from '../src/components/layout.mjs';
import { pages } from '../src/pages/index.mjs';
import { sitemap, llms } from '../src/lib/feeds.mjs';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Map of output file path to contents. */
export function render() {
  const files = new Map();
  for (const page of pages) {
    const file = page.path.endsWith('/') ? `${page.path}index.html` : page.path;
    files.set(file.slice(1), Layout({ ...page, body: page.body() }));
  }
  files.set('sitemap.xml', sitemap(pages));
  files.set('llms.txt', llms());
  return files;
}

const read = (file) => {
  try {
    return readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n');
  } catch {
    return null;
  }
};

/** Generated files whose committed copy differs from the source. */
export const outdated = () => [...render()].filter(([file, content]) => read(file) !== content).map(([file]) => file);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv.includes('--check')) {
    const stale = outdated();
    if (stale.length) {
      console.error(`Out of date, run "npm run build":\n  ${stale.join('\n  ')}`);
      process.exit(1);
    }
    console.log('Generated files are up to date.');
  } else {
    const files = render();
    for (const [file, content] of files) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    }
    console.log(`Built ${files.size} files:\n  ${[...files.keys()].join('\n  ')}`);
  }
}
