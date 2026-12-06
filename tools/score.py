#!/usr/bin/env python3
"""score · the scoring pass. claude scores every card and every night word on 32 axes.

    python3 tools/score.py --prep
    python3 tools/score.py --check [chunk ...]
    python3 tools/score.py --merge
    python3 tools/score.py --prep-new
    python3 tools/score.py --merge-new

there is no embedding endpoint at anthropic and a claude subscription is not an api key, so
the vectors for the map are made inside a claude code session instead of by a
request. this tool does the two ends and never calls anything:

  --prep   reads the cards through tools/cards.py (the same set tools/embed.py and
           tools/build_space.py read), every word in src/lexicon.js, and the axes in
           tools/axes.json, and writes one chunk file per 40 cards and per 60 words
           into tools/scores/in/. a chunk file is the whole task: the axes, the five
           calibration cards, the items, and the exact shape wanted back.
  --check  the refute. it reads what came back in tools/scores/out/, checks the
           shape, and measures the five calibration films across every chunk.
           per axis it prints the widest single read and the share of reads
           within 1 point of the median. per chunk it counts the calibration
           cells that sit more than 1 point off the median; a chunk over
           DRIFT_CELLS has drifted as a whole and gets scored again. then the ten
           nearest seed titles of five films he knows cold, so the space can be
           read before the build.
           with chunk names it only checks those files, which is what a scorer
           runs on its own output before it reports back.
  --merge  refuses while any chunk is missing or malformed, then writes
           tools/vectors.json in the shape tools/embed.py writes, plus
           geometry "scored" and the axis keys. tools/build_space.py reads it.

  --prep-new   the same chunks, for only the cards and words tools/vectors.json does
               not hold yet. --check then measures each chunk's calibration read against
               the medians already in the record, not against the few new chunks.
  --merge-new  adds what came back to tools/vectors.json, drops ids no longer in the
               set, and refuses unless the file then covers every card and word.

the run itself is by hand, in a session on opus: prep, one sonnet subagent per
chunk file in waves of ten, check, rescore what it names, merge, build.

the axis scores are geometry and nothing else. they never reach the screen, never
touch tonight, and are never called a rating. the scorer never sees his ratings:
the score line, the love line and his note are stripped from every card before it
goes into a chunk. tools/scores/ is session scratch and stays out of git.
"""

import datetime
import json
import math
import os
import sys
from operator import mul

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import cards as cardlib  # noqa: E402

CARDS_PER_CHUNK = 40
WORDS_PER_CHUNK = 60
SPREAD_MAX = 2          # a calibration read this far from the median is still the same read
DRIFT_CELLS = 8         # of the 160 calibration cells, how many may sit more than 1 point
                        # off the median before a chunk counts as drifted. 5 in 100.
# why not the brief's rule, a spread over 2 on any axis rescores the chunk: measured on
# 18 sep 2026 across 35 chunks, 97.6% of calibration reads sat within 1 point of the
# median, and still 29 chunks held at least one read further out. that is one noisy
# read in a hundred, and a rescore draws the same noise again. max minus min over 65
# samples never settles at 2. a chunk whose whole read is off is the thing to catch,
# and this counts it. one rescore per chunk: a rescore moves the medians a little, so
# a chunk near the line can cross it again, and chasing that is chasing noise. a chunk
# named twice stays as scored and is written down. see DECISIONS FL-20.
MODEL = 'claude-sonnet-5'
IN_DIR = os.path.join(HERE, 'scores', 'in')
OUT_DIR = os.path.join(HERE, 'scores', 'out')
VECTORS = os.path.join(HERE, 'vectors.json')

# the same five at the head of every chunk. famous enough that every scorer knows
# them, far enough apart that together they touch most of the axes.
CALIBRATION = ['12 Angry Men', 'The Matrix', 'Hot Fuzz', 'Spirited Away', 'Parasite']

# the five titles --check prints neighbours for. the acceptance reads these too.
KNOWN_COLD = ['Arrival', 'Hot Fuzz', 'Heat', 'Parasite', 'Spirited Away']


