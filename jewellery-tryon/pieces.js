// Sample catalogue. Every piece is drawn in millimetres, so its size on a face is its real size.
// Earrings: (0,0) is the ear lobe, y goes down. Necklaces: (0,0) is the midpoint between the two
// sides of the neck, and the piece hangs down from (-HW,0) and (HW,0).
// Nose pieces: (0,0) is the piercing on the nostril, and x points away from the middle of the face.

const TAU = Math.PI * 2;
const HW = 56;

const STONES = {
  gold: ['#fff3b8', '#e3a92f', '#8a5410'],
  pearl: ['#ffffff', '#f1e8dc', '#b3a18f'],
  ruby: ['#ff9db0', '#c4103c', '#5a0319'],
  emerald: ['#a5f3c6', '#0c8a55', '#033d25'],
  polki: ['#ffffff', '#dfe6e8', '#8f9ca3'],
  diamond: ['#ffffff', '#e9f1f7', '#93a9b8'],
  black: ['#8b8b92', '#1d1d22', '#000000'],
};

function ball(c, x, y, r, kind = 'gold') {
  const [hi, mid, lo] = STONES[kind];
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  g.addColorStop(0, hi);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, lo);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

function goldFill(c, x0, x1) {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  [[0, '#8a5410'], [0.22, '#e8b23a'], [0.4, '#fff0ad'], [0.6, '#dd9f2a'], [1, '#7b480c']]
    .forEach(([stop, col]) => g.addColorStop(stop, col));
  return g;
}

function setStone(c, x, y, r, kind) {
  ball(c, x, y, r * 1.3, 'gold');
  ball(c, x, y, r, kind);
}

function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    setStone(c, x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68, r * 0.25, petal);
  }
  setStone(c, x, y, r * 0.36, centre);
}

function tear(c, x, y, w, h, kind) {
  const shape = (k) => {
    const cy = y + h * 0.6;
    c.beginPath();
    c.moveTo(x, cy - h * 0.6 * k);
    c.bezierCurveTo(x + w * 0.2 * k, cy - h * 0.2 * k, x + w * 0.62 * k, cy + h * 0.02 * k, x, cy + h * 0.4 * k);
    c.bezierCurveTo(x - w * 0.62 * k, cy + h * 0.02 * k, x - w * 0.2 * k, cy - h * 0.2 * k, x, cy - h * 0.6 * k);
  };
  c.fillStyle = goldFill(c, x - w / 2, x + w / 2);
  shape(1.25);
  c.fill();
  const [hi, mid, lo] = STONES[kind];
  const g = c.createRadialGradient(x - w * 0.15, y + h * 0.45, 0.2, x, y + h * 0.55, h * 0.6);
  g.addColorStop(0, hi);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, lo);
  c.fillStyle = g;
  shape(0.92);
  c.fill();
}

// Evenly spaced points along the curve of a necklace.
function curve(drop, gap, hw = HW, top = 0) {
  const raw = [];
  for (let i = 0; i <= 500; i++) {
    const t = (i / 500) * Math.PI;
    raw.push([-hw * Math.cos(t), top + drop * Math.pow(Math.sin(t), 1.15)]);
  }
  const len = [0];
  for (let i = 1; i < raw.length; i++) {
    len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  }
  const total = len[len.length - 1];
  const n = Math.max(2, Math.round(total / gap / 2) * 2);
  const out = [];
  for (let i = 0, j = 0; i <= n; i++) {
    const want = (i / n) * total;
    while (j < len.length - 1 && len[j] < want) j++;
    const p = raw[j], a = raw[Math.max(0, j - 2)], b = raw[Math.min(raw.length - 1, j + 2)];
    out.push({ x: p[0], y: p[1], a: Math.atan2(b[1] - a[1], b[0] - a[0]), u: i / n });
  }
  return out;
}

function strand(c, drop, r, kind, hw, top) {
  curve(drop, r * 1.95, hw, top).forEach((p) => ball(c, p.x, p.y, r, kind));
}

