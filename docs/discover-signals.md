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
- `tests/for-you.mjs`: checks that a listen counts like Want it, that a free skip changes nothing, and that a skipped record comes back after 30 days.

Everything except the anonymous log stays in your own browser. Settings can wipe it.

## Moves logged before these rules (backfilled Dec 20, 2026)

Before the 2-second rule went live (Dec 20, 2026, 01:52 UTC), every swipe on in Discover was logged as `pass`. Those 78 rows in the anonymous `taste` table were re-sorted with the same rule, using the time since that browser's previous logged move as the time on screen:

- Under 2 seconds, with no listen, album view, play, want, own or share of that album by the same browser: stays `pass` (a fast flick, small no). 32 rows.
- Everything else, including the first move a browser ever logged: changed to `skip` (counts nothing). 46 rows.

The original 78 rows are kept in the table `taste_pass_backup_20261220` (with each row's `rowid`), so this can be undone.

### On each phone (Dec 20, 2026)

Each browser also keeps its own taste scores, and those had counted every old swipe-on as a pass. Browsers kept no timing for those, so on the next visit every Home pass from before the 2-second rule is forgiven, once: the artist gets its point back, the "passes in a row" counts start fresh, and the record moves to the free-skip list (it can come back 30 days after that skip). Not for me, Want it and Own it are left as they were. Code: `fyForgive` and `FY_CUT` in `js/discover/for-you.js`.
