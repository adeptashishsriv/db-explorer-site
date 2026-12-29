// Satellite Tracker page: loads orbit data, then fills in the globe and the
// list of passes. Everything is calculated here in the browser, and the chosen
// location is only kept in this browser's local storage.
import { BRIGHT_GROUP, EARTH_KM, MORE_GROUPS, brightness, compass, groundPoint, isSunlit, loadSatellites, look, nightFrames, stateAt, sunDirection, toEarthFixed, visiblePasses } from './orbit.js';
import { createGlobe } from './globe.js';

const orbitsUrl = (group) => `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=json`;
// CelesTrak asks for no more than one download every two hours. Orbits this
// fresh are accurate to seconds, and after two weeks they are not worth using.
const FRESH_MS = 6 * 3600000;
const USABLE_MS = 14 * 86400000;
const orbitsKey = (group) => (group === BRIGHT_GROUP ? 'satellite-tracker-orbits' : `satellite-tracker-orbits-${group}`);
const PLACE_KEY = 'satellite-tracker-place';
const PAGE_SIZE = 12;
const ISS = 25544;

const $ = (id) => document.getElementById(id);
const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing or full storage: the page works without it.
    }
  },
};

let satellites = [];
// Satellites from the other lists, once someone has asked for a country.
let more = null;
let owners = {};
let country = '';
// What the globe and the satellite menu show.
let listed = [];
let place = null;
let selected = ISS;
let passes = { day: [], stations: [] };
let list = 'stations';
let shown = PAGE_SIZE;
let ready = false;

/** el('p', { class: 'x' }, 'text', child) */
function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children.filter((c) => c !== null));
  return node;
}

// ---------- Text ----------
const locale = navigator.language?.startsWith('en') ? navigator.language : 'en-GB';
const format = (ms, options) => new Intl.DateTimeFormat(locale, { timeZone: place.zone, ...options }).format(ms);
const clock = (ms, seconds = false) => format(ms, { hour: 'numeric', minute: '2-digit', ...(seconds && { second: '2-digit' }) });
const dayKey = (ms) => format(ms, { year: 'numeric', month: 'numeric', day: 'numeric' });
const dayName = (ms) => {
  const name = format(ms, { weekday: 'long', day: 'numeric', month: 'long' });
  if (dayKey(ms) === dayKey(Date.now())) return `Today, ${name}`;
  if (dayKey(ms) === dayKey(Date.now() + 86400000)) return `Tomorrow, ${name}`;
  return name;
};
const duration = (ms) => {
  const seconds = Math.round(ms / 1000);
  return seconds < 90 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`;
};
const countdown = (ms) => {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return 'in less than a minute';
  if (minutes < 60) return `in ${minutes} min`;
  if (minutes < 2880) return `in ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `in ${Math.floor(minutes / 1440)} days`;
};
const height = (degrees) => {
  if (degrees >= 75) return 'almost overhead';
  if (degrees >= 50) return 'high in the sky';
  if (degrees >= 30) return 'about a third to halfway up';
  return 'low in the sky';
};
const coordinates = (lat, lon) => `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? 'W' : 'E'}`;

