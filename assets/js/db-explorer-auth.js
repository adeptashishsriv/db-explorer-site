// Sign-in on the DB Explorer page. Shares the blog's Firebase session.
import { signInWithProvider, signOut, onAuthStateChanged } from '../../blog/js/auth.js';

const toggle = document.getElementById('authToggle');
const providers = document.querySelectorAll('[data-provider]');
const signOutButton = document.getElementById('authSignOut');
const message = document.getElementById('authMessage');

onAuthStateChanged((user) => {
  toggle.textContent = user ? user.displayName || user.email || 'User' : 'Sign In';
  providers.forEach((button) => { button.hidden = Boolean(user); });
  signOutButton.hidden = !user;
});

async function run(action) {
  message.textContent = '';
  try {
    await action();
    if (toggle.getAttribute('aria-expanded') === 'true') toggle.click();
  } catch (err) {
    message.textContent = err.message;
  }
}

providers.forEach((button) => button.addEventListener('click', () => run(() => signInWithProvider(button.dataset.provider))));
signOutButton.addEventListener('click', () => run(signOut));
