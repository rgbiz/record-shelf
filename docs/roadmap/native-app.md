# Future: native phone app

Planning notes only. Not decided, and nothing is being built yet.

## Mobile web

- The website stays fully supported on phones: crates, wish list, store, Legends, Runs, Crate Flip, Hauls, Listen.
- The Spotify embed often gives 30-second previews on iPhone and Safari. So every Play also offers:
  - **Open in Spotify**: a deep link to the Spotify app. Full songs, no API connection, works for free users (with Spotify's usual ads and limits).
  - **YouTube** as the fallback.

## Native app

**What it is.** If we build one, it's the collector's companion:

- Crates, badges, wish list and prices while digging in a record store
- Crate Flip swipes
- Posting Hauls
- Joining a Needle Drop as a guest

**No in-app music player.** Embeds inside an app run in a browser that isn't signed in to Spotify, so they play previews only. Play hands off to the Spotify app with a deep link.

**Desktop web is the listening room:** full player, Radio, hosting a Needle Drop.

## Limits to know about

- Spotify's iOS SDK needs the same app connection as the web, so it hits the cap of 5 users per key.
- Spotify has no paid tier. Wider access is only for registered businesses with 250k+ monthly users (as of mid-2025, recheck).

## Possible later option

Apple Music (MusicKit, $99/yr developer program) may allow full playback and library access with no user cap. **Unverified.** Check before planning on it.
