import { readFileSync } from 'node:fs';

// The policy text lives in src/content as plain HTML and is inserted unchanged.
const legalPage = (file, updated, title, description) => ({
  path: `/${file}`,
  updated,
  title,
  description,
  body: () => `<section class="section"><div class="container legal prose">\n${readFileSync(new URL(`../content/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')}\n</div></section>`,
});

export const privacyPolicy = legalPage('privacy-policy.html', '2026-12-29', 'Privacy Policy | AstroAdept AI Labs', 'Privacy Policy for DB Explorer website and services.');
export const dataDeletion = legalPage('data-deletion.html', '2026-12-23', 'Data Deletion Policy | AstroAdept AI Labs', 'Policy for data deletion requests for DB Explorer website and services.');
