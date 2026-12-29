import { ORG_ID, absolute, breadcrumbList } from '../lib/structured-data.mjs';
import { linkAttrs } from '../lib/html.mjs';
import { Breadcrumbs, CTASection, SectionHeading } from '../components/ui.mjs';

const path = '/products/satellite-tracker/';
const crumbs = [{ label: 'Products', href: '/products/' }, { label: 'Satellite Tracker', href: path }];
const description = 'See which satellites you can spot from your city tonight, including the International Space Station. Free, with times, directions and a live globe.';

const explanations = [
  ['Why only around dawn and dusk?', 'Satellites have no lights you can see. They shine because sunlight hits them. You need to be in darkness while the satellite, hundreds of kilometres up, is still in the Sun. That happens mostly in the hours after sunset and before sunrise.'],
  ['Why does it vanish halfway across?', "It has flown into Earth's shadow. Sunlight stops reaching it, so it fades within seconds, even in a clear sky. The reverse happens before dawn, when satellites appear suddenly in mid-sky."],
  ['Why does it move so fast?', 'A satellite in low orbit travels at about 28,000 km/h. At that speed its fall toward Earth matches the curve of the planet, so it keeps going around. One lap takes about 90 minutes.'],
  ['Why is it not here every night?', 'Earth turns underneath the orbit, so each lap crosses a different place. The orbit itself also drifts slowly. That is why the space station can show up several nights in a row, then stay away for weeks.'],
];

