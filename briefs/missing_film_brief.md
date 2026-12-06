# brief · a missing film is a shelf row, not a word

> status · **ratified by Nevil, 1 oct 2026** (FL-36). "A". Written by the brain. A short session; opus.

for a fresh claude code session in this repo. Read [STATE.md](../STATE.md) and FL-36 in [DECISIONS.md](../DECISIONS.md) first. The locked inheritance holds. No em dashes, lowercase headers.

## what happened

someone typed `moonstruck` in the bar. The drop read `the app does not know "moonstruck" yet · noted for the next session`. Moonstruck (1987) is not in the 88 ratings, not on the shelf, not in `space.json`. Its neighbours are: When Harry Met Sally, Working Girl, Broadcast News and Tootsie all sit on the shelf. So the shelf has a hole, and the app read a film as a word and wrote it to the miss log as a lexicon gap.

three things to build. Nothing else.

## 1 · moonstruck joins the shelf

- one row in the `comfort_classics` lane of [src/catalog_dormant.js](../src/catalog_dormant.js). Shape in the file header. Runtime is never a field.
- **year, director and cast come from the check, not from memory.** Write the row, run `python3 tools/links.py --lane` on it, and take what the article states. A field the check cannot settle reads `owed` and says so, as the malayalam rows do (`ysrc`, `dsrc`).
- facets and tags from the fixed vocabularies in [tools/cards.py](../tools/cards.py) and `TAGS` in [src/config.js](../src/config.js). One lowercase hook, no banned word.
- the lane files of 11 sep are not in the repo. Export `DORMANT` by lane with `tools/jsread.py` (`read_export`), add the row to `comfort_classics`, merge with `python3 tools/merge_catalog.py <dir> --version 2026-10-01`, then `python3 tools/build_space.py`. Every other row must round-trip byte for byte; diff the module before and after and show only the one added row.
- the new card is placed by its facets until the next scoring run, and marked, as FL-20 allows. Do not rescore for one card.

## 2 · the miss loop asks "a film?" before "a word?"

the app cannot know a title it has never held. The fork lives in the tool, not in the browser.

- [tools/misses.py](../tools/misses.py) grows one step. For each fresh miss it asks wikipedia search (the same api [tools/links.py](../tools/links.py) already uses, with the same cache) for `<word> film` and prints the top hit beside the row: title and year, or `no film found`. The session reading the output decides: a shelf row, a lexicon row, or dropped.
- a miss whose `phrase` is the word alone, with no night word around it, is printed first and flagged `typed alone`. One word alone in the bar is far more often a title than a mood.
- the tool still writes nothing. It prints.
- its docstring and the handoff note in STATE say the rule in one line: **a miss is checked as a film before it is taught as a word.**

## 3 · the read-back line becomes a mark

the global law of 26 sep 2026 allows no sentence on a screen. A refusal or a state is a mark: a flag, a colour, a one-word status.

- in `readBack()` in [src/views/map.js](../src/views/map.js), the line `the app does not know "x" yet · noted for the next session` goes. In its place, each unknown word is printed as itself with a one-word status: `"moonstruck" · unknown`. Two words: `"zorbly" · unknown · "blorp" · unknown`. The `listWords()` helper goes if nothing else uses it.
- the miss log still gets the word. The profile page still lists it. Nothing about what is stored changes.
- **out of scope, and owed:** the rest of the drop still speaks in sentences (`no gates set`, `press a gate to take it off`, `then: ...`, `so nothing set`, `type like x for the film`, the lexicon line). They were built on 18 sep, before the law. Do not touch them in this pass. Write them into STATE as one owed item: *the drop speaks; a later pass turns each line into a mark.*

## gates

1. `moonstruck` in the bar lands on the film, lit faint as `unexplored`. The fog holds: it is not brought in, not a pick, not listed.
2. the shelf count is printed before and after and differs by exactly one. The row's year and director name their source, or read `owed`. No other row changed.
3. `python3 tools/misses.py` on a record holding `moonstruck` prints a film beside it and flags it `typed alone`. On a record holding `cosier` it prints `no film found` or a hit that is plainly not it; the session decides, the tool does not.
4. the drop shows `"zorbly" · unknown` for a word nothing knows. No sentence was added anywhere. em dash grep = 0.
5. his ratings are byte for byte what they were. STATE and DECISIONS updated. One commit.
