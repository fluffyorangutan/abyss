#!/bin/sh
# builds deploy/ : only the files the browser needs. no reference, briefs, brain or ui sheets.
# then drag the deploy folder into cloudflare pages.
set -e
cd "$(dirname "$0")/.."
rm -rf deploy
mkdir deploy
cp index.html app.css manifest.webmanifest VERSION CREDITS.md deploy/
cp -R src fonts icons deploy/
# posters is empty today. copy it only when it holds files.
[ -n "$(ls posters 2>/dev/null | grep -v README)" ] && cp -R posters deploy/ || true
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > deploy/_headers
du -sh deploy
