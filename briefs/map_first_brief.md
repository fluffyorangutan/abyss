# brief · the map first pass

> status · **ratified by Nevil, 18 sep 2026.** "I shall send for a build." Third draft: the tonight surface is sunset (FL-23). Written by the brain; part 0 is his own ruling.
> **built 18 sep 2026 and refuted, FL-24.** Where the build chose a how the brief left open, FL-24 says what and why.

for a fresh claude code session in this repo. Nevil used the scored map, sent two screenshots, and ruled twice on 18 sep 2026. The dotted view is good. Everything stacked around it got in his way. This pass makes the map the whole screen, floats three things over it, and lets one box find both a film and a night.

## read first

1. [STATE.md](../STATE.md) · [DECISIONS.md](../DECISIONS.md), FL-9 to FL-23 · [briefs/growth_pass_brief.md](growth_pass_brief.md), whose laws carry forward.
2. locked inheritance, unchanged: the ratings are verbatim · love and score are separate axes · the json is the product · no backend · rank with numbers, explain in sentences · no score or percentage on screen for a ghost · the fog is the law of the shelf (FL-13) · nothing in the app makes a call (FL-19).
3. hygiene: the `design-hygiene` skill. No em dashes (grep = 0), lowercase headers. The map stays grey-box in two inks; direction b has not ruled on it. This pass moves where things sit and leaves the look alone.

## 0 · what nevil ruled, 18 sep 2026

- **the starfield is cut.** FL-21.
- **the chip rows leave the map.** "it is becoming a hindrance than a help." FL-21.
- **the dotted 2d view is the map.** FL-21.
- **the screen is the expanse.** The map fills the window. The search, the menu and the film card float over it. FL-22.
- **the map finds tonight.** The search brings the options out on the map itself. FL-22.
- **no walk by director.** He asked whether a click on a director would open their other films, then cut it: a wikipedia link, and he does his own walking from there. FL-22.
- **the tonight surface is sunset.** "the boxes are far more limiting then in filtering." The map is the one way to a night. FL-23.
- **the travel stays.** A click on a film lights more films, and a click on one of those lights more. FL-13 stands as built.
- **no model in the search.** He left the how to the brain. Part 2.

a word on words. The growth brief called the click-and-reveal "the wiki walk". He read that name as the director walk, which is fair. From here the reveal is **the travel**, the full-window map is **the expanse**, and "wiki walk" is retired.

## what the screenshots show

| # | seen | where |
|---|---|---|
| 1 | he typed a film into the night box and got `read as · then: children · men`. Two boxes sat on the screen and the wrong one took a title | map head |
| 2 | 13 chips fill a full row between the box and the canvas | `gateRow` in [src/views/map.js](../src/views/map.js) |
| 3 | `laptop` and `solo` are pressed and he never said either | `const gates` at `src/views/map.js:43` (retired) |
| 4 | the hover card sits on top of the focused film's own neighbours. `Colossus: The Fo` is cut off behind it | canvas |
| 5 | a label is clipped at the left edge: `he Conversation` | canvas |
| 6 | five dotted lines leave the canvas and the films they go to are off screen | canvas |
| 7 | the hover names andor (9.2), blade runner 2049 (9.0) and dune (9.0). The rail says `sits between minority report (8.3) and marty supreme (4.0)`. One film, two sets of neighbours | hover · `space.js:236` |
| 8 | the first thing under the title is a runtime form | rail |

## 1 · the expanse

- **the canvas fills the window**, edge to edge, under everything. No page header, no tab row, no frame around the map.
- **three things float over it**, each an opaque box with a hairline: the search bar at the top, the menu button at the top right, the film card at the right when a film is chosen. Nothing else sits on the map except one quiet legend line at the bottom left, which also carries `geometry · scored by claude on 32 axes`.
- **the map is the app.** It opens first. `flicks` is the first word inside the menu.
- **the menu holds the rest:** log · rapid fire · ledger · profile · download data · import. Each opens as a full page over the map, and `esc` returns to the map where he left it. Their keys still work.
- **tonight is gone as a surface** (FL-23). `src/views/tonight.js` (retired), its tab, its keys in the `?` overlay and the handoff slot in `src/handoff.js` (retired) are deleted. The engine stays whole; the map calls it. `#tonight` in an old bookmark opens the map.
- **the camera knows about the card.** When the card is open, the chosen film sits in the centre of the space the card leaves free.

## 2 · one box

the title search and the night box become one floating bar. It holds focus on load and `/` returns to it.

**how it reads a line, in order, with no model:**

1. **a title.** The whole line is matched against every title in the space, the shelf included, as search does today. `children of men` lands on Children of Men.
2. **a title inside a sentence.** `like heat but funny` · `more like the prestige, under 2 hours`. The longest title found in the line becomes the centre. The rest of the line goes to step 3.
3. **a night.** `parseNight()` and `space.match()` as they stand (FL-14, FL-20). The miss log and the near miss rule stay.

a short line that is both a title and a word (`up`, `heat`, `her`) is read as the title when it is the whole line, and as a word inside a longer one without `like`. The builder writes the table of the ones that collide and the refuter tries to break it.

