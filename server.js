// Plain Node HTTP server: serves static files from /public and a small JSON API.
// No frameworks. Ticket data lives in SQLite; the cart lives in a cookie.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const CART_COOKIE = 'cart';
const MAX_QTY = 10;

// Placeholder fees and tax for the order summary. Change these to suit.
const PRICING = {
  serviceFeeRate: 0.10,      // 10% of each ticket's price
  facilityFeePerTicket: 3.5, // flat $3.50 per ticket
  orderFee: 2.95,            // flat $2.95 per order
  taxRate: 0.0825,           // 8.25% sales tax, charged on tickets and fees
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// ---------- cookie helpers ----------

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// Cart cookie holds a JSON object of { eventId: quantity }.
function readCart(req) {
  try {
    const raw = parseCookies(req.headers.cookie)[CART_COOKIE];
    const parsed = raw ? JSON.parse(raw) : {};
    const cart = {};
    for (const [id, qty] of Object.entries(parsed)) {
      const n = Number(qty);
      if (/^\d+$/.test(id) && Number.isInteger(n) && n > 0) cart[id] = Math.min(n, MAX_QTY);
    }
    return cart;
  } catch {
    return {};
  }
}

function cartCookie(cart) {
  const value = encodeURIComponent(JSON.stringify(cart));
  // 30 days; readable by the page's JS so the header badge can show the count.
  return `${CART_COOKIE}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`;
}

// ---------- response helpers ----------

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e5) req.destroy();
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

// ---------- data access ----------

const listEvents = db.prepare('SELECT * FROM events ORDER BY event_date');
const getEvent = db.prepare('SELECT * FROM events WHERE id = ?');

const isCancelled = (event) => event.status === 'cancelled';

// Cancelled events stay in the cart, flagged, so the buyer can see what
// happened, but they are never charged: their subtotal is 0 and they are
// left out of the count and the total.
function cartSummary(cart) {
  const items = [];
  for (const [id, qty] of Object.entries(cart)) {
    const event = getEvent.get(Number(id));
    if (!event) continue;
    const cancelled = isCancelled(event);
    items.push({ ...event, cancelled, quantity: qty, subtotal: cancelled ? 0 : event.price * qty });
  }
  const live = items.filter((i) => !i.cancelled);
  const total = live.reduce((sum, i) => sum + i.subtotal, 0);
  const count = live.reduce((sum, i) => sum + i.quantity, 0);
  const cancelledCount = items.length - live.length;
  return { items, count, total, cancelledCount };
}

// Full price breakdown for the summary page. Works in whole cents so the
// numbers always add up exactly, then converts back to dollars.
function orderSummary(cart) {
  const { items: allItems, count, cancelledCount } = cartSummary(cart);
  const items = allItems.filter((i) => !i.cancelled);
  const cents = (n) => Math.round(n * 100);

  let subtotal = 0;
  let serviceFee = 0;
  const lines = items.map((item) => {
    const lineTotal = cents(item.price) * item.quantity;
    const lineService = Math.round(cents(item.price) * PRICING.serviceFeeRate) * item.quantity;
    subtotal += lineTotal;
    serviceFee += lineService;
    return { ...item, subtotal: lineTotal / 100 };
  });

  const facilityFee = cents(PRICING.facilityFeePerTicket) * count;
  const orderFee = count > 0 ? cents(PRICING.orderFee) : 0;
  const fees = serviceFee + facilityFee + orderFee;
  const tax = Math.round((subtotal + fees) * PRICING.taxRate);
  const total = subtotal + fees + tax;

  return {
    items: lines,
    count,
    cancelledCount,
    subtotal: subtotal / 100,
    fees: [
      { label: `Service fee (${PRICING.serviceFeeRate * 100}% per ticket)`, amount: serviceFee / 100 },
      { label: `Facility fee ($${PRICING.facilityFeePerTicket.toFixed(2)} per ticket)`, amount: facilityFee / 100 },
      { label: 'Order processing fee', amount: orderFee / 100 },
    ],
    feesTotal: fees / 100,
    taxLabel: `Sales tax (${+(PRICING.taxRate * 100).toFixed(3)}%)`,
    tax: tax / 100,
    total: total / 100,
  };
}

// ---------- API routes ----------

async function handleApi(req, res, url) {
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/events') {
    return sendJson(res, 200, listEvents.all());
  }

  const eventMatch = pathname.match(/^\/api\/events\/(\d+)$/);
  if (req.method === 'GET' && eventMatch) {
    const event = getEvent.get(Number(eventMatch[1]));
    return event ? sendJson(res, 200, event) : sendJson(res, 404, { error: 'Event not found' });
  }

  if (req.method === 'GET' && pathname === '/api/cart') {
    return sendJson(res, 200, cartSummary(readCart(req)));
  }

  if (req.method === 'GET' && pathname === '/api/cart/summary') {
    return sendJson(res, 200, orderSummary(readCart(req)));
  }

  // Add a ticket: { eventId, quantity? }
  if (req.method === 'POST' && pathname === '/api/cart') {
    let body;
    try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Invalid JSON' }); }
    const id = Number(body.eventId);
    const qty = Number(body.quantity ?? 1);
    const event = Number.isInteger(id) ? getEvent.get(id) : undefined;
    if (!event) return sendJson(res, 404, { error: 'Event not found' });
    if (isCancelled(event)) return sendJson(res, 409, { error: 'This event has been cancelled' });
    if (!Number.isInteger(qty) || qty < 1) return sendJson(res, 400, { error: 'Invalid quantity' });

    const cart = readCart(req);
    cart[id] = Math.min((cart[id] || 0) + qty, MAX_QTY);
    return sendJson(res, 200, cartSummary(cart), { 'Set-Cookie': cartCookie(cart) });
  }

  // Remove every cancelled event from the cart
  if (req.method === 'DELETE' && pathname === '/api/cart/cancelled') {
    const cart = readCart(req);
    for (const id of Object.keys(cart)) {
      const event = getEvent.get(Number(id));
      if (!event || isCancelled(event)) delete cart[id];
    }
    return sendJson(res, 200, cartSummary(cart), { 'Set-Cookie': cartCookie(cart) });
  }

  // Remove one event's tickets from the cart
  const cartItemMatch = pathname.match(/^\/api\/cart\/(\d+)$/);
  if (req.method === 'DELETE' && cartItemMatch) {
    const cart = readCart(req);
    delete cart[cartItemMatch[1]];
    return sendJson(res, 200, cartSummary(cart), { 'Set-Cookie': cartCookie(cart) });
  }

  // Empty the cart
  if (req.method === 'DELETE' && pathname === '/api/cart') {
    return sendJson(res, 200, cartSummary({}), { 'Set-Cookie': cartCookie({}) });
  }

  return sendJson(res, 404, { error: 'Not found' });
}

// ---------- static files ----------

function sendBadRequest(res) {
  res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bad request');
}

function serveStatic(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return sendBadRequest(res); }
  // fs.readFile throws on a path containing a null byte (/%00).
  if (pathname.includes('\0')) return sendBadRequest(res);
  if (pathname === '/') pathname = '/index.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  // An uncaught error here would stop the whole server, so refuse bad addresses.
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    return sendBadRequest(res);
  }
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((err) => {
      console.error(err);
      sendJson(res, 500, { error: 'Server error' });
    });
  } else {
    serveStatic(req, res, url);
  }
});

// 127.0.0.1 means only this computer can connect.
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Concert tickets running at http://localhost:${PORT}`);
});
