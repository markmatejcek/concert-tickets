// Details page: show one event and handle "Add to cart".
(async function () {
  const status = document.getElementById('status');
  const detail = document.getElementById('event-detail');
  const notice = document.getElementById('notice');
  const id = new URLSearchParams(location.search).get('id');

  if (!id) {
    status.textContent = 'No event selected.';
    return;
  }

  let ev;
  try {
    ev = await fetchJson(`/api/events/${encodeURIComponent(id)}`);
  } catch (err) {
    status.textContent = `Couldn't load this event: ${err.message}`;
    return;
  }

  document.title = `${ev.artist} · Stagelight Tickets`;
  document.getElementById('event-image').src = ev.image_url;
  document.getElementById('event-artist').textContent = ev.artist;
  document.getElementById('event-venue').textContent = `${ev.venue}, ${ev.city}`;
  document.getElementById('event-date').textContent = formatDate(ev.event_date);
  document.getElementById('event-price').textContent = `${formatPrice(ev.price)} per ticket`;
  document.getElementById('event-description').textContent = ev.description;
  status.hidden = true;
  detail.hidden = false;

  document.getElementById('add-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.submitter;
    const quantity = Number(document.getElementById('quantity').value);
    button.disabled = true;
    try {
      // The server writes the updated cart into the "cart" cookie.
      const cart = await fetchJson('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: ev.id, quantity }),
      });
      updateCartBadge(cart.count);
      notice.innerHTML = '';
      notice.append(
        `Added ${quantity} ticket${quantity > 1 ? 's' : ''} to your cart. `,
        Object.assign(document.createElement('a'), { href: '/cart.html', textContent: 'View cart' }),
      );
    } catch (err) {
      notice.textContent = `Couldn't add to cart: ${err.message}`;
    } finally {
      button.disabled = false;
    }
  });
})();
