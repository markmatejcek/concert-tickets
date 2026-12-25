// SQLite setup using Node's built-in sqlite module (no npm packages needed).
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync(path.join(__dirname, 'tickets.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    artist      TEXT    NOT NULL,
    venue       TEXT    NOT NULL,
    city        TEXT    NOT NULL,
    event_date  TEXT    NOT NULL,  -- ISO 8601, e.g. 2027-02-14T20:00
    price       REAL    NOT NULL,
    image_url   TEXT    NOT NULL,
    description TEXT    NOT NULL,
    status      TEXT    NOT NULL DEFAULT 'scheduled'
                CHECK (status IN ('scheduled', 'cancelled')),
    cancelled_at TEXT              -- ISO 8601 time the event was cancelled
  )
`);

// CREATE TABLE IF NOT EXISTS leaves an older tickets.db as it was, so add
// any column it is missing.
const columns = new Set(db.prepare('PRAGMA table_info(events)').all().map((c) => c.name));
if (!columns.has('status')) {
  db.exec(`ALTER TABLE events ADD COLUMN status TEXT NOT NULL DEFAULT 'scheduled'
           CHECK (status IN ('scheduled', 'cancelled'))`);
}
if (!columns.has('cancelled_at')) {
  db.exec('ALTER TABLE events ADD COLUMN cancelled_at TEXT');
}

// Placeholder data: made-up artists and venues, images from picsum.photos.
const seed = [
  ['The Velvet Static', 'Marrow Hall', 'Portland, OR', '2027-01-15T20:00', 45.0,
    'A wall of fuzzed-out guitars and hazy harmonies from the shoegaze revivalists.'],
  ['Juniper & The Low Tide', 'The Lantern Room', 'Austin, TX', '2027-01-22T19:30', 32.5,
    'Folk-rock storytelling with a five-piece string section.'],
  ['Neon Cartographers', 'Glasshouse Arena', 'Chicago, IL', '2027-02-05T21:00', 68.0,
    'Synth-pop with a full light show built around hand-drawn maps.'],
  ['Mara Quell', 'Cobalt Theatre', 'Denver, CO', '2027-02-14T20:00', 55.0,
    'An intimate Valentine\'s night of piano ballads and new material.'],
  ['Iron Orchard', 'The Foundry', 'Pittsburgh, PA', '2027-02-27T20:30', 40.0,
    'Heavy riffs and harmonica. Earplugs recommended.'],
  ['Saffron Satellite', 'Bluewater Pavilion', 'San Diego, CA', '2027-03-08T18:00', 75.0,
    'Psychedelic soul on an open-air stage by the bay.'],
  ['Clara & The Compass', 'Old Mill Ballroom', 'Nashville, TN', '2027-03-19T19:00', 38.0,
    'Americana trio touring their second record.'],
  ['Hollow Frequency', 'Underpass Club', 'Brooklyn, NY', '2027-04-02T22:00', 28.0,
    'Late-night electronic set with live drums.'],
  ['Paper Lantern Orchestra', 'Riverside Amphitheater', 'Minneapolis, MN', '2027-04-17T19:30', 52.0,
    'A twelve-piece chamber-pop ensemble playing under the stars.'],
  ['Static Bloom', 'The Echo Vault', 'Seattle, WA', '2027-05-01T21:00', 35.0,
    'Dream-pop duo celebrating the release of their debut album.'],
];

// Add any seed event that isn't in the database yet, so an existing
// tickets.db also picks up events added to this list later.
const exists = db.prepare('SELECT 1 FROM events WHERE artist = ? AND event_date = ?');
const insert = db.prepare(`
  INSERT INTO events (artist, venue, city, event_date, price, image_url, description)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
for (const [artist, venue, city, date, price, description] of seed) {
  if (exists.get(artist, date)) continue;
  const slug = artist.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  insert.run(artist, venue, city, date, price,
    `https://picsum.photos/seed/${slug}/800/500`, description);
}

module.exports = db;
