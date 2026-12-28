// AI tools directory. Empty until the first tool is released: /ai-tools/ shows
// a "coming soon" section, and switches to searchable cards with category
// filters as soon as this list has an entry.
//
// Example entry:
// {
//   id: 'example-tool',
//   name: 'Example Tool',
//   description: 'One or two sentences on what it does.',
//   category: 'Text',
//   status: 'Beta',                                   // see STATUSES in schema.mjs
//   appUrl: 'https://tools.astroadept.com/example',   // or null
//   documentationUrl: null,
// }

import { validate } from './schema.mjs';

export const tools = validate('tool', []);