# ---------------------------------------------------------------------------
# the inputs
# ---------------------------------------------------------------------------
def load_axes():
    with open(os.path.join(HERE, 'axes.json')) as f:
        raw = json.load(f)
    axes = raw['axes']
    keys = [a['key'] for a in axes]
    if len(keys) != 32 or len(set(keys)) != 32:
        raise SystemExit('tools/axes.json has to hold 32 distinct axes · it holds %d' % len(set(keys)))
    return axes, keys


def title_index(cards):
    """seed title to card. an anchor or a calibration card has to be one of his."""
    out = {}
    for c in cards.values():
        if not c['dormant']:
            out.setdefault(c['title'], c)
    return out


def named(card):
    return '%s (%s)' % (card['title'], card['year']) if card['year'] else card['title']


def scrubbed_text(card, labels):
    """the card text tools/embed.py would send, minus everything that is his verdict.

    card_text() appends the score, the love and his note when they are set. the
    scorer sees titles and what the films are, never how he rated them.
    """
    clean = dict(card, score=None, love=False, note=None)
    return cardlib.card_text(clean, labels)


def calibration_cards(cards):
    by_title = title_index(cards)
    out = []
    for t in CALIBRATION:
        c = by_title.get(t)
        if c is None:
            raise SystemExit('calibration card %r is not a seed card · fix CALIBRATION' % t)
        out.append(c)
    return out


# ---------------------------------------------------------------------------
# the task text · written into every chunk, so the prompt is only a path
# ---------------------------------------------------------------------------
def task_text(kind, name, n_items):
    # absolute, because a subagent's working folder is not guaranteed to be this one
    out_path = os.path.join(OUT_DIR, name + '.json')
    tool = os.path.join(HERE, 'score.py')
    head = [
        'you are scoring for a map of films. every item below gets a number from 0 to 10 on',
        'each of the 32 axes in `axes`. the 32 numbers become the item\'s position on the map.',
        '',
        'the scale is intensity, not quality. 0 means the thing is absent. 10 means the film',
        'is made of it. a bad loud film is still a 10 on loud. use the whole range: 0, 1 and 2',
        'are normal answers, and most films are near 0 on most axes. each axis names two',
        'anchor films from the same record: `high` is a film near 10 on that axis, `low` is',
        'a film near 0. score against those two, so every chunk uses the same ruler.',
        '',
        'bands, for every axis · 0 absent · 2 a trace · 4 a clear strand · 6 a main strand ·',
        '8 what the film is mostly about or like · 10 the film is made of it.',
        '',
    ]
    if kind in ('cards', 'new_cards'):
        body = [
            'score the five `calibration` films first, then every film in `items`. read the card,',
            'and remember the film if you know it. the card is the tie-breaker when memory is',
            'thin. never look anything up: no web, no other files.',
        ]
    else:
        body = [
            'score the five `calibration` films first, as films. then every word in `items`, as a',
            'word: someone typed it into a box that asks what the night feels like. score how',
            'strongly that word asks for each axis. `the app reads it as` is the meaning the app',
            'already gives the word, when it has one; use it to pick the right sense of a word',
            'with two. a word that says nothing about an axis is a 0 there. a word that asks for',
            'nothing at all (a language, a country) can be low everywhere, but give it the few',
            'axes it does lean to. no web, no other files.',
        ]
    tail = [
        '',
        'then write one file, %s, holding one json object and nothing else:' % out_path,
        '',
        '  {"chunk": "%s", "scores": {"<id>": {"<axis key>": <integer 0 to 10>, ... all 32}, ...}}' % name,
        '',
        'one entry per calibration id and per item id, %d in all, with the ids exactly as' % (n_items + len(CALIBRATION)),
        'given. every entry carries all 32 axis keys, each an integer from 0 to 10.',
        '',
        'then run this and read what it prints. it checks the shape only:',
        '',
        '  python3 "%s" --check %s' % (tool, name),
        '',
        'fix what it names and run it again until it prints ok.',
        '',
        'reply with one line: the chunk name and ok, or what is still wrong. write nothing',
        'else and touch no other file.',
    ]
    return '\n'.join(head + body + tail)


def axis_block(axes, by_title):
    out = []
    for a in axes:
        hi = by_title.get(a['high'])
        lo = by_title.get(a['low'])
        if hi is None or lo is None:
            raise SystemExit('axis %s names an anchor that is not a seed card · %r / %r'
                             % (a['key'], a['high'], a['low']))
        out.append({'key': a['key'], 'q': a['q'], 'high': named(hi), 'low': named(lo)})
    return out


