// Cart page: the server reads the "cart" cookie and returns the full ticket details.
(function () {
  const status = document.getElementById('status');
  const table = document.getElementById('cart-table');
  const tbody = document.getElementById('cart-body');
  const total = document.getElementById('cart-total');
  const clearBtn = document.getElementById('clear-cart');
  const actions = document.getElementById('cart-actions');

  function render(cart) {
    updateCartBadge(cart.count);
    tbody.innerHTML = '';

    if (cart.items.length === 0) {
      status.hidden = false;
      status.textContent = 'Your cart is empty.';
      table.hidden = true;
      actions.hidden = true;
      return;
    }

    status.hidden = true;
    table.hidden = false;
    actions.hidden = false;

    for (const item of cart.items) {
      const tr = document.createElement('tr');

      const eventCell = document.createElement('td');
      const link = document.createElement('a');
      link.href = `/event.html?id=${item.id}`;
      link.textContent = item.artist;
      const venue = document.createElement('div');
      venue.className = 'muted';
      venue.textContent = item.venue;
      eventCell.append(link, venue);

      const dateCell = document.createElement('td');
      dateCell.textContent = formatDate(item.event_date);

      const qtyCell = document.createElement('td');
      qtyCell.className = 'num';
      qtyCell.textContent = item.quantity;

      const subCell = document.createElement('td');
      subCell.className = 'num';
      subCell.textContent = formatPrice(item.subtotal);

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

  clearBtn.addEventListener('click', () =>
    fetchJson('/api/cart', { method: 'DELETE' }).then(render));

  fetchJson('/api/cart')
    .then(render)
    .catch((err) => { status.textContent = `Couldn't load your cart: ${err.message}`; });
})();
