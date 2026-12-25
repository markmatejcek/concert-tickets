// Order summary page: the server reads the cart cookie and works out fees, tax and the total.
(async function () {
  const status = document.getElementById('status');
  const section = document.getElementById('summary');

  let summary;
  try {
    summary = await fetchJson('/api/cart/summary');
  } catch (err) {
    status.textContent = `Couldn't load your order summary: ${err.message}`;
    return;
  }

  updateCartBadge(summary);

  // Cancelled events are already left out of the items and every total.
  if (summary.items.length === 0) {
    status.textContent = summary.cancelledCount > 0
      ? `Nothing to pay for: the event${summary.cancelledCount > 1 ? 's' : ''} in your cart ${summary.cancelledCount > 1 ? 'were' : 'was'} cancelled by the venue.`
      : 'Your cart is empty, so there is nothing to summarize yet.';
    return;
  }

  if (summary.cancelledCount > 0) {
    const note = document.getElementById('cancelled-note');
    const n = summary.cancelledCount;
    note.textContent = `${n} cancelled event${n > 1 ? 's' : ''} in your cart ${n > 1 ? 'aren\u2019t' : 'isn\u2019t'} included in this total.`;
    note.hidden = false;
  }

  const list = document.getElementById('summary-items');
  for (const item of summary.items) {
    const li = document.createElement('li');
    li.className = 'summary-row';

    const name = document.createElement('div');
    const artist = document.createElement('strong');
    artist.textContent = item.artist;
    const detail = document.createElement('div');
    detail.className = 'muted';
    detail.textContent = `${item.quantity} × ${formatPrice(item.price)} · ${item.venue} · ${formatDate(item.event_date)}`;
    name.append(artist, detail);

    const amount = document.createElement('span');
    amount.className = 'summary-amount';
    amount.textContent = formatPrice(item.subtotal);

    li.append(name, amount);
    list.append(li);
  }

  const feesBox = document.getElementById('sum-fees');
  for (const fee of summary.fees) {
    const row = document.createElement('div');
    row.className = 'summary-row summary-fee';
    const dt = document.createElement('dt');
    dt.textContent = fee.label;
    const dd = document.createElement('dd');
    dd.textContent = formatPrice(fee.amount);
    row.append(dt, dd);
    feesBox.append(row);
  }

  document.getElementById('sum-subtotal').textContent = formatPrice(summary.subtotal);
  document.getElementById('sum-fees-total').textContent = formatPrice(summary.feesTotal);
  document.getElementById('sum-tax-label').textContent = summary.taxLabel;
  document.getElementById('sum-tax').textContent = formatPrice(summary.tax);
  document.getElementById('sum-total').textContent = formatPrice(summary.total);

  status.hidden = true;
  section.hidden = false;
})();
