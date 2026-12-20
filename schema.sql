-- Needle Drops. Everything in these two tables is deleted when the party ends, or after 12 hours.
CREATE TABLE IF NOT EXISTS spins(id TEXT PRIMARY KEY,key TEXT NOT NULL,shelf TEXT NOT NULL,now TEXT,seen INTEGER NOT NULL,ends INTEGER NOT NULL,cap INTEGER NOT NULL DEFAULT 2);
CREATE TABLE IF NOT EXISTS picks(n INTEGER PRIMARY KEY AUTOINCREMENT,party TEXT NOT NULL,who TEXT NOT NULL,name TEXT NOT NULL,song TEXT NOT NULL,artist TEXT NOT NULL,album TEXT NOT NULL,year INTEGER,cover TEXT NOT NULL,uri TEXT NOT NULL,ms INTEGER NOT NULL,round INTEGER NOT NULL,ord REAL NOT NULL,state TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS picks_party ON picks(party,state);
-- Which YouTube videos make up an album, so each one is only searched for once. Rechecked monthly. Spotify answers are kept here for a week.
CREATE TABLE IF NOT EXISTS tubes(album TEXT PRIMARY KEY,vids TEXT NOT NULL,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS used(day TEXT PRIMARY KEY,n INTEGER NOT NULL);
-- Each signed-in person's Digital library: albums from playlists they pasted, the playlist links, and records saved to Digital. Spotify's public album info only.
CREATE TABLE IF NOT EXISTS digital(name TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL);
-- Friends. A profile is a Discogs name, its Discogs picture, whether it's private, and recent hauls (album names and covers only).
-- Following is one way, like a bookmark: nobody is told and nobody has to say yes. Everyone who joins follows the founder (hellobiz) and is followed back. Deleting a row here never touches Discogs.
CREATE TABLE IF NOT EXISTS profiles(name TEXT PRIMARY KEY,avatar TEXT NOT NULL DEFAULT '',private INTEGER NOT NULL DEFAULT 0,hauls TEXT,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS follows(who TEXT NOT NULL,whom TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(who,whom));
CREATE INDEX IF NOT EXISTS follows_whom ON follows(whom);
-- Blocks: who blocked whom. Neither can follow the other until it's undone. The friends API also creates it if it's missing.
CREATE TABLE IF NOT EXISTS blocks(who TEXT NOT NULL,whom TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(who,whom));
-- What someone is spinning now, what they spun last, and their last 30 spins for Activity. The friends API also creates it if it's missing.
CREATE TABLE IF NOT EXISTS spinning(name TEXT PRIMARY KEY,share INTEGER NOT NULL DEFAULT 1,cur TEXT,prev TEXT,log TEXT,at INTEGER NOT NULL);
-- Each public profile's link card: a 1200 by 630 JPEG (base64) that the owner's browser drew, with the picture and design it was drawn from.
-- The friends API also creates it if it's missing. Deleted when the profile goes private or is deleted.
CREATE TABLE IF NOT EXISTS cards(name TEXT PRIMARY KEY,img TEXT NOT NULL,avatar TEXT NOT NULL DEFAULT '',v INTEGER NOT NULL,at INTEGER NOT NULL);
-- Swipes from Home's crates under an anonymous ID made in the visitor's browser (never a Discogs name), for learning which records go together.
-- Taste profile > Start over deletes every row for that ID. The taste API also creates it if it's missing.
CREATE TABLE IF NOT EXISTS taste(who TEXT NOT NULL,album TEXT NOT NULL,k TEXT NOT NULL,w TEXT NOT NULL,at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS taste_who ON taste(who);
-- Each profile's past Discogs days for Activity (functions/api/friends), and when the daily Discogs check last ran (functions/api/daily).
CREATE TABLE IF NOT EXISTS pastdays(name TEXT PRIMARY KEY,days TEXT NOT NULL,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS jobs(k TEXT PRIMARY KEY,at INTEGER NOT NULL);
