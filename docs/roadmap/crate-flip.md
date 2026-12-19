# Crate Flip

Records come up one at a time, like flipping through a crate. Swipe, and your shelf fills in. Called Dig until December 16, 2026. First version built on the branch `claude/project-thread-vv5yve`: Crates, then Crate Flip.

## Two ways in

| You have | Crate Flip does |
|---|---|
| An empty Discogs, or none yet | Helps you find what you already own |
| Records on your shelf | Deals you things to hunt for |

Changed December 17, 2026: Discover has two crates. **For you** deals albums from your Spotify playlists, minus anything you own or want: no taste guessing, since that would need AI, which is on hold. The **Legends mix** works for anyone. **Borrowed Tastes** replaces Surprise me: albums from friends' crates with songs on your playlists that you don't own or want. It's on since December 19, 2026, now that following friends has shipped (see [next.md](next.md)).

## Finding what you own

The swipes: **Got it**, **Want it**, **Pass**. They do what the "I have it" and "Want it" buttons already do.

Nobody should see every record ever made, so it narrows down like Twenty Questions:

1. **Start with a hint.** Pick a few genres, and type two or three artists you know are on your shelf.
2. **Deal the likely ones first.** The best-known records in those genres, from the site's own lists, then the typed artists' albums.
3. **Follow every "Got it".** Show that artist's other albums together, to tap all at once. Then the same label, producer and genre.
4. **Back off.** Pass twice on an artist and they're gone. A few passes in a row in one genre and it moves to another.
5. **Stop on a high.** Short rounds, each ending on what got filled in and which crate is closest to certified.

No AI needed. It's lookups and a running score for each artist, label and genre.

## Discogs

- On arrival, ask people to sign in or create a free account, and say why: it's where the collection lives, so it's theirs and it goes with them.
- An empty collection leads straight into Crate Flip.
- Offer the Discogs app as the other way in, for people who'd rather scan barcodes. Don't build a scanner.
- Swipes wait in a pile. At the end of a round, one tap adds the whole pile, after a look at what's in it.

## Pressings

Keep it easy. A swipe adds the main vinyl pressing and never asks which one. Anyone who cares can change it on Discogs later, and the record's page should link there.

One idea for an exception: if the album has a Platinum pressing, ask a single yes or no, like "Is yours the coffee-filled one?" That's the one case where the pressing changes what you earn.

## Use good judgment on these, and say what was picked

- **When to ask for the sign-in.** On arrival, or after a first round, when there's a pile worth saving? Asking later probably loses fewer people.
- **Speed.** Discogs allows about 60 requests a minute and each record takes a few, so a pile needs a progress bar.
- **Where learning is kept.** This browser is simplest. Following someone between devices means storing it.

## What the first version picked

- **One flipping experience, with sources.** A row of chips picks where records come from: **For you** (the Twenty Questions above, with Up my alley and Surprise me mixed in), **Runs** (records that finish a run you've started), **Wish list**, and **A friend's crate** (type a Discogs name). Sets can join the row when they exist.
- **Sign-in comes after the first round.** Anyone can flip. The ask comes at the end of a round with a pile worth saving, and brings you back to that pile.
- **Learning stays in this browser.** Swipes, passes and the pile are kept in local storage. Nothing is stored on the server, so nothing new to run or pay for.
- **Speed.** One record about every 4.5 seconds, with a progress bar. If Discogs says it's busy, wait a minute and try once more. Anything that fails stays in the pile.
- **Pressings.** A swipe adds the first vinyl LP pressing Discogs lists for the album. The Platinum yes-or-no question isn't built yet.
- **Finding albums.** Artist lists and covers come from Apple's free search, in the visitor's browser. Discogs is only asked when adding.
- **Colours.** Got it is green, Want it is blue, Pass is grey. Gold stays for things earned.
- **Keys.** Left arrow passes, right arrow is Got it, up arrow is Want it.
