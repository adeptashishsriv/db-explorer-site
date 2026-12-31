// Fills the LOCAL emulators with two test shops. Run by `npm run tryon` and `npm run test:tryon`.
// Only ever talks to 127.0.0.1. The logins below exist nowhere else.
const PROJECT = 'demo-tryon';
export const PASSWORD = 'local-test-only';
export const LOGINS = { someswar: 'someswar@example.com', bharti: 'bharti@example.com' };
export const SHOPS = {
  'someswar-jeweller': { name: 'Someswar Jeweller', whatsapp: '919800000001', email: LOGINS.someswar },
  'bharti-jewellers': { name: 'Bharti Jewellers', whatsapp: '919800000002', email: LOGINS.bharti },
};

async function send(url, method, body) {
  const res = await fetch(url, { method, headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${await res.text()}`);
  return res.json();
}

const docs = `http://${process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'}/v1/projects/${PROJECT}/databases/(default)/documents`;
for (const [id, s] of Object.entries(SHOPS)) {
  await send(`${docs}/tryonShops/${id}`, 'PATCH', { fields: {
    name: { stringValue: s.name }, whatsapp: { stringValue: s.whatsapp }, active: { booleanValue: true }, createdAt: { timestampValue: new Date().toISOString() },
  } });
  await send(`${docs}/tryonAccess/${id}`, 'PATCH', { fields: { emails: { arrayValue: { values: [{ stringValue: s.email }] } } } });
}
if (!process.argv.includes('--no-logins')) {
  const auth = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
  for (const email of Object.values(LOGINS)) {
    try {
      const { localId } = await send(`${auth}/accounts:signUp?key=local`, 'POST', { email, password: PASSWORD });
      await send(`${auth}/projects/${PROJECT}/accounts:update`, 'POST', { localId, emailVerified: true });
    } catch (err) {
      if (!err.message.includes('EMAIL_EXISTS')) throw err;
    }
  }
}
console.log(`Ready: ${Object.keys(SHOPS).map((s) => `/jewellery-tryon/${s}`).join(', ')}`);
