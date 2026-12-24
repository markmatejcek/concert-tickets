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
| POST | `/api/cart` | Add tickets: `{ "eventId": 1, "quantity": 2 }` |
| DELETE | `/api/cart/:id` | Remove one event from the cart |
| DELETE | `/api/cart` | Empty the cart |

To reset the data, stop the server and delete `tickets.db`.
