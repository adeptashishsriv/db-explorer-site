// Where jewellers sign in and look after their own catalogue: /jewellery-tryon/<shop>/manage.
// Without a shop, /jewellery-tryon/manage is where the site owner adds jewellers.
// Hiding things here is only for convenience; firestore.rules decide who can read or change what.
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth, GoogleAuthProvider, onAuthStateChanged,
  sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import * as store from './shops.js?v=1';
import { closeEditor, makeCanvas, pictureProblem, trimmedPiece } from './editor.js?v=1';

const $ = (id) => document.getElementById(id);
const { base, shop: SHOP } = window.TRYON;
const METALS = ['', '24K gold', '22K gold', '18K gold', '14K gold', 'Rose gold', 'White gold', 'Platinum', 'Silver', 'Gold-plated', 'Other'];
const STONES = ['Diamond', 'Ruby', 'Emerald', 'Sapphire', 'Polki', 'Kundan', 'Pearl', 'Coral', 'Cubic zirconia', 'Other'];

const auth = getAuth(store.app);
if (store.LOCAL) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

let shop; // the open shop's details
let pieces = [];

function element(tag, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(text, action, cls) {
  const b = element('button', text, cls);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}

function show(name) {
  for (const part of document.querySelector('main').children) part.hidden = part.id !== name;
}
function problem(title, text) {
  $('problemTitle').textContent = title;
  $('problemText').textContent = text;
  show('problem');
}

// Runs a save with its button disabled, so a double click cannot save twice.
async function working(btn, errorBox, task) {
  btn.disabled = true;
  errorBox.textContent = '';
  try {
    await task();
  } catch (err) {
    console.error(err);
    errorBox.textContent = explain(err);
  } finally {
    btn.disabled = false;
  }
}

function explain(err) {
  return {
    'auth/invalid-credential': 'That email and password do not match. If this is your first time, create your password first.',
    'auth/user-not-found': 'That email and password do not match. If this is your first time, create your password first.',
    'auth/wrong-password': 'That email and password do not match.',
    'auth/email-already-in-use': 'This email already has a login. Sign in, or use Forgot password.',
    'auth/weak-password': 'Use a password of at least 8 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this page and try again.',
    'auth/operation-not-allowed': 'This way of signing in is not switched on yet.',
    'permission-denied': 'You do not have permission to do that.',
    unavailable: 'No connection. Check your internet and try again.',
    'resource-exhausted': 'The service is over its limit for today. Please try again tomorrow.',
  }[err.code] ?? (err.code ? 'Something went wrong. Please try again.' : err.message);
}

/* ---------- Signing in ---------- */

let creating = false;
function setCreating(on) {
  creating = on;
  $('loginTitle').textContent = on ? 'Create your password' : 'Sign in';
  $('loginNote').textContent = on ? 'Use the email address you gave us when your shop was set up.' : 'Only you can change your catalogue.';
  $('loginButton').textContent = on ? 'Create password' : 'Sign in';
  $('switchMode').textContent = on ? 'Already have a password? Sign in' : 'First time here? Create your password';
  $('password').autocomplete = on ? 'new-password' : 'current-password';
  if (on) $('password').minLength = 8;
  else $('password').removeAttribute('minlength');
  $('forgot').hidden = on;
  $('loginError').textContent = $('loginInfo').textContent = '';
}
$('switchMode').addEventListener('click', () => setCreating(!creating));

$('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  working($('loginButton'), $('loginError'), async () => {
    const email = $('email').value.trim(), password = $('password').value;
    if (creating) await sendEmailVerification((await createUserWithEmailAndPassword(auth, email, password)).user);
    else await signInWithEmailAndPassword(auth, email, password);
    $('password').value = '';
  });
});
$('google').addEventListener('click', () => working($('google'), $('loginError'), async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (err) {
    if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(err.code)) throw err;
  }
}));
$('forgot').addEventListener('click', () => working($('forgot'), $('loginError'), async () => {
  $('loginInfo').textContent = '';
  if (!$('email').reportValidity()) return;
  try {
    await sendPasswordResetEmail(auth, $('email').value.trim());
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err; // do not reveal who has a login
  }
  $('loginInfo').textContent = 'If that email has a login, a link to set a new password is on its way.';
}));

