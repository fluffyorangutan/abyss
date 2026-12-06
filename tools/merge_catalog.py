#!/usr/bin/env python3
"""merge_catalog · turn curated lane files into src/catalog_dormant.js.

    python3 tools/merge_catalog.py <dir with lane json files> [--version YYYY-MM-DD]

each lane file is a json array of rows shaped like the stub in src/catalog_dormant.js:
title · year · d · cast · t · f · hook · lane. this script is the gate between a
curator and the app: it checks every row against the fixed vocabularies, drops
what fails, dedupes across lanes and against the seed, and writes the module.
it never touches a rating, and it never invents a field it was not given.

what it drops, and prints while dropping:
  a title already in the seed (src/seed.js wins) · a duplicate across lanes (the
  first lane wins) · a tag or facet not in the vocabulary (the word is dropped;
  the row survives with what is left, unless nothing is left) · a row whose hook
  carries a banned word or an em dash · a year outside 1890 to the current year.
"""

import datetime
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from jsread import read_export  # noqa: E402

BANNED = ['delve', 'tapestry', 'testament', 'showcase', 'pivotal', 'meticulous',
          'vibrant', 'crucial', 'robust', 'foster', 'garner', 'bolster', 'interplay',
          'intricate', 'enduring', 'enhance', 'elevate', 'seamless', 'leverage',
          'journey', 'empower', 'unlock', 'iconic', 'masterpiece', 'stunning']


# the languages a row may name. the card prints the word as it stands here.
LANGS = ['malayalam', 'hindi', 'bengali', 'tamil', 'telugu', 'kannada', 'marathi', 'urdu']


def slug(title, year):
    s = ''.join(ch if ch.isalnum() else '-' for ch in str(title).lower())
    while '--' in s:
        s = s.replace('--', '-')
    s = s.strip('-')
    return s + '-' + str(year) if year else s


def norm(title):
    return re.sub(r'[^a-z0-9]+', '', str(title).lower())


def js_str(s):
    return "'" + str(s).replace('\\', '\\\\').replace("'", "\\'") + "'"


def js_list(items):
    return '[' + ', '.join(js_str(x) for x in items) + ']'


def load_vocab():
    cfg = open(os.path.join(ROOT, 'src', 'config.js')).read()
    tags = list(read_export(cfg, 'TAGS').keys())
    cs = open(os.path.join(HERE, 'cards.py')).read()
    facets = re.findall(r"'([a-z-]+)'", cs.split('FACETS = [')[1].split(']')[0])
    return set(tags), set(facets)


