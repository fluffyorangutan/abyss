# brief · the scoring pass

for an opus session working in this repo. the embedding batch never ran because it wanted a voyage or openai key, and nevil builds with claude only. this pass replaces the embedding batch with a scoring batch that claude runs from inside a claude code session, and replaces the runtime ask call with a lexicon that grows in sessions. no key, no second service, nothing installed on the mac.

## read first

1. `STATE.md` · `DECISIONS.md` FL-11, FL-12 and FL-18 · `briefs/space_pass_brief.md` (the map's origin contract).
2. locked inheritance, unchanged: the ratings are verbatim and never edited · love and score are separate axes · the json is the product · single user, local first, no backend · rank with numbers, explain in sentences · no score or percentage on screen for ghosts.
3. hygiene: no em dashes anywhere (grep = 0) · lowercase headers · no banned ai vocabulary · the map stays grey-box for direction b.

## the facts that shape this

- the anthropic api has no embeddings endpoint. it never did.
- a claude subscription is not an api key. it covers claude.ai and claude code, including the subagents a session spawns. the messages api bills through the console, which is a separate account. a web page cannot talk to the desktop app either. so the `ask` link in `src/ask.js`, the one runtime call, has no way to run, and part 0 and part 6 below replace it.
- there is no `claude` binary on this mac outside the desktop app (`which claude` finds nothing, and there is no node). so the batch cannot be a script that shells out to the cli. it has to run inside a code session, as subagents, with a python tool doing the prep and the merge.
- `tools/build_space.py` reads `tools/vectors.json` and does not care what made the vectors. it unit-normalises them and takes a dot product. any dimension works, because `pca2` reads the length off the first vector. the file format is the whole contract.

## what changes, in one line

claude scores every card and every lexicon word on 32 fixed axes, 0 to 10, and those 32 numbers are the vector. the map is built from claude's read of his films instead of from binary facet tags. the axis scores are geometry and nothing else: they never reach the screen, never touch tonight, and are never called a rating.

## 0 · the lexicon grows first

the ask link existed for one case: a word the lexicon does not know. the answer is a lexicon that knows more words, built in a session, before the scoring batch so every word gets scored.

- grow `src/lexicon.js` from 215 rows to about 1500. slang (`bants`, `vibey`, `slow burn`), moods, genres and subgenres, nationalities and languages, decades (`eighties`, `90s`), settings, and the plain words a person types at 9pm. every value is still a facet in FACETS, a tag key in TAGS, or an empty list. the file's own rules stand.
- the rows are written by claude in the session, in the same voice and shape as the 215 there now, and read back by a fresh subagent that flags any row it would not map that way. nevil rules on the flagged rows only.
- the lexicon words then go through the scoring batch of part 2 with everything else, so each has its own position and `lexiconCentre()` works for all of them.
- multi word entries stay single words. `slow burn` is two rows, `slow` and `burn`, or one facet each; the tokeniser splits on space and that does not change.

## 1 · the axes file

`tools/axes.json`. 32 axes. each has a key, one plain question, and two anchor titles from his own record so every chunk scores against the same picture. the draft below is fable's; nevil can edit any row. the build never reads this file; only the scorer does.

| group | axes |
|---|---|
| feel | warmth · dread · silly · dry · loud · still · bleak · tender |
| shape | ensemble · procedure · spectacle · hangout · propulsion · puzzle · farce · meta |
| world | future · crime · power · family · youth · outdoors · period · city |
| register | boys · animation · romance · comfort · grief · underdog · music · big-feeling |

rules for the questions:

- one sentence, a question about the film, answerable from the card and from memory of the film. `how much of the film is people in one room talking?` not `ensemble-ness`.
- 0 means absent, 10 means the film is made of it. the scale is intensity, not quality. a bad loud film is still a 10 on loud.
- every axis maps to words already in his vocabulary: the FACETS list in `tools/cards.py`, the TAGS in `src/config.js`, or the lexicon in `src/lexicon.js`. no axis introduces a category he has not used.
- the anchor titles are titles in his record, named without their scores. the scorer sees titles, never ratings.

## 2 · the scoring tool

`tools/score.py`, three verbs, pure python 3.9, nothing installed.

- `--prep` reads the same cards `tools/embed.py` reads (through `tools/cards.py`, so the two tools can never disagree on the set), plus every lexicon word, and writes `tools/scores/in/cards_NN.json` and `tools/scores/in/words_NN.json`. 40 cards a chunk, 60 words a chunk. the word count depends on part 0, so the chunk count is printed, not assumed. every chunk also carries the same five calibration cards at its head: 12 Angry Men · The Matrix · Hot Fuzz · Spirited Away · Parasite. a chunk file holds the axes, the calibration cards, the cards to score, and the exact output shape wanted back.
- `--merge` reads `tools/scores/out/*.json`, checks every id came back with exactly 32 integers in 0 to 10, drops the calibration rows, and writes `tools/vectors.json` in the shape `tools/embed.py` would have written: `provider`, `model`, `dims`, `embedded_on`, `cards`, `lexicon`, plus `geometry: "scored"` and `axes: [...]`. it refuses to write while any chunk is missing and names the missing ones.
- `--check` is the refute. it reads the calibration rows across every chunk and prints, per axis, the widest spread any calibration card got. a spread over 2 points on any axis names the chunks that disagree; those chunks get scored again. it also prints the ten nearest seed neighbours of five titles nevil knows cold, so he can read the space before the build.

`tools/scores/` is session scratch and stays out of git. `tools/vectors.json` is committed, once, exactly as the embed decision said.

## 3 · the run

the session, on opus, does this by hand:

1. `python3 tools/score.py --prep`.
2. spawn one sonnet subagent per chunk file, all at once, in waves of ten. the prompt is the chunk file, verbatim, and the instruction is: read the card, remember the film if you know it, score every axis, write `tools/scores/out/<same name>.json`, nothing else. no web, no other files. about 65 subagents once the lexicon has grown; `--prep` prints the real number.
3. `python3 tools/score.py --check`. rescore the chunks it names.
4. `python3 tools/score.py --merge`, then `python3 tools/build_space.py`.
5. the botswana test, the same one the space pass set: type a night, see whether the camera lands somewhere he recognises. it is his to run; the session runs its own version by reading the five neighbour lists from `--check` and saying plainly whether they look like his taste.

## 4 · the honest label

`src/space.json` currently says `embedded` or `placeholder`. add a third value, `scored`, and never call this batch an embedding.

- `tools/build_space.py` reads `geometry` off the vectors file, defaulting to `embedded` for a real embedding file. `method` reads `claude-sonnet-5 · 32 axes scored in a code session · pca to 2d · force pass`.
- `src/space.js` line 342 and `src/views/map.js` line 1383 test for `placeholder`, not for `embedded`, so `scored` counts as real.
- the map badge for `scored` reads `geometry · scored by claude on 32 axes` and stays on screen. it is smaller than the placeholder badge because it is a fact, not a debt.
- `README.md` and the `tools/embed.py` docstring say the embed path still exists and is unused: if a real embedding key ever appears, that tool still works and the build prefers whichever file is there.

## 5 · what stays true

- no api call at runtime, ever. the scorer is a build step and runs only inside a session.
- the cards do not change. `tools/cards.py` is read, never written.
- a card added after the batch is placed by its facets and marked, as before. the next scoring run is a session, not a key.
- no runtime in the card text, for the reason the embed decision gave.
- the 88 ratings are never read by the scorer. `card_text()` appends the score when it is set; the prep strips that line before it goes into a chunk.

## 6 · the ask link becomes a note

- `src/ask.js` is deleted. so are `ASK_MODEL` and `ASK_MAX_TOKENS` in `src/config.js`, the ask key section on the profile page, `settings.ask_key` in `src/store.js` and the export strip that existed for it, the context pack `<details>` under the night box, and the `anthropic-dangerous-direct-browser-access` header with it. the app makes no api call on any path, and the json carries no secret. FL-15 is superseded and says so.
- **the near miss.** next to `singular()` in `src/space.js`, a prefix rule: a typed word that is not in the lexicon matches a lexicon word it starts with, or that starts with it, when the shared prefix is 4 letters or more. `cosier` finds `cosy`, `heisty` finds `heist`. one function, no table, and the read-back says which word it took: `read cosier as cosy`.
- **the miss log.** a word that still matches nothing is written into the json under `misses`: `{ word, phrase, on }`, deduplicated on the word, capped at 200 with the oldest dropped. the map line reads `the app does not know "X" yet · noted for the next session`. the profile page lists the misses under their own heading with a clear button. misses ride in export and import like `revealed` does.
- **the session side.** `python3 tools/misses.py <exported json>` prints the misses as lexicon rows with an empty list, ready to fill. the next session fills them and commits. a new row is placed by its facets until the next scoring run, exactly as a new card is. no rerun is needed to teach the app a word.
- the why sentence is not lost. the local match already carries a `why` list per hit, and that is what the map prints.

## acceptance

- `src/lexicon.js` holds about 1500 rows, every value legal, and a fresh subagent's flags have been ruled on.
- `tools/vectors.json` covers all 1461 cards and every lexicon word, and `python3 tools/build_space.py` prints `scored`, not `placeholder`.
- `--check` shows no calibration axis wandering more than 2 points across chunks after rescoring.
- the map badge changes, the placeholder wording is gone, and the neighbour lists of Arrival, Hot Fuzz, Heat, Parasite and Spirited Away read like his shelves to a fresh refuting subagent that is shown only his tags.
- grep for `api.anthropic.com`, `ask_key` and `dangerous-direct-browser-access` across `src/` is zero. a typed word outside the lexicon lands in `misses` and shows on the profile page.
- grep for em dashes across the repo is zero. nothing new on the mac.

## out of scope

any api key or runtime call · posters · tmdb · direction b on the map · re-scoring on every edit · any change to the ratings, the cards or the lexicon words.
