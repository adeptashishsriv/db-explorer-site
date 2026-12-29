// Orbit and visibility maths for the Satellite Tracker. No DOM access, so the
// site tests can run it in Node. Distances are km, angles are degrees unless a
// name ends in Rad, and times are milliseconds since 1970.
import { gstime, json2satrec, sgp4 } from './sgp4.js';

export const EARTH_KM = 6378.137;
export const MIN_ELEVATION = 10;
// CelesTrak lists. The first is the one people can see; the rest are only
// downloaded when someone filters by country.
export const BRIGHT_GROUP = 'visual';
export const MORE_GROUPS = ['resource', 'weather', 'science', 'geo', 'gnss'];
const FLATTENING = 1 / 298.257223563;
const RAD = Math.PI / 180;
const MINUTE = 60000;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const length = (a) => Math.hypot(a[0], a[1], a[2]);
const clamp = (n) => Math.max(-1, Math.min(1, n));
const julian = (ms) => ms / 86400000 + 2440587.5;
const wrap180 = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;

// Standard magnitude at 1000 km and half lit, for objects bright enough that an
// estimate is useful. Nothing comparable is published for the other objects.
const KNOWN = {
  25544: {
    name: 'International Space Station',
    short: 'ISS',
    magnitude: -1.8,
    about: 'A crewed laboratory about the size of a football field, and usually the brightest satellite in the sky. People have lived on board without a break since November 2000.',
  },
  48274: {
    name: 'Tiangong space station',
    short: 'Tiangong',
    magnitude: 0,
    about: "China's crewed space station. Its first module, Tianhe, was launched in April 2021.",
  },
  20580: {
    name: 'Hubble Space Telescope',
    short: 'Hubble',
    magnitude: 2.2,
    about: 'A space telescope launched in 1990. Its orbit stays near the equator, so it is never seen from places far north or south.',
  },
};

const ROCKETS = {
  'SL-3': 'Vostok', 'SL-4': 'Soyuz', 'SL-6': 'Molniya', 'SL-8': 'Kosmos-3M', 'SL-12': 'Proton', 'SL-14': 'Tsyklon-3', 'SL-16': 'Zenit-2',
};

/** Readable name and description for a catalog entry. */
export function describe(record, bright = true) {
  const id = record.NORAD_CAT_ID;
  if (KNOWN[id]) return { ...KNOWN[id], known: true };
  const raw = record.OBJECT_NAME.trim();
  const rocket = raw.match(/^(.*?)\s*R\/B/);
  if (rocket) {
    const model = ROCKETS[rocket[1]] ?? rocket[1].replace(/^CZ-/, 'Long March ');
    return {
      name: `${model} rocket body`,
      magnitude: null,
      known: false,
      about: `The empty upper stage of a rocket launched in ${record.OBJECT_ID.slice(0, 4)}. It delivered its payload and stayed in orbit. Old stages often tumble, so the light may pulse.`,
    };
  }
  const launched = `Launched in ${record.OBJECT_ID.slice(0, 4)}.`;
  if (bright) return { name: raw, magnitude: null, known: false, about: `${launched} It is on CelesTrak's list of the brightest objects in orbit.` };
  // One lap a day, give or take a few minutes.
  const stays = Math.abs(record.MEAN_MOTION - 1.0027) < 0.01;
  return { name: raw, magnitude: null, known: false, about: `${launched} ${stays ? 'It goes around once a day, in step with Earth, so it stays over the same part of the world. ' : ''}It is normally too faint to see without a telescope or binoculars.` };
}

/** Turns CelesTrak records into satellites, leaving out any the model rejects. */
export function loadSatellites(records, now = Date.now(), bright = true) {
  return records.flatMap((record) => {
    const satrec = json2satrec(record);
    const satellite = { id: record.NORAD_CAT_ID, epoch: Date.parse(`${record.EPOCH}Z`), periodMin: 1440 / record.MEAN_MOTION, satrec, bright, ...describe(record, bright) };
    return !satrec.error && stateAt(satellite, now) ? [satellite] : [];
  });
}

