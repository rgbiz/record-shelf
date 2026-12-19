#!/bin/sh
# Every publish gives the site's own scripts and styles a new address (?v=<commit>), so phones pick up an update
# on their next visit instead of keeping yesterday's files for hours. Mixing old and new files breaks things like saving.
# Usage: scripts/stamp.sh _site/index.html   (GITHUB_SHA is set by GitHub Actions; a local run uses the current commit)
set -eu
f="$1"
v="$(printf '%s' "${GITHUB_SHA:-$(git rev-parse HEAD)}" | cut -c1-8)"
case "$v" in *[!0-9a-f]*|'') echo "stamp: bad version '$v'" >&2; exit 1;; esac
sed -i -E "s#(src|href)=\"(/(js|css)/[^\"?]+\.(js|css))\"#\1=\"\2?v=$v\"#g" "$f"
n="$(grep -c "?v=$v\"" "$f" || true)"
[ "$n" -gt 0 ] || { echo "stamp: nothing stamped in $f" >&2; exit 1; }
echo "stamp: $n files in $f now end in ?v=$v"
