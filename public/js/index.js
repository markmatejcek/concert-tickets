// Listing page: load all events and render a card for each.
(async function () {
  const list = document.getElementById('event-list');
  const status = document.getElementById('status');

  try {
    const events = await fetchJson('/api/events');
    status.hidden = true;

    for (const ev of events) {
      const li = document.createElement('li');
      li.className = 'event-card';

      const link = document.createElement('a');
      link.href = `/event.html?id=${ev.id}`;

      const img = document.createElement('img');
      img.src = ev.image_url;
      img.alt = '';
      img.loading = 'lazy';

      const body = document.createElement('div');
      body.className = 'event-card-body';

      const artist = document.createElement('h2');
      artist.textContent = ev.artist;

      const venue = document.createElement('p');
      venue.className = 'venue';
      venue.textContent = `${ev.venue} · ${ev.city}`;

      const date = document.createElement('p');
      date.className = 'date';
      date.textContent = formatDate(ev.event_date);

      const price = document.createElement('p');
      price.className = 'price';
      price.textContent = formatPrice(ev.price);

      body.append(artist, venue, date, price);
      link.append(img, body);
      li.append(link);
      list.append(li);
    }
  } catch (err) {
    status.textContent = `Couldn't load events: ${err.message}`;
  }
})();
