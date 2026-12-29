// Draws the Earth and satellites on a 2D canvas. Everything uses Earth-fixed
// coordinates in units of Earth's radius, seen from far away.

const RAD = Math.PI / 180;
const unit = (lon, lat) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
const COLORS = { sea: '#0f1c38', rim: '#48639c', coast: '#6f8fcb', day: '#9fc0f5', night: '#34496f', lit: '#ffffff', shadow: '#7c8fb5', chosen: '#67e8f9', place: '#fbbf24' };

export function createGlobe(canvas, { onSelect }) {
  const ctx = canvas.getContext('2d');
  const view = { lon: 0, lat: 20 };
  let land = { lines: [], dots: [] };
  let scene = { satellites: [], sun: [1, 0, 0], track: [], selected: null, place: null };
  let size = 0;
  let radius = 0;
  let reach = 1;
  let onScreen = [];
  let queued = false;

  function project([x, y, z]) {
    const [sl, cl, sp, cp] = [Math.sin(view.lon * RAD), Math.cos(view.lon * RAD), Math.sin(view.lat * RAD), Math.cos(view.lat * RAD)];
    const depth = x * cl + y * sl;
    return [size / 2 + radius * (y * cl - x * sl), size / 2 - radius * (z * cp - depth * sp), depth * cp + z * sp];
  }
  const hidden = ([x, y, depth]) => depth < 0 && Math.hypot(x - size / 2, y - size / 2) < radius;

  function line(points, isHidden) {
    ctx.beginPath();
    let pen = false;
    for (const point of points) {
      const p = project(point);
      if (isHidden(p)) pen = false;
      else if (pen) ctx.lineTo(p[0], p[1]);
      else {
        ctx.moveTo(p[0], p[1]);
        pen = true;
      }
    }
    ctx.stroke();
  }

  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }

  function draw() {
    queued = false;
    if (!size) return;
    ctx.clearRect(0, 0, size, size);
    dot(size / 2, size / 2, radius, COLORS.sea);
    ctx.lineWidth = 1;
    ctx.strokeStyle = COLORS.rim;
    ctx.stroke();

    const r = Math.max(0.8, radius / 210);
    for (const point of land.dots) {
      const p = project(point);
      if (p[2] <= 0) continue;
      const light = point[0] * scene.sun[0] + point[1] * scene.sun[1] + point[2] * scene.sun[2];
      ctx.fillStyle = light > 0 ? COLORS.day : COLORS.night;
      ctx.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
    }
    ctx.strokeStyle = COLORS.coast;
    ctx.globalAlpha = 0.55;
    for (const coast of land.lines) line(coast, (p) => p[2] <= 0);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = COLORS.chosen;
    ctx.lineWidth = 1.5;
    line(scene.track, hidden);

    if (scene.place) {
      const p = project(unit(scene.place.lon, scene.place.lat));
      if (p[2] > 0) {
        dot(p[0], p[1], 4.5, COLORS.place);
        ctx.strokeStyle = COLORS.place;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 9, 0, 7);
        ctx.stroke();
      }
    }

    onScreen = [];
    let chosen = null;
    for (const s of scene.satellites) {
      const p = project(s.position);
      if (hidden(p)) continue;
      onScreen.push({ id: s.id, x: p[0], y: p[1] });
      if (s.id === scene.selected) chosen = { ...s, x: p[0], y: p[1] };
      else dot(p[0], p[1], s.known ? 3.6 : 2.2, s.sunlit ? COLORS.lit : COLORS.shadow);
    }
    if (chosen) {
      dot(chosen.x, chosen.y, 6, COLORS.chosen);
      ctx.font = '600 14px Inter, system-ui, sans-serif';
      const width = ctx.measureText(chosen.label).width;
      const left = chosen.x + 12 + width > size ? chosen.x - 12 - width : chosen.x + 12;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0b1120';
      ctx.strokeText(chosen.label, left, chosen.y + 5);
      ctx.fillStyle = '#fff';
      ctx.fillText(chosen.label, left, chosen.y + 5);
    }
  }

  function redraw() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  }

  // Earth shrinks when the selected satellite is too far out to fit.
  const fit = () => (radius = Math.min(size * 0.4, (size * 0.46) / reach));

  new ResizeObserver(() => {
    size = canvas.clientWidth;
    fit();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.height = Math.round(size * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }).observe(canvas);

  function turn(dLon, dLat) {
    view.lon += dLon;
    view.lat = Math.max(-85, Math.min(85, view.lat + dLat));
    redraw();
  }

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.hypot(dx, dy) };
    const pull = Math.max(radius, size * 0.25);
    turn((-dx / pull) * 57, (dy / pull) * 57);
  });
  canvas.addEventListener('pointercancel', () => (drag = null));
  canvas.addEventListener('pointerup', (e) => {
    const click = drag && drag.moved < 6;
    drag = null;
    if (!click) return;
    const box = canvas.getBoundingClientRect();
    const distance = (s) => Math.hypot(s.x - (e.clientX - box.left), s.y - (e.clientY - box.top));
    const nearest = onScreen.reduce((a, b) => (a && distance(a) <= distance(b) ? a : b), null);
    if (nearest && distance(nearest) < 22) onSelect(nearest.id);
  });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (!step) return;
    e.preventDefault();
    turn(...step);
  });

  return {
    setLand({ lines, dots }) {
      const points = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => unit(flat[i * 2], flat[i * 2 + 1]));
      land = { lines: lines.map(points), dots: points(dots) };
      redraw();
    },
    /** Merges changes into the scene and draws it. */
    update(changes) {
      scene = { ...scene, ...changes };
      redraw();
    },
    /** Faces a point on the ground. `distance` is the farthest thing to fit, in Earth radii. */
    lookAt(lon, lat, distance = 1) {
      reach = distance;
      fit();
      // Far satellites are seen from the side, so they are not in front of Earth.
      const far = distance > 2;
      view.lon = far ? lon - 60 : lon;
      view.lat = far ? 25 : Math.max(-60, Math.min(60, lat));
      redraw();
    },
  };
}
