#!/usr/bin/env python3
"""build_space · one command rebuilds src/space.json from the cards.

    python3 tools/build_space.py [--against path/to/space.json]

what it does, in order:
  1. read every card out of tools/cards.py (seed titles plus the dormant shelf)
  2. read tools/vectors.json if the embedding batch has been run
  3. give every card a vector, then find its neighbours in that full space
  4. lay the whole set out in 2d and write src/space.json

three geometries, one build. tools/vectors.json says what made it: "scored" when
claude scored every card on 32 axes in a session (tools/score.py), "embedded" when
an embedding key ran tools/embed.py, and a file with no word on it counts as
embedded. either one is used only when it covers every seed card, because a spine
drawn half in one space and half in another is two pictures in one frame. short
of that the brief's fallback runs: hand-scored facets, pca to two dimensions, then
a force pass that repairs the neighbourhoods pca flattens, and the file says
"placeholder" so the swap stays honest and visible. a dormant row added after the
batch is the one thing that may be missing from a vector build: it sits at the
mean of its nearest vector cards by facet and its node reads placed "facet". this
build never calls either tool, and the app never calls anything.

three neighbour lists per node, all computed in the full vector space, never in
the 2d picture: nbrs is the nearest of the seed set, which is what the map draws
lines from. dark is the nearest of the dormant shelf, which is what a click
ignites. rated is the nearest titles he has actually scored, the only list that
can carry a real number.

era and runtime are normalised over the seed set's own range and clamped, so a
1920s dormant title cannot move a seed card. the seed nbrs are checked against
the last build on every run and the count of changes is printed.

nothing here writes a score, edits a rating or touches the engine.
"""

import json
import math
import os
import random
import sys
import time
from heapq import nsmallest
from operator import mul

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import cards as cardlib  # noqa: E402
from cards import FACETS  # noqa: E402  the facet vocabulary, fixed, shared by both tools

K = 8                  # seed neighbours kept per node, per the brief
DARK_K = 8             # dormant neighbours kept per node. a click ignites these.
RATED_K = 5            # nearest titles he has scored
TAG_W = 1.00           # weight on one engine tag
FACET_W = 1.00         # weight on one hand-scored facet
ERA_W = 0.35           # how much the decade pulls
RUNTIME_W = 0.20       # how much length pulls
TV_W = 0.00            # tv does not pull. the map draws it as a ghost instead.
SEED_RANDOM = 20260910 # the layout is deterministic. same cards, same picture.

PCA_STEPS = 120        # power iterations per component
IDEAL = 6.0            # how far a perfect neighbour should sit
SPREAD = 34.0          # how much further a far neighbour sits
REPEL = 26.0           # how close two strangers may come before they push apart
PULL = 0.06
PUSH = 0.045
COOL = 0.85
MAX_STEP = 6.0         # how far one node may move in one pass. the pull share below
                       # holds a normal board well under this. the cap is the floor
                       # under a degenerate one, so no card is ever thrown off the
                       # board and no position can come out as not a number.
BOARD = 100.0          # the span the 237 card board was tuned at
BOARD_CARDS = 237      # the board grows with the square root of the count, so the
                       # density a force pass sees stays the same at 1500 cards
FORCE_STEPS = 420      # what 237 cards were tuned with
FORCE_STEPS_BIG = 240  # a bigger board settles in fewer passes and has to
FORCE_BIG_AT = 500     # where the count counts as big
FORWARD = ((1, 0), (-1, 1), (0, 1), (1, 1))  # half the ring, so a cell pair is seen once


class Stages:
    """plain wall clock per stage. a build that gets slow should say where."""

    def __init__(self):
        self.t0 = time.time()
        self.last = self.t0
        self.rows = []

    def mark(self, name):
        now = time.time()
        self.rows.append((name, now - self.last))
        self.last = now

    def report(self):
        print('')
        print('stage        seconds')
        for name, secs in self.rows:
            print('  %-10s %7.2f' % (name, secs))
        print('  %-10s %7.2f' % ('total', time.time() - self.t0))


