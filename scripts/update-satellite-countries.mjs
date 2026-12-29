// Rebuilds assets/data/satellite-countries.json, which lists the catalog numbers
// that belong to each country or operator. Run it a few times a year, and no
// more than once every two hours, which is CelesTrak's download limit.
import { writeFileSync } from 'node:fs';
import { BRIGHT_GROUP, MORE_GROUPS } from '../assets/js/satellite-tracker/orbit.js';

// Owner codes from https://celestrak.org/satcat/sources.php
const NAMES = {
  AB: 'Arabsat', ABS: 'ABS', AC: 'AsiaSat', ALG: 'Algeria', ANG: 'Angola', ARGN: 'Argentina', ASRA: 'Austria', AUS: 'Australia', AZER: 'Azerbaijan',
  BEL: 'Belgium', BELA: 'Belarus', BGD: 'Bangladesh', BOL: 'Bolivia', BRAZ: 'Brazil', BUL: 'Bulgaria', CA: 'Canada', CHBZ: 'China and Brazil',
  CHLE: 'Chile', CHTU: 'China and Türkiye', CIS: 'Russia and former Soviet Union', COL: 'Colombia', CZCH: 'Czechia', DEN: 'Denmark', ECU: 'Ecuador',
  EGYP: 'Egypt', ESA: 'European Space Agency', EST: 'Estonia', ETH: 'Ethiopia', EUME: 'EUMETSAT', EUTE: 'Eutelsat', FGER: 'France and Germany',
  FIN: 'Finland', FR: 'France', FRIT: 'France and Italy', GER: 'Germany', GREC: 'Greece', GRSA: 'Greece and Saudi Arabia', HUN: 'Hungary',
  IM: 'Inmarsat', IND: 'India', INDO: 'Indonesia', IRAN: 'Iran', ISRA: 'Israel', ISRO: 'India', ISS: 'International Space Station partners', IT: 'Italy',
  ITSO: 'Intelsat', JPN: 'Japan', KAZ: 'Kazakhstan', LAOS: 'Laos', LUXE: 'Luxembourg', MA: 'Morocco', MALA: 'Malaysia', MEX: 'Mexico', NATO: 'NATO',
  NETH: 'Netherlands', NIG: 'Nigeria', NKOR: 'North Korea', NOR: 'Norway', NZ: 'New Zealand', PAKI: 'Pakistan', PERU: 'Peru', POL: 'Poland',
  POR: 'Portugal', PRC: 'China', PRES: 'China and European Space Agency', QAT: 'Qatar', RASC: 'RascomStar-QAF', ROC: 'Taiwan', ROM: 'Romania',
  RP: 'Philippines', SAFR: 'South Africa', SAUD: 'Saudi Arabia', SES: 'SES', SGJP: 'Singapore and Japan', SING: 'Singapore', SKOR: 'South Korea',
  SPN: 'Spain', STCT: 'Singapore and Taiwan', SVN: 'Slovenia', SWED: 'Sweden', SWTZ: 'Switzerland', THAI: 'Thailand', TMMC: 'Turkmenistan and Monaco',
  TUN: 'Tunisia', TURK: 'Türkiye', UAE: 'United Arab Emirates', UK: 'United Kingdom', UKR: 'Ukraine', US: 'United States',
  USBZ: 'United States and Brazil', VENZ: 'Venezuela', VTNM: 'Vietnam',
};

const countries = {};
const unnamed = new Set();
const groups = await Promise.all(
  [BRIGHT_GROUP, ...MORE_GROUPS].map(async (group) => {
    const response = await fetch(`https://celestrak.org/satcat/records.php?GROUP=${group}&FORMAT=json`);
    if (!response.ok) throw new Error(`CelesTrak answered ${response.status} for ${group}`);
    return response.json();
  }),
);
for (const { NORAD_CAT_ID: id, OWNER: owner } of groups.flat()) {
  if (NAMES[owner]) (countries[NAMES[owner]] ??= new Set()).add(id);
  else unnamed.add(owner);
}
const sorted = Object.entries(countries)
  .sort(([a], [b]) => a.localeCompare(b, 'en'))
  .map(([name, ids]) => [name, [...ids].sort((a, b) => a - b)]);
writeFileSync(new URL('../assets/data/satellite-countries.json', import.meta.url), `${JSON.stringify(Object.fromEntries(sorted))}\n`);
console.log(`${sorted.length} countries and operators, ${sorted.reduce((n, [, ids]) => n + ids.length, 0)} satellites.`);
if (unnamed.size) console.log(`Not included, add a name: ${[...unnamed].join(', ')}`);
