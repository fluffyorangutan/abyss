# credits

> licence texts · [LICENSES/](LICENSES/) · which path carries which · [REUSE.toml](REUSE.toml) · on screen · `credits` in the foot

## who

| who | what | licence |
|---|---|---|
| Nevil Hitesh | direction, design, every rating and note, every ruling in [DECISIONS.md](DECISIONS.md) | MIT code · CC BY 4.0 words, record, design files |
| Claude (Anthropic) | the code, the briefs, the scores · see what ai wrote | held under the repo's licences |

## fonts

| font | maker | licence | link |
|---|---|---|---|
| Crimson Pro · `fonts/` · self-hosted, fetched from Google Fonts by `tools/fetch_fonts.py` | The Crimson Pro Project Authors, 2018 | OFL 1.1 · [LICENSES/OFL-1.1.txt](LICENSES/OFL-1.1.txt) | https://github.com/Fonthausen/CrimsonPro |
| Anton · linked from Google Fonts by `ui/direction_sheet_1.html` only · not in the app | owed · maker | owed · licence | https://fonts.google.com |
| the system sans in `icons/icon.svg` | the reader's own fonts | none in the repo | |

## assets

| asset | maker | licence |
|---|---|---|
| `icons/icon.svg` · `icons/icon-180.png` | owed · maker | MIT, the repo's licence |
| `shots/readme_2026-10-09.png` · the map, 9 oct 2026 | the FL-43 session (Claude) | MIT, the repo's licence |
| `ui/direction_sheet_1.html` | owed · maker | CC BY 4.0 |
| `posters/` | none · the folder holds only its README | none shipped |

## data

| data | maker | licence | link |
|---|---|---|---|
| the ratings, loves and notes · `src/seed.js`, `reference/` | Nevil Hitesh | CC BY 4.0 | [reference/](reference/) |
| years, directors, runtimes, languages · `src/links.js` · season and episode counts · `src/shows.js` | Wikidata contributors · read by `tools/links.py`, `tools/shows.py` | CC0 1.0 · [LICENSES/CC0-1.0.txt](LICENSES/CC0-1.0.txt) | https://www.wikidata.org |
| article titles and links · `src/links.js`, `src/shows.js` | Wikipedia contributors | titles and urls only · no text taken | https://en.wikipedia.org |
| the 32 axis scores · `tools/vectors.json` · the space · `src/space.json` | Claude (Sonnet subagents in a code session, FL-20) | MIT, the repo's licence | |
| the tone lines · `tools/tone.json` | owed · maker | MIT, the repo's licence | |
| the shelf · `src/catalog_dormant.js` | Claude, with years, directors and runtimes from Wikidata where a row names it | MIT, the repo's licence · the Wikidata facts in it are CC0 1.0 at source | https://www.wikidata.org |

## code taken in

| what | maker | licence | link |
|---|---|---|---|
| none · the app is plain es modules · the tools use python's standard library only | | | |

## what ai wrote

| what | by |
|---|---|
| all the code in `src/` and `tools/`, `index.html`, `app.css` | Claude (Anthropic), directed by Nevil · [AI_POLICY.md](AI_POLICY.md) |
| the briefs in `briefs/` | Claude, ratified by Nevil |
| the axis scores and the space | Claude (Sonnet subagents) |
| [STATE.md](STATE.md), [DECISIONS.md](DECISIONS.md), [README.md](README.md), this file | Claude, for Nevil |
