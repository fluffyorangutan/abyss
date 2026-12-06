# brief · two small fixes

> status · **ratified by Nevil, 19 sep 2026** (FL-29). "add them back" · "take the flags". Written by the brain. A short session; sonnet or opus will do.

for a fresh claude code session in this repo. Read [STATE.md](../STATE.md) and FL-27 to FL-29 in [DECISIONS.md](../DECISIONS.md) first. The locked inheritance holds. No em dashes, lowercase headers.

## 1 · the 21 malayalam films come back

the wikipedia check in the sky and kerala pass dropped 21 rows from the malayalam lane. FL-27 names them: Uttarayanam, Oridathu, Mathilukal, Vidheyan, Peruvazhiyambalam, Thakara, Chamaram, Adaminte Vaariyellu, Deshadanakili Karayarilla, Veendum Chila Veettukaryangal, Kabooliwala, Desadanam, Kathaparayumpol, Action Hero Biju, Moothon, Malik, Jaya Jaya Jaya Jaya Hey, Nanpakal Nerathu Mayakkam, Aattam, Kishkindha Kaandam, Aadujeevitham.

- **a row one year off takes wikidata's year**, and the card says the year came from there, as it already can. These are new rows with no id in anyone's record, so FL-28's reason for keeping a shelf year does not apply to them.
- **a row with no year or no director on wikidata** is read against its wikipedia article by the session. If the article states the fact, the row takes it and says so. If it does not, the field reads `owed` and the row still comes in. A year that is owed is printed as owed, never guessed.
- **a row whose article cannot be found at all stays out**, and is printed.
- the rows were written once already, in the session scratch of the last pass. If they are gone, write them again: facets and tags from the fixed vocabularies in [tools/cards.py](../tools/cards.py), one lowercase hook, `lang: 'malayalam'`, `lane: 'malayalam'`, runtime never a field.
- merge with `tools/merge_catalog.py`, run `tools/links.py` for the new titles, then `tools/build_space.py`. The new cards are placed by their facets until the next scoring run, and marked, as FL-20 allows. Do not rescore for 21 cards.

## 2 · the lexicon flags are taken

`reference/lexicon_flags.md` (retired) holds 42 flagged rows. Nevil said "take the flags", which the file itself defines: write column 4, `my read`, into [src/lexicon.js](../src/lexicon.js) for all 42, then delete the flags file. `magic` takes `spectacle` alone. The mapping changes; no word's place on the map moves. Rebuild the space.

## gates

1. the malayalam lane count is printed before and after. Every new row's year and director name their source, or read `owed`.
2. `mathilukal` in the bar lands on the film.
3. 42 lexicon rows changed, 0 others. The flags file is gone.
4. the fog holds. His ratings are byte for byte what they were. em dash grep = 0.
5. STATE and DECISIONS updated. Commit.