$('signOut').addEventListener('click', () => signOut(auth));
$('resend').addEventListener('click', () => working($('resend'), $('verifyInfo'), async () => {
  await sendEmailVerification(auth.currentUser);
  $('verifyInfo').textContent = 'Sent. It can take a minute to arrive.';
}));
$('verified').addEventListener('click', () => working($('verified'), $('verifyInfo'), async () => {
  await auth.currentUser.reload();
  if (!auth.currentUser.emailVerified) { $('verifyInfo').textContent = 'Not confirmed yet. Open the link in the email first.'; return; }
  await auth.currentUser.getIdToken(true); // the rules read this from the token
  await enter(auth.currentUser);
}));

let turn = 0;
async function enter(user) {
  const now = ++turn;
  shop = undefined;
  pieces = [];
  $('pieces').replaceChildren();
  $('shops').replaceChildren();
  $('title').textContent = 'Manage your catalogue';
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('signOut').hidden = !user;
  $('who').textContent = user?.email ?? '';
  if (!user) { setCreating(false); show('login'); return; }
  if (!user.emailVerified) {
    $('verifyEmail').textContent = user.email;
    $('verifyInfo').textContent = '';
    show('verify');
    return;
  }
  show('loading');
  try {
    // After confirming the email, a page refresh can keep an old token that still says it is not confirmed.
    if (!(await user.getIdTokenResult()).claims.email_verified) await user.getIdToken(true);
    if (SHOP === undefined) {
      const list = await store.listShops();
      if (now !== turn) return;
      drawShops(list);
      return;
    }
    if (!(await store.canManage(SHOP))) {
      if (now === turn) problem('No access to this shop', `${user.email} cannot manage "${SHOP}". Check the address, or sign out and use the email your shop was set up with.`);
      return;
    }
    const [details, found] = await Promise.all([store.readShop(SHOP), store.readPieces(SHOP)]);
    if (now !== turn) return;
    shop = details;
    pieces = found;
    drawShop();
    show('dashboard');
  } catch (err) {
    if (now !== turn) return;
    console.error(err);
    if (err.code === 'permission-denied') problem('Use your own shop\'s address', 'Add /manage to the end of your shop\'s link, for example astroadept.com/jewellery-tryon/your-shop/manage.');
    else problem('This page did not load', explain(err));
  }
}

/* ---------- The shop ---------- */

const rupees = (n) => '₹' + n.toLocaleString('en-IN');
const linkTo = (id) => `${location.origin}${base}${id}`;

function thumbnail(image) {
  const c = makeCanvas(128, 128);
  const k = 120 / Math.max(image.width, image.height);
  c.getContext('2d').drawImage(image, 64 - (image.width * k) / 2, 64 - (image.height * k) / 2, image.width * k, image.height * k);
  return c;
}

function drawShop() {
  $('title').textContent = shop.name;
  document.title = `Manage ${shop.name}`;
  $('paused').hidden = shop.active;
  $('shopLink').textContent = $('shopLink').href = linkTo(SHOP);
  $('pieceCount').textContent = pieces.length ? `Your pieces (${pieces.length})` : 'No pieces yet';
  $('pieces').replaceChildren(...pieces.map((p) => {
    const li = element('li', '', 'item');
    const text = element('div');
    text.append(element('b', p.name), element('span', [store.KINDS[p.kind].label, p.metal, ...p.stones, `${p.widthMm} mm wide`, p.weight && `${p.weight} g`].filter(Boolean).join(', ')));
    const buttons = element('div', '', 'buttons');
    const edit = button('Edit', () => openPiece(p)), remove = button('Delete', () => askDelete(p));
    edit.ariaLabel = `Edit ${p.name}`;
    remove.ariaLabel = `Delete ${p.name}`;
    buttons.append(edit, remove);
    li.append(thumbnail(p.image), text, element('span', p.price ? rupees(p.price) : 'No price', 'price'), buttons);
    return li;
  }));
}

