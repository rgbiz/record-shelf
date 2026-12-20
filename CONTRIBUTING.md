# Contributing

Thanks for taking a look. Going Gold Vinyl is a small side project, so replies can take a while.

## Run it locally

The site is plain files: `index.html`, with styles in `css/` and scripts in `js/`. "Where things live" in the README says what is where. There is nothing to build.

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Legends, runs and Platinum work this way.

Sign in, search, album pages, Digital, friends and Needle Drops need the server parts in `functions/`. To run those too:

```sh
cd .github/deploy && npm ci --ignore-scripts && cd ../..
W=.github/deploy/node_modules/.bin/wrangler
$W d1 execute DB --local -c .github/deploy/local.toml --persist-to .wrangler/state --file schema.sql
$W pages dev . --port 8000 --d1 DB --persist-to .wrangler/state --compatibility-date 2026-01-01
```

Put your own keys in a file called `.dev.vars`, which git ignores. The README lists which ones. Anything without a key switches itself off.

## Before you open a pull request

- Run `node scripts/check.mjs`. The same check runs on every pull request.
- Keep it small: one change per pull request.
- No new dependencies without talking about it in an issue first. The site installs none. The only outside code is one file in `vendor/`, copied in once, pinned by its hash in `scripts/check.mjs`.
- Never commit secrets, API keys or tokens, even expired ones. If one slips in, revoke it first, then tell us.
- For anything people can see, include a desktop and a phone screenshot.

## Suggesting a legend

Legends are in `data/must-haves.json`, five per genre. A pick needs respected, independent sources, ideally from people who specialize in that genre. Link them in `sources`. Personal favorites alone don't count, including ours.
