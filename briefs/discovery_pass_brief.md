# brief · the discovery pass

> status · **ruled by Nevil in chat, 3 oct 2026** (FL-37). Written by the brain. Two passes. Pass 1 is opus. Pass 2 starts with a test and stops for his word.

for a fresh claude code session in this repo. Read [STATE.md](../STATE.md) and FL-36, FL-37 in [DECISIONS.md](../DECISIONS.md) first. The locked inheritance holds. No em dashes, lowercase headers. No sentence is added to any screen.

## what he said

"the search keeps returning similar options." He wants more discovery, more walking, more flying. A word should mean its energy, not its spelling: `moonstruck` must not bring moon films.

## why it happens, measured

| cause | where |
|---|---|
| the search sees only lit films. 1333 of 1595 nodes are dormant and never searched | `match()` in [src/space.js](../src/space.js) scores `visibleNodes()` |
| the 32 axes never reach the browser. The app gets x, y and a fixed list of 8 neighbours | [tools/vectors.json](../tools/vectors.json) is not shipped; `nbrs` in `src/space.json` |
| a word is matched by spelling: +2 in a title, +1 in a hook | `match()`, the two `loose` lines |
| the three picks are the top three of one taste sort. The coin only breaks exact ties | `rank()` in [src/engine.js](../src/engine.js), `rankNight()` in [src/views/map.js](../src/views/map.js) |

the test of 3 oct, cosine on the 32 axes against today's lists:

| film | today | 32 axes |
|---|---|---|
| When Harry Met Sally | Before Sunset · Amelie · Paterson · Lost in Translation | Notting Hill · You've Got Mail · Roman Holiday · Sabrina |
| Volcano | Godzilla · Pacific Rim · Speed · The Rock | Independence Day · The Day After Tomorrow · 2012 · San Andreas |

## the rulings this stands on (FL-37)

1. **the bar's search sees the whole sky.** A shelf film found by a search is lit faint, as a lane night already lights its picks. It is never brought in by being offered.
2. **the app may call wikipedia, and only wikipedia.** No key. Only for a title the app does not hold. This ends "nothing in the app makes a call" for that one path.
3. **plot is backend only.** A plot is read to place a film on the axes. It is never drawn, never stored in the record, never shipped in `src/`, never in `deploy/`.
4. **he reads nothing about a plot before he picks.** So the hook line leaves the card and rapid fire.

---

## pass 1 · the search flies by energy

### 1 · the 32 numbers reach the browser

`tools/build_space.py` writes each node's 32 scores and each lexicon word's 32 scores into the space the app loads, or into a second file beside it. Smallest honest form wins; the source is 263 KB. A card placed by facets (no scored vector) says so and falls back to its `nbrs`.

### 2 · a title is searched by its 32 numbers

`around heat` is the nearest films to Heat by cosine on the 32 axes, across all nodes, tv off. `ring()` and the fixed `nbrs` list stop being the pool for a night. The map still draws x and y; the card's three rated neighbours stay as they are.

### 3 · words steer

- every typed word the lexicon scores adds its 32 numbers to the query. `like heat but funny` is Heat's vector plus funny's. The two weights are numbers in [src/config.js](../src/config.js).
- a night with no title is the sum of its words.
- the spelling matches go: no points for a word found in a title, a hook, a tone line or a note. A facet, tag, lane or language hit stays, because those are hand-scored.
- a word the lexicon holds with no scores (82 scored flat) keeps today's facet match.
- a word nothing knows goes to the miss log, as FL-36 rules.
- the live title list under the bar is not touched. `moon` typed still offers Moon and Moonlight as titles to pick.

### 4 · three picks, three distances

- the candidates are the nearest films that pass the gates, the whole sky.
- **pick 1 is near. Pick 2 is a step out. Pick 3 is far.** Three bands by distance; his taste (`rank()`) chooses inside each band. No two picks may sit closer to each other than a floor. Band sizes and the floor are numbers in config.
- **`again`** is a key and a button label. It puts the three shown aside for this sitting and deals the next three, one band further out each time.
- **a pick passed over sinks.** The record keeps `shown`: id, date, count. A film shown and not opened loses a little for some days. Both numbers in config. It rides in the json and survives export and import.
- the why line is the engine's, unchanged: his own ratings by title and number. No distance, no score, no percentage reaches the screen.
- the map marks the three as it does now. No new sentence in the drop.

