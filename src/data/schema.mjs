// Shared data models. The build validates every catalog entry against these,
// so a typo in a status or a missing field stops the build with a clear message.

export const STATUSES = ['Active', 'Beta', 'Coming Soon', 'Archived'];

export const PRODUCT_CATEGORIES = [
  'Developer Tools',
  'AI Applications',
  'Education',
  'Creative Tools',
  'Productivity',
  'MCP Servers',
  'Other',
];

const text = (v) => typeof v === 'string' && v.trim() !== '';
const url = (v) => v === null || (text(v) && /^(https:\/\/|\/)/.test(v));
const list = (v) => Array.isArray(v) && v.every(text);
const status = (v) => STATUSES.includes(v);

const MODELS = {
  product: {
    id: text,
    name: text,
    slug: (v) => /^[a-z0-9-]+$/.test(v),
    category: (v) => PRODUCT_CATEGORIES.includes(v),
    subcategory: text,
    type: text,
    status,
    featured: (v) => typeof v === 'boolean',
    shortDescription: text,
    detailedDescription: text,
    features: list,
    image: (v) => v === null || (text(v.src) && text(v.alt) && v.width > 0 && v.height > 0),
    internalUrl: url,
    externalUrl: url,
    repositoryUrl: url,
    downloadUrl: url,
    documentationUrl: url,
    openSource: (v) => v === null || (text(v.license) && text(v.sourceAccess) && text(v.contributing)),
  },
  tool: {
    id: text,
    name: text,
    description: text,
    category: text,
    status,
    appUrl: url,
    documentationUrl: url,
  },
  mcpServer: {
    id: text,
    name: text,
    description: text,
    category: text,
    status,
    version: (v) => v === null || text(v),
    capabilities: list,
    authentication: text,
    endpointUrl: url,
    documentationUrl: url,
    repositoryUrl: url,
  },
};

/** Throws if any entry breaks its model or two entries share an id. */
export function validate(model, entries) {
  const seen = new Set();
  for (const entry of entries) {
    const label = `${model} "${entry.id ?? entry.name ?? '?'}"`;
    for (const [field, ok] of Object.entries(MODELS[model])) {
      if (entry[field] === undefined) throw new Error(`${label}: missing field "${field}" (use null if not applicable)`);
      if (!ok(entry[field])) throw new Error(`${label}: invalid value for "${field}": ${JSON.stringify(entry[field])}`);
    }
    for (const field of Object.keys(entry)) {
      if (!(field in MODELS[model])) throw new Error(`${label}: unknown field "${field}"`);
    }
    if (seen.has(entry.id)) throw new Error(`${label}: duplicate id`);
    seen.add(entry.id);
  }
  return entries;
}
