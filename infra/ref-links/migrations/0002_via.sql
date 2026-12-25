-- How the arrival was recognised: link (/x, /ig), tag (?ref=, ?utm_source=) or referer (ref is the outside site's host).
ALTER TABLE clicks ADD COLUMN via TEXT NOT NULL DEFAULT 'link';