def load_seed_titles():
    src = open(os.path.join(ROOT, 'src', 'seed.js')).read()
    SEED = read_export(src, 'SEED')
    POOL = read_export(src, 'POOL')
    TV = read_export(src, 'TV_SET')
    titles = [r['title'] for r in SEED['ratings']] + list(SEED['loved_unrated'])
    titles += [w['title'] for w in SEED['watchlist']]
    titles += [r['title'] for r in SEED['rejected']] + [v['title'] for v in SEED['vetoed']]
    titles += [p['title'] for p in POOL] + [t['title'] for t in TV]
    ids = set()
    for r in SEED['ratings']:
        ids.add(slug(r['title'], r.get('year')))
    for p in POOL:
        ids.add(slug(p['title'], p.get('year')))
    return {norm(t) for t in titles}, ids


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        raise SystemExit(__doc__)
    lane_dir = args[0]
    version = datetime.date.today().isoformat()
    if '--version' in sys.argv:
        version = sys.argv[sys.argv.index('--version') + 1]

    tags, facets = load_vocab()
    seed_norm, seed_ids = load_seed_titles()
    this_year = datetime.date.today().year

    rows = []
    seen_norm = {}
    seen_id = set()
    dropped = {'seed': [], 'dup': [], 'hook': [], 'empty': [], 'year': [], 'shape': []}
    bad_words = {}
    per_lane = {}

    files = sorted(glob.glob(os.path.join(lane_dir, '*.json')))
    if not files:
        raise SystemExit('no lane files in %s' % lane_dir)

    for path in files:
        lane_name = os.path.splitext(os.path.basename(path))[0]
        try:
            data = json.load(open(path))
        except Exception as e:  # a lane that does not parse is skipped loudly
            print('skipped %s · %s' % (path, e))
            continue
        kept = 0
        for r in data:
            if not isinstance(r, dict) or not r.get('title'):
                dropped['shape'].append(str(r)[:60])
                continue
            title = str(r['title']).strip()
            year = r.get('year')
            # a curator may write the year into the title to tell two films apart.
            # the year has its own field; the title stays the film's own.
            m = re.match(r'^(.*\S)\s*\((\d{4})\)$', title)
            if m:
                title = m.group(1)
                if year is None:
                    year = int(m.group(2))
            if year is not None:
                try:
                    year = int(year)
                except (TypeError, ValueError):
                    year = None
                if year is not None and not (1890 <= year <= this_year):
                    dropped['year'].append('%s (%s)' % (title, year))
                    year = None
            n = norm(title)
            cid = slug(title, year)
            if n in seed_norm or cid in seed_ids:
                dropped['seed'].append(title)
                continue
            # the id is title plus year, so two films that share a title and not a
            # year are two films. a row with no year falls back to the title alone.
            dup = cid in seen_id or (year is None and n in seen_norm) or (n in seen_norm and seen_norm[n][1] is None)
            if dup:
                dropped['dup'].append('%s (%s) · %s, first seen in %s' % (title, year, lane_name, seen_norm.get(n, ('?',))[0]))
                continue
            hook = str(r.get('hook') or '').strip()
            low = hook.lower()
            if chr(8212) in hook or any(re.search(r'\b' + w, low) for w in BANNED):
                dropped['hook'].append('%s · %s' % (title, hook[:70]))
                continue
            t = [x for x in (r.get('t') or []) if isinstance(x, str)]
            f = [x for x in (r.get('f') or []) if isinstance(x, str)]
            for x in t:
                if x not in tags:
                    bad_words[x] = bad_words.get(x, 0) + 1
            for x in f:
                if x not in facets:
                    bad_words[x] = bad_words.get(x, 0) + 1
            t = [x for x in t if x in tags][:3]
            f = [x for x in f if x in facets][:8]
            if not f and not t:
                dropped['empty'].append(title)
                continue
            cast = [str(x) for x in (r.get('cast') or []) if x][:3]
            d = r.get('d')
            d = str(d).strip() if d else None
            # the seed credits co-directors with a comma: 'Joel Coen, Ethan Coen'.
            if d:
                d = d.replace('&amp;', '&').replace(' & ', ', ').replace(' and ', ', ')
            hook = hook.replace('&amp;', '&')
            title = title.replace('&amp;', '&')
            row = {'title': title, 'year': year, 'd': d, 'cast': cast, 't': t, 'f': f,
                   'hook': hook, 'lane': str(r.get('lane') or lane_name)}
            # the language the card prints, and the starting shelf's mark. both are
            # optional, and neither is ever written unless the lane file carried it.
            lang = str(r.get('lang') or '').strip().lower()
            if lang:
                if lang in LANGS:
                    row['lang'] = lang
                else:
                    bad_words[lang] = bad_words.get(lang, 0) + 1
            if r.get('start') is True:
                row['start'] = True
            # where a year or a director came from, when it was not from memory:
            # wikidata, or the film's own wikipedia article (FL-29). the card says so.
            for key in ('ysrc', 'dsrc'):
                if r.get(key) in ('wikidata', 'article'):
                    row[key] = r[key]
            rows.append(row)
            seen_norm[n] = (lane_name, year)
            seen_id.add(cid)
            kept += 1
        per_lane[lane_name] = (len(data), kept)

    rows.sort(key=lambda r: (r['lane'], r['title'].lower()))

    lines = []
    lines.append('// catalog_dormant · the unexplored shelf. every row here is a faint star the map')
    lines.append('// keeps invisible until a click near it reveals it. see DECISIONS FL-13.')
    lines.append('//')
    lines.append('// provenance · the first lanes were curated 2026-09-11 by claude sonnet subagents, one')
    lines.append('// lane each, from training memory; their titles, years and directors are as remembered.')
    lines.append('// the indian and malayalam lanes were curated 2026-09-19 by the strongest model in the')
    lines.append('// session, and every row in them was checked against its wikipedia article by')
    lines.append('// python3 tools/links.py --lane before the merge: year, director and language. a row that')
    lines.append('// did not check was dropped. runtime is null on every row: a runtime reaches the app')
    lines.append('// only from src/links.js, read off wikidata with its source printed (FL-26). facets and')
    lines.append('// tags are hand-scored against the fixed vocabularies; a word outside them was dropped')
    lines.append('// at the merge. nothing here is a rating. merged %s.' % version)
    lines.append('//')
    lines.append('// 21 malayalam rows came back on 2026-09-19 (FL-29), dropped earlier because their year sat')
    lines.append('// one off wikidata. each takes wikidata\'s year, or the article\'s own where wikidata has')
    lines.append('// none, and carries ysrc to say which.')
    lines.append('//')
    lines.append('// Moonstruck (1987) joined comfort_classics on 2026-10-03 (FL-36), after the bar read the')
    lines.append('// title as a word. its year and director were checked by tools/links.py --lane against')
    lines.append('// wikidata, its cast is the first three names in its article\'s infobox, and its hook is')
    lines.append('// read off the article\'s lead.')
    lines.append('//')
    lines.append('// shape · title · year (int or null) · d (director or null) · cast (0 to 3 names) ·')
    lines.append('// t (1 to 3 tag keys from TAGS in src/config.js) · f (up to 8 facets from FACETS in')
    lines.append('// tools/cards.py) · hook (one lowercase sentence for the rail) · lane (which')
    lines.append('// curated lane it came from) · lang (the language, printed in the card, on the indian')
    lines.append('// and malayalam lanes) · start (true on the twelve malayalam rows that are a way in) ·')
    lines.append('// ysrc and dsrc (where a year or a director came from when it was not memory: wikidata,')
    lines.append('// or the row\'s own wikipedia article; the card prints it).')
    lines.append('// read by src/store.js on promote and by tools/ via jsread.')
    lines.append('//')
    lines.append('// lanes · ' + ' · '.join('%s %d' % (k, v[1]) for k, v in sorted(per_lane.items())))
    lines.append('')
    lines.append("export const DORMANT_VERSION = '%s';" % version)
    lines.append('')
    lines.append('export const DORMANT = [')
    current = None
    for r in rows:
        if r['lane'] != current:
            current = r['lane']
            lines.append('  // ' + current)
        parts = ['title: ' + js_str(r['title']),
                 'year: ' + (str(r['year']) if r['year'] else 'null'),
                 'd: ' + (js_str(r['d']) if r['d'] else 'null'),
                 'cast: ' + js_list(r['cast']),
                 't: ' + js_list(r['t']),
                 'f: ' + js_list(r['f']),
                 'hook: ' + js_str(r['hook']),
                 'lane: ' + js_str(r['lane'])]
        if r.get('lang'):
            parts.append('lang: ' + js_str(r['lang']))
        if r.get('start'):
            parts.append('start: true')
        for key in ('ysrc', 'dsrc'):
            if r.get(key):
                parts.append('%s: %s' % (key, js_str(r[key])))
        lines.append('  { ' + ', '.join(parts) + ' },')
    lines.append('];')
    lines.append('')
    out = '\n'.join(lines)

    path = os.path.join(ROOT, 'src', 'catalog_dormant.js')
    open(path, 'w').write(out)

    # read it back the way the tools will, so a quoting slip fails here and not later
    back = read_export(open(path).read(), 'DORMANT')
    assert len(back) == len(rows), 'read-back count differs'

    print('lanes')
    for k, (n, kept) in sorted(per_lane.items()):
        print('  %-18s %4d in · %4d kept' % (k, n, kept))
    print('kept %d rows · wrote src/catalog_dormant.js · %.0f kb' % (len(rows), os.path.getsize(path) / 1024))
    for k, v in dropped.items():
        if v:
            print('dropped · %s · %d' % (k, len(v)))
            for line in v[:12]:
                print('    ' + line)
            if len(v) > 12:
                print('    and %d more' % (len(v) - 12))
    if bad_words:
        print('words outside the vocabulary, dropped from rows · ' +
              ' · '.join('%s %d' % kv for kv in sorted(bad_words.items(), key=lambda kv: -kv[1])[:30]))
    print('years owed %d · directors owed %d' % (
        sum(1 for r in rows if not r['year']), sum(1 for r in rows if not r['d'])))


if __name__ == '__main__':
    main()