async function reload(message) {
  pieces = await store.readPieces(SHOP);
  drawShop();
  $('notice').textContent = message;
}

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(linkTo(SHOP));
    $('copy').textContent = 'Copied';
    setTimeout(() => { $('copy').textContent = 'Copy link'; }, 2000);
  } catch {
    $('notice').textContent = 'Copying was blocked. Press and hold the link above to copy it.';
  }
});

document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

$('pieceKind').append(...Object.entries(store.KINDS).map(([value, k]) => new Option(k.label, value)));
$('pieceMetal').append(...METALS.map((m) => new Option(m || 'Not given', m)));
$('pieceStones').append(...STONES.map((s) => {
  const label = element('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.value = s;
  label.append(box, s);
  return label;
}));
$('pieceKind').addEventListener('change', () => { if (!editing) $('pieceWidth').value = store.KINDS[$('pieceKind').value].width; });

let editing; // the piece being changed, or undefined for a new one
function openPiece(piece) {
  editing = piece;
  $('pieceForm').reset();
  closeEditor();
  $('pieceError').textContent = '';
  $('pieceTitle').textContent = piece ? 'Edit piece' : 'Add a piece';
  $('pieceFileLabel').textContent = piece ? 'New photo (leave empty to keep the present one)' : 'Photo of the piece';
  $('pieceFile').required = !piece;
  $('pieceWidth').value = piece?.widthMm ?? store.KINDS.earring.width;
  if (piece) {
    $('pieceName').value = piece.name;
    $('pieceKind').value = piece.kind;
    $('pieceMetal').value = piece.metal;
    $('pieceWeight').value = piece.weight ?? '';
    $('piecePrice').value = piece.price ?? '';
    $('pieceStones').querySelectorAll('input').forEach((box) => { box.checked = piece.stones.includes(box.value); });
  }
  $('pieceDialog').showModal();
}
$('add').addEventListener('click', () => openPiece());
$('pieceDialog').addEventListener('close', closeEditor);

$('pieceForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const piece = editing;
  working($('pieceSave'), $('pieceError'), async () => {
    const newPicture = $('pieceFile').files.length > 0;
    if (newPicture || !piece) {
      const wrong = pictureProblem();
      if (wrong) throw new Error(wrong);
    }
    const name = $('pieceName').value.trim();
    if (!name) throw new Error('Give the piece a name.');
    const details = {
      name,
      kind: $('pieceKind').value,
      metal: $('pieceMetal').value,
      stones: [...$('pieceStones').querySelectorAll(':checked')].map((box) => box.value),
      weight: Number($('pieceWeight').value) || null,
      price: Number($('piecePrice').value) || null,
      widthMm: Number($('pieceWidth').value),
    };
    if (piece && newPicture) details.createdAt = piece.createdAt; // keeps its place in the list
    await store.savePiece(SHOP, piece?.id, details, newPicture ? trimmedPiece() : undefined);
    $('pieceDialog').close();
    await reload(`"${name}" is saved and on your page.`);
  });
});

let deleting;
function askDelete(piece) {
  deleting = piece;
  $('deleteTitle').textContent = `Delete "${piece.name}"?`;
  $('deleteError').textContent = '';
  $('deleteDialog').showModal();
}
$('deleteYes').addEventListener('click', () => working($('deleteYes'), $('deleteError'), async () => {
  await store.deletePiece(SHOP, deleting.id);
  $('deleteDialog').close();
  await reload(`"${deleting.name}" is deleted.`);
}));

/* ---------- Shop details, and the site owner's list of jewellers ---------- */