### 5 · the hook leaves the screen

`n.hook || n.tone` at [src/views/map.js](../src/views/map.js) line 1086 and `m.hook` at [src/views/rapid.js](../src/views/rapid.js) line 48 are drawn today. Many are plot lines. They stop being drawn. The fields stay in the data. If a surface looks empty without one, it shows nothing there.

### gates, pass 1

1. `when harry met sally` in the bar offers three films, and at least one of Notting Hill, You've Got Mail, Roman Holiday, Sabrina is among the first two deals.
2. `again` three times on one title gives twelve different films, each deal further out than the last. Print the distances.
3. the same title asked on a fresh load, after passing over its three, gives a different three.
4. `moon` typed as a night brings no film for having moon in its title. Print what it does bring and why.
5. `like heat but funny` and `like heat but bleak` give different threes. Print both.
6. a shelf film offered is lit faint and is not in `movies`. Count `movies` before and after: equal.
7. no hook or tone line is on the card or in rapid fire. No sentence was added anywhere. em dash grep = 0.
8. the map with a night read, three picks out and a card open still fits 1440x780 with no scroll.
9. his ratings are byte for byte what they were. An old export imports clean and gains an empty `shown`.
10. a fresh subagent refutes. STATE and DECISIONS updated. One commit.

---

## pass 2 · plots feed the axes

### what the test of 3 oct found

a film's wikipedia plot, read word by word through the lexicon's scores, lands in the right district. Two films the app holds were the control: the plot alone ranked Volcano's own card 5 of 1566 and When Harry Met Sally's 18 of 1566. The first paragraph alone landed 5 words for Moonstruck; the plot landed 25.

**the flaw: a plot says what happens, not how it feels.** Moonstruck's plot says widow, death, dying, and landed beside Terms of Endearment and Marriage Story. Volcano's landed beside 28 Days Later and 1917. Right events, wrong tone. The first paragraph holds the tone word (`romantic comedy`). So the two are read together, and the genre words of the first paragraph weigh more.

### 6 · the plot cache

`tools/plots.py` fetches the first paragraph and the plot section for every node, by the article [src/links.js](../src/links.js) already names. It writes `tools/plots_cache.json`. That file is scratch: out of git, never under `src/`, never in `deploy/`. A film with no plot section is printed and keeps its present scores.

### 7 · the test, then stop

- pick 40 films across the lanes. Sonnet subagents score them again on the 32 axes, this time reading first paragraph plus plot, with [tools/axes.json](../tools/axes.json) as the rule.
- a fresh reader sees two neighbour lists per film, old scores and new, unlabelled, and says which is closer in energy.
- **stop and show Nevil the table.** A full rescore moves every film on the map. It runs only on his word.

### 8 · a film the app does not hold

- a title typed whole that no node carries: the app asks wikipedia for the first paragraph and the plot, scores the words through the lexicon in the browser, and flies there. The first paragraph's genre words weigh more than plot words; the weight is in config.
- the film is not a node. The drop names it with one mark: `rough`. The three picks come from where it landed.
- the text is used and dropped. It is not drawn, not written to the record, not logged to the console.
- the title goes to the miss log, so the FL-36 loop gives it a real shelf row and real scores later.
- no article, no plot section, or no network: the mark is `unknown`, as FL-36 has it.

### gates, pass 2

1. `grep -ri` for any plot text in `src/`, `deploy/` and a fresh export: nothing.
2. the 40-film table exists and Nevil has ruled on it before any full rescore.
3. `moonstruck`, before its shelf row exists, lands `rough` and offers three. Print them. None is there for having moon in its title.
4. with the network off, the same line shows `unknown` and nothing breaks.
5. a fresh subagent refutes. STATE and DECISIONS updated. One commit per pass.

## out of scope

the rest of the drop's sentences (owed since FL-36) · direction b on the map · posters · the channel.