/** Position and velocity in the inertial frame, or null if the orbit has decayed. */
export function stateAt(satellite, ms) {
  const state = sgp4(satellite.satrec, (julian(ms) - satellite.satrec.jdsatepoch) * 1440);
  const p = state?.position;
  if (!p || !Number.isFinite(p.x)) return null;
  const position = [p.x, p.y, p.z];
  if (length(position) < EARTH_KM) return null;
  return { position, speed: Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z) };
}

/** Unit vector to the Sun in the inertial frame, good to about 0.01 degrees. */
export function sunDirection(ms) {
  const n = julian(ms) - 2451545;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lon = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.0000004 * n) * RAD;
  return [Math.cos(lon), Math.cos(tilt) * Math.sin(lon), Math.sin(tilt) * Math.sin(lon)];
}

/** False while the satellite is inside Earth's shadow. */
export function isSunlit(position, sun) {
  const along = dot(position, sun);
  return along > 0 || dot(position, position) - along * along > EARTH_KM * EARTH_KM;
}

/** Turns an inertial vector into Earth-fixed coordinates. */
export function toEarthFixed([x, y, z], ms) {
  const angle = gstime(julian(ms));
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c + y * s, y * c - x * s, z];
}

/** The point on the ground directly below a position. */
export function groundPoint(position, ms) {
  const [x, y, z] = toEarthFixed(position, ms);
  const flat = Math.hypot(x, y);
  const e2 = FLATTENING * (2 - FLATTENING);
  let lat = Math.atan2(z, flat);
  let n = EARTH_KM;
  for (let i = 0; i < 5; i++) {
    n = EARTH_KM / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
    lat = Math.atan2(z + n * e2 * Math.sin(lat), flat);
  }
  const altitude = flat * Math.cos(lat) + z * Math.sin(lat) - EARTH_KM * Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
  return { lat: lat / RAD, lon: wrap180(Math.atan2(y, x) / RAD), altitude };
}

/** The observer's position and local axes in the inertial frame. */
function observerFrame({ lat, lon }, ms) {
  const phi = lat * RAD;
  const theta = gstime(julian(ms)) + lon * RAD;
  const [sp, cp, st, ct] = [Math.sin(phi), Math.cos(phi), Math.sin(theta), Math.cos(theta)];
  const e2 = FLATTENING * (2 - FLATTENING);
  const n = EARTH_KM / Math.sqrt(1 - e2 * sp * sp);
  return {
    ms,
    position: [n * cp * ct, n * cp * st, n * (1 - e2) * sp],
    up: [cp * ct, cp * st, sp],
    east: [-st, ct, 0],
    north: [-sp * ct, -sp * st, cp],
    sun: sunDirection(ms),
  };
}

const sunAltitude = (frame) => Math.asin(clamp(dot(frame.sun, frame.up))) / RAD;

/** Where a satellite is in the observer's sky, and whether it can be seen. */
function lookFrom(frame, position) {
  const line = sub(position, frame.position);
  const range = length(line);
  const elevation = Math.asin(clamp(dot(line, frame.up) / range)) / RAD;
  const azimuth = (Math.atan2(dot(line, frame.east), dot(line, frame.north)) / RAD + 360) % 360;
  const sunlit = isSunlit(position, frame.sun);
  // Angle at the satellite between the Sun and the observer.
  const phase = Math.acos(clamp(-dot(line, frame.sun) / range));
  return { ms: frame.ms, azimuth, elevation, range, sunlit, phase };
}

export function look(satellite, observer, ms) {
  const state = stateAt(satellite, ms);
  if (!state) return null;
  const frame = observerFrame(observer, ms);
  return { ...lookFrom(frame, state.position), dark: sunAltitude(frame) < darkLimit(satellite) };
}

