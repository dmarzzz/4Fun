-- One row per page view. visitor is a salted hash of address and browser that changes every UTC day; the address is not kept.
-- via: tag (?ref=, ?utm_source=, and /x or /ig), referer (an outside site), own (from another of his pages) or direct.
-- seconds: how long the page was on screen. NULL when the browser never said, and always on notes, which runs no scripts.
CREATE TABLE views (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  visitor TEXT NOT NULL,
  site TEXT NOT NULL,
  page TEXT NOT NULL,
  title TEXT,
  ref TEXT,
  via TEXT NOT NULL,
  referer TEXT,
  country TEXT,
  phone INTEGER NOT NULL DEFAULT 0,
  ua TEXT,
  seconds INTEGER
);
CREATE INDEX views_at ON views (at);
CREATE INDEX views_visitor ON views (visitor);

-- One row per click on a link, button or picture.
CREATE TABLE presses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  view TEXT NOT NULL,
  label TEXT NOT NULL,
  href TEXT
);
CREATE INDEX presses_view ON presses (view);

INSERT INTO views (id, at, visitor, site, page, ref, via, referer, country, ua)
  SELECT 'click-' || id, at, 'click-' || id, CASE WHEN instr(page, '/') > 0 THEN substr(page, 1, instr(page, '/') - 1) ELSE page END,
    page, ref, CASE via WHEN 'referer' THEN 'referer' ELSE 'tag' END, referer, country, ua FROM clicks;
DROP TABLE clicks;
