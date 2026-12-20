# How Discover learns your taste

Settled by Rob on Dec 20, 2026. If you change any number here, change the code and this page together.

## The one rule

**Tell us what you like by owning, wanting, listening or sharing. Skipping is free. Only a quick flick or "Not for me" counts against a record.**

This is only for Discover (the Home feed). Everywhere else on the site, only owning and wanting a record count.

## What each move teaches

| What you do | How strongly it counts | What else happens |
|---|---|---|
| **Own it** | Strongest yes | Goes into your picks as owned |
| **Want it** (button or double-tap the cover) | Strong yes | Goes into your picks as wanted |
| **Listen for 10 seconds** (preview playing, sound on) | Strong yes, the same as Want it | Nothing goes into your picks. Counts once per record per visit |
| **Share** | Strong yes, a little under Want it | Counts once per record |
| Open the album page, play it, or put it on the turntable | Light yes | Counts once per record per visit |
| **Swipe on after a look** (2 seconds or more, or after listening or opening it) | Nothing | The record can come back after 30 days |
| **Flick past fast** (under 2 seconds, nothing tapped, no listen) | Small no | The record stays out for 180 days. It never hides the artist |
| **Not for me** | Strong no, as strong as Own it is a yes | The record never comes back |

Example: you hear 10 seconds of a song you love but wouldn't buy on vinyl, then swipe on. The listen teaches us you like it, and the swipe costs nothing.

## The exact numbers

Each move adds to a running score for the record's artist, its styles, its genre, any runs it's on, and its era (decade). Discogs' broad genres (Rock, Electronic and the like) count at 0.3 of a style.

| Move | Artist | Styles | Genre | Runs | Era |
|---|---|---|---|---|---|
| Own it | +3 | +1 | +1 | +2 | +1 |
| Want it | +1.5 | +0.6 | +0.5 | +1 | +0.6 |
| Listen 10 seconds | +1.5 | +0.6 | +0.5 | +1 | +0.6 |
| Share | +1.2 | +0.5 | +0.4 | +0.8 | +0.5 |
| Light yes (album page, play, turntable) | +0.5 | +0.3 | | | +0.3 |
| Swipe on after a look | 0 | 0 | 0 | 0 | 0 |
| Flick past fast | -1 | adds 1 to a "passes in a row" count | | | adds 1 to a "passes in a row" count |
| Not for me | -3 | -1 | | | -0.5 |

After 5 flicks in a row in the same style (or era), that style starts easing off. One yes in that style resets the count.

## Where it lives in the code

- `js/discover/feed.js`: the feed itself. `FD_FLICK` (2 seconds) and `fdLand` decide between a flick and a free skip. `fdHear` starts the 10-second listen timer. `fdMark` handles the buttons.
- `js/discover/for-you.js`: the scores. `fyHear` (listen), `fySkip` and `FY_SKIP` (free skip, 30 days), `fyMark` (styles and eras for own, want and flick), `fyNo` (Not for me), `fyShare`, `fyLike` (light yes), `FY_EASE` (5 in a row), `FY_BACK` (180 days).
- `js/discover/discover.js`: `flipMark` adds the artist, genre and run scores for own, want and flick. A Home flick passes `soft`, so it never hides the artist the way two crate passes do.
- `functions/api/taste.js`: saves each move under an anonymous ID, never your Discogs name, so the site can later learn "people who want X also want Y".
- `js/components/taste-start.js`: the start screen (below).
- `tests/for-you.mjs`: checks that a listen counts like Want it, that a free skip changes nothing, and that a skipped record comes back after 30 days.

Everything except the anonymous log stays in your own browser. Settings can wipe it.

## Starting out: the start screen and one sharper round (Dec 20, 2026)

**The rule: every tap here and every swipe after turns the same dials: genre, sub-genre (Discogs styles), decade, and the artist.** The picks only set where the dials start.

**Who sees it.** Someone Discover knows nothing about: no playlist, no Discogs records, fewer than 10 records owned or wanted, and no swipes yet. It's tap only and Skip is always there. Anyone can redo it from Taste profile ("Pick your genres and decades again", which opens `/discover?start=1`).

**Round 1, the start screen.** Pick 1 to 5 genres (the 27 genre crates; Rob, Dec 20: 3 was too few). Then a second screen, **Who do you like?**: about 9 artists per genre picked, spread across its sub-genres (from the starter shelf), shown as album covers. A genre can hand-pick its tiles instead (`tile` in data/starters.json, in list order): country does, newest first, after Rob found its picks dated (Dec 20: Morgan Wallen, Zach Bryan, Luke Combs, Jelly Roll, Chris Stapleton, Lainey Wilson, Shania Twain, Carrie Underwood, Dolly Parton). No tile without a picture: covers start loading at the first genre tap, a tile still waiting is a plain grey square, and an artist with no cover anywhere (Garth Brooks isn't on Apple Music or Spotify) gives their spot to the next one. Rob, Dec 20: people know artists, not sub-genre labels, and one artist tells us the sub-genre and the era at once. "Add an artist" (Apple's search) finds anyone else, and that album joins the first records. Above each genre's artists sits a decade row (Rob, Dec 20), like a filter: Mix, the default, is the tiles above; tapping a decade swaps the artists not picked for that decade's, and picked artists keep their spots. Tap Mix (or the decade again) to go back. The decade artists are saved in data/starters.json (about 9 per decade per genre; `dec` records join Discover only for the decade tapped); a chip shows when a genre has 6+ artists from that decade, and the row only with 2+ such decades. A decade tapped counts like a decade pick (+1.5 on that era), so the old Decades section at the bottom is gone. With more than one genre picked, the first records take turns between them, so a fifth genre doesn't wait until record 7.

