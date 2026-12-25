// Cart page: the server reads the "cart" cookie and returns the full ticket details.
(function () {
  const status = document.getElementById('status');
  const table = document.getElementById('cart-table');
  const tbody = document.getElementById('cart-body');
  const total = document.getElementById('cart-total');
  const clearBtn = document.getElementById('clear-cart');
  const actions = document.getElementById('cart-actions');
  const cancelledActions = document.getElementById('cancelled-actions');
  const removeCancelledBtn = document.getElementById('remove-cancelled');

  function render(cart) {
    updateCartBadge(cart);
    tbody.innerHTML = '';

    if (cart.items.length === 0) {
      status.hidden = false;
      status.textContent = 'Your cart is empty.';
      table.hidden = true;
      actions.hidden = true;
      cancelledActions.hidden = true;
      return;
    }

    status.hidden = true;
    table.hidden = false;
    actions.hidden = false;
    cancelledActions.hidden = cart.cancelledCount === 0;

    for (const item of cart.items) {
      const tr = document.createElement('tr');
      if (item.cancelled) tr.className = 'cancelled';

      const eventCell = document.createElement('td');
      const link = document.createElement('a');
      link.href = `/event.html?id=${item.id}`;
      link.textContent = item.artist;
      const venue = document.createElement('div');
      venue.className = 'muted';
      venue.textContent = item.venue;
      eventCell.append(link, venue);
      if (item.cancelled) {
        const badge = document.createElement('span');
        badge.className = 'badge-cancelled';
        badge.textContent = 'Cancelled by venue';
        eventCell.append(badge);
      }

      const dateCell = document.createElement('td');
      dateCell.textContent = formatDate(item.event_date);

      const qtyCell = document.createElement('td');
      qtyCell.className = 'num';
      qtyCell.textContent = item.quantity;

      const subCell = document.createElement('td');
      subCell.className = 'num';
      if (item.cancelled) {
        subCell.textContent = `${formatPrice(0)} `;
        const note = document.createElement('div');
        note.className = 'muted';
        note.textContent = 'not charged';
        subCell.append(note);
      } else {
        subCell.textContent = formatPrice(item.subtotal);
      }

      const removeCell = document.createElement('td');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'link-button';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () =>
        fetchJson(`/api/cart/${item.id}`, { method: 'DELETE' }).then(render));
      removeCell.append(remove);

      tr.append(eventCell, dateCell, qtyCell, subCell, removeCell);
      tbody.append(tr);
    }

    total.textContent = formatPrice(cart.total);
  }

  removeCancelledBtn.addEventListener('click', () =>
    fetchJson('/api/cart/cancelled', { method: 'DELETE' }).then(render));

  clearBtn.addEventListener('click', () =>
    fetchJson('/api/cart', { method: 'DELETE' }).then(render));

  fetchJson('/api/cart')
    .then(render)
    .catch((err) => { status.textContent = `Couldn't load your cart: ${err.message}`; });
})();
