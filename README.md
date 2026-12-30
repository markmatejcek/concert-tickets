# Stagelight Tickets

A small concert-ticket site in plain HTML, CSS and JavaScript (no frameworks).

- **Ticket data** is stored in SQLite (`tickets.db`, created and filled with placeholder events on first run).
- **The cart** is stored in a `cart` cookie as `{ "eventId": quantity }`.
- **Images** come from the placeholder service picsum.photos.

## Run it

Requires Node.js 22.5 or newer (it uses Node's built-in `node:sqlite`, so there is nothing to install).

    npm start

Then open http://localhost:3000.

## Pages

| Page | What it does |
|---|---|
| `/` | Lists all upcoming concerts |
| `/event.html?id=N` | Details for one concert, with an **Add to cart** button |
| `/cart.html` | Shows the cart, with remove and empty buttons |
| `/summary.html` | Order summary: tickets, fees, sales tax and the grand total |

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/events` | All events |
| GET | `/api/events/:id` | One event |
| GET | `/api/cart` | Cart contents (read from the cookie) |
| GET | `/api/cart/summary` | Cart with fees, tax and total (set in `PRICING` in `server.js`) |
| POST | `/api/cart` | Add tickets: `{ "eventId": 1, "quantity": 2 }`. Returns 409 if the event is cancelled |
| DELETE | `/api/cart/cancelled` | Remove every cancelled event from the cart |
| DELETE | `/api/cart/:id` | Remove one event from the cart |
| DELETE | `/api/cart` | Empty the cart |

To reset the data, stop the server and delete `tickets.db`.

## Cancelled events

Each event has a `status` of `scheduled` or `cancelled` (plus `cancelled_at`). To cancel one, with or without the server running:

    npm run cancel -- 3

A cancelled event is kept, not deleted, so links to it still work:

- Its page shows a "Cancelled by the venue" banner, and the add-to-cart form is removed.
- It is left out of the home page carousel. In the full list it shows a "Cancelled" badge.
- If it is already in someone's cart, it stays there, marked "Cancelled by venue · not charged". It is left out of the cart count, the total and the order summary, and every page shows a notice until it is removed.
- `POST /api/cart` refuses it with 409.

**Rule for a future checkout:** check every item's `status` again at the moment of payment, and refuse with 409 if any is cancelled. An event can be cancelled after the buyer last saw the summary.

Maintained by Mark while learning Git and GitHub.