# ---------------------------------------------------------------------------
# 1 · the vocabulary check. the seed set stops the build, the shelf does not.
# ---------------------------------------------------------------------------
def check_seed_facets(cards, seed_ids):
    """every facet on every seed card has to be in FACETS. a typo is a build failure.

    a dormant row is handled the other way round, in tools/cards.py: the bad word
    is dropped and counted. the curated file is large and one typo in it must not
    hold up a build, while a seed card is one of 237 written by hand.
    """
    known = set(FACETS)
    bad = {}
    for i in seed_ids:
        for f in cards[i]['facets']:
            if f not in known:
                bad.setdefault(f, []).append(cards[i]['title'])
    if bad:
        for f, titles in sorted(bad.items()):
            print('unknown facet %r on %s' % (f, ', '.join(titles[:4])))
        raise SystemExit('build stopped. fix the card, or add the facet to FACETS '
                         'in tools/cards.py.')


# ---------------------------------------------------------------------------
# 2 · vectors
# ---------------------------------------------------------------------------
def facet_vectors(cards, seed_ids):
    """the fallback space, and the placer of last resort on the vector path.

    the ranges come from the seed set alone. a dormant title from 1927 or one
    running four hours cannot stretch the scale a seed card is measured on, so
    adding the shelf leaves every seed vector exactly as it was.
    """
    tags = sorted({t for c in cards.values() for t in c['tags']})
    facets = list(FACETS)
    counts = {}
    for c in cards.values():
        for f in c['facets']:
            counts[f] = counts.get(f, 0) + 1

    years = [cards[i]['year'] for i in seed_ids if cards[i]['year']]
    y0, y1 = min(years), max(years)
    yspan = (y1 - y0) or 1
    runs = [cards[i]['runtime_min'] for i in seed_ids if cards[i]['runtime_min']]
    r0, r1 = min(runs), max(runs)
    rspan = (r1 - r0) or 1

    def clamp(x):
        return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)

    vectors = {}
    for cid, c in cards.items():
        v = []
        for t in tags:
            v.append(TAG_W if t in c['tags'] else 0.0)
        for f in facets:
            v.append(FACET_W if f in c['facets'] else 0.0)
        era = clamp((c['year'] - y0) / yspan) if c['year'] else 0.5
        v.append(ERA_W * era)
        run = clamp((c['runtime_min'] - r0) / rspan) if c['runtime_min'] else 0.5
        v.append(RUNTIME_W * run)
        v.append(TV_W if c['tv'] else 0.0)
        norm = math.sqrt(sum(map(mul, v, v))) or 1.0
        vectors[cid] = [x / norm for x in v]
    return vectors, tags, facets, counts


def load_vectors():
    """tools/vectors.json, if the batch has been run. unit length, so a dot is a cosine."""
    path = os.path.join(HERE, 'vectors.json')
    if not os.path.exists(path):
        return None
    with open(path) as f:
        raw = json.load(f)

    def unit(v):
        v = [float(x) for x in v]
        norm = math.sqrt(sum(map(mul, v, v))) or 1.0
        return [x / norm for x in v]

    # the file says what made it. an embedding file from tools/embed.py carries no
    # word, and it is the one that was here first, so no word means embedded.
    return {
        'geometry': raw.get('geometry') or 'embedded',
        'axes': raw.get('axes'),
        'provider': raw.get('provider'),
        'model': raw.get('model'),
        'dims': raw.get('dims'),
        'embedded_on': raw.get('embedded_on'),
        'cards': {k: unit(v) for k, v in (raw.get('cards') or {}).items()},
        'lexicon': {k: unit(v) for k, v in (raw.get('lexicon') or {}).items()},
        # the scores as they were given, before the unit length above. the app gets
        # these, one character per axis (FL-37).
        'raw_cards': raw.get('cards') or {},
        'raw_lexicon': raw.get('lexicon') or {},
    }


