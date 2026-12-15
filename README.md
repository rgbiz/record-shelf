# Dead Wax

A record shelf. The library comes from a public Discogs collection; `data/must-haves.json` holds five must-have albums per genre. Own one and its slot gets stamped.

- `config.json`: the Discogs username
- `data/must-haves.json`: genres, albums and pressings
- `data/extras.json`: Spotify ID and pressing for records outside the must-haves, keyed by Discogs master ID
- `scripts/sync.mjs`: runs daily in GitHub Actions and updates `data/library.json`

Covers and playback come from Spotify. Pressings are drawn, not photographed.
