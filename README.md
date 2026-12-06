![the map](shots/readme_2026-10-09.png)

# abyss

the app inside calls itself flicks, a working name (`APP_NAME` in [src/config.js](src/config.js)).

a movie tracker and a suggestion machine for one person. no accounts, no backend, no build step.
the json file is the product. the app is a view on it.

## run it

```
git clone https://github.com/fluffyorangutan/abyss
cd abyss
python3 tools/serve.py
```

run it from the repo root, then open `http://localhost:8124`. es modules need a server, so opening the file directly does not work.

## the map, and the pages in its menu

the map is the app. it fills the window, and three things float over it: one bar at the top, the menu at
the top right, and the card at the right when a film is chosen. see FL-22 to FL-24 in [DECISIONS.md](DECISIONS.md).

| key | where | what it is for |
|---|---|---|
| `/` | the bar | type a title and its card opens, with three films around it. type a night (`under 90, cosy` · `like heat but funny` · `a rewatch`) and three picks stand out on the map, numbered, each with a plain reason in the drop under the bar. the picks come from the whole sky by the 32 axes: one near, one a step out, one far (FL-37). each gate is a button in the drop; press it to take it off. |
| `1` `2` `3` | a pick | its card opens. `w` watch it · `n` not tonight · `x` never. `o` opens wikipedia. |
| `space` | again | the three go aside for this sitting, and three more are dealt one band further out. a pick passed over sinks for a few days. |
| click | the travel | a click on a film opens its card and lights the six nearest unexplored titles. a click on a faint one brings it in. `backspace` goes back one film. |
| `m` | the menu | log · rapid fire · ledger · profile · channel · download data · import. |
| `l` | log | title, enter, score, enter. done. love is a separate toggle, not a high score. |
| `r` | rapid fire | a deck of unrated films. type a number, enter. `s` if you have not seen it, `w` to want it. |
| `e` | ledger | the whole library as a table, plus the love against score chart. |
| `p` | profile | the axes as sliders in plain words, the facts owed list, and the words the map did not know. |
| `c` | channel | tv on the air. `log` a show after a watch, `catch me up` with a count, `add` a show by name. `u` takes the newest log back. |

each page opens over the map, and `esc` goes back to the map where you left it. an old `#tonight` link opens the map (FL-23).

`?` shows every key.

## the project files

[CLAUDE.md](CLAUDE.md) is the anchor. [STATE.md](STATE.md) is what is open right now.
[DECISIONS.md](DECISIONS.md) is the trail. read the anchor, then the state, before working.

## the data

everything lives in one object in localstorage under `flicks.v1`. **download data** in the menu writes
the whole thing to a file. **import** reads it back. losing the app never means losing the ratings.

the ratings are nevil's own, copied from the chat that built them. runtimes and credits were typed by hand,
not pulled from a database, so treat them as good-faith notes. anything missing is `null` and shows as
**owed** in the app. a missing runtime cannot clear a hard time gate, so those films stay out of an
under-90 night until the runtime is filled in.

## the outside links

every card on the map, every rapid fire card, and every title in the ledger links out.

- **wikipedia** on all of them.
- **ebert** only on films from 2013 or earlier. he died on 4 april 2013, so anything after that
  cannot carry his review. films from 2013 itself are a coin toss and still get the link.
- **nyt** on all of them. this covers manohla dargis and a. o. scott. nyt search cannot filter by
  byline from a url, so the link finds the review and the byline is whoever wrote it.

these are site searches, not guessed article urls. a guessed slug is a 404 waiting to happen.
wikipedia's Go jumps straight to the article when the title matches exactly.

## the map and the shelf

the map draws `src/space.json`, a similarity space built offline by `python3 tools/build_space.py` in 12 to
14 seconds of pure python (12.4 s and 13.7 s, two runs on 9 oct 2026). on 9 oct 2026 it holds 1596 titles: 262 drawn on a fresh load (118 rated, 144 ghosts) and
1334 on a dormant shelf (`src/catalog_dormant.js`) that appear as faint stars only when a click near them
reveals them. exploration is data and rides in the json.

the geometry is scored. claude scored every card and every night word on the 32 axes in `tools/axes.json`,
0 to 10, inside a claude code session, and those numbers are the vectors in `tools/vectors.json`. no key and
no api call: `python3 tools/score.py --prep` writes one chunk file per 40 cards or 60 words, a session gives
each chunk to a sonnet subagent, `--check` measures five calibration films across every chunk, and `--merge`
writes the vectors. then the build again. the map says `geometry · scored by claude on 32 axes`. the axis
scores are geometry only: they never reach the screen and are never called a rating. see FL-18.

