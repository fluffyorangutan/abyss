# brief · the sky and kerala pass

> status · **ratified by Nevil, 19 sep 2026** (FL-26). He answered yes to all six parts. The two calls marked `his call` are taken as yes on that blanket yes and on nothing more exact; the brain told him so, and either one is his to reverse with a word.

for a fresh claude code session in this repo. The map first pass landed (FL-24) and he used it the same night. Two screenshots and six notes came back. Half of them are about the card and the camera. The other half are about what is on the shelf, and one of those asks for a malayalam lane.

## read first

1. [STATE.md](../STATE.md) · [DECISIONS.md](../DECISIONS.md), FL-13, FL-17, FL-20, FL-24 to FL-26 · [briefs/map_first_brief.md](map_first_brief.md).
2. locked inheritance, unchanged. One law is made plainer here: **never edit a score binds sessions, not him.** His ratings are his to revise. A session still never touches one.
3. hygiene: the `design-hygiene` skill. No em dashes (grep = 0), lowercase headers. The map stays grey-box in two inks.

## 0 · what nevil ruled, 19 sep 2026

- **a rating he has made can be edited.** FL-25.
- **numbers stay.** He raised a scale and parked it himself: "numbers are fine for now". FL-25.
- **the sky holds still.** "page doesn't need to move so much, it does a stark movement, not fluid (like a sky would be)." FL-25.
- **hindi and the other indian languages keep to the classics.** FL-25.
- **malayalam gets the emphasis.** FL-25.
- **the outside links should land on the page.** Part 3 says how far that can go without guessing.

## 1 · a rating can be revised

- **the card of a rated film shows his score, his love and his note, filled in.** Today it opens blank, as if he had never seen it. Fast Five read `0.0` in his screenshot; he scored it 7.5 in chat, and that one is a missing import, part 6.
- **saving over a score keeps the old one.** A rating gains `history`: a list of `{ score, love, note, date }`, oldest first. The card shows it as one quiet line: `was 7.4`. The ledger shows the same line. Export and import carry it. An old record with no history loads clean.
- **the first entry is White Chicks**, 7.4 then 8.9, from his tracker. The date of the change is owed.
- a revision moves the node's size on the spot, as a first rating does.

## 2 · the sky holds still

the map first brief asked the camera to fit a film and all its neighbours on every click, and to re-centre for the card. That was the brain's mistake: it makes the whole field lurch each time he touches it. His second screenshot shows it, Fast Five hauled to the middle with its lines shot out to the left.

- **a click does not move the camera** when the film is on screen and clear of the floating boxes.
- **when it must move, it moves the least it can**: a pan, never a zoom, only far enough to bring the film clear of the bar and the card.
- **a neighbour off screen stays off screen.** Its line ends at the window edge with its name set there, and a click on the name goes to it.
- **the long flight is for the bar only.** A search or a night flies the camera, because he asked to go somewhere.
- motion budget, two moves: the nudge · on click, when needed · 500ms · ease-in-out. The flight · on a bar answer · 1100ms · ease-in-out, zooming out and back in on a long trip. None when he has asked for no motion.
- **seen in the same screenshots, same pass:** the hover card is still a box of three lines and it sits on other labels (`sychopaths` cut off behind it); it becomes the name and one line, as the last brief said. A line is drawn through a label (`Speed`); lines pass under labels. The legend line is overrun by nodes; it gets clear ground.

## 3 · the links land on the page

today all three links are searches, on purpose: FL-4 says a guessed url is an invented fact. The way out is to stop guessing and look each one up, once, offline.

- **wikipedia.** A tool, `tools/links.py`, asks wikipedia's own api for each of the titles, takes the film article, checks its year against ours, and writes the real url into a data file the app reads. A title that does not resolve cleanly keeps the search link and is listed. This runs in a session or by hand. The app still makes no call (FL-19).
- **ebert and nyt stay searches**, and say so: `ebert · search`. Neither has an open lookup, and a session that guesses 1461 review urls is the exact thing FL-4 forbids. If a lookup ever exists, the same data file takes it.
- **`his call` · let the same lookup fill the facts.** The article that gives the url also gives the year, the director and the runtime, through wikidata. That would close two standing debts at once: the shelf's years are from model memory and unverified, and every shelf runtime is owed, which keeps 1224 films out of any timed night. It also breaks a house law: runtimes were typed by hand. **Taken, FL-26.** A looked-up fact with its source and date printed in the card is better than `owed` on a thousand films. His seed rows, typed by hand, are never overwritten; a disagreement is listed for him.

