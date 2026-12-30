import { PIECES } from './pieces.js?v=3';
import { analyse, groups, maskFrom } from './cutout.js?v=2';

// The shop's WhatsApp number with country code and no "+", e.g. '91XXXXXXXXXX'.
// While it is empty, WhatsApp asks the visitor who to send the message to.
const SHOP_WHATSAPP = '';

const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const PUPIL_DISTANCE_MM = 62; // adult average; gives us pixels per millimetre
const PHOTO_SIDE = 2400; // detail kept while looking for the face
const MAX_SIDE = 1400; // size of the picture shown

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const ctx = stage.getContext('2d');
const pieces = [...PIECES];
const TYPES = ['earring', 'necklace', 'nose'];

const state = {
  base: null, // canvas holding the photo or the sample figure
  fit: null, // where the ears and neck are
  worn: { earring: 'jhumka', necklace: 'kundan-choker', nose: null },
  adjust: null,
  part: 'earring', // the piece the size slider changes
  noseSide: 'right', // as seen in the picture; usually the wearer's own left
  filter: 'all',
  view: 'full',
  hidden: false,
};

const freshAdjust = () => ({
  earring: { scale: 1, left: [0, 0], right: [0, 0] },
  necklace: { scale: 1, at: [0, 0] },
  nose: { scale: 1, at: [0, 0] },
});
const pieceOf = (type) => pieces.find((p) => p.id === state.worn[type]);
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
let sayTimer;
function say(text, briefly = false) {
  clearTimeout(sayTimer);
  $('status').textContent = text;
  if (briefly) sayTimer = setTimeout(() => { $('status').textContent = ''; }, 5000);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/* ---------- Sample model ---------- */

// An AI-generated portrait, not a real person. The points are measured on the picture itself.
const MODEL_PHOTO = 'model.webp?v=1';
const MODEL_SKIN = 'model-skin.webp?v=1'; // white where the skin is
const sampleModel = () => ({
  base: makeCanvas(1106, 2000),
  fit: {
    mm: 275 / PUPIL_DISTANCE_MM, angle: 0, neckScale: 0.95, showLeft: true, showRight: true,
    left: [243, 890], right: [835, 882], neck: [545, 1262], nose: { left: [470, 884], right: [597, 884] },
  },
});

async function showSampleModel() {
  const { base } = state;
  const img = new Image();
  img.src = MODEL_PHOTO;
  try {
    await img.decode();
  } catch {
    if (state.base === base) say('The sample picture did not load. Add your photo to try the pieces on.');
    return;
  }
  base.getContext('2d').drawImage(img, 0, 0, base.width, base.height);
  if (state.base !== base) return; // the visitor's own photo was quicker
  drawBackdrop();
  render();
  loadSkin(base);
  say('AI-generated model. Add your photo to see the pieces on you.', true);
}

// Skin colours along the bar, fair to deep. The third is the model's own.
const TONES = [[243, 208, 184], [232, 182, 148], [225, 156, 116], [186, 124, 88], [142, 92, 65], [104, 66, 46]];
const OWN_TONE = 2;
let skin; // { base, original, spots, amount }

async function loadSkin(base) {
  const img = new Image();
  img.src = MODEL_SKIN;
  try {
    await img.decode();
  } catch {
    return; // no bar, and the model keeps her own colour
  }
  const { width: w, height: h } = base;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const mask = g.getImageData(0, 0, w, h).data;
  const spots = [], amount = [];
  for (let i = 0; i < mask.length; i += 4) if (mask[i] > 3) { spots.push(i); amount.push(mask[i] / 255); }
  g.drawImage(base, 0, 0);
  skin = { base, original: g.getImageData(0, 0, w, h), spots: Uint32Array.from(spots), amount: Float32Array.from(amount) };
  showTone();
}

// The bar is only for the sample model; a visitor's own photo is never recoloured.
function showTone() { $('tone').hidden = !skin || state.base !== skin.base; }

function setTone(position) { // 0 to 5 along TONES
  const from = Math.min(TONES.length - 2, Math.floor(position)), part = position - from;
  const own = TONES[OWN_TONE];
  // Darker: scale, which keeps the shading. Lighter: a curve, so highlights are not washed out.
  const maps = own.map((o, ch) => {
    const want = TONES[from][ch] + (TONES[from + 1][ch] - TONES[from][ch]) * part;
    const power = Math.log(want / 255) / Math.log(o / 255);
    return Float32Array.from({ length: 256 }, (_, v) => (want < o ? (v * want) / o : 255 * (v / 255) ** power));
  });
  const { original, spots, amount, base } = skin;
  const out = new ImageData(new Uint8ClampedArray(original.data), original.width, original.height);
  for (let n = 0; n < spots.length; n++) {
    const i = spots[n], a = amount[n];
    for (let ch = 0; ch < 3; ch++) out.data[i + ch] += (maps[ch][original.data[i + ch]] - original.data[i + ch]) * a;
  }
  base.getContext('2d').putImageData(out, 0, 0);
  render();
}

/* ---------- Finding the face ---------- */

let landmarkerPromise;
function getLandmarker() {
  landmarkerPromise ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import(`${VISION}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${VISION}/wasm`);
    return FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL }, runningMode: 'IMAGE', numFaces: 1,
    });
  })();
  landmarkerPromise.catch(() => { landmarkerPromise = undefined; }); // let the next photo retry
  return landmarkerPromise;
}

