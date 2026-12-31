CREATE TABLE reactions (
	wish_id TEXT NOT NULL,
	who TEXT NOT NULL,
	emoji TEXT NOT NULL,
	PRIMARY KEY (wish_id, who)
) WITHOUT ROWID;