## 4 · the indian shelf, to the classics

the `indian` lane holds 79 titles and leans on the last ten years: 62 of the 79 are from 2010 or later, K.G.F and Kantara among them. His word is classics.

- **re-curate it to the settled canon**, by language: hindi, bengali, tamil, telugu, kannada, marathi. The films a well-watched person in that language would be embarrassed not to know. Ray, Guru Dutt, Hrishikesh Mukherjee, Mani Ratnam are the register; Jaane Bhi Do Yaaro and Nayakan stay. A recent film stays only if it is already spoken of that way.
- **smaller is right.** About 60. Malayalam leaves this lane for its own, part 5.
- **a fact smell to fix on the way:** the lane lists `Drishyam 2015`, which is the hindi remake. The film is the 2013 malayalam one.
- every row gains `lang`, and the card's meta line prints it: `1987 · mani ratnam · tamil`.

## 5 · malayalam, a lane of its own

today about 17 malayalam films sit inside the indian lane, nearly all from after 2015. The goal is a lane that covers malayalam cinema across every era.

- **a `malayalam` lane of about 130 titles, across every era:** the parallel cinema (Adoor, Aravindan, John Abraham) · the middle cinema of the eighties (Padmarajan, Bharathan, K. G. George) · the writers' decade (M. T., Lohithadas, Sreenivasan with Sathyan Anthikad, Sibi Malayil, the Priyadarshan and Mohanlal comedies) · the new wave from 2011 on (Lijo Jose Pellissery, Dileesh Pothan, the Fahadh Faasil run). The eras are a checklist for coverage and never a field on screen.
- **curated by the strongest model in the session, not by sonnet fan-out.** Model memory is thinner here than for hollywood, and a wrong year on these films is a wrong fact. **Every row is checked against its wikipedia article before the merge, and a row that does not check is dropped and printed.** This is why part 3's lookup runs first.
- **the word works.** `malayalam`, `mallu` and `kerala` in the bar centre the lane, revealed or not yet, the way `indian` finds its lane today. The fog still holds: a film he has not revealed is not drawn.
- **the door in.** The json of 18 sep 2026 holds no rating for any of the 17, so every one will be cited against films he knows: `sits near hot fuzz (8.6)`. That is the bridge working, leave it. **Rapid fire gains a `malayalam` deck**, the 40 best known, so one sitting tells the map which he has seen.
- **`his call` · a starting shelf.** His own law: a good film is not always a good way in. The brain can mark about 12 rows as `start here`, and the word `start` with `malayalam` brings those out as picks. Or the lane stays flat and the map does the leading. **Taken, FL-26.** Twelve doors is a kinder start than a hundred and thirty.
- the new cards are scored on the 32 axes in the same session (`tools/score.py`, about 4 chunks), so they sit in the scored space as every other card does.

## 6 · the thirty ratings the app never got

[reference/reconcile_2026-09-19.md](../reference/reconcile_2026-09-19.md) lists 30 ratings he gave in chat that never reached the app, The Rock 8.7 and Shin Godzilla 9.1 among them. They go into the seed verbatim, source `chat`, with their notes as his words. A film that is already a candidate or on the shelf takes the rating where it sits. One that is nowhere gets a row with its facts owed. The map is ranking his nights without Greenland 5.4, San Andreas 5.9 and Kong: Skull Island 6.2, which is where his dead lane is.

## out of scope

- a rating scale. Parked by him.
- a see-through card. Still parked.
- direction b on the map.
- the geometry lever (Parasite, FL-20). After this pass the space has 130 new cards; judge it then.

## gates

1. a rated film's card opens filled. A revision keeps the old number, shows `was`, and round-trips through export and import.
2. ten clicks on films in view move the camera zero times. A click on a film under the card moves it once, by less than the card's width.
3. `tools/links.py` prints how many of the titles landed, how many fell back to search, and every year it disagreed on. No url in the data file was typed or guessed.
4. every malayalam row carries a year and a director that match its article. The count dropped is printed.
5. `malayalam` in the bar lands on the lane. `start, malayalam` brings out three of the twelve, if he took that call.
6. his 88 seeded scores are byte for byte what they were. The 30 added match the reconcile sheet.
7. the fog holds. The app makes no call. em dash grep = 0.
8. one fresh subagent refutes before anyone believes it. Then STATE, DECISIONS, commit.
