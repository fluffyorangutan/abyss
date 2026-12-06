# brief · the space pass · wireframe, no design

for a cowork session working in this repo. this is a wireframe pass: working geometry, grey boxes, zero visual design. the ui ruling stays with direction b and is not touched here.

## read first

1. `STATE.md` and `DECISIONS.md` in the repo root. the locked inheritance at the bottom of DECISIONS.md is law: the 88 ratings are verbatim and never edited · love and score are separate axes · the json is the product · single user, local first, no backend.
2. `src/config.js` and `src/engine.js` · the gates and the register weights. this pass bypasses the register weights on one path; it never touches the gates.
3. copy hygiene: no em dashes anywhere (grep = 0) · lowercase headers · no banned ai vocabulary · rank with numbers, explain in sentences; no score or percentage ever reaches the screen.

## why this pass exists

the engine finds what its axes name and nothing else. the real failure: a real night wanted the top gear botswana special, an answer no register or tag list could produce, because it is an association (hangout · travel · warmth · comfort), not a filter result. the fix is a similarity space, not more constants. FL-3's register steering stays for the chip path; the map is the second path.

## what gets built

### 1. the embedding job (offline, once)

- one card per title, every rated film, every candidate, and the watched tv set (arrested development, fawlty towers, andor, top gear specials at minimum; nevil extends the list). card text: title · year · tags · runtime · a two-line tone description written for this job · nevil's score, love flag, and note verbatim where they exist.
- embed all cards in one batch in this cowork session. this is the only api spend in the whole feature: one batch, never at runtime, roughly 200 small calls once.
- project to 2d locally (umap or t-sne, whichever is installable; else pca) and write `src/space.json`: id, x, y, and the k = 8 nearest neighbors with distances, precomputed.
- `space.json` is derived data, rebuildable from cards + a rerun. it is versioned inside the export but losing it never loses a rating.
- fallback if the session has no embedding access: hand-scored axes from the taste profile, pca to 2d, and `"geometry": "placeholder"` written into the file so the swap is honest and visible.

### 2. the map surface (grey-box, in the app)

a fifth tab: **map**. plain es modules like the rest, no build step, no libraries beyond what a `<canvas>` or svg needs. wireframe look only: the app.css ux-pass register, system font, hairlines, one grey. any colour, type, or styling decision is a violation of this brief, not a bonus.

- every title is a node. solid = rated · dotted = ghost (unrated candidate or tv) · node size = score where one exists · the love mark on loved titles, drawn distinct from size so the two axes stay visibly separate.
- pan and zoom, smooth on the 13" macbook trackpad, 250+ nodes. three zoom registers: far = clusters with a few anchor labels · mid = all labels in view · near = one neighborhood.
- hover: title, year, and its three nearest rated neighbors by name. click: a side rail with the full card, the neighbor list, and the outside links per FL-4.
- ghost prediction: distance-weighted mean of the k nearest rated neighbors. spoken in sentences, never a decimal: "sits between dazed and confused (9.1) and everybody wants some!! (8.7)". the number stays internal.
- select a region or a node and hit **tonight from here**: the neighborhood becomes the candidate pool, the gates (time, room, company) still filter it, the register weights are bypassed. the three picks land on the tonight surface unchanged in behaviour (FL-5, FL-8 intact).
- search box that flies the camera to a title. keyboard path: `/` to search, arrows to walk neighbors, enter to open the rail.

### 3. the chat stub (wireframe only, no api)

a text input on the map surface. typing a night ("something cozy, travel-ish") runs a local keyword match against the cards to centre the camera on the best neighborhood, and shows, in a collapsed block, the exact compact context pack a real call would send (profile digest + gate state + shortlist of 10 with neighbors). no api call is made in this pass. the block exists so the cost of the future call is visible and small before it is ever wired.

## what this pass must not do

- no api calls at runtime, ever. the embedding job is a build step.
- no visual design. direction b owns the look; the map gets ruled into it in a later pass.
- no edits to ratings, gates, export shape (beyond adding the versioned space block), or the four existing surfaces except the tonight handoff hook.
- no 3d. depth spends itself on size, solidity, and the love mark instead.

## acceptance

1. map loads all rated titles + candidates + the tv set; pan and zoom stay smooth on the 13".
2. the botswana test: a neighborhood exists where hangout, travel, and warmth sit together, and top gear botswana appears in it as a ghost. this is the whole point; if it fails, the cards are rewritten before anything else is polished.
3. hover and rail cite real neighbors by name; no numeric score or distance reaches the screen for ghosts.
4. tonight from here returns three picks that respect the time and room gates.
5. chat stub centres the camera on a plausible neighborhood for three test phrasings and shows its context pack.
6. `space.json` rebuilds from the cards with one command; export and import round-trip it.
7. em-dash grep = 0 · lowercase headers · no banned vocabulary.
8. STATE.md and DECISIONS.md updated; the decisions land as the next FL numbers (the space exists · what the map bypasses and what it may never touch · the one-batch spend rule).

## out of scope

the visual pass on the map · the live chat call · re-embedding on every edit (a new title embeds at log time or waits for the next batch) · posters on nodes · any streaming or metadata api.
