CREATE TABLE wishes (
	n INTEGER PRIMARY KEY,
	id TEXT NOT NULL UNIQUE,
	text TEXT NOT NULL,
	name TEXT NOT NULL,
	created_at TEXT NOT NULL,
	hidden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX wishes_wall ON wishes (n) WHERE hidden = 0;

-- `who` is a salted hash, only there so one person can't report a wish twice.
CREATE TABLE reports (
	wish_id TEXT NOT NULL,
	who TEXT NOT NULL,
	PRIMARY KEY (wish_id, who)
) WITHOUT ROWID;
