// Mark an event as cancelled by the venue.
// Usage: npm run cancel -- <event id>
// The event stays in the database, so its page, and any cart it's in, can
// say it was cancelled. The running server picks the change up immediately.
const db = require('../db');

const id = Number(process.argv[2]);
if (!Number.isInteger(id) || id < 1) {
  console.error('Usage: npm run cancel -- <event id>');
  process.exit(1);
}

const event = db.prepare('SELECT id, artist, event_date, status FROM events WHERE id = ?').get(id);
if (!event) {
  console.error(`No event with id ${id}.`);
  process.exit(1);
}
if (event.status === 'cancelled') {
  console.log(`${event.artist} (${event.event_date}) is already cancelled.`);
  process.exit(0);
}

db.prepare("UPDATE events SET status = 'cancelled', cancelled_at = ? WHERE id = ?")
  .run(new Date().toISOString(), id);
console.log(`Cancelled: ${event.artist} (${event.event_date}).`);
