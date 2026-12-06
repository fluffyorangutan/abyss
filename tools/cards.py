#!/usr/bin/env python3
"""cards · one card per title, read out of the real data. shared by both tools.

    from cards import load_cards, card_text

build_space.py turns these cards into geometry. embed.py turns them into text for
the embedding batch. both have to see exactly the same set, so the loader lives
here once and neither tool keeps its own copy of it.

a card is one title: the facts from src/seed.js, the two hand-written lines from
tools/tone.json, and for a dormant row the curated line from src/catalog_dormant.js.
nothing here writes a score, edits a rating or guesses a missing fact. a fact that
is not in the files stays None and reads owed wherever it is shown.
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

from jsread import read_export  # noqa: E402


# the facet vocabulary, fixed. a card may only score facets from this list.
# it is fixed on purpose: derived from the cards, a typo becomes a new facet that
# nothing else shares, and the space quietly loses the word it was meant to carry.
# adding a facet is a deliberate edit here, then a rerun of tools/build_space.py.
# it lives in this file because both tools read it, the batch as well as the build.
FACETS = [
    'absurd', 'animation', 'art', 'banter', 'bleak', 'brotherhood', 'cars', 'chase',
    'city', 'class', 'comfort', 'con', 'cool', 'courtroom', 'craft', 'crime',
    'deadpan', 'desert', 'dread', 'ensemble', 'family', 'farce', 'fights', 'food',
    'friendship', 'future', 'grief', 'guns', 'hangout', 'heist', 'jungle', 'kids',
    'language', 'law', 'loneliness', 'loud', 'machines', 'marriage', 'memory', 'money',
    'monsters', 'music', 'mystery', 'nature', 'night', 'nostalgia', 'obsession', 'period',
    'politics', 'press', 'procedure', 'quiet', 'religion', 'revenge', 'road', 'romance',
    'satire', 'school', 'sea', 'silly', 'small-town', 'space', 'spectacle', 'sport',
    'summer', 'survival', 'tender', 'trains', 'travel', 'underdog', 'war', 'warmth',
    'work', 'youth',
]


def _read(*parts):
    with open(os.path.join(ROOT, *parts)) as f:
        return f.read()


def slug(title, year):
    """the card id. one title plus its year, lowercased, non-letters to dashes."""
    out = []
    for ch in str(title).lower():
        out.append(ch if ch.isalnum() else '-')
    s = ''.join(out)
    while '--' in s:
        s = s.replace('--', '-')
    s = s.strip('-')
    return s + '-' + str(year) if year else s


# ---------------------------------------------------------------------------
# the small tables the cards are checked against
# ---------------------------------------------------------------------------
def load_tags():
    """TAGS from src/config.js · the tag key on the left, the plain words on the right."""
    return read_export(_read('src', 'config.js'), 'TAGS')


def load_lexicon():
    """LEXICON from src/lexicon.js · a word nevil types, and what it means.

    the batch embeds the words too, so a night phrase resolves against the same
    space the cards sit in. the order is the order of the file, which is stable.

    both tools read the keys and never the values. a row mapped to an empty list,
    like hindi or korean, has no facet to fall back on, and that is the reason it
    needs a position of its own more than any other row does. it is embedded like
    the rest.
    """
    return read_export(_read('src', 'lexicon.js'), 'LEXICON')


def load_tone():
    """tools/tone.json · two hand-written lines per seed title."""
    with open(os.path.join(HERE, 'tone.json')) as f:
        return json.load(f)


# ---------------------------------------------------------------------------
# the cards
# ---------------------------------------------------------------------------
def load_cards():
    """every card, keyed by id, plus a report of what was owed, dropped or unused.

    the seed set comes first and wins every collision: a dormant row whose id is
    already on the map is dropped, because the seed row carries his own score and
    the curated row never can.
    """
    seed_src = _read('src', 'seed.js')
    SEED = read_export(seed_src, 'SEED')
    META = read_export(seed_src, 'META')
    POOL = read_export(seed_src, 'POOL')
    TV_SET = read_export(seed_src, 'TV_SET')
    tone = load_tone()
    tag_keys = set(load_tags())
    facet_keys = set(FACETS)

    cards = {}
    missing_tone = []

    def add(title, year=None, tags=None, runtime=None, kind='ghost',
            score=None, love=False, note=None, hook=None, tv=False,
            director=None, cast=None, lang=None, start=False):
        # two rated films can share a title. 'title year' is read first, here too.
        lines = tone.get('%s %s' % (title, year)) if year else None
        lines = lines or tone.get(title)
        if not lines:
            missing_tone.append(title)
            lines = ['tone owed', '']
        cid = slug(title, year)
        if cid in cards:
            c = cards[cid]
            # a title can arrive twice (rated and also loved). keep the richer row.
            if score is not None and c['score'] is None:
                c['score'] = score
            c['love'] = c['love'] or love
            return c
        facets = [f.strip() for f in lines[1].split('·') if f.strip()] if len(lines) > 1 else []
        cards[cid] = {
            'id': cid,
            'title': title,
            'year': year,
            'tags': list(tags or []),
            'runtime_min': runtime,
            'director': director,
            'cast': list(cast or []),
            'tv': tv,
            'kind': kind,             # rated · ghost · dormant
            'score': score,
            'love': love,
            'note': note,
            'hook': hook,
            'tone': lines[0],
            'facets': facets,
            'dormant': False,
            'lane': None,
            'lang': lang,
            'start': bool(start),
        }
        return cards[cid]

    for r in SEED['ratings']:
        # two rated films can share a title. 'title year' is read first.
        meta = META.get('%s %s' % (r['title'], r.get('year')), None) or META.get(r['title'], {})
        add(r['title'], r.get('year'), meta.get('t', []), meta.get('r'),
            kind='rated' if r.get('score') is not None else 'ghost',
            score=r.get('score'), love=bool(r.get('love')), note=r.get('note'),
            tv=bool(r.get('tv')), director=meta.get('d'))

    for title in SEED['loved_unrated']:
        meta = META.get(title, {})
        add(title, None, meta.get('t', []), meta.get('r'), kind='ghost',
            love=True, director=meta.get('d'))

    for w in SEED['watchlist']:
        add(w['title'], w.get('year'), [], None, kind='ghost', note=w.get('note'))

    for p in POOL:
        add(p['title'], p.get('year'), p.get('t', []), p.get('r'), kind='ghost',
            hook=p.get('hook'), director=p.get('d'), cast=p.get('cast'),
            lang=p.get('lang'), start=p.get('start'))

    for t in TV_SET:
        add(t['title'], t.get('year'), t.get('t', []), None, kind='ghost',
            hook=t.get('hook'), tv=True)

    seed_ids = sorted(cards)

    # the dormant shelf. every row is a node the map keeps faint until it is revealed.
    dormant_rows, catalog_version, catalog_note = _load_dormant()
    dropped = []
    bad_words = {}
    for row in dormant_rows:
        title = row.get('title')
        if not title:
            continue
        cid = slug(title, row.get('year'))
        if cid in cards:
            dropped.append(title)
            continue
        # a typo in a curated file of this size must not stop the build, so the
        # word is dropped and counted instead. the seed set keeps the hard stop.
        facets = []
        for f in row.get('f') or []:
            if f in facet_keys:
                facets.append(f)
            else:
                bad_words[f] = bad_words.get(f, 0) + 1
        tags = []
        for t in row.get('t') or []:
            if t in tag_keys:
                tags.append(t)
            else:
                bad_words[t] = bad_words.get(t, 0) + 1
        hook = row.get('hook')
        cards[cid] = {
            'id': cid,
            'title': title,
            'year': row.get('year'),
            'tags': tags,
            # a curated runtime would be a guess, and a guessed runtime clears a
            # hard time gate silently. it stays owed until he types one.
            'runtime_min': None,
            'director': row.get('d'),
            'cast': list(row.get('cast') or []),
            'tv': False,
            'kind': 'dormant',
            'score': None,
            'love': False,
            'note': None,
            'hook': hook,
            'tone': hook,             # a dormant row has no tone.json entry
            'facets': facets,
            'dormant': True,
            'lane': row.get('lane'),
            'lang': row.get('lang'),
            'start': bool(row.get('start')),
            'ysrc': row.get('ysrc'),
            'dsrc': row.get('dsrc'),
        }

    tone_keys = set(tone) - {'_note'}
    used = {c['title'] for c in cards.values()} | {'%s %s' % (c['title'], c['year']) for c in cards.values()}
    unused = sorted(tone_keys - used)

    report = {
        'seed_ids': seed_ids,
        'dormant_ids': sorted(c['id'] for c in cards.values() if c['dormant']),
        'missing_tone': sorted(missing_tone),
        'tone_unused': unused,
        'dormant_dropped': dropped,
        'dormant_bad_words': bad_words,
        'catalog_version': catalog_version,
        'catalog_note': catalog_note,
    }
    return cards, report


def _load_dormant():
    """src/catalog_dormant.js, if it is there. a missing file is loud, not fatal."""
    path = os.path.join(ROOT, 'src', 'catalog_dormant.js')
    if not os.path.exists(path):
        return [], None, 'src/catalog_dormant.js is not here, so nothing is dormant'
    src = _read('src', 'catalog_dormant.js')
    rows = read_export(src, 'DORMANT')
    try:
        version = read_export(src, 'DORMANT_VERSION')
    except ValueError:
        version = None
    return rows, version, None


def report_lines(cards, report):
    """the plain lines both tools print about the load."""
    ids = sorted(cards)
    dormant = len(report['dormant_ids'])
    rated = sum(1 for c in cards.values() if c['kind'] == 'rated')
    lines = [
        'cards        %d · seed %d · dormant %d' % (len(ids), len(ids) - dormant, dormant),
        'rated        %d · ghosts %d' % (rated, len(ids) - dormant - rated),
    ]
    if report['catalog_note']:
        lines.append('catalog      %s' % report['catalog_note'])
    else:
        lines.append('catalog      dormant version %s' % report['catalog_version'])
    if report['missing_tone']:
        lines.append('tone owed    %d · %s'
                     % (len(report['missing_tone']), ', '.join(report['missing_tone'])))
    if report['tone_unused']:
        lines.append('card unused  %s · on the never list, so off the map'
                     % ', '.join(report['tone_unused']))
    if report['dormant_dropped']:
        lines.append('dormant drop %d already on the map, the seed row wins · %s'
                     % (len(report['dormant_dropped']),
                        ', '.join(sorted(report['dormant_dropped'])[:8])))
    if report['dormant_bad_words']:
        pairs = sorted(report['dormant_bad_words'].items(), key=lambda kv: (-kv[1], kv[0]))
        lines.append('dormant word not in the vocabulary, dropped · %s'
                     % ' · '.join('%s %d' % (w, n) for w, n in pairs))
    return lines


# ---------------------------------------------------------------------------
# the card text · what the embedding batch reads
# ---------------------------------------------------------------------------
def card_text(card, labels=None):
    """one card as plain text, the way the space brief describes it.

    runtime is left out on purpose. every dormant row has an owed runtime, so
    putting it in the text would teach the model that dormant means short of a
    fact rather than short of a watch.
    """
    labels = load_tags() if labels is None else labels
    lines = []
    head = card['title']
    if card['year']:
        head += ' (%s)' % card['year']
    lines.append(head)
    if card['director']:
        lines.append('directed by ' + card['director'])
    if card['cast']:
        lines.append('with ' + ', '.join(card['cast']))
    if card['tags']:
        lines.append('tags · ' + ' · '.join(labels.get(t, t) for t in card['tags']))
    if card['facets']:
        lines.append('facets · ' + ' · '.join(card['facets']))
    if card['tone']:
        lines.append(card['tone'])
    if card['hook'] and card['hook'] != card['tone']:
        lines.append(card['hook'])
    if card['score'] is not None:
        lines.append('nevil rated it %.1f' % card['score'])
    if card['love']:
        lines.append('nevil loves it')
    if card['note']:
        lines.append('his note · ' + card['note'])
    return '\n'.join(lines)
