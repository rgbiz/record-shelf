# Going Gold

**https://goinggoldvinyl.com**

The old addresses, `rgbiz.github.io/record-shelf` and `goinggoldrecords.pages.dev`, send people there with their shelf, record or Jam link intact. The Cloudflare Pages project is still called `goinggoldrecords`.

A record shelf with three rooms: my crates, a record store, and the legends. The library and want list come from a public Discogs profile; `data/must-haves.json` holds five legends per genre. Own one and it gets its gold sticker.

- `config.json`: the Discogs username
- `data/must-haves.json`: the 27 genres and their five legends each, with the sources behind every pick. `hear` is the name streaming services use when it differs
- `data/extras.json`: Spotify ID and pressing for records outside the must-haves (crates come from Discogs tags), keyed by `Artist|Title`
- `data/pressings.json`: special pressings for anything in the store, keyed the same way
- `data/spotify.json`: the Spotify app's public Client ID. Never put a client secret here. Empty means no Connect Spotify button
- `scripts/sync.mjs`: runs every four hours in GitHub Actions and updates `data/library.json`. Needs a Discogs token in the `DISCOGS_TOKEN` repo secret
- `functions/`, `schema.sql`: the record party, which runs on Cloudflare Pages with a small D1 database bound as `DB`. Party data is deleted when a party ends, or after 12 hours
- `functions/auth/`, `functions/api/discogs/`, `lib/discogs.js`: Sign in with Discogs, live shelves and one-tap adds. Needs three secrets in Cloudflare: `DISCOGS_KEY`, `DISCOGS_SECRET` and `COOKIE_KEY` (any long random text)
- `functions/api/listen.js`, `lib/spotify.js`: finds each album on Spotify and YouTube, and saves the answer. Needs `SPOTIFY_SECRET` and `YOUTUBE_KEY` in Cloudflare
- Sign-in addresses: `https://goinggoldvinyl.com/auth/callback` in the Discogs app, `https://goinggoldvinyl.com/` in the Spotify app
- `.github/deploy/`: the locked tool that sends the site to Cloudflare. Needs a `CLOUDFLARE_API_TOKEN` repo secret, and is skipped without one

Full playback and most covers come from Spotify. The record store, single-song previews and the remaining covers come from Apple's free iTunes Search API. Pressings are drawn, not photographed.
