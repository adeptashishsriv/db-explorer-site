const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for HTML content or attribute values. */
export const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Attributes for links that leave the site. */
export const linkAttrs = (href) =>
  /^https?:/.test(href) ? `href="${esc(href)}" target="_blank" rel="noopener noreferrer"` : `href="${esc(href)}"`;

/** Turns [text](url) into links and escapes everything else. */
export const inlineLinks = (text) =>
  text
    .split(/(\[[^\]]+\]\([^)]+\))/)
    .map((part) => {
      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      return m ? `<a ${linkAttrs(m[2])}>${esc(m[1])}</a>` : esc(part);
    })
    .join('');

/** The same text without link markup, for structured data. */
export const plainText = (text) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/** JSON-LD that is safe inside a script element. */
export const jsonLdScript = (graph) =>
  `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c')}\n</script>`;

export const mailto = (email, subject) => `mailto:${email}?subject=${encodeURIComponent(subject)}`;
