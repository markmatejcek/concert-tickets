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