# the 32 scores reach the browser as one string per node and per word, one
# character per axis: 0 to 9, and a for 10. a scored file holds whole numbers 0 to
# 10 and nothing else, so the string is the score itself, smaller than a list. an
# embedded file holds fractions, has no such form, and gets no string; the app
# falls back to the fixed lists then.
DIGITS = '0123456789a'


def score_string(vec):
    if not vec or any(not isinstance(x, int) or isinstance(x, bool) or x < 0 or x > 10 for x in vec):
        return None
    return ''.join(DIGITS[x] for x in vec)


# ---------------------------------------------------------------------------
# 3 · neighbours, in the full vector space
# ---------------------------------------------------------------------------
def top_lists(query_ids, vectors, cards, seed_ids, dormant_ids,
              k=K, dark_k=DARK_K, rated_k=RATED_K):
    """three lists per node. brute force, kept tight: locals, and one dot a pair.

    both vectors are unit length, so the cosine distance is one minus the dot.
    """
    seed_pairs = [(i, vectors[i]) for i in seed_ids]
    dorm_pairs = [(i, vectors[i]) for i in dormant_ids]
    scored = {i for i in seed_ids if cards[i]['score'] is not None}
    nbrs, dark, rated = {}, {}, {}

    for i in query_ids:
        vi = vectors[i]
        row = []
        ap = row.append
        for j, vj in seed_pairs:
            if j != i:
                ap((1.0 - sum(map(mul, vi, vj)), j))
        row.sort()
        nbrs[i] = [{'id': j, 'd': round(d, 4)} for d, j in row[:k]]
        rated[i] = [{'id': j, 'd': round(d, 4)} for d, j in row if j in scored][:rated_k]

        drow = []
        ap = drow.append
        for j, vj in dorm_pairs:
            if j != i:
                ap((1.0 - sum(map(mul, vi, vj)), j))
        dark[i] = [{'id': j, 'd': round(d, 4)} for d, j in nsmallest(dark_k, drow)]

    return nbrs, dark, rated


def nearest_ids(vec, pairs, k):
    """the k nearest of a candidate list. used to place a card that has no vector."""
    row = []
    ap = row.append
    for j, vj in pairs:
        ap((1.0 - sum(map(mul, vec, vj)), j))
    return [j for _, j in nsmallest(k, row)]


# ---------------------------------------------------------------------------
# 4 · 2d · pca to start, then a force pass to repair the neighbourhoods
# ---------------------------------------------------------------------------
def pca2(ids, vectors):
    """two components by power iteration.

    there is no numpy on this mac, so the centred data is held twice: by row for
    the projection and by column for the accumulation. both steps are then one
    call over a whole list instead of a python loop over every dimension, which
    is what makes 1700 cards at 256 dimensions finish in seconds.
    """
    n = len(ids)
    dim = len(vectors[ids[0]])
    mean = [0.0] * dim
    for i in ids:
        mean = [m + x for m, x in zip(mean, vectors[i])]
    mean = [m / n for m in mean]
    rows = [[x - m for x, m in zip(vectors[i], mean)] for i in ids]
    cols = [list(c) for c in zip(*rows)]

    rng = random.Random(SEED_RANDOM)

    def power_iterate(prev):
        w = [rng.random() - 0.5 for _ in range(dim)]
        for _ in range(PCA_STEPS):
            s = [sum(map(mul, r, w)) for r in rows]        # X w
            acc = [sum(map(mul, c, s)) for c in cols]      # X^T (X w), no covariance
            for p in prev:                                 # stay orthogonal to earlier
                t = sum(map(mul, acc, p))
                acc = [a - t * x for a, x in zip(acc, p)]
            norm = math.sqrt(sum(map(mul, acc, acc))) or 1.0
            w = [x / norm for x in acc]
        return w

    p1 = power_iterate([])
    p2 = power_iterate([p1])
    return {i: [sum(map(mul, rows[a], p1)), sum(map(mul, rows[a], p2))]
            for a, i in enumerate(ids)}


