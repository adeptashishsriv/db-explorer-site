# Deployment

GitHub Pages serves the root of the `main` branch at astroadept.com, with Cloudflare in front. Pushing to `main` publishes the site. There is no workflow file and no server.

## Publish

1. `npm run build`
2. `npm test` and `npm run check:links`
3. Commit the source and the generated files together.
4. Merge to `main` and push.
5. After a minute or two, open the pages below. If you see an old version, purge the Cloudflare cache.

## Check after publishing

- https://astroadept.com/ shows the company home page
- https://astroadept.com/products/db-explorer/ loads, and both download buttons work
- https://astroadept.com/#download goes to the download section of the DB Explorer page
- https://astroadept.com/blog/ loads, and sign-in works
- https://astroadept.com/does-not-exist shows the "Page not found" page
- https://astroadept.com/README.md returns "not found", which shows `_config.yml` is in effect

## Files that must stay

| File | Why |
| --- | --- |
| `CNAME` | Connects the custom domain |
| `googlebb83b32c001f6742.html` | Google Search Console verification |
| `_config.yml` | Keeps source and backup files off the public site |
| `firebase.json`, `.firebaserc`, `firestore.*` | Blog database rules, deployed separately with the Firebase CLI |

## Search engines after the restructure

The home page used to be the DB Explorer page, so its rankings need to move to `/products/db-explorer/`. GitHub Pages cannot send a redirect for part of a page, and the home page should not redirect. Instead:

- The product page keeps the old title, description, text, FAQ and structured data.
- The home page, menu, footer, blog and sitemap all link to it.
- Old section links such as `/#faq` are forwarded by a script on the home page.

After publishing, in Google Search Console: submit `sitemap.xml` again, then request indexing for `/` and `/products/db-explorer/`. Expect DB Explorer searches to move around for some weeks. Update links you control, such as the SourceForge project's home page, to the new address.

## Undo

Revert the merge commit on `main` and push. The previous site comes back with the next Pages build.