**the bar answers in a drop under itself.** For a title: the hits, as search shows them now, `unexplored` mark included. For a night: three picks, part 3. The arrows move through the rows and the map flies to each one as it is touched. `enter` opens its card.

**the gates live in one read-back line inside the drop.** `under 90 · solo · the tv`. Each gate is a 44px button and pressing it removes that gate. That is the whole correction path. The chip rows are deleted from the map.

**nothing said, nothing gated.** The map starts with no time, no screen and no company. If the engine needs a value, the builder finds the neutral one and writes it into DECISIONS.

## 3 · the night, on the map

when the bar has read a night, the engine ranks the neighbourhood the camera landed on, through the path `tonight from here` used. FL-10 holds: the register lift is off, the gates are on, an owed runtime still fails a timed night.

**one thing the tonight page did that the map must now do.** A film he has already rated comes back only on a comfort rewatch night (`REWATCH_FLOOR`, `gate()` in [src/engine.js](../src/engine.js)), and the map sets the register to null, so today the map can never offer a rewatch. The words are already in `NIGHT_WORDS`: `rewatch`, `a rewatch`, `something we know`, `comfort`. When the bar reads one of them, the rewatch gate opens for that night and the read-back says `rewatch`. No other register is applied; `boys` and `dumb` reach the match as words, as they do now.

**the pick actions move with the picks.** `watch it`, `not tonight` and `never` sit on the card of a pick, with the keys `w` `n` `x` they had on tonight. So the wikipedia key on the card is `o`, not `w`. A pick he sends away is replaced by the next one in the ranking.

- **three picks stand out on the canvas.** They are numbered 1, 2, 3, their names are always shown, and the camera fits all three. Told apart by a heavier stroke and the numeral, never by a colour.
- **the same three are the rows in the drop**, each with its why line in his own titles and numbers. `1` `2` `3` jump to a pick.
- **`watch it` opens the score row** the card already has. The rating carries the night's gates as company and screen, as a tonight rating did (FL-5).
- fewer than three picks under hard gates is the gates working. The drop says how many were held back by an owed runtime.

## 4 · the card

floating, at the right, opaque. It opens on a click or `enter` and closes on `esc`. Top to bottom: title · year, runtime, director · the hook · **the outside links, wikipedia first**, with `o` as its key, then ebert and nyt under FL-4's rules · `nearest you have rated` · the score row · the runtime field last, folded behind the `runtime owed` words.

the focused film gets no hover card. Hover on any other film shows its name and one line.

## 5 · the travel

FL-13 as built: a click lights the six nearest unexplored films, a click on a faint one brings it in and lights its own. This pass only makes it readable in a full window.

- **on focus, the camera fits the film and its neighbours.** No line leaves the window.
- **new stars are named** until his next click, and the legend line counts them: `6 new`.
- **`backspace` goes back one film.** The path is kept for the sitting and does not ride in the json.
- motion budget, one move: new stars draw in · on reveal · 240ms · ease-out · once. None when he has asked for no motion.

## 6 · the canvas repairs

- **one film, one set of neighbours.** The hover line and the `sits between` line cite the same list, or one of them goes. Finding 7 is a facts smell, so it goes first.
- **a label flips to the other side of its node** when it would cross the window edge or slide under a floating box.

## 7 · what gets deleted

`src/starfield.js` (retired), the lens button, its css and its call sites. `settings.starfield` is dropped from the record on load, the way `settings.ask_key` was (FL-19). The chip rows and `gateRow` on the map. The tonight view and the handoff slot. The page header and the tab row. The fixed bottom tab bar from FL-7.

## 8 · the phone

under 700px: the bar across the top, the menu button beside it, the card as a sheet rising from the bottom to half the screen. The map stays live behind it.

## out of scope

- **a see-through card.** He raised it and parked it himself. For the record when it comes back: the hygiene skill bans frosted panels by name, and a card of small grey text over a field of small grey labels will not read. The card is opaque in this pass.
- direction b on the map.
- the geometry. Parasite sits by Grisham (FL-20), and Marty Supreme (4.0) is cited beside Fahrenheit 451. Both are for a geometry pass with the 60/40 lever, after he has used this one.
- posters, the critic table, the shelf's unverified years.

## gates

1. at 1440x780 the map fills the window and nothing scrolls, with a night read, three picks out and a card open.
2. every target 44px or more. Every action in this brief has a key. One tab pass reaches the bar, the drop, the card and the menu, in that order.
3. typed tests, all through the one bar: `a rewatch` brings back only films he scored 8.5 or more · `children of men` · `heat` · `up` · `like heat but funny` · `under 90, solo, cosy` · `not on the laptop` · `something dumb` · one word nothing knows, which still reaches the miss log.
4. no floating box ever covers the focused film or one of the three picks.
5. the fog holds: an unrevealed title appears nowhere except as a search hit marked `unexplored`.
6. an old record loads clean: `settings.starfield` is dropped, and no rating, reveal or miss is lost. Export and import round-trip.
7. grep: em dash = 0 · `starfield` = 0 in `src/`, `index.html` and `app.css`.
8. one fresh subagent refutes before anyone believes it. Then STATE, DECISIONS, commit.
