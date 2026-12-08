-- One table holds every synced item (wordbook entries and watch history) for every user.
-- seq increases on every write so a client can ask "what changed since seq N?".
CREATE TABLE IF NOT EXISTS items (
  user TEXT NOT NULL,
  kind TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  seq INTEGER NOT NULL,
  PRIMARY KEY (user, kind, id)
);
CREATE INDEX IF NOT EXISTS items_user_seq ON items (user, seq);