function fitFromLandmarks(points, w, h) {
  const at = (i) => [points[i].x * w, points[i].y * h];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const pupilA = at(468), pupilB = at(473);
  const angle = Math.atan2(pupilB[1] - pupilA[1], pupilB[0] - pupilA[0]);
  const mm = dist(pupilA, pupilB) / PUPIL_DISTANCE_MM;
  // "right" and "down" along the tilt of the head
  const move = (p, right, down) => [
    p[0] + (Math.cos(angle) * right - Math.sin(angle) * down) * mm,
    p[1] + (Math.sin(angle) * right + Math.cos(angle) * down) * mm,
  ];
  const nose = at(1), sideA = at(234), sideB = at(454);
  const turn = dist(nose, sideA) / dist(nose, sideB);
  const chin = at(152);
  const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return {
    mm, angle, neckScale: 1,
    // Ear lobes are not among the points found; they sit just outside the jaw, level with the nostrils.
    left: move(at(132), -6, -6),
    right: move(at(361), 6, -6),
    // The body usually stays upright when the head tilts, so go straight down from the chin.
    neck: [chin[0], chin[1] + 30 * mm],
    // On the side of each nostril: in from its outer edge towards the tip of the nose.
    nose: { left: between(at(48), nose, 0.22), right: between(at(278), nose, 0.22) },
    showLeft: turn > 0.4,
    showRight: turn < 2.5,
  };
}

function guessFit(w, h) {
  const mm = (w * 0.16) / PUPIL_DISTANCE_MM;
  return { guessed: true, mm, angle: 0, neckScale: 1, left: [w * 0.33, h * 0.45], right: [w * 0.67, h * 0.45], neck: [w * 0.5, h * 0.68], nose: { left: [w * 0.46, h * 0.43], right: [w * 0.54, h * 0.43] }, showLeft: true, showRight: true };
}

// Head and shoulders only, so the jewellery is large enough to judge.
function cropToBust(base, fit) {
  const { mm } = fit;
  const eyesY = (fit.left[1] + fit.right[1]) / 2;
  const x0 = Math.max(0, fit.neck[0] - 190 * mm), x1 = Math.min(base.width, fit.neck[0] + 190 * mm);
  const y0 = Math.max(0, eyesY - 215 * mm), y1 = Math.min(base.height, fit.neck[1] + 185 * mm);
  const k = Math.min(1, MAX_SIDE / Math.max(x1 - x0, y1 - y0));
  const out = makeCanvas((x1 - x0) * k, (y1 - y0) * k);
  out.getContext('2d').drawImage(base, x0, y0, x1 - x0, y1 - y0, 0, 0, out.width, out.height);
  const shift = ([x, y]) => [(x - x0) * k, (y - y0) * k];
  return { base: out, fit: { ...fit, mm: mm * k, left: shift(fit.left), right: shift(fit.right), neck: shift(fit.neck), nose: { left: shift(fit.nose.left), right: shift(fit.nose.right) } } };
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    img.src = url;
  });
}

