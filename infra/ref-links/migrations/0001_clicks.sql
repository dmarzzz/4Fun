-- One row per click on a ref link. No IP address is kept. Link-preview bots are stored too; tell them apart by ua.
CREATE TABLE clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  ref TEXT NOT NULL,
  page TEXT NOT NULL,
  referer TEXT,
  country TEXT,
  ua TEXT
);