# ---------------------------------------------------------------------------
# --prep
# ---------------------------------------------------------------------------
MODE_FILE = os.path.join(HERE, 'scores', 'in', '_mode')


def recorded():
    """the vectors already on record, or None."""
    if not os.path.exists(VECTORS):
        return None
    with open(VECTORS) as f:
        return json.load(f)


def prep(only_new=False):
    axes, keys = load_axes()
    cards, report = cardlib.load_cards()
    for line in cardlib.report_lines(cards, report):
        print(line)
    labels = cardlib.load_tags()
    lexicon = cardlib.load_lexicon()
    by_title = title_index(cards)
    calib = calibration_cards(cards)
    calib_ids = {c['id'] for c in calib}
    block = axis_block(axes, by_title)
    calib_rows = [{'id': c['id'], 'text': scrubbed_text(c, labels)} for c in calib]

    # a leftover chunk from an earlier prep would be scored against the wrong set
    os.makedirs(IN_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    for f in os.listdir(IN_DIR):
        if f.endswith('.json'):
            os.remove(os.path.join(IN_DIR, f))

    ids = [i for i in sorted(cards) if i not in calib_ids]
    words = list(lexicon)
    have = recorded() if only_new else None
    if only_new:
        if not have or have.get('axes') != keys:
            raise SystemExit('--prep-new needs a tools/vectors.json scored on these 32 axes')
        ids = [i for i in ids if i not in have['cards']]
        words = [w for w in words if w not in have['lexicon']]
    with open(MODE_FILE, 'w') as f:
        f.write('new' if only_new else 'all')

    def write(kind, n, items):
        name = '%s_%02d' % (kind, n)
        doc = {
            'chunk': name,
            'kind': kind,
            'task': task_text(kind, name, len(items)),
            'axes': block,
            'calibration': calib_rows,
            'items': items,
        }
        with open(os.path.join(IN_DIR, name + '.json'), 'w') as f:
            json.dump(doc, f, indent=1, ensure_ascii=False)
        return name

    names = []
    kind_c, kind_w = ('new_cards', 'new_words') if only_new else ('cards', 'words')
    for n, a in enumerate(range(0, len(ids), CARDS_PER_CHUNK), 1):
        chunk = ids[a:a + CARDS_PER_CHUNK]
        names.append(write(kind_c, n, [{'id': i, 'text': scrubbed_text(cards[i], labels)}
                                       for i in chunk]))
    n_cards = len(names)
    for n, a in enumerate(range(0, len(words), WORDS_PER_CHUNK), 1):
        chunk = words[a:a + WORDS_PER_CHUNK]
        items = []
        for w in chunk:
            reads = lexicon[w]
            items.append({'id': w, 'the app reads it as': ' · '.join(labels.get(v, v) for v in reads)
                          if reads else 'nothing yet'})
        names.append(write(kind_w, n, items))
    n_words = len(names) - n_cards

    print('')
    print('axes         %d · %s' % (len(keys), ' · '.join(keys)))
    print('calibration  %s' % ' · '.join(named(c) for c in calib))
    print('cards        %d to score · %d chunks of %d' % (len(ids), n_cards, CARDS_PER_CHUNK))
    print('words        %d to score · %d chunks of %d' % (len(words), n_words, WORDS_PER_CHUNK))
    print('wrote        %d chunk files into tools/scores/in/ · one subagent each' % len(names))


# ---------------------------------------------------------------------------
# reading what came back
# ---------------------------------------------------------------------------
def chunk_names():
    if not os.path.isdir(IN_DIR):
        raise SystemExit('tools/scores/in/ is not here · run --prep first')
    return sorted(f[:-5] for f in os.listdir(IN_DIR) if f.endswith('.json'))


def read_in(name):
    with open(os.path.join(IN_DIR, name + '.json')) as f:
        return json.load(f)


def read_out(name, keys):
    """one chunk's answer, checked. returns (scores or None, a list of problems)."""
    path = os.path.join(OUT_DIR, name + '.json')
    if not os.path.exists(path):
        return None, ['not scored yet']
    doc = read_in(name)
    want = [r['id'] for r in doc['calibration']] + [r['id'] for r in doc['items']]
    try:
        with open(path) as f:
            raw = json.load(f)
    except ValueError as e:
        return None, ['not json · %s' % e]
    scores = raw.get('scores') if isinstance(raw, dict) else None
    if not isinstance(scores, dict):
        return None, ['no "scores" object']
    problems = []
    missing = [i for i in want if i not in scores]
    extra = [i for i in scores if i not in set(want)]
    if missing:
        problems.append('%d ids missing · %s' % (len(missing), ', '.join(missing[:6])))
    if extra:
        problems.append('%d ids not in the chunk · %s' % (len(extra), ', '.join(extra[:6])))
    keyset = set(keys)
    for i in want:
        row = scores.get(i)
        if row is None:
            continue
        if not isinstance(row, dict):
            problems.append('%s is not an object of axis scores' % i)
            continue
        gone = [k for k in keys if k not in row]
        odd = [k for k in row if k not in keyset]
        bad = [k for k in keys if k in row and not (isinstance(row[k], int)
                                                    and not isinstance(row[k], bool)
                                                    and 0 <= row[k] <= 10)]
        if gone:
            problems.append('%s is missing %s' % (i, ', '.join(gone)))
        if odd:
            problems.append('%s has keys that are not axes · %s' % (i, ', '.join(odd)))
        if bad:
            problems.append('%s has values that are not integers 0 to 10 · %s'
                            % (i, ', '.join('%s=%r' % (k, row[k]) for k in bad)))
    if problems:
        return None, problems
    return {i: [scores[i][k] for k in keys] for i in want}, []


def median(xs):
    s = sorted(xs)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2.0


def unit(v):
    norm = math.sqrt(sum(map(mul, v, v))) or 1.0
    return [x / norm for x in v]


# ---------------------------------------------------------------------------
# --check
# ---------------------------------------------------------------------------
def check(only):
    axes, keys = load_axes()
    names = chunk_names()
    if only:
        unknown = [n for n in only if n not in names]
        if unknown:
            raise SystemExit('no chunk named %s in tools/scores/in/' % ', '.join(unknown))
        bad = 0
        for n in only:
            got, problems = read_out(n, keys)
            if problems:
                bad += 1
                print('%s · %s' % (n, ' · '.join(problems[:8])))
                if len(problems) > 8:
                    print('%s · and %d more' % (n, len(problems) - 8))
            else:
                print('%s · ok · %d rows' % (n, len(got)))
        return 1 if bad else 0

    got = {}
    for n in names:
        scores, problems = read_out(n, keys)
        if scores is None:
            print('%-10s %s' % (n, ' · '.join(problems[:3])))
        else:
            got[n] = scores
    print('')
    print('chunks       %d of %d back and well formed' % (len(got), len(names)))
    if not got:
        return 1

    cards, _ = cardlib.load_cards()
    calib = calibration_cards(cards)

    # the spread. per calibration card and axis, the values across every chunk.
    cells = [(c, a) for c in calib for a in range(len(keys))]
    med = {(c['id'], a): median([got[n][c['id']][a] for n in got]) for c, a in cells}
    # a pass over only the new items has a handful of chunks, too few for a median of
    # its own. its reads are held against the medians the full run left in the record.
    mode = open(MODE_FILE).read().strip() if os.path.exists(MODE_FILE) else 'all'
    have = recorded() if mode == 'new' else None
    if have:
        med = {(c['id'], a): have['cards'][c['id']][a] for c, a in cells}
        print('medians      from tools/vectors.json, the full run of %s' % have.get('embedded_on'))
    widest = {}                       # axis -> (spread, card)
    near = {}                         # axis -> reads within SPREAD_MAX / 2 of the median
    for c, a in cells:
        nums = [got[n][c['id']][a] for n in got]
        spread = max(nums) - min(nums)
        if spread > widest.get(keys[a], (-1, None))[0]:
            widest[keys[a]] = (spread, c['title'])
        near[keys[a]] = near.get(keys[a], 0) + sum(
            1 for v in nums if abs(v - med[(c['id'], a)]) <= SPREAD_MAX / 2.0)
    total = 0
    print('')
    print('spread       per axis · the widest single calibration read across %d chunks, and'
          % len(got))
    print('             the share of reads within %d point of the median'
          % (SPREAD_MAX // 2))
    for k in keys:
        s_, t = widest[k]
        share = near[k] / float(len(got) * len(calib))
        total += near[k]
        print('  %-12s %2d · %3.0f%% · widest on %s' % (k, s_, 100 * share, t.lower()))
    print('  %-12s    · %.1f%% of every calibration read'
          % ('all', 100.0 * total / (len(got) * len(cells))))

    # the drift. a chunk whose read of the five films sits off the pack as a whole.
    drift = []
    for n in sorted(got):
        off = [(c['title'], keys[a], got[n][c['id']][a], med[(c['id'], a)])
               for c, a in cells if abs(got[n][c['id']][a] - med[(c['id'], a)]) > SPREAD_MAX / 2.0]
        if len(off) > DRIFT_CELLS:
            drift.append((n, off))
    print('')
    if drift:
        print('drifted      %d chunks read more than %d of the %d calibration cells over %d point off'
              % (len(drift), DRIFT_CELLS, len(cells), SPREAD_MAX // 2))
        for n, off in drift:
            print('  %-10s %2d · %s' % (n, len(off), ' · '.join(
                '%s %s %d (median %s)' % (t.lower(), k, v, '%g' % m) for t, k, v, m in off[:3])))
        print('rescore      %s' % ' '.join(n for n, _ in drift))
    else:
        print('drifted      none · no chunk reads more than %d of the %d calibration cells over %d '
              'point off' % (DRIFT_CELLS, len(cells), SPREAD_MAX // 2))

    # the neighbours of five titles he knows cold, in whatever has come back so far.
    vecs = {}
    for n, scores in got.items():
        for i, v in scores.items():
            if i in cards:
                vecs.setdefault(i, []).append(v)
    card_vecs = {i: unit([median([row[a] for row in rows]) for a in range(len(keys))])
                 for i, rows in vecs.items()}
    seed = [i for i in card_vecs if not cards[i]['dormant']]
    by_title = title_index(cards)
    print('')
    print('neighbours   the ten nearest seed titles, in the %d cards scored so far'
          % len(card_vecs))
    for t in KNOWN_COLD:
        c = by_title.get(t)
        if c is None or c['id'] not in card_vecs:
            print('  %-14s not scored yet' % t.lower())
            continue
        v = card_vecs[c['id']]
        row = sorted((1.0 - sum(map(mul, v, card_vecs[j])), j) for j in seed if j != c['id'])
        print('  %-14s %s' % (t.lower(), ' · '.join(cards[j]['title'].lower() for _, j in row[:10])))
    return 1 if (drift or len(got) < len(names)) else 0


# ---------------------------------------------------------------------------
# --merge
# ---------------------------------------------------------------------------
def merge():
    axes, keys = load_axes()
    names = chunk_names()
    got = {}
    broken = {}
    for n in names:
        scores, problems = read_out(n, keys)
        if scores is None:
            broken[n] = problems
        else:
            got[n] = scores
    if broken:
        for n in sorted(broken):
            print('%-10s %s' % (n, ' · '.join(broken[n][:3])))
        raise SystemExit('merge refused · %d of %d chunks are missing or malformed · %s'
                         % (len(broken), len(names), ' '.join(sorted(broken))))

    cards, _ = cardlib.load_cards()
    lexicon = cardlib.load_lexicon()
    calib_ids = [c['id'] for c in calibration_cards(cards)]

    out_cards = {}
    out_words = {}
    for n in names:
        doc = read_in(n)
        for row in doc['items']:
            v = got[n][row['id']]
            (out_cards if doc['kind'] == 'cards' else out_words)[row['id']] = v
    # the calibration rows are dropped as rows. the five cards still need a place on
    # the map, and the steadiest one they have is the median of every chunk's read.
    for i in calib_ids:
        out_cards[i] = [median([got[n][i][a] for n in got]) for a in range(len(keys))]

    short_cards = [i for i in cards if i not in out_cards]
    short_words = [w for w in lexicon if w not in out_words]
    if short_cards or short_words:
        raise SystemExit('merge refused · the chunks do not cover the set · %d cards and %d words '
                         'missing · rerun --prep and score again · %s'
                         % (len(short_cards), len(short_words),
                            ', '.join((short_cards + short_words)[:8])))
    flat = [w for w, v in out_words.items() if not any(v)]
    stale = [i for i in out_cards if i not in cards] + [w for w in out_words if w not in lexicon]
    # an id scored on an older prep and gone from the set since is not written.
    out_cards = {i: v for i, v in out_cards.items() if i in cards}

    out = {
        'provider': 'anthropic',
        'model': MODEL,
        'dims': len(keys),
        'embedded_on': datetime.date.today().isoformat(),
        'geometry': 'scored',
        'method': '32 axes scored 0 to 10 by claude in a code session · tools/score.py',
        'axes': keys,
        'cards': {i: out_cards[i] for i in sorted(out_cards)},
        'lexicon': {w: out_words[w] for w in lexicon},
    }
    with open(VECTORS, 'w') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('wrote        tools/vectors.json · scored · %d cards · %d words · %d axes · %.0f kb'
          % (len(out['cards']), len(out['lexicon']), len(keys), os.path.getsize(VECTORS) / 1024))
    if stale:
        print('dropped      %d ids scored but no longer in the set · %s'
              % (len(stale), ', '.join(stale[:8])))
    if flat:
        print('flat words   %d scored 0 on every axis, so they get no place of their own · %s'
              % (len(flat), ', '.join(flat[:12])))
    print('next         python3 tools/build_space.py · the badge changes to scored')


def merge_new():
    axes, keys = load_axes()
    have = recorded()
    if not have or have.get('axes') != keys:
        raise SystemExit('--merge-new needs a tools/vectors.json scored on these 32 axes')
    names = chunk_names()
    got, broken = {}, {}
    for n in names:
        scores, problems = read_out(n, keys)
        if scores is None:
            broken[n] = problems
        else:
            got[n] = scores
    if broken:
        raise SystemExit('merge refused · %d chunks missing or malformed · %s'
                         % (len(broken), ' '.join(sorted(broken))))
    cards, _ = cardlib.load_cards()
    lexicon = cardlib.load_lexicon()
    calib_ids = {c['id'] for c in calibration_cards(cards)}
    added_c, added_w = 0, 0
    for n in names:
        doc = read_in(n)
        for row in doc['items']:
            v = got[n][row['id']]
            if doc['kind'] in ('cards', 'new_cards'):
                if row['id'] not in calib_ids:
                    have['cards'][row['id']] = v
                    added_c += 1
            else:
                have['lexicon'][row['id']] = v
                added_w += 1
    stale = [i for i in have['cards'] if i not in cards]
    have['cards'] = {i: have['cards'][i] for i in sorted(have['cards']) if i in cards}
    have['lexicon'] = {w: have['lexicon'][w] for w in lexicon if w in have['lexicon']}
    short = [i for i in cards if i not in have['cards']] + [w for w in lexicon if w not in have['lexicon']]
    if short:
        raise SystemExit('merge refused · %d cards or words still unscored · %s'
                         % (len(short), ', '.join(short[:8])))
    have['added_on'] = datetime.date.today().isoformat()
    with open(VECTORS, 'w') as f:
        json.dump(have, f, ensure_ascii=False, separators=(',', ':'))
    print('added        %d cards · %d words · to tools/vectors.json' % (added_c, added_w))
    if stale:
        print('dropped      %d ids no longer in the set · %s' % (len(stale), ', '.join(stale[:8])))
    print('next         python3 tools/build_space.py')


def main():
    argv = sys.argv[1:]
    if not argv or argv[0] not in ('--prep', '--check', '--merge', '--prep-new', '--merge-new'):
        raise SystemExit('the verbs are --prep, --prep-new, --check [chunk ...], --merge and --merge-new')
    verb, rest = argv[0], argv[1:]
    if verb == '--prep':
        return prep()
    if verb == '--prep-new':
        return prep(only_new=True)
    if verb == '--merge-new':
        return merge_new()
    if verb == '--check':
        return check(rest)
    return merge()


if __name__ == '__main__':
    sys.exit(main() or 0)