function shrink(img, max) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const k = Math.min(1, max / Math.max(w, h));
  const c = makeCanvas(w * k, h * k);
  c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
  return c;
}

let photoTurn = 0;
async function usePhoto(file) {
  const turn = ++photoTurn;
  say('Opening your photo…');
  let base;
  try {
    base = shrink(await loadImage(file), PHOTO_SIDE);
  } catch {
    if (turn === photoTurn) say('That file could not be opened. Try a JPG or PNG photo.');
    return;
  }
  if (turn !== photoTurn) return;

  say('Finding your face… the first photo takes a little longer.');
  let fit, message, placed = false;
  try {
    const result = (await getLandmarker()).detect(base);
    const face = result.faceLandmarks[0];
    if (face) {
      fit = fitFromLandmarks(face, base.width, base.height);
      message = fit.neck[1] > base.height * 0.95
        ? 'Your neck is out of the picture. Use a photo that shows your shoulders to see necklaces.'
        : 'Drag a piece if it needs nudging into place.';
      placed = fit.neck[1] <= base.height * 0.95;
      ({ base, fit } = cropToBust(base, fit));
    } else {
      message = 'No face found. Drag each piece into place, or try a clear, front-facing photo.';
    }
  } catch (err) {
    console.error(err);
    message = 'Automatic placement did not load. Drag each piece into place yourself.';
  }
  if (turn !== photoTurn) return;
  if (!fit) base = shrink(base, MAX_SIDE);
  state.base = base;
  state.fit = fit ?? guessFit(base.width, base.height);
  showTone();
  resetAdjust();
  drawBackdrop();
  setView('full');
  say(message, placed);
}

/* ---------- Drawing ---------- */

function drawPiece(c, piece) {
  if (piece.image) c.drawImage(piece.image, -piece.w / 2, piece.top, piece.w, piece.h);
  else piece.draw(c);
}

function placements() {
  const { fit, adjust } = state;
  const list = [];
  const earring = pieceOf('earring'), necklace = pieceOf('necklace'), nose = pieceOf('nose');
  if (necklace) {
    const a = adjust.necklace;
    list.push({ type: 'necklace', piece: necklace, x: fit.neck[0], y: fit.neck[1], offset: a.at, scale: fit.mm * fit.neckScale * a.scale, angle: 0 });
  }
  if (earring) {
    const a = adjust.earring;
    // Earrings hang straight down whatever the tilt of the head.
    for (const side of ['left', 'right']) {
      if (!fit[side === 'left' ? 'showLeft' : 'showRight']) continue;
      list.push({ type: 'earring', piece: earring, x: fit[side][0], y: fit[side][1], offset: a[side], scale: fit.mm * a.scale, angle: 0 });
    }
  }
  if (nose) {
    const a = adjust.nose, side = state.noseSide;
    list.push({ type: 'nose', piece: nose, x: fit.nose[side][0], y: fit.nose[side][1], offset: a.at, scale: fit.mm * a.scale, flip: side === 'left' && !nose.image });
  }
  return list.map((p) => ({ ...p, x: p.x + p.offset[0], y: p.y + p.offset[1] }));
}

