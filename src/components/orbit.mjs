import { esc } from '../lib/html.mjs';

// Hero visual: the orbits and four-point stars of the AstroAdept mark, with the
// featured products as bodies in orbit. Decorative, so hidden from assistive tech.
const CX = 290;
const CY = 260;
const orbits = [
  { rx: 250, ry: 92, tilt: -28 },
  { rx: 250, ry: 92, tilt: 32 },
  { rx: 215, ry: 205, tilt: 0 },
];
// Orbit index and angle (degrees) for each product; extra products are not drawn.
const slots = [[0, 338], [1, 158], [2, 88], [1, 340], [0, 170]];

const rad = (deg) => (deg * Math.PI) / 180;
const round = (n) => Math.round(n * 10) / 10;

function pointOn({ rx, ry, tilt }, angle) {
  const x = rx * Math.cos(rad(angle));
  const y = ry * Math.sin(rad(angle));
  return [round(CX + x * Math.cos(rad(tilt)) - y * Math.sin(rad(tilt))), round(CY + x * Math.sin(rad(tilt)) + y * Math.cos(rad(tilt)))];
}

function orbitPath(o) {
  const [x1, y1] = pointOn(o, 180);
  const [x2, y2] = pointOn(o, 0);
  return `M${x1} ${y1}A${o.rx} ${o.ry} ${o.tilt} 1 1 ${x2} ${y2}A${o.rx} ${o.ry} ${o.tilt} 1 1 ${x1} ${y1}`;
}

const star = (x, y, r) => `<path class="star" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}"/>`;

function label(product, i) {
  const [orbit, angle] = slots[i];
  const [x, y] = pointOn(orbits[orbit], angle);
  // Two lines at most, so long names stay inside the drawing.
  const words = product.name.split(' ');
  const lines = words.length > 3 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [product.name];
  const width = Math.max(...lines.map((l) => l.length), product.category.length) * 7.9 + 32;
  const height = 36 + lines.length * 18;
  const left = round(Math.min(Math.max(x - width / 2, 4), 576 - width));
  const top = round(y - height / 2);
  return `<g><rect class="node" x="${left}" y="${top}" width="${round(width)}" height="${height}" rx="12"/>
    ${lines.map((l, n) => `<text class="node-name" x="${left + 16}" y="${round(top + 24 + n * 18)}">${esc(l)}</text>`).join('')}
    <text class="node-note" x="${left + 16}" y="${round(top + 24 + lines.length * 18)}">${esc(product.category)}</text></g>`;
}

export const OrbitVisual = (products) => `
<svg class="orbit" viewBox="0 0 580 520" aria-hidden="true" focusable="false">
  <defs><radialGradient id="core"><stop offset="0" stop-color="#2563eb" stop-opacity=".55"/><stop offset="1" stop-color="#2563eb" stop-opacity="0"/></radialGradient></defs>
  <circle cx="${CX}" cy="${CY}" r="190" fill="url(#core)"/>
  ${orbits.map((o) => `<path class="orbit-line" d="${orbitPath(o)}"/>`).join('\n  ')}
  ${orbits.map((o, i) => `<circle class="satellite satellite-${i + 1}" r="4" style="offset-path:path('${orbitPath(o)}')"/>`).join('\n  ')}
  ${star(64, 96, 13)}${star(520, 438, 10)}${star(408, 34, 8)}
  <image href="/images/brand/mark-white.png" x="${CX - 76}" y="${CY - 76}" width="152" height="152"/>
  ${products.slice(0, slots.length).map(label).join('\n  ')}
</svg>`;
