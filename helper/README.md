# Sign-in helper

A tiny program that runs on Deno Deploy (free), outside Cloudflare. When someone signs in, it asks Discogs whose login
it is, so nobody can claim someone else's name on Going Gold Vinyl. Cloudflare can't ask Discogs itself: Discogs turns
away Cloudflare's shared internet addresses.

What it can and can't do:
- It only ever asks Discogs one question ("whose login is this?"), and only for requests the site signed in the last two minutes.
- The Discogs app keys never leave Cloudflare. The helper only sees one signed request at a time.
- The site checks every answer is sealed with the shared password and matches the exact request it sent.
- With the settings below missing, the site works exactly as before (no helper).

## Set it up (about 10 minutes)

1. Make a long random password (32+ letters and numbers) in your password manager. Don't paste it anywhere else.
2. On Deno Deploy, sign in with GitHub and make a new project from `rgbiz/record-shelf`, entrypoint `helper/identity.js`,
   no build step. (Or make a blank project and paste in `helper/identity.js`.)
3. In that Deno project's settings, add the environment variable `IDENTITY_KEY` = the password.
4. Open `https://<your-helper>.deno.dev/check`. It should say Discogs answered (401). If it says busy (429), stop here:
   Discogs is turning that host away too.
5. In Cloudflare: Workers & Pages > goinggoldrecords > Settings > Variables and secrets > Production, add
   `IDENTITY_URL` = `https://<your-helper>.deno.dev` (text) and `IDENTITY_KEY` = the same password (secret).
6. The next publish picks the settings up. Then sign out of Going Gold and sign back in.

To switch it off, delete `IDENTITY_URL` in Cloudflare and publish again.
