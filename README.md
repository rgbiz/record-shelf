# Going Gold Vinyl

Own the legends. Go gold. A gamified-ish way to collect records: each genre has five Legends that guide what to get next, and owning one turns it gold.

**[goinggoldvinyl.com](https://goinggoldvinyl.com)**

- **Works with Discogs.** Sign in and your records file themselves into crates by genre. Add to your collection or wish list, or take a record off, with one tap. Nothing changes on your Discogs unless you tap.
- **Plays on a turntable.** Pick a record, drop the needle, and listen through Spotify's own player. Nobody connects Spotify. On a phone, Open in Spotify takes you to the whole album in the Spotify app.
- **Legends, Runs and Platinum.** Own five records from a label, producer or award list to get it certified gold. Platinum is the rarest and strangest pressings: own any copy of an album that has a Platinum pressing and it glows.
- **Album pages.** Every album has its own page with its songs from Spotify (Apple fills in). Sign in with Discogs to see its pressings, with prices, and its credits.
- **Unbox and Hauls.** Snap your shelf, copy our prompt into any AI that reads photos, and paste back the list it gives you. You check the haul, then add it to Discogs. Records you mark in Discover wait in Unsaved until you send them. Each batch becomes a haul.
- **Discover and Digital.** Flip through For you (albums from your Spotify playlists you don't own yet) or the Legends mix. Paste a public Spotify playlist into Digital to spin its albums and find what's worth owning on vinyl.
- **Friends.** Everyone has a profile at `/u/<discogs-name>`. Following is one way, like a bookmark. Together > Friends finds people, and Activity shows hauls and certifications from you and who you follow. Profiles can be private.
- **Shares well.** Every record has its own link, with its cover and story on the card in Slack and messages.
- **Coming later.** Spin Party, where your laptop plays and friends add picks from their phones (try it at `/?try=party`), and Radio.

This is a fun side project, shared as is, with no promised support.

## Contributing

Ideas, fixes and better-sourced legends are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## How it works

The site is one page, `index.html`, with no framework and no dependencies. It runs on Cloudflare Pages.

- `data/must-haves.json`: the 27 genres and their five legends each, with the sources behind every pick. `hear` is the name streaming services use when it differs
- `data/runs.json`: runs. Any five records from one get it certified. A label run counts every record on that label (`label` is a pattern), the others count the albums listed
- `data/platinum.json`: rare pressings. `kind` is `scarce` (1,000 copies or fewer, or withdrawn) or `odd` (nothing else is like it), and `rare` says why in a few words. `match` is what Discogs calls that pressing, `pressed` is its year
- `data/extras.json`: Spotify IDs and covers for some records outside the legends, and colored pressings to show on the turntable, keyed by `Artist|Title`
- `functions/`, `lib/`: the server parts. Sign in with Discogs, search (Spotify first, then Discogs), album songs and pressings, reading public Spotify playlists, Digital, friends and profiles, share cards, and Spin Parties
- `schema.sql`: the small D1 database, bound as `DB`. What it keeps:
  - **Profiles:** a Discogs name, its Discogs picture, whether it's private, and the last 30 hauls (album names and covers only).
  - **Follows:** who follows whom. Nobody is told and nobody has to say yes.
  - **Digital:** each signed-in person's pasted playlist links and the albums from them. Spotify's public album info only.
  - **Lookups:** what Spotify, Discogs and YouTube said about an album, so each one is only asked once. Most are asked again after a week.
  - **Spin Parties:** the line of picks and guests' first names. A host's crates go along with their party. All of it is deleted when the party ends, or after 12 hours.
  - Nobody's crates are kept outside a party. They come straight from Discogs each time.
- `scripts/check.mjs`: the check that runs on every pull request
- `tests/`: fuller tests, run by hand with `node tests/run.mjs`. They need Playwright on your machine and use made-up shelves and stand-in players
- `docs/roadmap/`: what's planned. Start with `next.md`
- `.github/deploy/`: the locked tool that sends the site to Cloudflare

### Running your own

Fork it, connect your own Cloudflare account, and create your own Discogs and Spotify apps. Set `CLIENT` in `lib/spotify.js` to yours, and change the address, project and account names in `index.html` and `.github/workflows/site.yml`.

| Where | Name | For |
| --- | --- | --- |
| Cloudflare | `DISCOGS_KEY`, `DISCOGS_SECRET` | Sign in with Discogs, and pressings |
| Cloudflare | `COOKIE_KEY` | Encrypting sign-ins. Any long random text |
| Cloudflare | `SPOTIFY_SECRET` | Search, album songs and reading playlists |
| Cloudflare | `YOUTUBE_KEY` | Optional. Only the hidden Spin Party uses it, when Spotify can't play a song |
| GitHub | `CLOUDFLARE_API_TOKEN` | Publishing |

Sign-in addresses: `https://your-domain/auth/callback` in the Discogs app. The Spotify app needs no sign-in address, because nobody signs in to it.

The old addresses, `rgbiz.github.io/record-shelf` and `goinggoldrecords.pages.dev`, send people to the new one with their link intact.

## License

The code is [MIT](LICENSE). That doesn't cover the music, album covers, or data from Discogs, Spotify, YouTube, Apple and others, which belong to their owners. Going Gold Vinyl isn't affiliated with or endorsed by any of them.