function render() {
  const { base } = state;
  if (stage.width !== base.width || stage.height !== base.height) {
    stage.width = base.width;
    stage.height = base.height;
    stage.style.setProperty('--ratio', base.width / base.height);
  }
  ctx.drawImage(base, 0, 0);
  if (state.hidden) return;
  const layer = makeCanvas(base.width, base.height);
  const l = layer.getContext('2d');
  for (const p of placements()) {
    l.save();
    l.translate(p.x, p.y);
    l.scale(p.flip ? -p.scale : p.scale, p.scale);
    drawPiece(l, p.piece);
    l.restore();
  }
  ctx.save();
  ctx.shadowColor = 'rgba(40,12,5,.5)';
  ctx.shadowBlur = 3 * state.fit.mm;
  ctx.shadowOffsetY = 1.4 * state.fit.mm;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

// The one size slider follows whichever kind of piece is chosen above it.
function showPart(part = state.part) {
  state.part = part;
  document.querySelectorAll('[data-part]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === part)));
  const percent = Math.round(state.adjust[part].scale * 100);
  $('size').value = percent;
  $('sizeOut').textContent = `${percent}%`;
  $('noseSide').hidden = part !== 'nose';
}

function resetAdjust() {
  state.adjust = freshAdjust();
  showPart();
  render();
}

/* ---------- Closer views ---------- */

// Zooms the picture inside its frame. Dragging still works because it measures the zoomed picture.
// "Full" shows from the top of the head to below the necklace, as large as that allows.
function applyView() {
  const { fit, view } = state;
  const w = stage.offsetWidth, h = stage.offsetHeight;
  const frame = $('frame');
  let area; // in picture pixels
  if (view === 'full' && !fit.guessed) {
    const m = fit.mm, necklace = placements().find((p) => p.type === 'necklace');
    const lowest = necklace ? necklace.y + (boundsOf(necklace.piece).y + boundsOf(necklace.piece).h + 12) * necklace.scale : 0;
    area = { x0: 0, x1: stage.width, y0: (fit.left[1] + fit.right[1]) / 2 - 175 * m, y1: Math.max(fit.neck[1] + 80 * m, lowest) };
  } else if (view === 'earring') {
    const m = fit.mm;
    area = { x0: fit.left[0] - 26 * m, x1: fit.right[0] + 26 * m, y0: Math.min(fit.left[1], fit.right[1]) - 30 * m, y1: Math.max(fit.left[1], fit.right[1]) + 55 * m };
  } else if (view === 'nose') {
    const m = fit.mm, x = (fit.nose.left[0] + fit.nose.right[0]) / 2, y = (fit.nose.left[1] + fit.nose.right[1]) / 2;
    area = { x0: x - 38 * m, x1: x + 38 * m, y0: y - 38 * m, y1: y + 48 * m };
  } else if (view === 'necklace') {
    const m = fit.mm * fit.neckScale;
    area = { x0: fit.neck[0] - 75 * m, x1: fit.neck[0] + 75 * m, y0: fit.neck[1] - 25 * m, y1: fit.neck[1] + 105 * m };
  }
  if (!area || !w) { stage.style.transform = ''; return; }
  const k = w / stage.width; // picture pixels to screen pixels
  const zoom = Math.min(4, Math.max(1, Math.min(frame.clientWidth / ((area.x1 - area.x0) * k), frame.clientHeight / ((area.y1 - area.y0) * k))));
  const shift = (middle, size, room) => {
    const spare = Math.max(0, (size * zoom - room) / 2); // never pull the picture's edge into the frame
    return Math.min(spare, Math.max(-spare, (size / 2 - middle * k) * zoom));
  };
  stage.style.transform = `translate(${shift((area.x0 + area.x1) / 2, w, frame.clientWidth)}px, ${shift((area.y0 + area.y1) / 2, h, frame.clientHeight)}px) scale(${zoom})`;
}

// A soft copy of the picture fills the frame beside it.
function drawBackdrop() {
  const c = $('backdrop');
  c.width = 24;
  c.height = 30;
  c.getContext('2d').drawImage(state.base, 0, 0, 24, 30);
}

function setView(view) {
  state.view = view;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  applyView();
}
document.querySelector('.views').addEventListener('click', (e) => {
  if (!e.target.dataset.view) return;
  setView(e.target.dataset.view);
  say('');
});
new ResizeObserver(applyView).observe($('frame'));

function setEnlarged(on) {
  $('tryon').classList.toggle('enlarged', on);
  document.body.classList.toggle('locked', on);
  $('catalogue').inert = on;
  document.querySelector('header').inert = on;
  $('enlarge').setAttribute('aria-pressed', String(on));
  $('enlarge').textContent = on ? 'Close' : 'Enlarge';
}
$('enlarge').addEventListener('click', () => setEnlarged(!$('tryon').classList.contains('enlarged')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setEnlarged(false); });

/* ---------- Dragging ---------- */

const toCanvas = (e) => {
  const r = stage.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * stage.width, ((e.clientY - r.top) / r.height) * stage.height];
};

let drag;
stage.addEventListener('pointerdown', (e) => {
  if (state.hidden) return;
  const [x, y] = toCanvas(e);
  const pad = 8 * state.fit.mm;
  const hit = placements().reverse().find((p) => {
    const b = boundsOf(p.piece);
    const left = p.flip ? -b.x - b.w : b.x;
    return x > p.x + left * p.scale - pad && x < p.x + (left + b.w) * p.scale + pad
      && y > p.y + b.y * p.scale - pad && y < p.y + (b.y + b.h) * p.scale + pad;
  });
  if (!hit) return;
  drag = { offset: hit.offset, start: [x, y], from: [...hit.offset] };
  stage.setPointerCapture(e.pointerId);
  stage.classList.add('dragging');
});
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const [x, y] = toCanvas(e);
  drag.offset[0] = drag.from[0] + x - drag.start[0];
  drag.offset[1] = drag.from[1] + y - drag.start[1];
  render();
});
const endDrag = () => { drag = undefined; stage.classList.remove('dragging'); };
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

