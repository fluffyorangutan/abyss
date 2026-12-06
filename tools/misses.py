#!/usr/bin/env python3
"""misses · the words the map did not know, checked as films, then printed as lexicon rows.

    python3 tools/misses.py path/to/flicks-export.json

the rule: a miss is checked as a film before it is taught as a word.

the map writes a word nothing understood into the record under "misses", and the
profile page lists them. this reads a downloaded record and prints each word as a
row for src/lexicon.js with an empty list, ready for the next session to fill in
by hand. a word the lexicon already holds is skipped, because it was taught after
the file was downloaded.

the app cannot know a title it has never held (FL-36), so the fork lives here. each
fresh miss is searched on wikipedia as "<word> film", through the same api and cache
as tools/links.py, and the first hit wikidata calls a film is printed beside the row
with its year, or "no film found". a miss typed alone in the bar, with no night word
around it, is printed first and flagged "typed alone": one word alone is far more
often a title than a mood. the session reading the output decides: a shelf row, a
lexicon row, or dropped. the tool decides nothing.

it prints and writes nothing but the lookup cache. a new row is placed by its facets
until the next scoring run (tools/score.py), exactly as a new card is, so no rerun is
needed to teach the app a word. see DECISIONS FL-19 and FL-36.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import cards as cardlib  # noqa: E402
import links  # noqa: E402


def alone(word, phrase):
    """true when the bar held this word and nothing else."""
    return re.sub(r'[^a-z0-9]+', '', str(phrase).lower()) == word


def film_for(cache, word):
    """wikipedia's first film for "<word> film", as "Title (year)", or None."""
    hits = links.ask_search(cache, '%s film' % word)
    links.ask_pages(cache, hits)
    links.ask_items(cache, [p['qid'] for p in (cache['pages'].get(h) for h in hits) if p and p.get('qid')])
    for h in hits:
        p = cache['pages'].get(h)
        if not p or p['disamb'] or not p.get('qid'):
            continue
        item = cache['items'].get(p['qid'])
        # a film has a release year. a person, a genre or a filmography can carry
        # "film" in its one line and still has none, so it does not count.
        y = links.first_year(item)
        if links.is_film(item) and y:
            return '%s (%s)' % (links.bare(p['title']), y)
    return None


def main():
    argv = sys.argv[1:]
    if len(argv) != 1:
        raise SystemExit('give it one downloaded record · python3 tools/misses.py flicks.json')
    with open(argv[0]) as f:
        record = json.load(f)
    rows = record.get('misses') or []
    if not isinstance(rows, list) or not rows:
        print('no misses in that file · nothing to add')
        return 0

    known = cardlib.load_lexicon()
    fresh, taught, odd = [], [], []
    lone = set()      # a word typed alone in any of its rows
    for m in rows:
        if not isinstance(m, dict):
            continue
        word = str(m.get('word') or '').strip().lower()
        if not word:
            continue
        # a lexicon key is one word of letters and digits, because the night box
        # splits on spaces and hyphens. anything else cannot be a row as it is.
        if not re.fullmatch(r'[a-z0-9]{2,}', word):
            odd.append(word)
        elif word in known:
            taught.append(word)
        else:
            if alone(word, m.get('phrase') or ''):
                lone.add(word)
            if word not in [r[0] for r in fresh]:
                fresh.append((word, m.get('phrase') or '', m.get('on') or ''))

    print('misses       %d in the file · %d new · %d already in the lexicon'
          % (len(rows), len(fresh), len(taught)))
    if odd:
        print('not a word a row can hold · %s' % ', '.join(odd))
    if not fresh:
        return 0

    # typed alone first. the order inside each group is the order of the log.
    fresh.sort(key=lambda r: 0 if r[0] in lone else 1)

    # one failed lookup means the network is gone. the rest are not asked, so an
    # offline run ends in one wait, not one per word.
    cache = links.load_cache()
    films = {}
    down = None
    for word, _, _ in fresh:
        if down:
            films[word] = False
            continue
        try:
            films[word] = film_for(cache, word)
        except SystemExit as e:  # the lookup gave up; the rows still print
            films[word] = False
            down = str(e)
    links.save_cache(cache)
    if down:
        print('film lookup failed · %s' % down)

    print('')
    print('  // from the miss log, %d words. a miss is checked as a film before it is taught as' % len(fresh))
    print('  // a word: a film beside a row may want a shelf row, not a lexicon row. fill each')
    print('  // list with facets or tags, or leave it empty when nothing holds the word honestly.')
    for word, phrase, on in fresh:
        key = word if re.fullmatch(r'[a-z_$][a-z0-9_$]*', word) else "'%s'" % word
        film = films.get(word)
        bits = []
        if word in lone:
            bits.append('typed alone')
        bits.append('film · %s' % film if film else
                    'film lookup failed' if film is False else 'no film found')
        if phrase:
            bits.append('"%s" · %s' % (phrase, on))
        print('  %s: [],  // %s' % (key, ' · '.join(bits)))
    return 0


if __name__ == '__main__':
    sys.exit(main() or 0)