the embed path still exists and is unused. if a real embedding key ever appears,
`FLICKS_EMBED_KEY=… FLICKS_EMBED_PROVIDER=voyage python3 tools/embed.py --force` writes the same file and the
build reads whichever file is there. without either file the map says `geometry · placeholder`.

the app makes no api call, on any path. FL-37 allows one call, to wikipedia only, for a title the app does not hold; it is not built. a word the bar does not know is caught two ways: a near miss
(`cosier` reads as cosy, `heisty` as heist, and the read-back says so), or, when nothing fits, a note in the
json under `misses`. the map marks it `"x" · unknown`, the profile page lists them, and
`python3 tools/misses.py <the downloaded json>` prints them as lexicon rows to fill. a miss is checked as a
film before it is taught as a word: the tool prints wikipedia's first film for each word beside its row, and
flags a word typed alone. see FL-19 and FL-36.

## the engine

plain arithmetic in `src/engine.js`. every constant it uses is in `src/config.js` with a comment saying
which ratings it came from. a film starts at 7.0, tags move it up or down, names he follows add points,
the critic table adds a little, and the context gates run before any of it.

the ux contract: rank with numbers, explain in sentences. no match percentage ever reaches the screen.

## not in it

tmdb or any other metadata api (there is a stub and a `metadata_source` field waiting) · accounts ·
streaming availability · a live ebert archive fetch · an always-on chat. posters are jpgs saved by hand into
`posters/`; no surface draws them since the tonight page went (FL-23). the phone layout exists under 700px.

## files

```
index.html          the shell
VERSION             the release stamp, one line. the foot of every screen reads it
CREDITS.md          who and what made it, with licences. `credits` in the foot opens it
app.css             the ux pass. crimson pro, hairlines, near-zero colour.
fonts/              crimson pro, self-hosted by tools/fetch_fonts.py
src/config.js       every tunable number, the night phrase tables
src/seed.js         the ratings, the metadata, the candidate pool, the critic table
src/catalog_dormant.js  the unexplored shelf, curated and merged by tools/merge_catalog.py
src/lexicon.js      the words a night is typed in, about 1650, mapped to facets and tags
src/store.js        state, localstorage, export and import, the revealed shelf, the miss log
src/engine.js       gates, ranking, and the why lines
src/space.js        reads the space, neighbours, the local match, the near miss
src/night.js        the sentence parser
src/read.js         the bar: a title, a title inside a sentence, or a night, in that order
src/util.js         dom, fuzzy search, the outside links
src/views/map.js    the app: the expanse, the bar, the picks, the card, the travel
src/app.js          the shell. the map opens first; the rest opens from the menu
src/links.js        the wikipedia article and wikidata facts per title, written by tools/links.py
src/views/          and one file per page in the menu
src/channel.js      the channel, the tv solver. with src/shows.js and src/voyage.js
tools/serve.py      the local server, port 8124
tools/build_space.py    rebuilds src/space.json
tools/cards.py      one card per title, read out of the real data. shared by the build and the batch
tools/tone.json     two hand-written lines per title for the space: the tone, then the facets
tools/axes.json     the 32 axes the scoring pass scores on, each with a question and two anchors
tools/score.py      the scoring pass: --prep, --check, --merge. the subagents run in a session
tools/vectors.json  the scored vectors, committed once. the build reads it
tools/misses.py     a downloaded record's miss log, checked as films, printed as lexicon rows
tools/embed.py      the embedding batch, shelved unused. works if a key ever appears
tools/merge_catalog.py  lane files in, the shelf out
tools/jsread.py     reads a javascript object literal out of a source file. data only, never evaluated
tools/links.py      looks each title up on wikipedia once, offline, and writes src/links.js
tools/shows.py      looks up each show's seasons once, offline, and writes src/shows.js
tools/pack.sh       builds deploy/ with only the files the browser needs
```

## who

nevil still doesn't know how to read code, but he did design and direct it

## licence

code under MIT · words, briefs and design files under CC BY 4.0 · Crimson Pro under the OFL · see REUSE.toml

## credits

[CREDITS.md](CREDITS.md)