// The stations are bright enough for early twilight; the rest need a darker sky.
const darkLimit = (satellite) => (satellite.magnitude !== null && satellite.magnitude < 1 ? -4 : -8);

function magnitudeAt(satellite, view) {
  if (satellite.magnitude === null) return null;
  const lit = Math.sin(view.phase) + (Math.PI - view.phase) * Math.cos(view.phase);
  return satellite.magnitude + 5 * Math.log10(view.range / 1000) - 2.5 * Math.log10(Math.max(lit, 1e-4));
}

/** Observer frames once a minute while the sky is dark enough to be useful. */
export function nightFrames(observer, from, hours) {
  const frames = [];
  for (let ms = from; ms <= from + hours * 60 * MINUTE; ms += MINUTE) {
    const frame = observerFrame(observer, ms);
    frame.sunAltitude = sunAltitude(frame);
    if (frame.sunAltitude < -4) frames.push(frame);
  }
  return frames;
}

/**
 * Passes that can be seen without equipment: satellite in sunlight, above
 * MIN_ELEVATION, and the observer in darkness.
 */
export function visiblePasses(satellite, observer, frames) {
  const limit = darkLimit(satellite);
  const visible = (view) => view && view.sunlit && view.dark && view.elevation >= MIN_ELEVATION;
  const seen = (ms) => visible(look(satellite, observer, ms));
  // Narrows a change between two moments to the nearest second.
  const edge = (hidden, shown) => {
    while (Math.abs(shown - hidden) > 1000) {
      const middle = (hidden + shown) / 2;
      if (seen(middle)) shown = middle;
      else hidden = middle;
    }
    return shown;
  };

  const passes = [];
  let first = null;
  let last = null;
  const close = () => {
    if (first !== null) {
      const start = edge(first - MINUTE, first);
      const end = edge(last + MINUTE, last);
      passes.push(buildPass(satellite, observer, start, end));
    }
    first = null;
  };
  for (const frame of frames) {
    if (first !== null && frame.ms - last > MINUTE) close();
    if (frame.sunAltitude >= limit) continue;
    const state = stateAt(satellite, frame.ms);
    if (!state) continue;
    // Cheap test before the full calculation.
    const line = sub(state.position, frame.position);
    if (dot(line, frame.up) < length(line) * 0.17 || !isSunlit(state.position, frame.sun)) continue;
    if (lookFrom(frame, state.position).elevation < MIN_ELEVATION) continue;
    if (first === null) first = frame.ms;
    last = frame.ms;
  }
  close();
  return passes;
}

function buildPass(satellite, observer, start, end) {
  const steps = Math.max(8, Math.min(120, Math.round((end - start) / 5000)));
  const path = Array.from({ length: steps + 1 }, (_, i) => look(satellite, observer, start + ((end - start) * i) / steps));
  const peak = path.reduce((best, view) => (view.elevation > best.elevation ? view : best));
  const after = look(satellite, observer, end + 3000);
  const magnitudes = path.map((view) => magnitudeAt(satellite, view));
  return {
    satellite,
    start,
    end,
    path,
    first: path[0],
    peak,
    last: path.at(-1),
    magnitude: magnitudes[0] === null ? null : Math.min(...magnitudes),
    startsInShadow: path[0].elevation > MIN_ELEVATION + 1,
    endsInShadow: Boolean(after && !after.sunlit && after.elevation >= MIN_ELEVATION),
  };
}

const COMPASS = ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'];
export const compass = (azimuth) => COMPASS[Math.round(azimuth / 22.5) % 16];

/** Plain words for an estimated magnitude. */
export function brightness(magnitude) {
  if (magnitude === null) return 'Needs a dark sky';
  if (magnitude < -1.5) return 'Brighter than any star';
  if (magnitude < 1) return 'As bright as the brightest stars';
  if (magnitude < 3) return 'Easy to see away from city lights';
  return 'Needs a dark sky';
}
