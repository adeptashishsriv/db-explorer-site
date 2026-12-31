// The jewellers' shops, kept in Firestore. Access is enforced by firestore.rules, not here.
// Everything is read by shop name, so opening one shop never requests another's data.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  Bytes, collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-lite.js';

// On this computer the page talks to the local emulators, never to the real shops.
export const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const app = initializeApp(LOCAL ? { apiKey: 'local', projectId: 'demo-tryon' } : {
  // Public identifiers, the same as in blog/js/firebase-init.js.
  apiKey: 'AIzaSyC_5UiTTnUw9fBA0hGHA1vFQL9Q42_1bk8',
  authDomain: 'astroadept-ab9a8.firebaseapp.com',
  projectId: 'astroadept-ab9a8',
  appId: '1:163038088109:web:643a292601a4cbff83af24',
});
const db = getFirestore(app);
if (LOCAL) connectFirestoreEmulator(db, '127.0.0.1', 8080);

export const KINDS = {
  earring: { label: 'Earring', type: 'earring', width: 20 },
  necklace: { label: 'Necklace', type: 'necklace', width: 112 },
  'nose-ring': { label: 'Nose ring', type: 'nose', width: 12 },
  'nose-top': { label: 'Nose top', type: 'nose', width: 5 },
};

const shopRef = (shop) => doc(db, 'tryonShops', shop);
const pieceRef = (shop, id) => doc(db, 'tryonShops', shop, 'pieces', id);
const imageRef = (shop, id) => doc(db, 'tryonShops', shop, 'images', id);
const accessRef = (shop) => doc(db, 'tryonAccess', shop);

/* ---------- Reading ---------- */

// null when there is no such shop, or it is switched off.
export async function readShop(shop) {
  try {
    const found = await getDoc(shopRef(shop));
    return found.exists() ? found.data() : null;
  } catch (err) {
    if (err.code === 'permission-denied') return null;
    throw err;
  }
}

function openPicture(bytes) {
  const data = bytes.toUint8Array();
  return createImageBitmap(new Blob([data], { type: data[0] === 0x89 ? 'image/png' : 'image/webp' }));
}

export async function readPieces(shop) {
  const { docs } = await getDocs(collection(db, 'tryonShops', shop, 'pieces'));
  const pieces = await Promise.all(docs.map(async (d) => {
    const p = d.data();
    try {
      return { ...p, id: d.id, image: await openPicture(p.thumb) };
    } catch {
      return null; // one damaged picture must not take the whole catalogue down
    }
  }));
  return pieces.filter(Boolean).sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export async function readPicture(shop, id) {
  return openPicture((await getDoc(imageRef(shop, id))).data().data);
}

/* ---------- Managing ---------- */

export async function canManage(shop) {
  try {
    return (await getDoc(accessRef(shop))).exists();
  } catch (err) {
    if (err.code === 'permission-denied') return false;
    throw err;
  }
}

export const saveShop = (shop, name, whatsapp) => updateDoc(shopRef(shop), { name, whatsapp });

// Shrinks until it fits. Safari cannot write WebP, so there it is a PNG.
async function encode(canvas, side, limit) {
  for (; side > 40; side *= 0.8) {
    const k = Math.min(1, side / Math.max(canvas.width, canvas.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(canvas.width * k));
    c.height = Math.max(1, Math.round(canvas.height * k));
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(canvas, 0, 0, c.width, c.height);
    const blob = await new Promise((done) => { c.toBlob(done, 'image/webp', 0.88); });
    if (blob && blob.size <= limit) return Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer()));
  }
  throw new Error('The picture could not be made small enough.');
}

// `details` are the typed fields. `canvas` is the cut-out picture, or undefined to keep the present one.
export async function savePiece(shop, id, details, canvas) {
  const batch = writeBatch(db);
  if (canvas) {
    const [thumb, data] = await Promise.all([encode(canvas, 280, 100000), encode(canvas, 900, 800000)]);
    details = { ...details, thumb, ratio: canvas.height / canvas.width };
    batch.set(imageRef(shop, id ??= crypto.randomUUID()), { data });
    batch.set(pieceRef(shop, id), details.createdAt ? details : { ...details, createdAt: serverTimestamp() });
  } else {
    batch.update(pieceRef(shop, id), details);
  }
  await batch.commit();
}

export async function deletePiece(shop, id) {
  const batch = writeBatch(db);
  batch.delete(pieceRef(shop, id));
  batch.delete(imageRef(shop, id));
  await batch.commit();
}

/* ---------- Site owner only ---------- */

export async function listShops() {
  const [shops, access] = await Promise.all([getDocs(collection(db, 'tryonShops')), getDocs(collection(db, 'tryonAccess'))]);
  const emails = Object.fromEntries(access.docs.map((d) => [d.id, d.data().emails]));
  return shops.docs.map((d) => ({ id: d.id, ...d.data(), emails: emails[d.id] ?? [] })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function createShop(shop, name, whatsapp, emails) {
  if ((await getDoc(shopRef(shop))).exists()) throw new Error('That address is already taken.');
  const batch = writeBatch(db);
  batch.set(shopRef(shop), { name, whatsapp, active: true, createdAt: serverTimestamp() });
  batch.set(accessRef(shop), { emails });
  await batch.commit();
}
export const setActive = (shop, active) => updateDoc(shopRef(shop), { active });
export const setEmails = (shop, emails) => setDoc(accessRef(shop), { emails });