def force_pass(ids, pos, edges, iterations, board):
    """pull each node onto its true neighbours, push everything else apart.

    pca gives an honest global shape and a bad local one: unrelated films land on
    top of each other. this pass keeps the shape and opens the neighbourhoods so a
    cluster can be read on screen.

    repulsion runs on a uniform grid, not on every pair. the cell is the repulsion
    radius itself, so a pair in cells further apart than one step is already beyond
    the radius and the grid loses nothing. at 1700 cards the all pairs loop would
    be a million and a half comparisons a step, and there are hundreds of steps.
    """
    n = len(ids)
    index = {i: a for a, i in enumerate(ids)}
    px = [pos[i][0] for i in ids]
    py = [pos[i][1] for i in ids]

    # scale the pca output to a board whose density matches the one it was tuned on
    span = max(max(px) - min(px), max(py) - min(py)) or 1.0
    scale = board / span
    px = [x * scale for x in px]
    py = [y * scale for y in py]

    links = []
    for i in ids:
        a = index[i]
        for e in edges[i]:
            b = index.get(e['id'])
            if b is not None:
                links.append((a, b, IDEAL + e['d'] * SPREAD))

    # each node's pull is shared out over the edges that land on it. a node every
    # other card points at would otherwise absorb one pull per pointer and drag the
    # board onto itself, which is what a shelf of three dormant rows does. it also
    # keeps a node with sixteen edges from being torn apart by all sixteen at once:
    # a 2d picture cannot put sixteen neighbours at the same distance.
    deg = [0.0] * n
    for a, b, _target in links:
        deg[a] += 1.0
        deg[b] += 1.0
    share = [1.0 / d if d else 1.0 for d in deg]

    cell = REPEL
    r2 = REPEL * REPEL
    cap2 = MAX_STEP * MAX_STEP
    capped = 0

    for step in range(iterations):
        cool = 1.0 - (step / iterations) * COOL
        dx = [0.0] * n
        dy = [0.0] * n

        for a, b, target in links:
            ex = px[b] - px[a]
            ey = py[b] - py[a]
            dist = math.sqrt(ex * ex + ey * ey) or 0.001
            pull = (dist - target) / dist * PULL
            pa = pull * share[a]
            pb = pull * share[b]
            dx[a] += ex * pa
            dy[a] += ey * pa
            dx[b] -= ex * pb
            dy[b] -= ey * pb

        buckets = {}
        for a in range(n):
            key = (int(px[a] // cell), int(py[a] // cell))
            bucket = buckets.get(key)
            if bucket is None:
                buckets[key] = [a]
            else:
                bucket.append(a)

        for (cx, cy), bucket in buckets.items():
            others = []
            for ox, oy in FORWARD:
                ring = buckets.get((cx + ox, cy + oy))
                if ring:
                    others.extend(ring)
            for ai in range(len(bucket)):
                a = bucket[ai]
                pax = px[a]
                pay = py[a]
                ax = 0.0
                ay = 0.0
                for b in bucket[ai + 1:] + others:
                    ex = px[b] - pax
                    ey = py[b] - pay
                    d2 = ex * ex + ey * ey
                    if d2 > r2 or d2 < 1e-9:
                        continue
                    dist = math.sqrt(d2)
                    push = (REPEL - dist) / dist * PUSH
                    ax -= ex * push
                    ay -= ey * push
                    dx[b] += ex * push
                    dy[b] += ey * push
                dx[a] += ax
                dy[a] += ay

        for a in range(n):
            mx = dx[a] * cool
            my = dy[a] * cool
            m2 = mx * mx + my * my
            if m2 > cap2:
                s = MAX_STEP / math.sqrt(m2)
                mx *= s
                my *= s
                capped += 1
            px[a] += mx
            py[a] += my

    if capped:
        print('force        %d node moves hit the %.0f unit cap · %.2f%% of all moves'
              % (capped, MAX_STEP, 100.0 * capped / (n * iterations)))
    return {i: [px[index[i]], py[index[i]]] for i in ids}


def normalise(pos, ids):
    xs = [pos[i][0] for i in ids]
    ys = [pos[i][1] for i in ids]
    cx = (max(xs) + min(xs)) / 2
    cy = (max(ys) + min(ys)) / 2
    half = max(max(xs) - min(xs), max(ys) - min(ys)) / 2 or 1.0
    return {i: [round((pos[i][0] - cx) / half, 4),
                round((pos[i][1] - cy) / half, 4)] for i in ids}


# ---------------------------------------------------------------------------
# 5 · the check against the last build
# ---------------------------------------------------------------------------
def seed_nbr_diff(path, nodes_by_id, seed_ids):
    """the seed neighbour lists are the map's own spine. a build says what it moved."""
    try:
        with open(path) as f:
            ref = json.load(f)
    except (OSError, ValueError):
        return None
    ref_by = {n['id']: n for n in ref.get('nodes', [])}
    changed = []
    unseen = 0
    for i in seed_ids:
        r = ref_by.get(i)
        if r is None:
            unseen += 1
            continue
        if [e['id'] for e in r.get('nbrs', [])] != [e['id'] for e in nodes_by_id[i]['nbrs']]:
            changed.append(i)
    return changed, unseen, len(ref_by)


# ---------------------------------------------------------------------------
def main():
    argv = sys.argv[1:]
    against = os.path.join(ROOT, 'src', 'space.json')
    if '--against' in argv:
        against = argv[argv.index('--against') + 1]

    stages = Stages()
    cards, report = cardlib.load_cards()
    for line in cardlib.report_lines(cards, report):
        print(line)

    ids = sorted(cards)
    seed_ids = [i for i in ids if not cards[i]['dormant']]
    dormant_ids = [i for i in ids if cards[i]['dormant']]
    check_seed_facets(cards, seed_ids)
    stages.mark('cards')

    facet_vecs, tags, facets, counts = facet_vectors(cards, seed_ids)
    print('features     %d tags · %d facets' % (len(tags), len(facets)))
    thin = sorted(f for f in facets if counts.get(f, 0) < 2)
    if thin:
        print('facet on fewer than two cards, so it groups nothing · %s' % ', '.join(thin))
    unused = sorted(f for f in facets if counts.get(f, 0) == 0)
    if unused:
        print('facet in FACETS that no card uses · %s' % ', '.join(unused))

    batch = load_vectors()
    if batch:
        # the seed set is the map's spine, and the spine has to be whole. a file
        # that is missing part of it would give a vector geometry drawn partly
        # in one space and partly in another, which is two pictures in one frame.
        # a missing dormant row is different: it sits out at the facet position
        # until the next batch, and the node says so.
        short = [i for i in seed_ids if i not in batch['cards']]
        if short:
            print('vectors      tools/vectors.json is here, but %d of %d seed cards are not '
                  'in it' % (len(short), len(seed_ids)))
            print('             missing · %s' % ', '.join(short[:10]))
            if len(short) > 10:
                print('             and %d more' % (len(short) - 10))
            print('             the geometry stays placeholder · score them in a session '
                  '(tools/score.py), or run tools/embed.py --force with a key')
            batch = None
    if batch:
        have = [i for i in ids if i in batch['cards']]
        placed_by_facet = [i for i in ids if i not in batch['cards']]
        geometry = batch['geometry']
        model = batch['model']
        provider = batch['provider']
        embedded_on = batch['embedded_on']
        dims = batch['dims'] or (len(batch['cards'][have[0]]) if have else None)
        if geometry == 'scored':
            # never called an embedding. the numbers are claude's read of each card
            # on the axes in tools/axes.json, and nothing else.
            method = ('%s · %d axes scored in a code session · pca to 2d · force pass'
                      % (model, dims))
        else:
            method = ('%s %s · pca to 2d · force pass on the nbrs and dark graph'
                      % (provider, model))
        print('vectors      tools/vectors.json · %s · %s %s · %s · %d of %d cards covered'
              % (geometry, provider, model, embedded_on, len(have), len(ids)))
        if placed_by_facet:
            print('placed by facet, added after the batch · %d · they get vectors at the next run'
                  % len(placed_by_facet))
    else:
        have = []
        placed_by_facet = list(ids)
        geometry = 'placeholder'
        model = None
        provider = None
        embedded_on = None
        dims = len(facet_vecs[ids[0]])
        method = 'hand-scored facets · pca to 2d · force pass on the nbrs and dark graph'
        print('vectors      tools/vectors.json is not here, so the facet fallback runs')
    stages.mark('vectors')

    # neighbours. the cards with vectors are compared in the vector space and the
    # rest in the facet space, because a dot across two spaces means nothing.
    nbrs, dark, rated = {}, {}, {}
    if have:
        have_set = set(have)
        a_nbrs, a_dark, a_rated = top_lists(
            have, batch['cards'], cards,
            [i for i in seed_ids if i in have_set],
            [i for i in dormant_ids if i in have_set])
        nbrs.update(a_nbrs)
        dark.update(a_dark)
        rated.update(a_rated)
    if placed_by_facet:
        b_nbrs, b_dark, b_rated = top_lists(
            placed_by_facet, facet_vecs, cards, seed_ids, dormant_ids)
        nbrs.update(b_nbrs)
        dark.update(b_dark)
        rated.update(b_rated)
    stages.mark('neighbours')

    # the union graph. one projection for everything, so revealing a dormant star
    # never moves a node that was already on screen.
    edges = {i: nbrs[i] + dark[i] for i in ids}
    laid = have if have else ids
    space = batch['cards'] if have else facet_vecs
    board = BOARD * math.sqrt(len(laid) / float(BOARD_CARDS))
    steps = FORCE_STEPS if len(laid) < FORCE_BIG_AT else FORCE_STEPS_BIG
    start = pca2(laid, space)
    stages.mark('pca')
    pos = normalise(force_pass(laid, start, edges, steps, board), laid)
    stages.mark('force')

    # a card added after the batch has no vector of its own, so it sits at the
    # mean of the cards it looks most like by facet. the node says so.
    if have and placed_by_facet:
        anchors = [(i, facet_vecs[i]) for i in have]
        for i in placed_by_facet:
            near = nearest_ids(facet_vecs[i], anchors, 8)
            pos[i] = [round(sum(pos[j][0] for j in near) / len(near), 4),
                      round(sum(pos[j][1] for j in near) / len(near), 4)]

    # a node scored in the batch carries its 32 numbers as v. a node placed by facet
    # has none, and says so with placed: "facet".
    def scores_of(cid):
        if geometry != 'scored':
            return {}
        sv = score_string(batch['raw_cards'].get(cid))
        return {'v': sv} if sv else {}

    nodes = []
    for cid in ids:
        c = cards[cid]
        nodes.append({
            'id': cid, 'title': c['title'], 'year': c['year'],
            'x': pos[cid][0], 'y': pos[cid][1],
            'kind': c['kind'], 'score': c['score'], 'love': c['love'],
            'tv': c['tv'], 'tags': c['tags'], 'facets': c['facets'],
            'runtime_min': c['runtime_min'], 'director': c['director'],
            'tone': c['tone'], 'hook': c['hook'], 'note': c['note'],
            'dormant': c['dormant'], 'lane': c['lane'],
            'lang': c.get('lang'), 'start': bool(c.get('start')),
            **{k: c[k] for k in ('ysrc', 'dsrc') if c.get(k)},
            'placed': 'vector' if cid in (batch['cards'] if batch else {}) else 'facet',
            **scores_of(cid),
            'nbrs': nbrs[cid],
            'dark': dark[cid],
            'rated': rated[cid],
        })
    by_id = {n['id']: n for n in nodes}

    # the words a night is typed in, given a position of their own. without the
    # batch they have none, and the app falls back to the mapping in src/lexicon.js.
    # a word the batch left at zero on every axis has no direction to point in, so
    # it gets no place either, and the match's own centre carries it.
    lexicon = []
    flat = []
    missing_words = []
    if batch and batch['lexicon'] and have:
        anchors = [(i, batch['cards'][i]) for i in have]
        for word in cardlib.load_lexicon():
            vec = batch['lexicon'].get(word)
            if vec is None:
                missing_words.append(word)
                continue
            if not any(vec):
                flat.append(word)
                continue
            near = nearest_ids(vec, anchors, 8)
            row = {
                'word': word,
                'x': round(sum(pos[j][0] for j in near) / len(near), 4),
                'y': round(sum(pos[j][1] for j in near) / len(near), 4),
                'near': near,
            }
            sv = score_string(batch['raw_lexicon'].get(word)) if geometry == 'scored' else None
            if sv:
                row['v'] = sv
            lexicon.append(row)
        print('lexicon      %d words placed by their eight nearest cards' % len(lexicon))
        if missing_words:
            print('             %d words added after the batch, placed by their facets until '
                  'the next run · %s' % (len(missing_words), ', '.join(missing_words[:10])))
        if flat:
            print('             %d words scored flat, no place of their own · %s'
                  % (len(flat), ', '.join(flat[:10])))
    stages.mark('lexicon')

    out = {'version': 2, 'geometry': geometry, 'method': method}
    if geometry == 'placeholder':
        out['why_placeholder'] = ('tools/vectors.json is not here or does not cover the seed '
                                  'set. tools/score.py writes it from a scoring pass in a '
                                  'session, then this build reads it and the badge changes.')
    out['model'] = model
    out['provider'] = provider
    out['dims'] = dims
    out['embedded_on'] = embedded_on
    out['k'] = K
    # the names of the 32 axes, in the order every v string is written in.
    if geometry == 'scored' and batch.get('axes'):
        out['axes'] = batch['axes']
    out['catalog_version'] = report['catalog_version']
    out['lexicon'] = lexicon
    out['nodes'] = nodes

    diff = seed_nbr_diff(against, by_id, seed_ids)

    path = os.path.join(ROOT, 'src', 'space.json')
    with open(path, 'w') as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    stages.mark('write')

    print('')
    print('wrote        src/space.json · version 2 · %s · %d nodes · %.0f kb'
          % (geometry, len(nodes), os.path.getsize(path) / 1024))
    if diff is None:
        print('seed nbrs    nothing to check against at %s' % against)
    else:
        changed, unseen, ref_n = diff
        print('seed nbrs    %d of %d changed · against %s · %d nodes there'
              % (len(changed), len(seed_ids), against, ref_n))
        if unseen:
            print('             %d seed ids were not in that file' % unseen)
        if changed:
            print('             %s' % ', '.join(changed[:8]))

    bot = by_id.get('top-gear-botswana-special')
    if bot:
        name = lambda e: by_id[e['id']]['title'].lower()  # noqa: E731
        print('botswana     nbrs · %s' % ' · '.join(name(e) for e in bot['nbrs']))
        if bot['dark']:
            print('             dark · %s' % ' · '.join(name(e) for e in bot['dark']))
        print('             rated · %s'
              % ' · '.join('%s %.1f' % (name(e), by_id[e['id']]['score'])
                           for e in bot['rated']))
    stages.report()


if __name__ == '__main__':
    main()