let shopTask; // 'details' (a jeweller's own), 'new' or the shop whose emails are changed
function openShopForm(task) {
  shopTask = task;
  const adding = task === 'new', details = task === 'details' ? shop : adding ? {} : task;
  $('shopForm').reset();
  $('shopError').textContent = '';
  $('shopTitle').textContent = adding ? 'Add a jeweller' : 'Shop details';
  $('shopName').value = details.name ?? '';
  $('shopWhatsapp').value = details.whatsapp ?? '';
  $('shopEmails').value = details.emails?.join(', ') ?? '';
  $('slugField').hidden = !adding;
  $('shopSlug').required = adding;
  $('emailsField').hidden = task === 'details';
  $('shopEmails').required = task !== 'details';
  slugTyped = false;
  $('shopDialog').showModal();
}
$('settings').addEventListener('click', () => openShopForm('details'));
$('addShop').addEventListener('click', () => openShopForm('new'));

let slugTyped = false;
$('shopSlug').addEventListener('input', () => { slugTyped = true; });
$('shopName').addEventListener('input', () => {
  if (!slugTyped) $('shopSlug').value = $('shopName').value.toLowerCase().normalize('NFD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-').slice(0, 40).replace(/^-|-$/g, '');
});

$('shopForm').addEventListener('submit', (e) => {
  e.preventDefault();
  working($('shopSave'), $('shopError'), async () => {
    const name = $('shopName').value.trim(), slug = $('shopSlug').value;
    const whatsapp = $('shopWhatsapp').value.replace(/[^0-9]/g, '');
    const emails = [...new Set($('shopEmails').value.toLowerCase().split(/[,\s]+/).filter(Boolean))];
    if (!name) throw new Error('Give the shop a name.');
    if (whatsapp && !/^[1-9][0-9]{10,14}$/.test(whatsapp)) throw new Error('Include the country code in the WhatsApp number, for example 91 98765 43210.');
    if (shopTask === 'details') {
      await store.saveShop(SHOP, name, whatsapp);
      Object.assign(shop, { name, whatsapp });
      drawShop();
      $('notice').textContent = 'Shop details saved.';
    } else {
      if (!emails.length || !emails.every((m) => /^[^@]+@[^@]+\.[^@]+$/.test(m))) throw new Error('Check the email addresses.');
      if (shopTask === 'new') {
        if (['manage', 'index'].includes(slug)) throw new Error('That address is reserved. Choose another.');
        await store.createShop(slug, name, whatsapp, emails);
      } else {
        await store.saveShop(shopTask.id, name, whatsapp);
        await store.setEmails(shopTask.id, emails);
      }
      drawShops(await store.listShops());
      $('adminNotice').textContent = `${name} is saved. Send them ${linkTo(shopTask === 'new' ? slug : shopTask.id)}/manage to sign in.`;
    }
    $('shopDialog').close();
  });
});

function drawShops(list) {
  $('title').textContent = 'Jewellery try-on';
  $('adminNotice').textContent = list.length ? '' : 'No jewellers yet. Add the first one.';
  $('shops').replaceChildren(...list.map((s) => {
    const li = element('li', '', 'item');
    const text = element('div');
    text.append(element('b', s.name), element('span', `${base}${s.id}`), element('span', s.emails.join(', ')));
    if (!s.active) text.append(element('span', 'Switched off: customers cannot see it', 'off'));
    const buttons = element('div', '', 'buttons');
    const manage = element('a', 'Catalogue', 'btn dark');
    manage.href = `${base}${s.id}/manage`;
    const toggle = button(s.active ? 'Switch off' : 'Switch on', () => working(toggle, $('adminNotice'), async () => {
      await store.setActive(s.id, !s.active);
      drawShops(await store.listShops());
    }));
    buttons.append(manage, button('Details', () => openShopForm(s)), toggle);
    li.append(text, buttons);
    return li;
  }));
  show('admin');
}

onAuthStateChanged(auth, enter);