function pendant(c, y, r, petal, centre, fringe) {
  ball(c, 0, y, 1.8);
  flower(c, 0, y + r + 1, r, petal, centre);
  for (let i = -2; i <= 2; i++) {
    const x = i * r * 0.42;
    const by = y + r + 1 + Math.sqrt(Math.max(0, r * r - x * x)) + 2;
    ball(c, x, by, 1.1);
    ball(c, x, by + 3, 2, fringe);
  }
}

// The part of a nose ring that shows: from the piercing, round the outside and back under the nostril.
function noseHoop(c, r, width) {
  c.strokeStyle = goldFill(c, -r, r);
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, r, r, -Math.PI / 2, Math.PI * 0.95);
  c.stroke();
}
const onHoop = (r, degrees) => {
  const a = (degrees * Math.PI) / 180;
  return [Math.cos(a) * r, r + Math.sin(a) * r];
};

export const PIECES = [
  {
    id: 'jhumka', type: 'earring', name: 'Temple jhumka', detail: '22K gold, ruby, pearl', weight: 18.4, price: 168000,
    draw(c) {
      flower(c, 0, 0, 8, 'ruby', 'polki');
      ball(c, 0, 10, 1.8);
      c.fillStyle = goldFill(c, -12, 12);
      c.beginPath();
      c.moveTo(-2, 12);
      c.bezierCurveTo(-10, 14, -12, 22, -12, 29);
      c.quadraticCurveTo(0, 33.5, 12, 29);
      c.bezierCurveTo(12, 22, 10, 14, 2, 12);
      c.fill();
      c.strokeStyle = 'rgba(110,60,5,.55)';
      c.lineWidth = 0.5;
      for (const k of [-0.75, -0.4, 0, 0.4, 0.75]) {
        c.beginPath();
        c.moveTo(k * 2, 12.5);
        c.quadraticCurveTo(k * 12, 18, k * 12, 30);
        c.stroke();
      }
      for (let i = -4; i <= 4; i++) {
        const x = i * 2.75, y = 31 - (i * i) * 0.12;
        setStone(c, x, y - 4, 1, i % 2 ? 'ruby' : 'polki');
        ball(c, x, y + 0.8, 1.3);
        ball(c, x, y + 4, 1.9, 'pearl');
      }
    },
  },
  {
    id: 'chandbali', type: 'earring', name: 'Emerald chandbali', detail: '22K gold, polki, emerald', weight: 21.2, price: 214000,
    draw(c) {
      flower(c, 0, 0, 6, 'polki', 'emerald');
      ball(c, 0, 7.5, 1.4);
      c.fillStyle = goldFill(c, -17, 17);
      c.beginPath();
      c.arc(0, 23, 16.5, -Math.PI * 0.38, Math.PI * 1.38);
      c.arc(0, 19, 10.5, Math.PI * 1.32, -Math.PI * 0.32, true);
      c.fill('evenodd');
      for (let i = 0; i <= 14; i++) {
        const a = -0.12 * Math.PI + (i / 14) * 1.24 * Math.PI;
        setStone(c, Math.cos(a) * 14, 21.4 + Math.sin(a) * 14, 1.25, i % 2 ? 'emerald' : 'polki');
      }
      tear(c, 0, 10, 8, 13, 'emerald');
      for (let i = 0; i <= 10; i++) {
        const a = 0.08 * Math.PI + (i / 10) * 0.84 * Math.PI;
        ball(c, Math.cos(a) * 18, 23 + Math.sin(a) * 18.4, 1.9, 'pearl');
      }
      ball(c, 0, 44.5, 2.2, 'emerald');
    },
  },
  {
    id: 'ruby-drop', type: 'earring', name: 'Ruby drop', detail: '18K gold, ruby', weight: 7.6, price: 92000,
    draw(c) {
      setStone(c, 0, 0, 3, 'polki');
      for (let y = 5; y < 15; y += 1.7) ball(c, 0, y, 0.9);
      tear(c, 0, 16, 10, 17, 'ruby');
    },
  },
  {
    id: 'pearl-drop', type: 'earring', name: 'South sea pearl drop', detail: '18K gold, pearl', weight: 6.1, price: 58000,
    draw(c) {
      flower(c, 0, 0, 4.5, 'polki', 'polki');
      ball(c, 0, 6.5, 1.2);
      ball(c, 0, 9, 1.2);
      ball(c, 0, 16, 6, 'pearl');
    },
  },
  {
    id: 'hoop', type: 'earring', name: 'Twisted gold hoop', detail: '22K gold', weight: 9.8, price: 84000,
    draw(c) {
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * TAU;
        ball(c, Math.cos(a) * 14, 15 + Math.sin(a) * 15, 1.7);
      }
    },
  },
  {
    id: 'kundan-stud', type: 'earring', name: 'Kundan flower stud', detail: '22K gold, polki, ruby', weight: 5.2, price: 49000,
    draw(c) { flower(c, 0, 0, 9, 'polki', 'ruby'); },
  },
  {
    id: 'kundan-choker', type: 'necklace', name: 'Kundan bridal choker', detail: '22K gold, polki, emerald', weight: 64.5, price: 595000,
    draw(c) {
      const pts = curve(38, 7.6);
      strand(c, 32, 1.3, 'pearl', HW, -3);
      pts.forEach((p, i) => {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.a);
        c.fillStyle = goldFill(c, -4, 4);
        c.beginPath();
        c.ellipse(0, 0, 4, 6, 0, 0, TAU);
        c.fill();
        setStone(c, 0, -0.5, 2.3, i % 2 ? 'emerald' : 'polki');
        c.restore();
      });
      pts.forEach((p, i) => {
        if (p.u < 0.1 || p.u > 0.9) return;
        ball(c, p.x, p.y + 7.5, 1.2);
        if (i % 2) ball(c, p.x, p.y + 10.8, 2.3, 'pearl');
        else tear(c, p.x, p.y + 8.4, 4.6, 8, 'emerald');
      });
    },
  },
  {
    id: 'kasu', type: 'necklace', name: 'Kasu mala', detail: '22K gold coins', weight: 48, price: 432000,
    draw(c) {
      strand(c, 78, 1.2, 'gold', HW, -5);
      curve(80, 7.4).forEach((p) => {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.a);
        c.fillStyle = goldFill(c, -5, 5);
        c.beginPath();
        c.arc(0, 0, 4.8, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(110,60,5,.7)';
        c.lineWidth = 0.4;
        c.beginPath();
        c.arc(0, 0, 3.7, 0, TAU);
        c.stroke();
        setStone(c, 0, 0, 1.1, 'ruby');
        c.restore();
      });
    },
  },
  {
    id: 'ruby-pendant', type: 'necklace', name: 'Ruby pendant chain', detail: '18K gold, ruby', weight: 12.3, price: 126000,
    draw(c) {
      strand(c, 62, 0.85, 'gold');
      ball(c, 0, 63, 1.8);
      setStone(c, 0, 67, 2.4, 'polki');
      tear(c, 0, 70, 13, 21, 'ruby');
    },
  },
  {
    id: 'pearl-strands', type: 'necklace', name: 'Three-strand pearls', detail: '18K gold, pearl', weight: 52, price: 145000,
    draw(c) {
      strand(c, 40, 2.3, 'pearl');
      strand(c, 54, 2.6, 'pearl');
      strand(c, 69, 3, 'pearl');
      flower(c, 0, 72, 8, 'polki', 'ruby');
    },
  },
  {
    id: 'mangalsutra', type: 'necklace', name: 'Mangalsutra', detail: '22K gold, black beads', weight: 16.7, price: 151000,
    draw(c) {
      curve(72, 2.5).forEach((p, i) => ball(c, p.x, p.y, 1.25, i % 6 === 0 ? 'gold' : 'black'));
      pendant(c, 73, 9, 'polki', 'ruby', 'gold');
    },
  },
  {
    id: 'rani-haar', type: 'necklace', name: 'Rani haar', detail: '22K gold, ruby, pearl', weight: 86, price: 798000,
    draw(c) {
      strand(c, 108, 1.8, 'pearl');
      strand(c, 118, 1.8, 'gold');
      curve(113, 22).forEach((p) => { if (p.u > 0.08 && p.u < 0.92) flower(c, p.x, p.y, 5.5, 'ruby', 'polki'); });
      pendant(c, 114, 15, 'ruby', 'emerald', 'pearl');
    },
  },
  {
    id: 'diamond-top', type: 'nose', name: 'Diamond nose top', detail: '18K gold, diamond', weight: 0.4, price: 24000,
    draw(c) {
      setStone(c, 0, 0, 1.9, 'diamond');
      c.strokeStyle = 'rgba(110,135,155,.75)';
      c.lineWidth = 0.14;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, b = ((i + 3) / 8) * TAU;
        c.moveTo(Math.cos(a) * 1.8, Math.sin(a) * 1.8);
        c.lineTo(Math.cos(b) * 1.8, Math.sin(b) * 1.8);
      }
      c.stroke();
      for (let i = 0; i < 4; i++) ball(c, Math.cos(i * TAU / 4 + 0.78) * 2, Math.sin(i * TAU / 4 + 0.78) * 2, 0.45);
    },
  },
  {
    id: 'ruby-flower-top', type: 'nose', name: 'Ruby flower nose top', detail: '22K gold, ruby, polki', weight: 0.9, price: 16500,
    draw(c) { flower(c, 0, 0, 3.8, 'ruby', 'polki'); },
  },
  {
    id: 'emerald-top', type: 'nose', name: 'Emerald drop nose top', detail: '22K gold, emerald, pearl', weight: 0.8, price: 19000,
    draw(c) {
      setStone(c, 0, 0, 1.6, 'polki');
      tear(c, 0, 1.8, 3, 4.6, 'emerald');
      ball(c, 0, 7.6, 0.8, 'pearl');
    },
  },
  {
    id: 'gold-nose-ring', type: 'nose', name: 'Gold nose ring', detail: '22K gold', weight: 0.7, price: 8500,
    draw(c) {
      noseHoop(c, 5, 0.9);
      ball(c, ...onHoop(5, 60), 0.9);
    },
  },
  {
    id: 'pearl-nath', type: 'nose', name: 'Pearl nath nose ring', detail: '22K gold, pearl, ruby', weight: 3.2, price: 36000,
    draw(c) {
      noseHoop(c, 9, 0.8);
      for (const d of [-20, 5, 80, 105, 130]) ball(c, ...onHoop(9, d), 1.5, 'pearl');
      setStone(c, ...onHoop(9, 42), 2, 'ruby');
    },
  },
  {
    id: 'bridal-nath', type: 'nose', name: 'Bridal nath nose ring', detail: '22K gold, polki, emerald, pearl', weight: 7.4, price: 78000,
    draw(c) {
      noseHoop(c, 15, 1);
      for (let d = -70; d <= 165; d += 11) ball(c, ...onHoop(15, d), 0.95);
      for (const d of [0, 25, 75, 100]) setStone(c, ...onHoop(15, d), 1.5, 'emerald');
      const [x, y] = onHoop(15, 50);
      flower(c, x, y, 4.4, 'polki', 'emerald');
      for (const dx of [-3.4, 0, 3.4]) ball(c, x + dx, y + (dx ? 5.4 : 6.6), 1.3, 'pearl');
      for (const d of [86, 108, 130]) {
        const [px, py] = onHoop(15, d);
        ball(c, px, py + 2.4, 1.3, 'pearl');
      }
    },
  },
];
