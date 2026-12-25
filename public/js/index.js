// Listing page: a carousel of the next 9 upcoming events, then a card for every event.

const CAROUSEL_SIZE = 9;     // how many upcoming events the carousel holds
const VISIBLE = 3;           // how many are on screen at once
const ROTATE_EVERY_MS = 1000; // move along by one event every second

// Build one event card (used by both the carousel and the full list).
function eventCard(ev) {
  const cancelled = ev.status === 'cancelled';
  const li = document.createElement('li');
  li.className = cancelled ? 'event-card cancelled' : 'event-card';

  const link = document.createElement('a');
  link.href = `/event.html?id=${ev.id}`;

  const img = document.createElement('img');
  img.src = ev.image_url;
  img.alt = '';
  img.loading = 'lazy';

  const body = document.createElement('div');
  body.className = 'event-card-body';

  const artist = document.createElement('h3');
  artist.textContent = ev.artist;

  const venue = document.createElement('p');
  venue.className = 'venue';
  venue.textContent = `${ev.venue} · ${ev.city}`;

  const date = document.createElement('p');
  date.className = 'date';
  date.textContent = formatDate(ev.event_date);

  const price = document.createElement('p');
  price.className = 'price';
  price.textContent = cancelled ? 'Cancelled by the venue' : formatPrice(ev.price);

  if (cancelled) {
    const badge = document.createElement('span');
    badge.className = 'badge-cancelled';
    badge.textContent = 'Cancelled';
    body.append(badge);
  }
  body.append(artist, venue, date, price);
  link.append(img, body);
  li.append(link);
  return li;
}

function startCarousel(events) {
  // Next 9 events that haven't happened yet and aren't cancelled, soonest first.
  const now = new Date();
  const upcoming = events
    .filter((ev) => ev.status !== 'cancelled' && new Date(ev.event_date) >= now)
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date))
    .slice(0, CAROUSEL_SIZE);
  if (upcoming.length === 0) return;

  const section = document.getElementById('carousel');
  const track = document.getElementById('carousel-track');
  const position = document.getElementById('carousel-position');

  const cards = upcoming.map(eventCard);
  track.append(...cards);
  section.hidden = false;

  // The first card on screen. The last starting point is the one that shows
  // the final 3 events (positions 7, 8 and 9 when there are 9).
  let first = 0;
  const lastStart = Math.max(0, cards.length - VISIBLE);

  function show() {
    // Slide the track left so card number `first` sits at the left edge.
    track.style.transform = `translateX(${-cards[first].offsetLeft}px)`;

    // Only the 3 cards on screen can be reached with the keyboard or a screen reader.
    cards.forEach((card, i) => {
      const onScreen = i >= first && i < first + VISIBLE;
      card.setAttribute('aria-hidden', String(!onScreen));
      card.querySelector('a').tabIndex = onScreen ? 0 : -1;
    });

    const end = Math.min(first + VISIBLE, cards.length);
    position.textContent = `${first + 1}–${end} of ${cards.length}`;
  }

  function next() {
    // Move along by one; once the last 3 are showing, go back to the first.
    first = first >= lastStart ? 0 : first + 1;
    show();
  }

  // Pause while the mouse is over the carousel or a card in it has keyboard focus,
  // so people can read a card or click it without it sliding away.
  let paused = false;
  section.addEventListener('mouseenter', () => { paused = true; });
  section.addEventListener('mouseleave', () => { paused = false; });
  section.addEventListener('focusin', () => { paused = true; });
  section.addEventListener('focusout', () => { paused = false; });

  setInterval(() => { if (!paused) next(); }, ROTATE_EVERY_MS);

  // Card widths change when the window is resized, so re-measure.
  window.addEventListener('resize', show);
  show();
}

(async function () {
  const list = document.getElementById('event-list');
  const status = document.getElementById('status');

  try {
    const events = await fetchJson('/api/events');
    status.hidden = true;
    startCarousel(events);
    document.getElementById('all-heading').hidden = false;
    list.append(...events.map(eventCard));
  } catch (err) {
    status.textContent = `Couldn't load events: ${err.message}`;
  }
})();