// ---------- Orbit data ----------
async function loadOrbits(group = BRIGHT_GROUP) {
  const saved = store.get(orbitsKey(group));
  const age = saved ? Date.now() - saved.savedAt : Infinity;
  if (age < FRESH_MS) return { ...saved, stale: false };
  try {
    const response = await fetch(orbitsUrl(group), { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`CelesTrak answered ${response.status}`);
    const records = await response.json();
    const fresh = { savedAt: Date.now(), records };
    store.set(orbitsKey(group), fresh);
    return { ...fresh, stale: false };
  } catch (error) {
    if (age < USABLE_MS) return { ...saved, stale: true };
    throw error;
  }
}

// ---------- Globe ----------
const globe = createGlobe($('st-globe'), { onSelect: (id) => select(id) });
const scaled = (position, ms) => toEarthFixed(position, ms).map((v) => v / EARTH_KM);

const current = () => listed.find((s) => s.id === selected);

function drawTrack() {
  const satellite = current();
  const now = Date.now();
  const track = [];
  for (let i = 0; i <= 180; i++) {
    const ms = now + (i / 180) * satellite.periodMin * 60000;
    const state = stateAt(satellite, ms);
    if (state) track.push(scaled(state.position, ms));
  }
  globe.update({ track });
}

function tick() {
  const now = Date.now();
  const sun = sunDirection(now);
  const positions = listed.flatMap((s) => {
    const state = stateAt(s, now);
    return state ? [{ id: s.id, known: s.known, label: s.short ?? s.name, position: scaled(state.position, now), sunlit: isSunlit(state.position, sun) }] : [];
  });
  globe.update({ satellites: positions, sun: toEarthFixed(sun, now), selected, place });

  const satellite = current();
  const state = stateAt(satellite, now);
  if (!state) return;
  const ground = groundPoint(state.position, now);
  $('st-altitude').textContent = `${Math.round(ground.altitude).toLocaleString(locale)} km`;
  $('st-speed').textContent = `${Math.round(state.speed * 3600).toLocaleString(locale)} km/h`;
  $('st-over').textContent = coordinates(ground.lat, ground.lon);
  $('st-light').textContent = isSunlit(state.position, sun) ? 'In sunlight' : "In Earth's shadow";
  const view = place && look(satellite, place, now);
  $('st-from-you').textContent = !view ? 'Choose a location' : view.elevation < 0 ? 'Below your horizon' : `${Math.round(view.elevation)}° up, ${compass(view.azimuth)}`;
}

function select(id, { scroll = false } = {}) {
  // The passes below include every country, so the filter may need clearing.
  if (!listed.some((s) => s.id === id)) showCountry('');
  selected = id;
  const satellite = current();
  $('st-select').value = String(id);
  $('st-about').textContent = satellite.about;
  const now = Date.now();
  const state = stateAt(satellite, now);
  if (state) {
    const { lat, lon } = groundPoint(state.position, now);
    const a = satellite.satrec.a * (1 + satellite.satrec.ecco);
    globe.lookAt(lon, lat, a > 1.6 ? a : 1);
  }
  drawTrack();
  tick();
  if (scroll) $('st-globe').scrollIntoView({ block: 'center' });
}

function fillSelect() {
  const counts = {};
  for (const s of listed) counts[s.name] = (counts[s.name] ?? 0) + 1;
  const option = (s) => el('option', { value: s.id }, counts[s.name] > 1 ? `${s.name} (${s.id})` : s.name);
  const byName = [...listed].sort((a, b) => a.name.localeCompare(b.name));
  const groups = [
    ['Best known', byName.filter((s) => s.known)],
    [country ? 'Bright enough to see' : 'Other bright objects', byName.filter((s) => !s.known && s.bright)],
    ['Too faint to see', byName.filter((s) => !s.bright)],
  ];
  $('st-select').replaceChildren(...groups.filter(([, items]) => items.length).map(([label, items]) => el('optgroup', { label }, ...items.map(option))));
}

// ---------- Countries ----------
/** Fills the globe and the menu for a country, or with every bright satellite. */
function showCountry(name) {
  country = name;
  $('st-country').value = name;
  $('st-country-status').textContent = '';
  const ids = new Set(owners[name]);
  listed = name ? [...satellites, ...(more ?? [])].filter((s) => ids.has(s.id)) : satellites;
  fillSelect();
}

async function loadMore() {
  if (more) return true;
  const results = await Promise.allSettled(MORE_GROUPS.map((group) => loadOrbits(group)));
  const records = new Map(results.flatMap((r) => (r.status === 'fulfilled' ? r.value.records : [])).map((r) => [r.NORAD_CAT_ID, r]));
  for (const s of satellites) records.delete(s.id);
  const found = loadSatellites([...records.values()], Date.now(), false);
  const complete = results.every((r) => r.status === 'fulfilled');
  // Kept only when complete, so choosing a country again retries the rest.
  if (complete) more = found;
  return complete || found;
}

async function chooseCountry(name) {
  const note = $('st-country-status');
  if (!name) {
    showCountry('');
    select(satellites.some((s) => s.id === ISS) ? ISS : satellites[0].id);
    return;
  }
  note.textContent = `Loading satellites from ${name}…`;
  const result = await loadMore();
  // Someone may have picked another country while this was loading.
  if ($('st-country').value !== name) return;
  if (result !== true) more = result;
  showCountry(name);
  if (result !== true) more = null;
  const missing = result === true ? '' : ' Some lists could not be loaded from CelesTrak, so satellites may be missing. Try again later.';
  if (!listed.length) {
    showCountry('');
    select(selected);
    note.textContent = `No satellites to show for ${name}.${missing}`;
    return;
  }
  const first = [...listed].sort((a, b) => b.known - a.known || a.satrec.a - b.satrec.a)[0];
  select(first.id);
  const visible = listed.filter((s) => s.bright).length;
  note.textContent = `${listed.length} ${listed.length === 1 ? 'object' : 'objects'}, ${visible || 'none'} bright enough to see without equipment.${missing}`;
}

async function loadCountries() {
  try {
    const response = await fetch('/assets/data/satellite-countries.json');
    if (!response.ok) return;
    owners = await response.json();
  } catch {
    return; // The filter stays hidden; everything else works without it.
  }
  $('st-country').append(...Object.keys(owners).map((name) => el('option', { value: name }, name)));
  $('st-country-field').hidden = false;
}

// ---------- Passes ----------
const pause = () => new Promise((resolve) => setTimeout(resolve));
let run = 0;

async function predict() {
  if (!place || !satellites.length) return;
  const id = ++run;
  ready = false;
  render();
  await pause();
  const now = Date.now();
  const stationFrames = nightFrames(place, now, 240);
  const dayFrames = stationFrames.filter((f) => f.ms <= now + 86400000);
  const found = { day: [], stations: [] };
  let started = performance.now();
  for (const satellite of satellites) {
    if (satellite.known) found.stations.push(...visiblePasses(satellite, place, stationFrames));
    found.day.push(...visiblePasses(satellite, place, dayFrames).filter((p) => satellite.known || p.peak.elevation >= 30));
    if (performance.now() - started > 30) {
      await pause();
      if (id !== run) return;
      started = performance.now();
    }
  }
  for (const key of Object.keys(found)) found[key].sort((a, b) => a.start - b.start);
  passes = found;
  ready = true;
  shown = PAGE_SIZE;
  render();
}

/** Sky chart with the zenith in the middle. East is on the left, as it is when you look up. */
function skyChart(pass) {
  const at = ({ azimuth, elevation }) => {
    const r = 92 * (1 - elevation / 90);
    const angle = (azimuth * Math.PI) / 180;
    return [110 - r * Math.sin(angle), 110 - r * Math.cos(angle)].map((v) => v.toFixed(1));
  };
  const [x1, y1] = at(pass.first);
  const [x2, y2] = at(pass.last);
  const holder = el('div', { class: 'st-sky' });
  holder.innerHTML = `<svg viewBox="0 0 220 220" role="img" aria-label="Path across the sky from ${compass(pass.first.azimuth)} to ${compass(pass.last.azimuth)}">
    <circle cx="110" cy="110" r="92" class="st-dome"/><circle cx="110" cy="110" r="61.3" class="st-ring"/><circle cx="110" cy="110" r="30.7" class="st-ring"/>
    <text x="110" y="13">N</text><text x="110" y="216">S</text><text x="10" y="114">E</text><text x="210" y="114">W</text>
    <path class="st-path" d="M${pass.path.map((v) => at(v).join(' ')).join('L')}"/>
    <circle class="st-from" cx="${x1}" cy="${y1}" r="4.5"/><circle class="st-to" cx="${x2}" cy="${y2}" r="4.5"/></svg>`;
  return holder;
}

function passSteps(pass) {
  const item = (time, text) => el('li', {}, el('strong', {}, time), ` ${text}`);
  const top = pass.peak.elevation;
  return el(
    'ol',
    { class: 'st-steps' },
    item(clock(pass.start, true), `${pass.startsInShadow ? "Comes out of Earth's shadow" : 'Appears'} in the ${compass(pass.first.azimuth)}, ${Math.round(pass.first.elevation)}° up`),
    // Skipped when the pass begins or ends at its highest point.
    pass.peak === pass.first || pass.peak === pass.last ? null : item(clock(pass.peak.ms, true), `Highest point: ${Math.round(top)}° up in the ${compass(pass.peak.azimuth)}, ${height(top)}`),
    item(clock(pass.end, true), `${pass.endsInShadow ? "Fades into Earth's shadow" : 'Last seen'} in the ${compass(pass.last.azimuth)}, ${Math.round(pass.last.elevation)}° up`),
  );
}

function passRow(pass) {
  const { satellite } = pass;
  const track = el('button', { type: 'button', class: 'btn btn-secondary' }, 'Show on globe');
  track.addEventListener('click', () => select(satellite.id, { scroll: true }));
  const details = el(
    'details',
    { class: 'st-pass' },
    el(
      'summary',
      {},
      el('span', { class: 'st-time' }, clock(pass.start)),
      el('span', { class: 'st-name' }, el('strong', {}, satellite.name), el('span', {}, brightness(pass.magnitude))),
      el('span', { class: 'st-where' }, `Look ${compass(pass.first.azimuth)}`, el('span', {}, `${Math.round(pass.peak.elevation)}° at its highest, ${duration(pass.end - pass.start)}`)),
    ),
  );
  // The chart is only built when someone opens the row.
  details.addEventListener('toggle', () => {
    if (details.open && details.children.length === 1) {
      details.append(el('div', { class: 'st-detail' }, skyChart(pass), el('div', {}, passSteps(pass), el('p', {}, satellite.about), track)));
    }
  });
  return details;
}

function answer() {
  if (!place) return ['Choose a location to see what passes over you.', ''];
  if (!ready) return ['Working out what you can see…', ''];
  const now = Date.now();
  const next = passes.stations.find((p) => p.end > now && p.magnitude < 1.5 && p.peak.elevation >= 15);
  if (!next) {
    return [`No bright space station passes over ${place.name} in the next 10 days.`, 'This happens for a week or two at a time, and always in the far north and south. Other satellites are listed below.'];
  }
  const when = next.start <= now ? 'visible right now' : countdown(next.start - now);
  return [
    `${next.satellite.name}, ${when}`,
    `${dayName(next.start)} at ${clock(next.start)}. Look ${compass(next.first.azimuth)}. It climbs to ${Math.round(next.peak.elevation)}°, ${height(next.peak.elevation)}, and stays visible for ${duration(next.end - next.start)}.`,
  ];
}

function renderAnswer() {
  const [title, text] = answer();
  // Unchanged text is left alone so screen readers do not repeat it.
  if ($('st-answer-title').textContent !== title) $('st-answer-title').textContent = title;
  if ($('st-answer-text').textContent !== text) $('st-answer-text').textContent = text;
}

function render() {
  renderAnswer();
  $('st-place-name').textContent = place ? place.name : 'your location';
  $('st-zone').textContent = place ? `Times are for ${place.zone.replace(/_/g, ' ')}. Clouds are not taken into account.` : '';
  document.querySelectorAll('[data-list]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.list === list)));
  const box = $('st-passes');
  const more = $('st-more');
  more.hidden = true;
  if (!place || !ready) {
    box.replaceChildren(el('p', { class: 'st-empty' }, place ? 'Working out the passes…' : 'Choose a location above to list the satellites you can see.'));
    return;
  }
  const upcoming = passes[list].filter((p) => p.end > Date.now());
  if (!upcoming.length) {
    box.replaceChildren(
      el('p', { class: 'st-empty' }, list === 'stations' ? `The space stations and Hubble cannot be seen from ${place.name} in the next 10 days. Try all bright satellites.` : `Nothing can be seen from ${place.name} in the next 24 hours. The night may be too bright at this time of year.`),
    );
    return;
  }
  const nodes = [];
  let day = '';
  for (const pass of upcoming.slice(0, shown)) {
    if (dayName(pass.start) !== day) {
      day = dayName(pass.start);
      nodes.push(el('h3', {}, day));
    }
    nodes.push(passRow(pass));
  }
  box.replaceChildren(...nodes);
  more.hidden = upcoming.length <= shown;
  more.textContent = `Show more (${upcoming.length - shown} left)`;
}

// ---------- Location ----------
const input = $('st-city');
const options = $('st-options');
const status = $('st-location-status');
const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const countries = new Intl.DisplayNames(['en'], { type: 'region' });
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let cities = null;
let matches = [];
let active = -1;

async function loadCities() {
  cities ??= fetch('/assets/data/cities.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then(({ zones, cities: rows }) =>
      rows.map(([name, country, state, lat, lon, zone]) => {
        const label = [name, state, countries.of(country)].filter(Boolean).join(', ');
        return { name, label, lat, lon, zone: zones[zone], key: plain(name), search: plain(label) };
      }),
    );
  try {
    return await cities;
  } catch (error) {
    cities = null;
    throw error;
  }
}

function setPlace(next) {
  place = next;
  store.set(PLACE_KEY, place);
  input.value = place?.label ?? '';
  $('st-clear').hidden = !place;
  closeOptions();
  if (place) globe.lookAt(place.lon, place.lat);
  if (satellites.length) tick();
  if (place) predict();
  else {
    run++;
    render();
  }
}

function closeOptions() {
  options.hidden = true;
  active = -1;
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
}

function highlight(index) {
  active = index;
  [...options.children].forEach((node, i) => node.setAttribute('aria-selected', String(i === active)));
  input.setAttribute('aria-activedescendant', `st-option-${active}`);
  options.children[active].scrollIntoView({ block: 'nearest' });
}

/** Accepts "43.7, -79.4" for places that are not in the list. */
function parseCoordinates(text) {
  const m = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const [lat, lon] = [Number(m[1]), Number(m[2])];
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const label = coordinates(lat, lon);
  return { name: label, label, lat, lon, zone: deviceZone };
}

async function search() {
  const text = input.value;
  const query = plain(text.trim());
  status.textContent = '';
  if (query.length < 2) return closeOptions();
  const point = parseCoordinates(text);
  if (point) matches = [point];
  else {
    let all;
    try {
      all = await loadCities();
    } catch {
      status.textContent = 'The city list could not be loaded. Type coordinates instead, such as 43.7, -79.4.';
      return;
    }
    if (input.value !== text) return;
    // Cities are stored largest first, so each group keeps that order.
    const starts = all.filter((c) => c.search.startsWith(query));
    matches = [...starts, ...all.filter((c) => !c.search.startsWith(query) && c.search.includes(query))].slice(0, 7);
  }
  if (!matches.length) {
    closeOptions();
    status.textContent = 'No match. Try a larger city nearby, or type coordinates such as 43.7, -79.4.';
    return;
  }
  options.replaceChildren(...matches.map((c, i) => el('li', { role: 'option', id: `st-option-${i}`, 'aria-selected': 'false' }, c.label)));
  options.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  highlight(0);
}

const choose = ({ name, label, lat, lon, zone }) => setPlace({ name, label, lat, lon, zone });

input.addEventListener('input', search);
input.addEventListener('focus', () => {
  input.select();
  loadCities().catch(() => {});
});
input.addEventListener('blur', closeOptions);
input.addEventListener('keydown', (e) => {
  if (options.hidden) return;
  if (e.key === 'ArrowDown') highlight((active + 1) % matches.length);
  else if (e.key === 'ArrowUp') highlight((active - 1 + matches.length) % matches.length);
  else if (e.key === 'Enter') choose(matches[active]);
  else if (e.key === 'Escape') closeOptions();
  else return;
  e.preventDefault();
});
// pointerdown would move focus and close the list before the click arrives.
options.addEventListener('pointerdown', (e) => e.preventDefault());
options.addEventListener('click', (e) => {
  const index = [...options.children].indexOf(e.target.closest('li'));
  if (index >= 0) choose(matches[index]);
});

$('st-locate').addEventListener('click', () => {
  if (!navigator.geolocation) {
    status.textContent = 'This browser cannot share a location. Search for a city instead.';
    return;
  }
  status.textContent = 'Finding your location…';
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      status.textContent = '';
      // Two decimals is about 1 km: plenty for this, and less precise to store.
      const [lat, lon] = [coords.latitude, coords.longitude].map((v) => Math.round(v * 100) / 100);
      setPlace({ name: 'your location', label: 'My location', lat, lon, zone: deviceZone });
    },
    () => {
      status.textContent = 'Your location is not available. Search for a city instead.';
    },
    { timeout: 15000, maximumAge: 600000 },
  );
});
$('st-clear').addEventListener('click', () => {
  setPlace(null);
  input.focus();
});

