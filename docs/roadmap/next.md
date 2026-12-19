# What's next

Agreed on December 16, 2026. In this order unless something changes.

## 1. Search that doesn't lean on Spotify

Spotify sometimes refuses the site's lookups. When it does, albums without a saved Spotify link can't be previewed, and some can't be matched on YouTube.

- Find the album and its song list through Apple first. The store search already does this, in the visitor's browser, for free. Built.
- Use Apple's song list to check YouTube matches at a Needle Drop, so the party works while Spotify is down. Built.
- Ask Spotify last, and only for its link. Never look albums up in bulk: that's what got the site blocked.
- Tried and skipped: MusicBrainz for Spotify links. It had one for 1 of 5 albums checked.

## 2. Listening helps the collecting

Changed December 16, 2026: YouTube is no longer a way to listen to your own records. Listening is there to help the collecting, not the other way round.

- Everyday listening is Spotify's own player. On a phone, a small "Open in Spotify" link takes you to the whole album in the Spotify app.
- The big "Play in the Spotify app" button is gone.
- YouTube stays only at a Needle Drop, filling in when Spotify can't. Radio, when it's built, is planned on YouTube too: decide that again before building it.

## 3. Crate Flip, and building your collection by swiping

Cataloging a shelf record by record is why many collectors never do it. Crate Flip makes it a game. See [crate-flip.md](crate-flip.md).

## 4. Fuller producer runs

Built. Dr. Dre's run left out Eminem, 50 Cent and The Game. The bar is now three or more songs produced on the album, checked against its credits (for Steve Albini, recorded). All twelve producer runs have had that check: 47 albums were added and one came off (Big Black's *Atomizer*, which Iain Burgess engineered). Albums with no cover of ours take Apple's when a run page or a Crate Flip card shows them.

Still worth a second look: Garbage's two albums (the band is credited, and Butch Vig is in it), Ummah tracks on A Tribe Called Quest albums, albums that only just reach three songs (*She's the Boss*, *Aaliyah*), and *Ys* and *Journal for Plague Lovers* for Albini.

## Later

- **Needle Drop.** Built and hidden. Open `/?try=party` to try it. It needs one real test first: a laptop, a friend's phone and three songs. Check that each song starts by itself and that full songs play, not previews.
- **Radio.** Stations that play from YouTube, with everyone hearing about the same thing at once.
- **Community runs.** The Hauls feed (Activity) and following friends are built.
- **Borrowed Tastes, a friends crate in Discover.** Replaces Surprise me (Rob, December 17, 2026). Built December 19, 2026 (`js/discover/borrowed.js`): your browser reads the crates of up to 12 friends you follow (newest 300 records each) from Discogs, keeps the albums that are on your Spotify playlists and that you don't own or want, and deals the most-owned first. Each card says whose crate it came from. Friends with a private Discogs crate are skipped and counted. Discover now has three crates: For you, Borrowed Tastes and the Legends mix.
- **Google sign-in.** Low priority.
- **A paid Backstage tier.** Much later, just an idea for now.
- **Covers.** 16 Platinum records only have a photo on Discogs, which shows it to signed-in visitors only.

## Rules that stay

- Never change `data/must-haves.json` without asking Rob.
- Show desktop and phone screenshots, and get an OK, before anything is published.
- Never change anyone's Discogs without their tap.
- No new dependencies, cost or upkeep without asking.
- Nobody's shelf goes in this repo.
- No counts like "12 of 100". Gold is only for things earned.
