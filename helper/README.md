# Sign-in helper

A tiny program that runs on Vercel's free Hobby plan, outside Cloudflare. When someone signs in, it asks Discogs whose
login it is, so nobody can claim someone else's name on Going Gold Vinyl. Cloudflare can't ask Discogs itself: Discogs
turns away Cloudflare's shared internet addresses.

What it can and can't do:
- It only ever asks Discogs one question ("whose login is this?"), and only for requests the site signed in the last two minutes.
- The Discogs app keys never leave Cloudflare. The helper only sees one signed request at a time.
- The site checks every answer is sealed with the shared password and matches the exact request it sent.
- With the settings below missing, the site works exactly as before (no helper).

## Set it up (about 10 minutes)

1. Make a long random password (32+ letters and numbers) in your password manager.
2. Sign in at vercel.com with GitHub (Hobby plan, free) and import the `rgbiz/record-shelf` repo as a new project:
   - Root Directory: `helper`
   - Framework Preset: Other, no build command
   - Environment variable: `IDENTITY_KEY` = the password
   Then Deploy.
3. Open `https://<your-project>.vercel.app/api/check`. It should say Discogs answered (401). If it says busy (429),
   stop here: Discogs is turning that host away too.
4. In Cloudflare: Workers & Pages > goinggoldrecords > Settings > Variables and secrets > Production, add
   `IDENTITY_URL` = `https://<your-project>.vercel.app/api` (text) and `IDENTITY_KEY` = the same password (secret).
5. The next publish picks the settings up. Then sign out of Going Gold and sign back in.

To switch it off, delete `IDENTITY_URL` in Cloudflare and publish again.

Any other host that runs a standard fetch handler works too: point IDENTITY_URL at wherever `/identity` lives.

## The daily Discogs check

The same helper also runs once a day (10:00 UTC, set in `vercel.json`): for each Going Gold member with a public profile it reads their
public Discogs collection (newest 100 adds) and wish list, using only what anyone can see, and sends them to the site, which saves them as
their past Discogs days. So a friend's Discogs adds show in followers' Activity within a day, even if they never open Going Gold.

- Discogs no longer answers signed-out reads from Vercel, so it has its own Discogs app (separate from the site's sign-in app):
  make one at discogs.com > Settings > Developers > Create an Application, then add its Consumer Key and Consumer Secret in Vercel
  as `DAILY_DISCOGS_KEY` and `DAILY_DISCOGS_SECRET` (Sensitive, Production and Preview). App keys only read what anyone can see; they
  can't sign in as anyone or change anything on Discogs. Without them the check does nothing.
- One Discogs page every 1.5 seconds, four minutes at most a day; whoever's left goes first the next day.
- The site starts at most one run every 20 hours, so opening `/api/daily` again does nothing.
- On a preview copy only, `/api/daily?dry=name` shows what Discogs gives for that member, without saving anything.
- To switch it off, remove the `crons` line from `helper/vercel.json`.

`vercel.json` stops Claude's working branches (`claude/...`) from starting a Vercel deployment on every push. Those builds were skipped
anyway, but each one still counted toward Vercel's free limit of 100 deployments a day. Deployments from `main` work as before.
