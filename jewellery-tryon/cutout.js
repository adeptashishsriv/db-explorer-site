// Separates a piece of jewellery from the surface it was photographed on.
// Everything runs in the browser; the photo is never uploaded.

function toLab(data, n) {
  const lin = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    lin[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    const r = lin[data[o]], g = lin[data[o + 1]], b = lin[data[o + 2]];
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
    const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    L[i] = 116 * y - 16;
    A[i] = 500 * (x - y);
    B[i] = 200 * (y - z);
  }
  return [L, A, B];
}

function solve(m, rhs) {
  const n = rhs.length;
  const a = m.map((row, i) => [...row, rhs[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = a[r][c] / a[c][c];
      for (let j = c; j <= n; j++) a[r][j] -= k * a[c][j];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

const median = (list) => Float32Array.from(list).sort()[list.length >> 1];
const terms = (x, y) => [1, x, y, x * x, x * y, y * y];

// How different every pixel is from the background. The background is modelled as a smooth
// colour surface, so uneven light across the paper or cloth does not count as jewellery.
export function analyse(canvas) {
  const { width: w, height: h } = canvas;
  const n = w * h;
  const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
  const lab = toLab(data, n);
  const basis = (i) => terms(((i % w) / w) * 2 - 1, (((i / w) | 0) / h) * 2 - 1);

  const rim = Math.max(2, Math.round(Math.min(w, h) * 0.03));
  const edge = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (x < rim || y < rim || x >= w - rim || y >= h - rim) edge.push(y * w + x);
    }
  }
  const thin = (list, max) => { const s = Math.max(1, Math.ceil(list.length / max)); return list.filter((_, i) => i % s === 0); };

  let model = lab.map((ch) => [median(edge.map((i) => ch[i])), 0, 0, 0, 0, 0]);
  const gap = (i, t) => {
    let sum = 0;
    for (let k = 0; k < 3; k++) {
      let v = lab[k][i];
      for (let j = 0; j < 6; j++) v -= model[k][j] * t[j];
      sum += v * v;
    }
    return Math.sqrt(sum);
  };
  const fit = (sample, rounds) => {
    const pts = sample.map((i) => [i, basis(i)]);
    for (let r = 0; r < rounds; r++) {
      const gaps = pts.map(([i, t]) => gap(i, t));
      const s = Math.max(3, median(gaps) * 2);
      const m = Array.from({ length: 6 }, () => new Array(6).fill(0));
      const rhs = lab.map(() => new Array(6).fill(0));
      pts.forEach(([i, t], q) => {
        const weight = 1 / (1 + (gaps[q] / s) ** 2) ** 2;
        for (let a = 0; a < 6; a++) {
          for (let b = 0; b < 6; b++) m[a][b] += weight * t[a] * t[b];
          for (let k = 0; k < 3; k++) rhs[k][a] += weight * t[a] * lab[k][i];
        }
      });
      for (let a = 0; a < 6; a++) m[a][a] += 1e-3 * pts.length * (a ? 1 : 0.001);
      model = rhs.map((v) => solve(m, v));
    }
  };
  const edgeSample = thin(edge, 2500);
  fit(edgeSample, 8);
  const spread = () => {
    const g = edgeSample.map((i) => gap(i, basis(i))).sort((a, b) => a - b);
    return g[Math.floor(g.length * 0.75)];
  };
  // Look again using everything that resembles the background, not only the rim.
  const grid = [];
  const step = Math.max(1, Math.round(Math.sqrt(n / 9000)));
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) grid.push(y * w + x);
  const limit = Math.max(8, spread() * 2);
  const alike = grid.filter((i) => gap(i, basis(i)) < limit);
  if (alike.length > 200) fit(alike, 3);

  const raw = new Float32Array(n);
  for (let y = 0, i = 0; y < h; y++) {
    const v = (y / h) * 2 - 1;
    for (let x = 0; x < w; x++, i++) {
      const u = (x / w) * 2 - 1;
      const at = (c) => c[0] + c[1] * u + c[2] * v + c[3] * u * u + c[4] * u * v + c[5] * v * v;
      const dl = lab[0][i] - at(model[0]);
      // Slightly darker with the same colour is usually a shadow, so it counts for less.
      const light = dl < 0 ? Math.max(-dl * 0.45, -dl - 16) : dl;
      raw[i] = Math.hypot(light, lab[1][i] - at(model[1]), lab[2][i] - at(model[2]));
    }
  }
  const diff = blur(raw, w, h);
  const g = edgeSample.map((i) => diff[i]).sort((a, b) => a - b);
  const noise = g[Math.floor(g.length * 0.75)];
  return { w, h, diff, noise, level: Math.min(30, Math.max(7, noise * 1.8 + 3)) };
}

function blur(src, w, h) {
  const mid = new Float32Array(src.length), out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      mid[i] = (src[x ? i - 1 : i] + src[i] * 2 + src[x < w - 1 ? i + 1 : i]) / 4;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      out[i] = (mid[y ? i - w : i] + mid[i] * 2 + mid[y < h - 1 ? i + w : i]) / 4;
    }
  }
  return out;
}

// Groups touching pixels where test(i) is true.
export function groups(w, h, test) {
  const n = w * h, label = new Int32Array(n).fill(-1), list = [], stack = new Int32Array(n);
  for (let s = 0; s < n; s++) {
    if (label[s] >= 0 || !test(s)) continue;
    const g = { area: 0, edge: false, first: s };
    const id = list.push(g) - 1;
    let top = 0;
    stack[top++] = s;
    label[s] = id;
    while (top) {
      const i = stack[--top], x = i % w, y = (i / w) | 0;
      g.area++;
      if (!x || !y || x === w - 1 || y === h - 1) g.edge = true;
      const add = (j) => { if (label[j] < 0 && test(j)) { label[j] = id; stack[top++] = j; } };
      if (x) add(i - 1);
      if (x < w - 1) add(i + 1);
      if (y) add(i - w);
      if (y < h - 1) add(i + w);
    }
  }
  return { label, list };
}

// Opacity (0 to 255) of every pixel. A higher strength removes more.
export function maskFrom({ w, h, diff, level }, strength = 1) {
  const cut = level * strength;
  const n = w * h;
  const back = groups(w, h, (i) => diff[i] < cut);
  const total = new Float64Array(back.list.length);
  for (let i = 0; i < n; i++) if (back.label[i] >= 0) total[back.label[i]] += diff[i];
  // Gaps inside a hoop or necklace are background. Tiny pale spots are glints on the metal.
  const open = back.list.map((g, k) => g.edge || (g.area > n * 0.0004 && total[k] / g.area < cut * 0.7));
  const isPiece = (i) => back.label[i] < 0 || !open[back.label[i]];
  const front = groups(w, h, isPiece);
  const largest = Math.max(0, ...front.list.map((g) => g.area));
  const keep = front.list.map((g) => g.area >= Math.max(12, largest * (g.edge ? 0.4 : 0.01)));
  const solid = new Float32Array(n);
  for (let i = 0; i < n; i++) solid[i] = front.label[i] >= 0 && keep[front.label[i]] ? 1 : 0;
  const soft = blur(solid, w, h);
  const alpha = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) alpha[i] = ((soft[i] - 0.4) / 0.5) * 255; // pull the edge in to lose the background rim
  return alpha;
}