export default {
  path,
  updated: '2026-12-29',
  title: 'Satellite Tracker: See the ISS and Bright Satellites Tonight | AstroAdept AI Labs',
  description,
  styles: ['/assets/css/satellite-tracker.css'],
  scripts: [{ src: '/assets/js/satellite-tracker/app.js', module: true }],
  jsonLd: [
    breadcrumbList(crumbs),
    {
      '@type': 'WebApplication',
      '@id': `${absolute(path)}#app`,
      name: 'Satellite Tracker',
      url: absolute(path),
      description,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORG_ID },
    },
  ],
  body: () => `
<section class="st-hero">
  <div class="container">
    ${Breadcrumbs(crumbs)}
    <div class="st-hero-grid">
      <div class="st-intro">
        <h1>Satellite Tracker</h1>
        <p class="lead">Find out which satellites you can see from where you are, when to go outside and where to look.</p>
        <div class="st-location">
          <label for="st-city">Your city</label>
          <div class="st-field">
            <input id="st-city" type="text" role="combobox" autocomplete="off" spellcheck="false" aria-autocomplete="list" aria-expanded="false" aria-controls="st-options" aria-describedby="st-privacy" placeholder="Search for a city">
            <ul id="st-options" role="listbox" aria-label="Cities" hidden></ul>
          </div>
          <div class="st-location-actions">
            <button type="button" class="btn btn-outline-light" id="st-locate">Use my location</button>
            <button type="button" class="btn btn-outline-light" id="st-clear" hidden>Clear</button>
          </div>
          <p id="st-location-status" role="status"></p>
          <p id="st-privacy" class="st-small">Your location stays in this browser. It is never sent to us.</p>
        </div>
        <div class="st-answer" aria-live="polite">
          <h2>Next easy one to spot</h2>
          <p id="st-answer-title">Choose a location to see what passes over you.</p>
          <p id="st-answer-text"></p>
        </div>
        <noscript><p>The tracker needs JavaScript to calculate orbits.</p></noscript>
      </div>
      <div class="st-live">
        <canvas id="st-globe" tabindex="0" role="img" aria-label="Globe with live satellite positions. Use the arrow keys to turn it, and the satellite menu below to choose one."></canvas>
        <p class="st-small st-legend"><span class="st-key st-key-lit">In sunlight</span><span class="st-key st-key-shadow">In shadow</span><span class="st-key st-key-chosen">Selected, with its next lap</span><span class="st-key st-key-place">You</span></p>
        <div class="st-panel">
          <div id="st-country-field" hidden>
            <label for="st-country">Country or operator</label>
            <select id="st-country" aria-describedby="st-country-status" disabled><option value="">All bright satellites</option></select>
            <p id="st-country-status" class="st-small" role="status"></p>
          </div>
          <label for="st-select">Follow a satellite</label>
          <select id="st-select"><option>Loading…</option></select>
          <dl>
            <div><dt>Height</dt><dd id="st-altitude">–</dd></div>
            <div><dt>Speed</dt><dd id="st-speed">–</dd></div>
            <div><dt>Above</dt><dd id="st-over">–</dd></div>
            <div><dt>Light</dt><dd id="st-light">–</dd></div>
            <div><dt>From your location</dt><dd id="st-from-you">–</dd></div>
          </dl>
          <p id="st-about"></p>
        </div>
        <p id="st-data" class="st-small" role="status"></p>
        <div id="st-error" role="alert" hidden><p>Orbit data could not be loaded from CelesTrak. Check your connection and try again.</p><button type="button" class="btn btn-light" id="st-retry">Try again</button></div>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-heading">
      <h2>What you can see from <span id="st-place-name">your location</span></h2>
      <p id="st-zone"></p>
    </div>
    <div class="chips st-lists" role="group" aria-label="Choose a list">
      <button type="button" class="chip" data-list="stations" aria-pressed="true">Space stations and Hubble, 10 days</button>
      <button type="button" class="chip" data-list="day" aria-pressed="false">All bright satellites, 24 hours</button>
    </div>
    <div id="st-passes"></div>
    <button type="button" class="btn btn-secondary" id="st-more" hidden>Show more</button>
  </div>
</section>

<section class="section section-tint">
  <div class="container split">
    ${SectionHeading({ title: 'How to spot one' })}
    <div class="prose">
      <p>Go out a few minutes early so your eyes can adjust, and face the direction given. Look for a steady point of light gliding across the stars. If it blinks or shows red and green, it is a plane.</p>
      <p>Heights are given in degrees: 0° is the horizon and 90° is straight overhead. A fist held at arm's length covers about 10°, so 30° is three fists above the horizon.</p>
      <p>In the sky chart for each pass, the edge is the horizon and the middle is overhead. East is on the left because the chart shows the sky as you look up, not a map on the ground.</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    ${SectionHeading({ title: 'What is going on up there' })}
    <div class="st-explain">${explanations.map(([title, text]) => `<div><h3>${title}</h3><p>${text}</p></div>`).join('')}</div>
  </div>
</section>

<section class="section section-tint">
  <div class="container split">
    ${SectionHeading({ title: 'Where the data comes from' })}
    <div class="prose">
      <p>Orbits come from <a ${linkAttrs('https://celestrak.org/')}>CelesTrak</a>, which publishes tracking data on about 150 of the brightest objects. Your browser downloads them directly from CelesTrak and works out positions with the standard SGP4 model. Starlink satellites are not included.</p>
      <p>Choosing a country also loads CelesTrak's earth observation, weather, science, geostationary and navigation lists. They do not cover every satellite a country has. Most of those satellites are too faint to see, so they appear on the globe but not in the viewing times.</p>
      <p>Pass times are usually right to within a few seconds for the coming day, and less exact further ahead, because spacecraft adjust their orbits. Brightness is an estimate. This page is for skywatching and learning, not for operating spacecraft.</p>
      <p>City data is from <a ${linkAttrs('https://www.geonames.org/')}>GeoNames</a> (<a ${linkAttrs('https://creativecommons.org/licenses/by/4.0/')}>CC BY 4.0</a>). The map is from <a ${linkAttrs('https://www.naturalearthdata.com/')}>Natural Earth</a>.</p>
    </div>
  </div>
</section>
${CTASection({ title: 'Spotted something, or found a mistake?', text: 'Tell us what you saw, or what would make the tracker more useful.', action: { href: '/contact/', label: 'Contact Us' } })}`,
};