document.querySelectorAll('[data-list]').forEach((button) =>
  button.addEventListener('click', () => {
    list = button.dataset.list;
    shown = PAGE_SIZE;
    render();
  }),
);
$('st-more').addEventListener('click', () => {
  const next = $('st-passes').querySelectorAll('details').length;
  shown += PAGE_SIZE;
  render();
  $('st-passes').querySelectorAll('summary')[next]?.focus();
});
$('st-select').addEventListener('change', (e) => select(Number(e.target.value)));
$('st-country').addEventListener('change', (e) => chooseCountry(e.target.value));
$('st-retry').addEventListener('click', start);

// ---------- Start ----------
let timers = [];

async function start() {
  $('st-error').hidden = true;
  $('st-data').textContent = 'Loading orbit data…';
  try {
    const { records, savedAt, stale } = await loadOrbits();
    satellites = loadSatellites(records);
    if (!satellites.length) throw new Error('No usable orbits');
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(savedAt);
    $('st-data').textContent = stale ? `CelesTrak could not be reached. Using orbits saved ${date}, so times may be off.` : `${satellites.length} objects. Orbits downloaded ${date}.`;
  } catch {
    $('st-data').textContent = '';
    $('st-error').hidden = false;
    if (place) {
      $('st-answer-title').textContent = 'Orbit data is not available right now.';
      $('st-passes').replaceChildren(el('p', { class: 'st-empty' }, 'Passes will be listed here once the orbit data has loaded.'));
    }
    return;
  }
  showCountry('');
  $('st-country').disabled = false;
  if (!satellites.some((s) => s.id === selected)) selected = satellites[0].id;
  select(selected);
  if (place) globe.lookAt(place.lon, place.lat);
  predict();
  timers.forEach(clearInterval);
  timers = [
    setInterval(() => document.hidden || tick(), 1000),
    setInterval(() => {
      if (document.hidden) return;
      drawTrack();
      if (ready) renderAnswer();
    }, 30000),
    // Keeps the 24-hour list moving on a page left open.
    setInterval(predict, 3600000),
  ];
}

const saved = store.get(PLACE_KEY);
if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lon) && saved.zone && saved.name) setPlace(saved);
else render();
fetch('/assets/data/globe.json').then((r) => r.json()).then(globe.setLand).catch(() => {});
loadCountries();
start();
