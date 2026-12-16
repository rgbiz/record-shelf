# Going Gold Vinyl

Own the legends. Go gold. A gamified-ish way to collect records: each genre has five Legends that guide what to get next, and owning one turns it gold.

**[goinggoldvinyl.com](https://goinggoldvinyl.com)**

- **Works with Discogs.** Sign in and your records file themselves into crates by genre. Add to your collection or wantlist with one tap.
- **Plays on a turntable.** Pick a record, drop the needle, and listen through Spotify's or YouTube's own player.
- **Runs and Platinum.** Own five records from a label, producer or award list for its badge, and hunt the rarest and strangest pressings.
- **Radio is coming.**

This is a fun side project, shared as is, with no promised support.

## Contributing

Ideas, fixes and better-sourced legends are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## How it works

The site is one page, `index.html`, with no framework and no dependencies. It runs on Cloudflare Pages.

- `data/must-haves.json`: the 27 genres and their five legends each, with the sources behind every pick. `hear` is the name streaming services use when it differs
- `data/runs.json`: runs. Any five records from one earn its badge. A label run counts every record on that label (`label` is a pattern), the others count the albums listed
- `data/platinum.json`: rare pressings. `kind` is `scarce` (1,000 copies or fewer, or withdrawn) or `odd` (nothing else is like it), and `rare` says why in a few words. `match` is what Discogs calls that pressing, `pressed` is its year
- `data/extras.json`: Spotify IDs and covers for some records outside the legends, and colored pressings to show on the turntable, keyed by `Artist|Title`
- `data/spotify.json`: the Spotify app's public Client ID. Never put a client secret here
- `functions/`, `lib/`: the server parts. Sign in with Discogs, Jam pages, and finding each album on Spotify and YouTube
- `SOON` in `index.html`: Jam and Digital are built but hidden, because Spotify only lets a few people connect. The fuller Digital is on the `digital-later` branch
- `schema.sql`: the small D1 database, bound as `DB`. Jam pages are deleted when they close, or after 12 hours. A host's crates go along with their Jam and are deleted with it. Nobody else's are ever saved.
- `scripts/check.mjs`: the check that runs on every pull request
- `.github/deploy/`: the locked tool that sends the site to Cloudflare

### Running your own

Fork it, connect your own Cloudflare account, and create your own Discogs and Spotify apps. Set `data/spotify.json` to yours, and change the address, project and account names in `index.html` and `.github/workflows/site.yml`.

| Where | Name | For |
| --- | --- | --- |
| Cloudflare | `DISCOGS_KEY`, `DISCOGS_SECRET` | Sign in with Discogs |
| Cloudflare | `COOKIE_KEY` | Encrypting sign-ins. Any long random text |
| Cloudflare | `SPOTIFY_SECRET` | Finding albums on Spotify |
| Cloudflare | `YOUTUBE_KEY` | Finding albums on YouTube |
| GitHub | `CLOUDFLARE_API_TOKEN` | Publishing |

Sign-in addresses: `https://your-domain/auth/callback` in the Discogs app, and `https://your-domain/` in the Spotify app.

The old addresses, `rgbiz.github.io/record-shelf` and `goinggoldrecords.pages.dev`, send people to the new one with their link intact.

## License

The code is [MIT](LICENSE). That doesn't cover the music, album covers, or data from Discogs, Spotify, YouTube, Apple and others, which belong to their owners. Going Gold Vinyl isn't affiliated with or endorsed by any of them.
