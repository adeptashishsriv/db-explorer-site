// The jewellery try-on service on this computer only, with test shops. Nothing here reaches the real project.
//   npm run tryon        starts everything; Ctrl+C stops it and forgets the test data
//   npm run test:tryon   checks firestore.rules and stops
// Starts the Firestore emulator itself because the Firebase CLI wants Java 21 for it; Java 17 is enough.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const testing = process.argv.includes('--test');
const cache = join(homedir(), '.cache', 'firebase', 'emulators');
let jar;
try { jar = readdirSync(cache).filter((f) => /^cloud-firestore-emulator.*\.jar$/.test(f)).sort().at(-1); } catch { /* reported below */ }
if (!jar) {
  console.error('Firestore emulator not found. Run once: firebase setup:emulators:firestore');
  process.exit(1);
}

const running = [];
function start(command, args, options = {}) {
  const child = spawn(command, args, { stdio: ['ignore', 'ignore', testing ? 'ignore' : 'inherit'], ...options });
  running.push(child);
  return child;
}
function stop(code) {
  for (const child of running) child.kill();
  process.exit(code);
}
process.on('SIGINT', () => stop(0));

async function ready(url) {
  for (let i = 0; i < 60; i++) {
    try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  console.error(`${url} did not start.`);
  stop(1);
}
async function free(url) {
  try { await fetch(url); } catch { return; }
  console.error(`${url} is already in use. Stop the other copy first.`);
  process.exit(1);
}
const node = (...args) => new Promise((done) => { spawn(process.execPath, args, { stdio: 'inherit' }).on('exit', done); });

const FIRESTORE = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
await free(FIRESTORE);
start('java', ['-jar', join(cache, jar), '--host', '127.0.0.1', '--port', '8080', '--project_id', 'demo-tryon', '--rules', 'firestore.rules']);
if (testing) {
  await ready(FIRESTORE);
  stop(await node('--test', 'tests/tryon-rules.test.mjs'));
}
await free(AUTH);
start('firebase emulators:start --only auth --project demo-tryon', [], { shell: true });
await Promise.all([ready(FIRESTORE), ready(AUTH)]);
if (await node('scripts/tryon-seed.mjs')) stop(1);
start(process.execPath, ['scripts/serve.mjs', '4187']);
console.log('Open http://localhost:4187/jewellery-tryon/someswar-jeweller/manage (logins are in scripts/tryon-seed.mjs). Ctrl+C stops.');
