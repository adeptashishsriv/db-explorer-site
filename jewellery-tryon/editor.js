// Cuts a piece of jewellery out of a photo, with touch-up tools. Used by the try-on page and by
// the jewellers' manage page; both have #pieceFile, #editor (empty) and #pieceError.
import { analyse, groups, maskFrom } from './cutout.js?v=2';

const $ = (id) => document.getElementById(id);

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    img.src = url;
  });
}

export function shrink(img, max) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const k = Math.min(1, max / Math.max(w, h));
  const c = makeCanvas(w * k, h * k);
  c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
  return c;
}

$('editor').innerHTML = `
  <canvas id="cut" role="img" aria-label="Your piece with the background faded out"></canvas>
  <p id="cutHint" role="status"></p>
  <div class="tools" role="group" aria-label="Touch up">
    <button type="button" data-tool="part" aria-pressed="true">Remove a part</button>
    <button type="button" data-tool="erase" aria-pressed="false">Eraser</button>
    <button type="button" data-tool="restore" aria-pressed="false">Bring back</button>
    <button type="button" id="cutUndo" disabled>Undo</button>
  </div>
  <label for="strength">Background removal</label>
  <div class="scale"><span>Less</span><input id="strength" type="range" min="-100" max="100" value="0"><span>More</span></div>`;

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

export function closeEditor() {
  pieceTurn++;
  loading = false;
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

export function trimmedPiece() {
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

// What is wrong with the picture so far, or '' when it can be used.
export function pictureProblem() {
  if (loading) return 'The photo is still opening. Try again in a moment.';
  if (!edit) return 'Choose a photo that can be opened first.';
  return edit.box ? '' : 'Nothing is left of the piece. Use Undo, Bring back or the slider.';
}

let pieceTurn = 0;
let loading = false;
$('pieceFile').addEventListener('change', async (e) => {
  closeEditor();
  const turn = pieceTurn;
  $('pieceError').textContent = '';
  const file = e.target.files[0];
  if (!file) return;
  loading = true;
  try {
    const photo = shrink(await loadImage(file), CUT_SIDE);
    if (turn !== pieceTurn) return;
    loading = false;
    openEditor(photo);
    if (!edit.box) $('pieceError').textContent = 'No jewellery stood out from the background. Move the slider to Less, or use a surface in a different colour.';
  } catch {
    if (turn !== pieceTurn) return;
    loading = false;
    $('pieceError').textContent = 'That file could not be opened. Try a JPG or PNG photo.';
  }
});

