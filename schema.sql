-- Jam pages. Everything in these two tables is deleted when the Jam ends or expires.
CREATE TABLE IF NOT EXISTS parties(id TEXT PRIMARY KEY,key TEXT NOT NULL,jam TEXT NOT NULL,shelf TEXT NOT NULL,now TEXT,seen INTEGER NOT NULL,ends INTEGER NOT NULL,approve INTEGER NOT NULL DEFAULT 0,cap INTEGER NOT NULL DEFAULT 0,paused INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS asks(n INTEGER PRIMARY KEY AUTOINCREMENT,party TEXT NOT NULL,who TEXT NOT NULL,name TEXT NOT NULL,song TEXT NOT NULL,artist TEXT NOT NULL,state TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS asks_party ON asks(party);
-- Which YouTube videos make up an album, so each one is only searched for once. Rechecked monthly.
CREATE TABLE IF NOT EXISTS tubes(album TEXT PRIMARY KEY,vids TEXT NOT NULL,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS used(day TEXT PRIMARY KEY,n INTEGER NOT NULL);
-- A host's crates, for one Jam. Deleted when the Jam ends, or after six hours without a refresh.
CREATE TABLE IF NOT EXISTS shelves(name TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL,ends INTEGER NOT NULL);

-- Albums someone saved to Digital, kept with their Discogs name until they delete them.
CREATE TABLE IF NOT EXISTS digital(name TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL);
