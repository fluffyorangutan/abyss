# brief · the growth pass

for a fresh cowork session working in this repo. the wireframe map shipped and passed its acceptance, including the botswana test. a week of real use surfaced six findings; five share one root cause: the geometry is still the placeholder. this pass makes the map think, grow, and take ratings, and demotes the filter rows to what they should have been.

## read first

1. `STATE.md` · `DECISIONS.md` · `briefs/space_pass_brief.md` (the map's origin contract; its laws carry forward).
2. locked inheritance, unchanged: the ratings are verbatim and never edited · love and score are separate axes · the json is the product · single user, local first, no backend · rank with numbers, explain in sentences · no score or percentage on screen for ghosts.
3. hygiene: no em dashes anywhere (grep = 0) · lowercase headers · no banned ai vocabulary · the ui direction still belongs to direction b; everything here stays grey-box except where the starfield experiment says otherwise.

## finding zero, fix first: the embedding batch

the badge reads `geometry · placeholder` because the batch never ran. run it now, exactly as the space brief specified: one card per title, one batch, the only api spend in the app. two additions:

- the batch covers the full catalog including the dormant titles below, so the space never needs re-projection when stars are revealed.
- embed a **night lexicon** in the same batch: ~200 curated mood and register words (romcom, cozy, dumb, heist, travel, loud, quiet, gunfire, tearjerker, and so on). each lexicon word gets a position in the same space. a night phrase then resolves locally: its words look up lexicon positions, no api call, and "romcom" centres the map even though no card carries the word.
- `space.json` records `geometry: "embedded"` plus the model id and date. the placeholder badge disappears only when that is true.

## 1 · the dormant catalog and the wiki walk

the map currently ends at 237 titles. give it room to grow:

- curate ~1000 to 1500 additional titles into `src/catalog_dormant.js`: cards with facets, tags, runtime where known (`owed` where not), spread across his named lanes and their adjacencies, plus the filmographies of his named directors and actors. hand-curated, provenance stated; no api.
- dormant titles are a third visual state: **faint** (solid = rated · dotted = ghost candidate · faint = unexplored). faint stars are invisible until revealed.
- **the reveal**: clicking any node ignites its k nearest dormant neighbours as faint stars. clicking a faint star makes it a full ghost and ignites its own neighbours. exploration cascades outward like a wiki walk; the map is fog-of-war over taste.
- revealed ids persist in the json and round-trip through export and import. exploration is data.

## 1b · the outside links actually land

nevil wiki-walks in real life; the app's wikipedia links should land on articles, not search result pages. FL-4's law stands (no guessed slugs, ever), but the search url gets smarter: query `Title (YEAR film)` with wikipedia's go parameter, so an exact match redirects straight to the article and only a true miss shows results. fall back to `Title (film)` and then bare `Title` in the link order. same treatment on picks, rapid fire cards, ledger rows and the map rail. test with Heat (a disambiguation trap) and The Core (a clean match).

## 2 · log on the map

the rail card gains the same fields tonight's picks carry (the FL-5 pattern): score, the love toggle, a one-line note, save. saving writes the rating with the date and the night's company and screen if gates are set, and the node flips dotted to solid in place, live. a film found on the map and already seen gets rated where it stands, not on another tab.

## 3 · the sentence speaks the gates

the filter chips have grown into furniture. demote them:

- the night box becomes the primary input. "under 90, cinema, solo, something dumb" parses locally into the time, screen, company and register gates. the existing `read as ·` line shows what was understood.
- the chips remain as read-back state, tappable to correct a misparse, visually quieter than the box. no chip is removed from the code; they lose primacy, not existence.
- parse rules are plain keyword tables in `config.js`, not cleverness. an unparsed fragment stays in the box and flows into the neighbourhood match as before.

## 4 · ask, the last mile

when the local match and the lexicon both whiff, the failure line ("no card carries any of those words. try plainer ones.") grows one link: **ask**. clicking it, and only clicking it, sends the compact context pack the stub already displays, in one call, to one adapter:

- `src/ask.js` is the whole integration: reads an api key from the app's settings (stored in the json, never hardcoded), calls a small fast model, max tokens kept small, returns a target neighbourhood centre and a one-sentence why. no key set: the link says `ask · needs a key in profile` and does nothing else.
- never auto-fires, never retries silently, never runs on page load. one click, one call, one answer. the button is the budget.

## 5 · starfield, an experiment behind a flag

a second lens on the same space, off by default, toggled from the map header: dark ground, nodes as stars, gentle parallax drift, the 2d projection given depth by score (his high ratings burn nearer). canvas and vanilla js; if a tiny vendored library is unavoidable, it is committed to the repo, not fetched. this lens is allowed its dark look because darkness is the experiment; everything else in the app stays grey-box awaiting direction b. if it fights the trackpad, it ships behind the flag anyway and the finding is written down. the 2d map remains the default lens, non-negotiable.

## must not

- no runtime api calls except the ask click. the embedding batch is a build step.
- no edits to existing ratings, the gates law, or the export shape beyond the new blocks (revealed ids, settings, dormant catalog version).
- no ui polish outside the starfield flag. direction b rules the look in its own pass.
- no register chips returning to the map path; they stay off there per the space pass.

## acceptance

1. the placeholder badge is gone; `space.json` carries `geometry: "embedded"` with model id and date.
2. "romcom" centres the map with zero api calls. the botswana test still passes.
3. clicking the core ignites faint unexplored stars near it; clicking one cascades further; a reload and an export-import round-trip keep everything revealed.
4. a ghost rated from the rail turns solid in place and lands in the export with date and context.
5. typing "under 90, cinema, solo, something dumb" sets all four gates; the chips read back the parse; tapping a chip corrects it.
6. the ask link appears only after a whiff, fires exactly one call per click, and degrades to a plain message with no key set.
7. starfield toggles on and off; the 2d lens stays default; all four original surfaces and the profile still work untouched.
7b. the wikipedia link on Heat lands on the 1995 film's article, not a search page; The Core lands clean; a genuinely ambiguous miss still falls back to results rather than a guessed slug.
8. em-dash grep = 0 · lowercase headers · no banned vocabulary · STATE.md and DECISIONS.md updated, decisions landing as the next FL numbers (the geometry is real now · the map grows by exploration · the sentence outranks the chips · the ask budget is the click).

## out of scope

posters · tmdb or any metadata api · streaming availability · an always-on chat · re-running the embedding batch on every edit (new titles embed at the next batch, or sit as facet-placed until then, marked) · the direction b ruling itself.