/* ---------- Catalogue ---------- */

// The area a piece really covers, in mm, measured from its drawing.
function measure(piece) {
  if (piece.image) return { x: -piece.w / 2, y: piece.top, w: piece.w, h: piece.h };
  const k = 3, ox = 70, oy = 20;
  const c = makeCanvas(140 * k, 200 * k);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(k, k);
  g.translate(ox, oy);
  drawPiece(g, piece);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (!data[i]) continue;
    const n = (i - 3) / 4, x = n % c.width, y = (n / c.width) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x: x0 / k - ox, y: y0 / k - oy, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
}
const boundsOf = (piece) => (piece.bounds ??= measure(piece));

function thumbnail(piece) {
  const c = makeCanvas(360, 360);
  const g = c.getContext('2d');
  const b = boundsOf(piece);
  const k = 300 / Math.max(b.w, b.h);
  g.translate(180, 180);
  g.scale(k, k);
  g.translate(-b.x - b.w / 2, -b.y - b.h / 2);
  drawPiece(g, piece);
  return c;
}

const SORTS = {
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  light: (a, b) => a.weight - b.weight,
};

function matching() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
  const metal = $('metal').value, stone = $('stone').value;
  const found = pieces.filter((p) => {
    const text = `${p.name} ${p.detail} ${p.type}s`.toLowerCase();
    return (state.filter === 'all' || p.type === state.filter)
      && p.detail.includes(metal) && p.detail.includes(stone)
      && words.every((word) => text.includes(word));
  });
  const order = SORTS[$('sort').value];
  // Pieces a visitor added have no price or weight, so they stay in front.
  return order ? [...found.filter((p) => !p.price), ...found.filter((p) => p.price).sort(order)] : found;
}

function element(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

function drawGrid() {
  const found = matching();
  $('count').textContent = found.length ? `${found.length} ${found.length === 1 ? 'piece' : 'pieces'}` : 'No pieces match.';
  const cards = found.map((p) => {
    const b = element('button', '', 'piece');
    b.type = 'button';
    b.dataset.id = p.id;
    const foot = element('span', '', 'foot');
    foot.append(element('span', p.price ? rupees(p.price) : '', 'price'), element('span', '', 'state'));
    b.append(p.thumb ??= thumbnail(p), element('b', p.name), element('span', p.weight ? `${p.detail}, ${p.weight} g` : p.detail, 'detail'), foot);
    return b;
  });
  if (!found.length) {
    const clear = element('button', 'Clear search and filters');
    clear.type = 'button';
    clear.addEventListener('click', () => { clearFilters(); $('search').focus(); });
    cards.push(clear);
  }
  $('grid').replaceChildren(...cards);
  markWorn();
}

function markWorn() {
  document.querySelectorAll('.piece').forEach((b) => {
    const on = Object.values(state.worn).includes(b.dataset.id);
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.state').textContent = on ? 'Wearing' : 'Try on';
  });
}

function setCategory(chosen) {
  state.filter = chosen;
  document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === chosen)));
  drawGrid();
  document.querySelector('.results').scrollTop = 0;
}