**Then one taste card in the feed.** About 10 records in, once, for someone who isn't known yet: "Getting closer", showing what Discover thinks they're into so far, with Looks right, Add your own and Tune it. It replaced the old round-2 chips on Dec 20, 2026 (Rob: they asked decades again, after the artists already told us, and showed styles that didn't fit the picks). See Taste card below.

**Two bars (Rob, Dec 20: a collection can undersell someone's taste).**
- *Enough* skips the start screen: 25 albums from Spotify playlists (counted in albums, not playlists), or 25 records owned, wanted or picked (Discogs and Unsaved), or 25 strong yeses (those plus 10-second listens and shares).
- *Known* stops the "Getting closer" card: enough, **and** at least 3 sub-genres across everything Discover has learned.
- Someone who skipped the start screen and still isn't known gets the same card, about 10 records in.
- The numbers are `TS_ALB`, `TS_REC`, `TS_YES` and `TS_SPREAD` in taste-start.js.

| Tap | Genre | Styles | Era |
|---|---|---|---|
| A genre | +2 (same as a genre "yes" in the genre mix) | +0.4 on each of its sub-genres' styles | |
| A decade tapped in a genre's row | | | +1.5 on that era |
| An artist tile | | +1.2 on each of that record's styles, and +2 on the artist (like a Want it) | +2 |
| An artist added by search | | +2 on the artist | +2 |
| Skip | nothing | nothing | nothing |

Artists tapped or added on the start screen get a lift in the first 10 records, so they show up early. Each artist tapped or added also brings **similar artists** (Rob, Dec 20: the starter shelf alone was far too thin; pop had 4 records from 1990 to 2010): `functions/api/similar.js` asks ListenBrainz (open data, free) who people who play that artist also play, and Spotify for up to 3 albums by each of the top 12. The lookup starts on the tap, answers are kept 30 days, and those albums join the first records with a smaller lift. The tapped artists' own albums come from Tune's artist lookup (`tuArt` in tune.js), the same one Add uses. In those first records, anything outside the decades of the artists tapped sinks (the tapped artists themselves excepted), so Britney and Gaga mean '90s and 2000s pop. **The first 10 records** (15 when artists were tapped or added) come only from the genres picked, those artists and artists like them (their Legends, the starter shelf and new albums in that genre on Apple's charts), with no "something different" surprises and no penalty for the same genre twice in a row. After that, a picked genre still gets a much smaller repeat penalty than other genres.

**The starter shelf** (`data/starters.json`): 341 well-known records, about 12 per genre, spread across the decades, each tagged with its sub-genres, so someone new sees names they know first. It's in the pool for the genres picked, or every genre for someone unknown who skipped. Covers come from Apple Music in the browser. It counts toward nothing else on the site.

**Also changed:** a record's genre now counts on every record (0.5), not only on records with no styles. Before, a genre pick barely moved styled records.

Code: `js/components/taste-start.js` (`tsNeed`, `tsApply`, `tsKnown`, `tsPool`, `tsR2Due` for when the Getting closer card shows), `data/start.json` (top genres, and the sub-genres the artist tiles spread across), `js/discover/for-you.js` (`fyNext`: `TSG`, `early`), `js/discover/feed.js` (`fdMore` slots in round 2). Tests: `tests/for-you.mjs`, `tests/taste-tiles.mjs`.

## Tune your taste (Dec 20, 2026)

**The rule: "More of" shows it a lot more, "Less of" mostly stops it, and either holds until you change it.** Your swipes keep learning on top, and nothing gets wiped.

It works like Instagram's "Your algorithm" screen. It's the top of the Taste profile, and the **Tune** button on top of Discover's cards opens the same panel in a sheet, so you can change it while you swipe (with a link to the full Taste profile).

- **The line on top:** "Lately you've been into post-hardcore, emo and 2000s records", from your two strongest sub-genres and your strongest decade.
- **What you want more of:** the sub-genres (or Discogs styles) and decade Discover already sees in you, strongest first; then the ones you set yourself, with a pencil; then up to 3 "+" suggestions, nearby sub-genres from the genres you lean to; then **Add**.
- **What you want less of:** the ones you set, with a pencil, then **Add**.
- **Tap a chip:** More of this, Less of this, or Remove (back to whatever your swipes say). A chip sits in one list only.
- **Add:** type anything (a style, a decade or an artist Discover can deal), or tap a genre, then its sub-genres, then decades, like the start screen.
- **Start over** is still there, as a small link under the panel.

| Setting | What it does to For you |
|---|---|
| More of (a genre, sub-genre, style or decade) | A record that matches gets +2.5 on its score (+0.5 for each extra match, up to +3.5). More of a genre also brings that genre's starter shelf into the pool. |
| More of an artist | Their records get +5. Add finds any artist on Apple Music, and up to 12 of their albums (from Apple's free catalog) join the pool. |
| Less of | Records that match are kept out of the pool, unless nothing else is left. |
| Remove | Back to normal. |

About 1 record in 3 comes from what you asked for more of (like the new-music slot). Those turns go through your More of chips one at a time (pop, then the '90s, then Brand New), so each one shows up, and a record that matches more of your chips wins its turn, so pop plus the '90s leans to '90s pop. In your first 10 records they count the same as your start-screen genres.

Your start-screen picks show as More of chips too, until you remove them.

Any change re-deals the records still ahead, so the next swipe already follows it: closing the Tune sheet does it right away, and a change on the Taste profile does it when you go back to Home.

Kept in this browser under `going-gold.tune`, like the rest of your taste. Code: `js/components/tune.js` (`tuPanel`, `tuKeep`, `tuLift`, `tuPool`, `TU_MORE`), `js/discover/for-you.js` (`fyPool`, `fyNext`), the Tune button in `js/discover/feed.js`, the Taste profile in `js/core/rooms.js`. Tests: `tests/tune.mjs`.

## No repeats (Dec 20, 2026)

- The same artist never comes up twice within 5 records, unless nothing else is left. (Before, a tapped artist's boosts beat the old rule, so Britney came up 4 times in 6.)
- An album that was dealt doesn't come up again for 30 days, even after you leave Discover, reload, or when two sources spell it differently ("...Baby One More Time" and its Deluxe Version count as one). Kept in this browser with the rest of your taste (`dk`), so Start over clears it.
- New music skips tour and live albums ("The Faith Tour", "Live at…", "Unplugged").

## Similar artists for people who skip the start screen (Dec 20, 2026)

People who bring enough records or playlist albums never see the start screen. For them, once a day, their top 5 artists (records owned 1, wanted 0.7, playlist albums 0.5 each; artists they said Not for me to are left out) get the same similar-artist lookup as a tapped artist. Those albums join the pool with +3.5, plus a little more the more you play the artist they came from, but at most about 2 in every 8 records. The card says "People who play X play this too". Code: `tsSeedKnown` in `js/components/taste-start.js`.

## Taste card (Dec 20, 2026)

Discover shows your taste profile as a card in the feed, with the same line and chips as the Taste profile page, and a Tune button that opens it.

| When | Card |
|---|---|
| About 10 records in, once, while we don't know you well yet | "Getting closer": what we think you're into, Looks right / Add your own / Tune it |
| 25 strong yeses, then again only when your top 3 change, at most once a week | "Your taste so far": the line, your top chips, Looks right / Add your own / Tune it |
| 8 records in a row go by with no yes (no 10-second listen, Want it, Own it or Share), once a visit | "Not feeling these?": what we think you're into, Tune it / Add your own / Keep swiping |

Add your own opens the Taste profile with its Add box up. Seeing the weekly card counts as shown, even if you swipe past. Kept under `going-gold.taste-card`. `?tastecard=1` or `?tastecard=cold` shows one as the second card. Code: `js/components/taste-card.js`, hooks in `js/discover/feed.js` (`fdMore`, `fdLand`, `fdSlide`).

## Moves logged before these rules (backfilled Dec 20, 2026)

Before the 2-second rule went live (Dec 20, 2026, 01:52 UTC), every swipe on in Discover was logged as `pass`. Those 78 rows in the anonymous `taste` table were re-sorted with the same rule, using the time since that browser's previous logged move as the time on screen:

- Under 2 seconds, with no listen, album view, play, want, own or share of that album by the same browser: stays `pass` (a fast flick, small no). 32 rows.
- Everything else, including the first move a browser ever logged: changed to `skip` (counts nothing). 46 rows.

The original 78 rows are kept in the table `taste_pass_backup_20261220` (with each row's `rowid`), so this can be undone.

### On each phone (Dec 20, 2026)

Each browser also keeps its own taste scores, and those had counted every old swipe-on as a pass. Browsers kept no timing for those, so on the next visit every Home pass from before the 2-second rule is forgiven, once: the artist gets its point back, the "passes in a row" counts start fresh, and the record moves to the free-skip list (it can come back 30 days after that skip). Not for me, Want it and Own it are left as they were. Code: `fyForgive` and `FY_CUT` in `js/discover/for-you.js`.
