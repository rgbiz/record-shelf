# Going Gold Vinyl

**A community for record collectors, built on top of Discogs.** Think of it as the Bluesky of record collecting.

**[goinggoldvinyl.com](https://goinggoldvinyl.com)**

Discogs already has the world's best record database. Going Gold Vinyl makes something new from it: a place to show off your collection, see what friends are spinning, chase Legends and label runs together, and find your next record through people you trust.

Think pulling a holographic Pokémon card and showing it off at lunch, but for records.

## Wherever you're starting from, there's a way in

- **Already on Discogs and love it?** Connect, and your collection comes to life, filed into crates by genre.
- **Never put your shelf on Discogs because it's too much work?** Unbox makes it simple: snap your shelf, run our prompt through any AI that reads photos, and paste back the list. You check what it found, then add it to Discogs in one go.
- **Never thought about sharing your collection?** Here's your chance. Follow friends and see who's into the same stuff.
- **Small collection, or none yet?** Bring a Spotify playlist and spin its albums until one feels worth owning. That might be your first record.

## What you can do today

- **Show it off.** Everyone gets a profile at `/u/<discogs-name>` with their hauls, what they're spinning, and the runs they've certified gold. Every record has its own link that shares well in Slack and messages.
- **See what friends spin.** Follow people (one way, like a bookmark). Activity shows hauls, certifications and spins from you and the people you follow. Profiles and spins can be private.
- **Spin on a turntable or Spotify.** Drop the needle on a record you're playing at home, or listen through Spotify's own player. Nobody connects Spotify.
- **Chase Legends and runs.** Each genre has five Legends to guide what to get next. Own five records from a label, producer or award list and that run is certified gold. A Grail is the rarest or strangest pressing of an album (a Scarce or Novelty pressing). Albums with a Grail get a rainbow dashed outline; own the Grail pressing itself and it gets the full rainbow aura.
- **Find your next record.** Flip through Discover crates, or For you (albums from your Spotify playlists you don't own yet). Every album has a page with its songs, and its pressings and credits once you connect Discogs.
- **Your Discogs stays yours.** Add to your collection or wish list, or take a record off, with one tap. Nothing changes on your Discogs unless you tap.
- **Coming later.** Needle Drop, where your laptop plays and friends add picks from their phones (try it at `/?try=party`).

## Open source

It's open source, so the community can shape it too. Code, ideas and bug reports are all welcome: start with [CONTRIBUTING.md](CONTRIBUTING.md). It's a side project, shared as is, so replies can take a while.

## How it works

The front end is plain HTML, CSS and JavaScript, with no framework and no npm dependencies. The one piece of outside code, a barcode reader for shopping mode on iPhone, is copied into `vendor/` once with its license and checked so it can't change (see `vendor/README.md`). The server parts are Cloudflare Pages Functions with a small D1 database. Nothing to build.

### Where things live

`index.html` is the page itself: the markup, the share tags, and the list of style and script files in the order they load.

The scripts are plain `<script>` files, not modules. They share one global scope and run top to bottom in the order `index.html` lists them, so a file can use anything from the files above it while it loads, and anything at all inside a function that runs later. Keep `js/core/start.js` last: it loads the data and starts the app. Styles work the same way: later files win ties, so keep their order too.

- `js/components/`, `css/components/`: pieces used in more than one place, each in its own file
  - `vinyl.js`: draws a record and its label
  - `share.js`, `share.css`: every share button: the phone's share sheet, or the link copied
  - `record-card.js`, `record-card.css`: a record in a grid, with its cover, tag and gold front
  - `crate.js`, `crate.css`: a crate you flip through, record by record
  - `popover.js`: the mark icons and the small popover they open
  - `grail.js`, `grail.css`: the Grail popover, the swap sheet and the rainbow ring
  - `mini-player.js`, `mini-player.css`: the mini player at the bottom
  - `action-buttons.css`: the Own it, Want it, Pass and Spin buttons
  - `you-and.js`, `you-and.css`: You & them on someone else's profile: the records you both own (Common ground) and theirs on your wish list (Want it), worked out in your browser and kept nowhere
  - `buy-discogs.js`, `buy-discogs.css`: the Buy on Discogs button (Sell on Discogs on records you own), on every album page, crate card and the record that's playing
  - `hamburger.js`, `hamburger.css`: the phone menu: on small screens the top bar keeps the logo, the name and Turntable or Spotify, and its other buttons fold into one menu
- `js/core/`: helpers, shared state, settings, page addresses (`routes.js`), every page (`rooms.js`) and startup (`start.js`)
- `js/player/`, `css/player/`: the turntable, Spotify, Turntable or Spotify, and Spinning now
- `js/home/`, `css/home/`: the one-page home, Collect rows, playlists and the start screen
- `js/discover/`, `css/discover/`: Discover, Crate Flip and the swipe deck
- `js/album/`, `css/album/`: the album page
- `js/collect/`, `css/collect/`: runs, the wall, gold plaques and Digital
- `js/friends/`, `css/friends/`: profiles, the profile card and the feed
- `js/hauls/`, `css/hauls/`: Unbox and hauls
- `js/discogs/`: signing in with Discogs and keeping your shelf in step
- `js/party/`, `css/party/`: Needle Drop
- `js/search/`: search and the top bar

- `data/must-haves.json`: the 27 genres and their five legends each, with the sources behind every pick. `hear` is the name streaming services use when it differs
- `data/runs.json`: runs. Any five records from one get it certified. A label run counts every record on that label (`label` is a pattern), the others count the albums listed
- `data/platinum.json`: Grail pressings (file name kept). `kind` is `scarce` (Scarce pressing: 1,000 copies or fewer, or withdrawn) or `odd` (Novelty pressing: nothing else is like it), and `rare` says why in a few words. `match` is what Discogs calls that pressing, `pressed` is its year
- `data/extras.json`: Spotify IDs and covers for some records outside the legends, and colored pressings to show on the turntable, keyed by `Artist|Title`
- `functions/`, `lib/`: the server parts. Sign in with Discogs, search (Spotify first, then Discogs), album songs and pressings, reading public Spotify playlists, Digital, friends and profiles, share cards, and Needle Drops
- `schema.sql`: the small D1 database, bound as `DB`. What it keeps:
  - **Profiles:** a Discogs name, its Discogs picture, whether it's private, and the last 30 hauls (album names and covers only).
  - **Follows:** who follows whom. Nobody is told and nobody has to say yes.
  - **Spinning:** what each person is spinning now, what they spun last, and their last 30 spins, unless they turn sharing off.
  - **Digital:** each signed-in person's pasted playlist links and the albums from them. Spotify's public album info only.
  - **Lookups:** what Spotify and Discogs said about an album (and YouTube, only for the hidden Needle Drop), so each one is only asked once. Most are asked again after a week.
  - **Needle Drops:** the line of picks and guests' first names. A host's crates are never copied: if their Discogs collection is public, guests' phones read it straight from Discogs. All of it is deleted when the party ends, or after 12 hours.
  - Nobody's crates are kept outside a party. They come straight from Discogs each time.
- `scripts/check.mjs`: the check that runs on every pull request
- `tests/`: fuller tests, run by hand with `node tests/run.mjs`. They need Playwright on your machine and use made-up shelves and stand-in players
- `docs/discover-signals.md`: how Discover learns your taste, in one rule and one table
- `docs/roadmap/`: what's planned. Start with `next.md`
- `.github/deploy/`: the locked tool that sends the site to Cloudflare

### Running your own

Fork it, connect your own Cloudflare account, and create your own Discogs and Spotify apps. Set `CLIENT` in `lib/spotify.js` to yours, and change the address, project and account names in `index.html`, `js/party/spin-party.js` and `.github/workflows/site.yml`.

| Where | Name | For |
| --- | --- | --- |
| Cloudflare | `DISCOGS_KEY`, `DISCOGS_SECRET` | Sign in with Discogs, and pressings |
| Cloudflare | `COOKIE_KEY` | Encrypting sign-ins. Any long random text |
| Cloudflare | `SPOTIFY_SECRET` | Search, album songs and reading playlists |
| Cloudflare | `YOUTUBE_KEY` | Optional. Only the hidden Needle Drop uses it, when Spotify can't play a song |
| GitHub | `CLOUDFLARE_API_TOKEN` | Publishing |

Sign-in addresses: `https://your-domain/auth/callback` in the Discogs app. The Spotify app needs no sign-in address, because nobody signs in to it.

The old addresses, `rgbiz.github.io/record-shelf` and `goinggoldrecords.pages.dev`, send people to the new one with their link intact.

## License

The code is [MIT](LICENSE). That doesn't cover the music, album covers, or data from Discogs, Spotify, YouTube, Apple and others, which belong to their owners. Going Gold Vinyl isn't affiliated with or endorsed by any of them.