function clearFilters() {
  for (const id of ['search', 'metal', 'stone', 'sort']) $(id).value = '';
  setCategory('all');
}

function refresh() {
  markWorn();
  const worn = TYPES.map(pieceOf).filter(Boolean);
  $('worn').replaceChildren(...worn.map((p) => {
    const b = element('button', '');
    b.type = 'button';
    b.dataset.remove = p.type;
    b.title = b.ariaLabel = `Take off ${p.name}`;
    b.append(thumbnail(p));
    return b;
  }));
  if (state.view === 'full') applyView(); // a longer necklace needs more of the picture
  const names = worn.map((p) => p.name).join(' + ');
  const total = worn.every((p) => p.price) ? worn.reduce((sum, p) => sum + p.price, 0) : 0;
  $('summary').replaceChildren(element('span', worn.length ? names : 'Choose a piece to try it on.'), ...(worn.length && total ? [element('b', rupees(total))] : []));
  const text = worn.length
    ? `Hello, I tried on ${names} on ${location.host}${location.pathname}. Can you tell me more?`
    : 'Hello, I have a question about your jewellery.';
  $('ask').href = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(text)}`;
  render();
}

function setHidden(hidden) {
  state.hidden = hidden;
  $('compare').setAttribute('aria-pressed', String(hidden));
  $('compareWord').textContent = hidden ? 'Show' : 'Hide';
}

$('grid').addEventListener('click', (e) => {
  const id = e.target.closest('.piece')?.dataset.id;
  if (!id) return;
  const { type } = pieces.find((p) => p.id === id);
  state.worn[type] = state.worn[type] === id ? null : id; // tap again to take it off
  setHidden(false);
  showPart(type);
  refresh();
  if (type === 'nose' && state.worn.nose && state.view !== 'nose') say('Tap Nose above the picture for a closer look.', true);
});

$('worn').addEventListener('click', (e) => {
  const type = e.target.closest('button')?.dataset.remove;
  if (!type) return;
  state.worn[type] = null;
  refresh();
});

document.querySelector('.tabs').addEventListener('click', (e) => { if (e.target.dataset.filter) setCategory(e.target.dataset.filter); });
for (const id of ['search', 'metal', 'stone', 'sort']) $(id).addEventListener('input', drawGrid);

/* ---------- Controls ---------- */

$('photo').addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (file) usePhoto(file);
});

document.querySelector('.parts').addEventListener('click', (e) => { if (e.target.dataset.part) showPart(e.target.dataset.part); });
$('size').addEventListener('input', (e) => {
  state.adjust[state.part].scale = e.target.value / 100;
  $('sizeOut').textContent = `${e.target.value}%`;
  render();
});
$('noseSide').addEventListener('click', () => {
  state.noseSide = state.noseSide === 'left' ? 'right' : 'left';
  state.adjust.nose.at = [0, 0];
  render();
});
let tonePending = false;
$('toneBar').addEventListener('input', () => {
  if (tonePending) return;
  tonePending = true;
  requestAnimationFrame(() => { tonePending = false; setTone(Number($('toneBar').value)); });
});
$('reset').addEventListener('click', resetAdjust);
$('adjustToggle').addEventListener('click', () => {
  $('adjust').hidden = !$('adjust').hidden;
  $('adjustToggle').setAttribute('aria-expanded', String(!$('adjust').hidden));
});
$('compare').addEventListener('click', () => { setHidden(!state.hidden); render(); });
$('save').addEventListener('click', () => {
  stage.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jewellery-try-on.jpg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }, 'image/jpeg', 0.92);
});

/* ---------- Adding a real piece ---------- */

const CUT_SIDE = 1000;
const HINTS = {
  part: 'Tap any leftover part, or a second earring, to remove it. The dashed box is what will be used.',
  erase: 'Rub over anything that should go.',
  restore: 'Rub over any jewellery that has faded, to bring it back.',
};
const cut = $('cut');
const cutCtx = cut.getContext('2d');
let edit; // { photo, info, auto, manual, alpha, box, history }
let tool = 'part';

function openEditor(photo) {
  const info = analyse(photo);
  edit = { photo, info, manual: new Int8Array(info.w * info.h), history: [] };
  cut.width = info.w;
  cut.height = info.h;
  $('strength').value = 0;
  $('editor').hidden = false;
  setTool('part');
  autoCut();
}

function closeEditor() {
  edit = undefined;
  $('editor').hidden = true;
}

function autoCut() {
  edit.auto = maskFrom(edit.info, 3 ** ($('strength').value / 100));
  drawCut();
}

// Automatic result plus touch-ups, trimmed to what is left.
function drawCut() {
  const { photo, info: { w, h }, auto, manual } = edit;
  const alpha = Uint8ClampedArray.from(auto, (v, i) => (manual[i] < 0 ? 0 : manual[i] > 0 ? 255 : v));
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] < 60) continue;
    const x = i % w, y = (i / w) | 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  edit.alpha = alpha;
  edit.box = x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  $('cutUndo').disabled = !edit.history.length;

  cutCtx.clearRect(0, 0, w, h);
  cutCtx.globalAlpha = 0.14; // the removed background stays faintly visible
  cutCtx.drawImage(photo, 0, 0);
  cutCtx.globalAlpha = 1;
  cutCtx.drawImage(maskedPhoto(), 0, 0);
  if (edit.box) {
    const line = Math.max(2, w / 300);
    cutCtx.strokeStyle = '#a80f4c';
    cutCtx.lineWidth = line;
    cutCtx.setLineDash([line * 4, line * 3]);
    cutCtx.strokeRect(edit.box.x, edit.box.y, edit.box.w, edit.box.h);
  }
}

function maskedPhoto() {
  const { photo, info: { w, h }, alpha } = edit;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const img = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
  for (let i = 0; i < alpha.length; i++) img.data[i * 4 + 3] = Math.min(img.data[i * 4 + 3], alpha[i]);
  g.putImageData(img, 0, 0);
  return c;
}

function trimmedPiece() {
  const { x, y, w, h } = edit.box;
  const c = makeCanvas(w, h);
  c.getContext('2d').drawImage(maskedPhoto(), -x, -y);
  return c;
}

function setTool(name) {
  tool = name;
  $('cutHint').textContent = HINTS[name];
  document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === name)));
}

let drawPending = false;
function drawCutSoon() {
  if (drawPending) return;
  drawPending = true;
  requestAnimationFrame(() => { drawPending = false; if (edit) drawCut(); });
}

const cutPoint = (e) => {
  const r = cut.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * cut.width, ((e.clientY - r.top) / r.height) * cut.height];
};

function rub([ax, ay], [bx, by]) {
  const { w, h } = edit.info;
  const radius = (14 * cut.width) / cut.getBoundingClientRect().width; // 14 screen pixels
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / (radius / 2)) || 1;
  const value = tool === 'erase' ? -1 : 1;
  for (let s = 0; s <= steps; s++) {
    const cx = ax + ((bx - ax) * s) / steps, cy = ay + ((by - ay) * s) / steps;
    for (let y = Math.max(0, Math.ceil(cy - radius)); y <= Math.min(h - 1, cy + radius); y++) {
      for (let x = Math.max(0, Math.ceil(cx - radius)); x <= Math.min(w - 1, cx + radius); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) edit.manual[y * w + x] = value;
      }
    }
  }
  drawCutSoon();
}

// Removes the separate part nearest to a tap, within a fingertip.
function removePart([px, py]) {
  const { alpha, manual, info: { w, h } } = edit;
  const { label } = groups(w, h, (i) => alpha[i] > 0);
  const reach = (16 * cut.width) / cut.getBoundingClientRect().width;
  let best = reach ** 2, id = -1;
  for (let y = Math.max(0, Math.ceil(py - reach)); y <= Math.min(h - 1, py + reach); y++) {
    for (let x = Math.max(0, Math.ceil(px - reach)); x <= Math.min(w - 1, px + reach); x++) {
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (label[y * w + x] >= 0 && d <= best) { best = d; id = label[y * w + x]; }
    }
  }
  if (id < 0) return false;
  for (let i = 0; i < label.length; i++) if (label[i] === id) manual[i] = -1;
  drawCut();
  return true;
}

let rubFrom;
cut.addEventListener('pointerdown', (e) => {
  if (!edit || drawPending) return;
  const before = edit.manual.slice();
  const p = cutPoint(e);
  if (tool === 'part') {
    if (!removePart(p)) return;
  } else {
    rubFrom = p;
    cut.setPointerCapture(e.pointerId);
    rub(p, p);
  }
  edit.history.push(before);
  if (edit.history.length > 15) edit.history.shift();
  $('cutUndo').disabled = false;
});
cut.addEventListener('pointermove', (e) => {
  if (!rubFrom || !edit) return;
  const p = cutPoint(e);
  rub(rubFrom, p);
  rubFrom = p;
});
for (const end of ['pointerup', 'pointercancel']) cut.addEventListener(end, () => { rubFrom = undefined; });

document.querySelector('.tools').addEventListener('click', (e) => { if (e.target.dataset.tool) setTool(e.target.dataset.tool); });
$('cutUndo').addEventListener('click', () => { edit.manual = edit.history.pop(); drawCut(); });
let cutPending = false;
$('strength').addEventListener('input', () => {
  if (cutPending) return;
  cutPending = true;
  requestAnimationFrame(() => { cutPending = false; if (edit) autoCut(); });
});

let pieceTurn = 0;
$('pieceFile').addEventListener('change', async (e) => {
  const turn = ++pieceTurn;
  closeEditor();
  $('pieceError').textContent = '';
  const file = e.target.files[0];
  if (!file) return;
  try {
    const photo = shrink(await loadImage(file), CUT_SIDE);
    if (turn !== pieceTurn) return;
    openEditor(photo);
    if (!edit.box) $('pieceError').textContent = 'No jewellery stood out from the background. Move the slider to Less, or use a surface in a different colour.';
  } catch {
    if (turn === pieceTurn) $('pieceError').textContent = 'That file could not be opened. Try a JPG or PNG photo.';
  }
});

const dialog = $('pieceDialog');
$('addPiece').addEventListener('click', () => { $('pieceError').textContent = ''; dialog.showModal(); });
$('pieceCancel').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { pieceTurn++; closeEditor(); $('pieceForm').reset(); });
$('pieceType').addEventListener('change', (e) => { $('pieceWidth').value = { earring: 20, necklace: 112, 'nose-ring': 12, 'nose-top': 5 }[e.target.value]; });
$('pieceForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!edit?.box) {
    $('pieceError').textContent = edit ? 'Nothing is left of the piece. Use Undo, Bring back or the slider.' : 'Choose a photo that can be opened first.';
    return;
  }
  const image = trimmedPiece();
  const w = Number($('pieceWidth').value);
  const kind = $('pieceType').value;
  const type = kind.startsWith('nose') ? 'nose' : kind;
  const h = (w * image.height) / image.width;
  const piece = { id: `own-${Date.now()}`, type, name: $('pieceName').value.trim() || 'My piece', detail: `Your piece, ${w} mm wide`, w, h, image, top: kind === 'nose-top' ? -h / 2 : 0 }; // a nose top sits on the piercing, the rest hang from the top
  pieces.unshift(piece);
  state.worn[type] = piece.id;
  setHidden(false);
  showPart(type);
  clearFilters(); // so the new piece is in view
  refresh();
  dialog.close();
});

/* ---------- Start ---------- */

Object.assign(state, sampleModel(), { adjust: freshAdjust() });
showPart();
drawGrid();
refresh();
showSampleModel();
