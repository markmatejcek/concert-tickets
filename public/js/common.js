// Shared helpers for all pages.

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function formatPrice(n) {
  return money.format(n);
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

// Read the cart straight from the cookie (a JSON object of { eventId: qty }).
function readCartCookie() {
  const match = document.cookie.split('; ').find((c) => c.startsWith('cart='));
  if (!match) return {};
  try {
    return JSON.parse(decodeURIComponent(match.slice('cart='.length)));
  } catch {
    return {};
  }
}

function updateCartBadge(count) {
  if (count === undefined) {
    count = Object.values(readCartCookie()).reduce((sum, q) => sum + Number(q || 0), 0);
  }
  const badge = document.getElementById('cart-count');
  if (badge) badge.textContent = count;
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

updateCartBadge();

// ---------- light / dark mode ----------
// The current theme is set on <html data-theme="..."> by a small script in each page's <head>.
// This wires up the header button and remembers the choice in localStorage.

const THEME_ICONS = {
  // Shown when the page is dark: a sun, meaning "switch to light".
  light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  // Shown when the page is light: a moon, meaning "switch to dark".
  dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
};

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function renderThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  const label = next === 'light' ? 'Light' : 'Dark';
  button.innerHTML = `${THEME_ICONS[next]}<span>${label}</span>`;
  button.setAttribute('aria-label', `Switch to ${next} mode`);
  button.title = `Switch to ${next} mode`;
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('theme', theme); } catch {}
  renderThemeToggle();
}

document.getElementById('theme-toggle')?.addEventListener('click', () => {
  setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
});

// Follow the system setting while the visitor hasn't picked a theme themselves.
matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  if (!saved) {
    document.documentElement.setAttribute('data-theme', e.matches ? 'light' : 'dark');
    renderThemeToggle();
  }
});

renderThemeToggle();
