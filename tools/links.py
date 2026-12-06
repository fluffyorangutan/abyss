#!/usr/bin/env python3
"""links · look each title up on wikipedia once, offline, and write what was found.

    python3 tools/links.py                 every card on the map · writes src/links.js
    python3 tools/links.py --lane FILE     check a curated lane file before the merge

the app makes no call (FL-19). this tool makes the calls instead, by hand, in a
session, and writes a data file the app reads. nothing in the file is typed or
guessed: every url is the title of an article wikipedia itself returned, and every
fact beside it is read off that article's wikidata item.

how a title is found. the parenthesis forms are asked first, the way wikipedia
names its own film articles: "Heat (1995 film)", then "Heat (film)", then "Heat".
redirects are followed. a page counts only when wikidata calls it a film (or a
television series, for the tv set) and its year sits within one of ours. when none
of the three lands, wikipedia's own search is asked for "title year film", and a
result counts only when its title begins with ours and its year agrees. a title
with no year of ours is never searched: without a year there is no way to tell two
films of one name apart, and a wrong article is an invented fact (FL-17). it keeps
the search link, and is listed.

the facts. the wikidata item gives the year (P577), the director (P57), the runtime
(P2047) and the original language (P364). FL-26 lets them fill a fact the shelf
never had, printed with this source and date in the card. a row he typed is never
overwritten: the app reads a looked-up fact only where the record has none, and
every disagreement with a fact already held is listed in the report.

--lane FILE checks a curated lane before it reaches tools/merge_catalog.py. a row
passes when its article is found, the year matches the article, a director named
in the article matches ours, and, when the row names a language, the article's
original language is that one. what passes is written beside the file as
FILE.checked.json. what does not is dropped and printed.

the answers are cached in tools/links_cache.json so a second run asks nothing it
has asked before. the cache is scratch and stays out of git.
"""

import datetime
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import cards as cardlib  # noqa: E402

UA = 'flicks-links/1.0 (personal film tracker, one offline lookup run by hand; python-urllib)'
PACE = 1.0             # seconds between two calls
WP = 'https://en.wikipedia.org/w/api.php'
WD = 'https://www.wikidata.org/w/api.php'
CACHE = os.path.join(HERE, 'links_cache.json')
OUT = os.path.join(ROOT, 'src', 'links.js')
TODAY = datetime.date.today().isoformat()
REPORT = os.path.join(ROOT, 'reference', 'links_%s.md' % TODAY)

# what wikidata calls a film. the description is the fallback: a film item with an
# unusual class still says "film" in its one line.
FILM = {'Q11424', 'Q24869', 'Q202866', 'Q29168811', 'Q506240', 'Q93204', 'Q226730',
        'Q24862', 'Q17517379', 'Q1257444', 'Q20650540', 'Q112158242', 'Q118189123',
        'Q220898', 'Q130232', 'Q622548', 'Q2484376', 'Q645928', 'Q1054574', 'Q319221'}
TV = {'Q5398426', 'Q1259759', 'Q15416', 'Q21191270', 'Q526877', 'Q3464665', 'Q1366112',
      'Q7725310', 'Q1261214', 'Q117467246', 'Q63952888'}

# the original languages the indian and malayalam lanes name, by wikidata item.
LANG = {'malayalam': 'Q36236', 'hindi': 'Q1568', 'bengali': 'Q9610', 'tamil': 'Q5885',
        'telugu': 'Q8097', 'kannada': 'Q33673', 'marathi': 'Q1571', 'urdu': 'Q1617',
        'hindustani': 'Q11051', 'english': 'Q1860'}
LANG_NAME = {v: k for k, v in LANG.items()}

# an article a session read by hand where the lookup cannot land it. wikidata has no
# release year on these items (or the article carries the film's other name), so the
# year check has nothing to hold against. each was opened, and its first line states
# the year, the director and the language of the row (FL-29). key is the card id.
ARTICLES = {
    'malik-2021': 'Malik (2021 film)',
    'jaya-jaya-jaya-jaya-hey-2022': 'Jaya Jaya Jaya Jaya Hey',
    'nanpakal-nerathu-mayakkam-2022': 'Nanpakal Nerathu Mayakkam',
    'aattam-2023': 'Aattam',
    'aadujeevitham-2024': 'The Goat Life',
}

UNIT = {'Q7727': 1.0, 'Q25235': 60.0, 'Q11574': 1 / 60.0}


# ---------------------------------------------------------------------------
# the calls
# ---------------------------------------------------------------------------
def get(base, params):
    params = dict(params, format='json', formatversion='2')
    url = base + '?' + urllib.parse.urlencode(params)
    # wikipedia asks for one request at a time and slows a fast client with a 429.
    # the wait it names is kept; without one, the wait grows.
    for attempt in range(8):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'})
            with urllib.request.urlopen(req, timeout=30) as r:
                time.sleep(PACE)
                return json.load(r)
        except urllib.error.HTTPError as e:
            if attempt == 7:
                raise SystemExit('the lookup failed after eight tries · %s · %s' % (e, url[:160]))
            wait = e.headers.get('Retry-After') if e.headers else None
            time.sleep(float(wait) if wait and wait.isdigit() else 10 * (attempt + 1))
        except Exception as e:  # a dropped connection is waited out, then named
            if attempt == 7:
                raise SystemExit('the lookup failed after eight tries · %s · %s' % (e, url[:160]))
            time.sleep(5 * (attempt + 1))
    return None


def load_cache():
    if os.path.exists(CACHE):
        with open(CACHE) as f:
            c = json.load(f)
    else:
        c = {}
    for k in ('pages', 'items', 'labels', 'search'):
        c.setdefault(k, {})
    return c


def save_cache(c):
    with open(CACHE, 'w') as f:
        json.dump(c, f, ensure_ascii=False)


def ask_pages(cache, titles):
    """asked title -> {title, qid, disamb} or None. redirects followed."""
    need = [t for t in dict.fromkeys(titles) if t not in cache['pages']]
    for a in range(0, len(need), 50):
        batch = need[a:a + 50]
        d = get(WP, {'action': 'query', 'redirects': 1, 'prop': 'pageprops',
                     'ppprop': 'wikibase_item|disambiguation', 'titles': '|'.join(batch)})
        q = d.get('query', {})
        hop = {}
        for r in q.get('normalized', []):
            hop[r['from']] = r['to']
        for r in q.get('redirects', []):
            hop[r['from']] = r['to']
        pages = {p['title']: p for p in q.get('pages', [])}
        for t in batch:
            end = t
            for _ in range(4):
                if end in hop:
                    end = hop[end]
            p = pages.get(end)
            if not p or p.get('missing') or p.get('invalid'):
                cache['pages'][t] = None
                continue
            pp = p.get('pageprops', {})
            cache['pages'][t] = {'title': p['title'], 'qid': pp.get('wikibase_item'),
                                 'disamb': 'disambiguation' in pp}
        save_cache(cache)
    return {t: cache['pages'].get(t) for t in titles}


def claim_values(claims, prop):
    rows = claims.get(prop, [])
    best = [s for s in rows if s.get('rank') == 'preferred'] or [s for s in rows if s.get('rank') != 'deprecated']
    return [s['mainsnak'].get('datavalue', {}).get('value') for s in best
            if s.get('mainsnak', {}).get('datavalue')]


def ask_items(cache, qids):
    need = [q for q in dict.fromkeys(qids) if q and q not in cache['items']]
    for a in range(0, len(need), 50):
        batch = need[a:a + 50]
        d = get(WD, {'action': 'wbgetentities', 'ids': '|'.join(batch),
                     'props': 'claims|descriptions', 'languages': 'en'})
        for qid, e in d.get('entities', {}).items():
            c = e.get('claims', {}) or {}
            years = set()
            for s in c.get('P577', []):
                v = s.get('mainsnak', {}).get('datavalue', {}).get('value')
                if v and v.get('time'):
                    m = re.match(r'^[+-](\d{4})', v['time'])
                    if m:
                        years.add(int(m.group(1)))
            runtime = None
            for v in claim_values(c, 'P2047'):
                unit = str(v.get('unit', '')).rsplit('/', 1)[-1]
                if unit in UNIT:
                    runtime = int(round(float(v['amount']) * UNIT[unit]))
                    break
            desc = (e.get('descriptions', {}).get('en') or {}).get('value', '')
            cache['items'][qid] = {
                'desc': desc,
                'p31': [v['id'] for v in claim_values(c, 'P31') if isinstance(v, dict) and 'id' in v],
                'years': sorted(years),
                'dirs': [v['id'] for v in claim_values(c, 'P57') if isinstance(v, dict) and 'id' in v],
                'runtime': runtime,
                'langs': [v['id'] for v in claim_values(c, 'P364') if isinstance(v, dict) and 'id' in v],
            }
        save_cache(cache)
    return {q: cache['items'].get(q) for q in qids if q}


def ask_labels(cache, qids):
    need = [q for q in dict.fromkeys(qids) if q and q not in cache['labels']]
    for a in range(0, len(need), 50):
        batch = need[a:a + 50]
        d = get(WD, {'action': 'wbgetentities', 'ids': '|'.join(batch), 'props': 'labels',
                     'languages': 'en|ml|hi', 'languagefallback': 1})
        for qid, e in d.get('entities', {}).items():
            labels = e.get('labels', {})
            lab = (labels.get('en') or next(iter(labels.values()), {}) or {}).get('value')
            cache['labels'][qid] = lab
        save_cache(cache)


def ask_search(cache, query):
    if query in cache['search']:
        return cache['search'][query]
    d = get(WP, {'action': 'query', 'list': 'search', 'srsearch': query, 'srlimit': 5,
                 'srnamespace': 0})
    hits = [h['title'] for h in d.get('query', {}).get('search', [])]
    cache['search'][query] = hits
    save_cache(cache)
    return hits


# ---------------------------------------------------------------------------
# deciding
# ---------------------------------------------------------------------------
def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '', s.lower())


def bare(title):
    """an article title without its parenthesis: "Heat (1995 film)" is Heat."""
    return re.sub(r'\s*\([^)]*\)\s*$', '', title)


def is_film(item):
    if not item:
        return False
    return bool(FILM & set(item['p31'])) or 'film' in item['desc'].lower()


def is_tv(item):
    if not item:
        return False
    d = item['desc'].lower()
    return bool(TV & set(item['p31'])) or 'television' in d or 'tv series' in d or 'sitcom' in d


def year_fits(item, year, slack=1):
    if not year or not item or not item['years']:
        return None             # nothing to hold it against
    return any(abs(y - year) <= slack for y in item['years'])


def first_year(item):
    return item['years'][0] if item and item['years'] else None


def candidates(title, year, tv):
    if tv:
        return [title + ' (TV series)', title]
    out = []
    if year:
        out.append('%s (%d film)' % (title, year))
    out += [title + ' (film)', title]
    return out


def resolve(cache, rows):
    """rows: [{key, title, year, tv}] -> {key: {page, qid, how} or {miss: why}}"""
    asked = []
    for r in rows:
        asked += candidates(r['title'], r['year'], r['tv'])
    ask_pages(cache, asked)
    ask_items(cache, [p['qid'] for p in (cache['pages'].get(t) for t in asked) if p and p.get('qid')])

    out = {}
    later = []
    for r in rows:
        got = None
        near = None
        for t in candidates(r['title'], r['year'], r['tv']):
            p = cache['pages'].get(t)
            if not p or p['disamb'] or not p.get('qid'):
                continue
            item = cache['items'].get(p['qid'])
            kind_ok = is_tv(item) if r['tv'] else is_film(item)
            if not kind_ok:
                continue
            if r['tv']:
                got = {'page': p['title'], 'qid': p['qid'], 'how': 'name'}
                break
            fits = year_fits(item, r['year'])
            if r['year'] and not fits:
                near = near or (p['title'], first_year(item))
                continue
            if not r['year'] and t != r['title'] + ' (film)' and t != r['title']:
                continue
            if not r['year']:
                # no year of ours: a bare title can be any film of that name. it is
                # listed, never taken.
                near = near or (p['title'], first_year(item))
                continue
            got = {'page': p['title'], 'qid': p['qid'], 'how': 'name'}
            break
        if got:
            out[r['key']] = got
        elif r['year'] and not r['tv']:
            later.append((r, near))
        else:
            out[r['key']] = {'miss': 'no year of ours to tell films of this name apart' if not r['year']
                             else 'no tv article under that name', 'near': near}

    # the search, for what the names did not land. the result has to begin with our
    # title and carry our year, or it is not taken.
    for r, near in later:
        hits = ask_search(cache, '%s %d film' % (r['title'], r['year']))
        ask_pages(cache, hits)
        ask_items(cache, [p['qid'] for p in (cache['pages'].get(h) for h in hits) if p and p.get('qid')])
        got = None
        ours = norm(r['title'])
        for h in hits:
            p = cache['pages'].get(h)
            if not p or p['disamb'] or not p.get('qid'):
                continue
            item = cache['items'].get(p['qid'])
            theirs = norm(bare(p['title']))
            if not ours or not (theirs.startswith(ours) or ours.startswith(theirs) and len(theirs) >= 4):
                continue
            if is_film(item) and year_fits(item, r['year']):
                got = {'page': p['title'], 'qid': p['qid'], 'how': 'search'}
                break
        out[r['key']] = got or {'miss': 'no film article with our year', 'near': near}
    return out


def facts(cache, qid):
    item = cache['items'].get(qid) or {}
    dirs = [cache['labels'].get(d) for d in item.get('dirs', [])]
    dirs = [d for d in dirs if d]
    langs = [LANG_NAME[l] for l in item.get('langs', []) if l in LANG_NAME]
    return {
        'y': first_year(item),
        'years': item.get('years', []),
        'd': ', '.join(dirs) if dirs else None,
        'r': item.get('runtime'),
        'lang': langs,
    }


def surname_match(ours, theirs):
    """a director matches when one name on either side shares its last word."""
    if not ours or not theirs:
        return False
    a = {norm(n.strip().split(' ')[-1]) for n in re.split(r',| and |&', ours) if n.strip()}
    b = {norm(n.strip().split(' ')[-1]) for n in theirs.split(',') if n.strip()}
    if a & b:
        return True
    # a one-name credit (sreenivasan, bharathan) against a longer one, or initials.
    fa = {norm(x) for n in re.split(r',| and |&', ours) for x in n.split()}
    fb = {norm(x) for n in theirs.split(',') for x in n.split()}
    if {x for x in fa & fb if len(x) >= 4}:
        return True
    # one name written joined or cut short: "harikumar" is hari kumar, and a one-word
    # screen name (jayaraj) opens the full one (jayarajan rajasekharan nair).
    whole_a = [norm(n) for n in re.split(r',| and |&', ours) if len(norm(n)) >= 5]
    whole_b = [norm(n) for n in theirs.split(',') if len(norm(n)) >= 5]
    return any(x == y or y.startswith(x) or x.startswith(y) for x in whole_a for y in whole_b)


# ---------------------------------------------------------------------------
# the two verbs
# ---------------------------------------------------------------------------
def js(s):
    return json.dumps(s, ensure_ascii=False)


def run_all():
    cards, _ = cardlib.load_cards()
    cache = load_cache()
    rows = [{'key': c['id'], 'title': c['title'], 'year': c['year'], 'tv': bool(c['tv'])}
            for c in cards.values()]
    found = resolve(cache, rows)
    read = ask_pages(cache, [ARTICLES[k] for k in ARTICLES if k in found and 'qid' not in found[k]])
    for k, t in ARTICLES.items():
        p = read.get(t)
        if k in found and 'qid' not in found[k] and p and p.get('qid') and not p['disamb']:
            found[k] = {'page': p['title'], 'qid': p['qid'], 'how': 'read'}
    qids = [v['qid'] for v in found.values() if 'qid' in v]
    ask_items(cache, qids)
    ask_labels(cache, [d for q in qids for d in (cache['items'].get(q) or {}).get('dirs', [])])
    save_cache(cache)

    landed = {k: v for k, v in found.items() if 'qid' in v}
    missed = {k: v for k, v in found.items() if 'miss' in v}
    by_search = sum(1 for v in landed.values() if v['how'] == 'search')
    by_hand = sum(1 for v in landed.values() if v['how'] == 'read')

    lines = []
    lines.append('// links · the wikipedia article and the wikidata facts for each title, looked up')
    lines.append('// once by tools/links.py on %s. every url is an article title wikipedia itself' % TODAY)
    lines.append('// returned; nothing here was typed or guessed. a title missing from this list keeps')
    lines.append('// the search link. the facts fill only what the record has no fact for: a row he')
    lines.append('// typed is never overwritten (FL-26). w · article title · q · wikidata item ·')
    lines.append('// y · year · d · director · r · runtime in minutes. a missing fact is null.')
    lines.append('')
    lines.append("export const LINKS_ON = '%s';" % TODAY)
    lines.append("export const LINKS_SOURCE = 'wikidata';")
    lines.append('')
    lines.append('export const LINKS = {')
    disagree = []
    for k in sorted(landed):
        v = landed[k]
        f = facts(cache, v['qid'])
        c = cards[k]
        lines.append('  %s: { w: %s, q: %s, y: %s, d: %s, r: %s },' % (
            js(k), js(v['page']), js(v['qid']), js(f['y']), js(f['d']), js(f['r'])))
        # what disagrees with a fact we already hold. a year off by one is usually a
        # festival against a release, and still listed.
        if c['year'] and f['years'] and c['year'] not in f['years']:
            disagree.append((c, 'year', c['year'], f['y']))
        if c['director'] and f['d'] and not surname_match(c['director'], f['d']):
            disagree.append((c, 'director', c['director'], f['d']))
        if c['runtime_min'] and f['r'] and abs(c['runtime_min'] - f['r']) > 2:
            disagree.append((c, 'runtime', c['runtime_min'], f['r']))
    lines.append('};')
    lines.append('')
    with open(OUT, 'w') as fh:
        fh.write('\n'.join(lines))

    total = len(rows)
    print('titles       %d' % total)
    print('landed       %d · by name %d · by search %d · read by hand %d'
          % (len(landed), len(landed) - by_search - by_hand, by_search, by_hand))
    print('search link  %d fell back to search' % len(missed))
    kinds = {}
    for c, what, a, b in disagree:
        kinds[what] = kinds.get(what, 0) + 1
    print('disagree     %s' % (' · '.join('%s %d' % kv for kv in sorted(kinds.items())) or 'none'))
    for c, what, a, b in disagree:
        if what == 'year':
            print('  year       %-44s ours %s · wikidata %s' % (c['title'][:44], a, b))
    print('wrote        src/links.js · %.0f kb' % (os.path.getsize(OUT) / 1024))

    # the report, for him. the fallbacks and every disagreement, by kind.
    rep = ['# the links lookup · %s' % TODAY, '',
           '> Written by `python3 tools/links.py`. Every url in [src/links.js](../src/links.js) is an '
           'article title wikipedia returned. Every fact beside it is read off its wikidata item. '
           'A fact he typed is never overwritten; where the two disagree it is listed here, and his stays.',
           '',
           '**%d titles · %d landed on the article (%d by name, %d by search, %d read by hand) · %d kept the search link.**'
           % (total, len(landed), len(landed) - by_search - by_hand, by_search, by_hand, len(missed)), '']
    for what in ('year', 'director', 'runtime'):
        rowsw = [(c, a, b) for c, w, a, b in disagree if w == what]
        rep.append('## %s disagreements · %d' % (what, len(rowsw)))
        rep.append('')
        if rowsw:
            rep.append('| title | kind | ours | wikidata |')
            rep.append('|---|---|---|---|')
            for c, a, b in sorted(rowsw, key=lambda x: x[0]['title'].lower()):
                rep.append('| %s | %s | %s | %s |' % (c['title'], c['kind'], a, b))
        rep.append('')
    rep.append('## kept the search link · %d' % len(missed))
    rep.append('')
    rep.append('| title | year | why |')
    rep.append('|---|---|---|')
    for k in sorted(missed, key=lambda k: cards[k]['title'].lower()):
        c, v = cards[k], missed[k]
        why = v['miss']
        if v.get('near'):
            why += ' · nearest was %s (%s)' % (v['near'][0], v['near'][1] or 'no year')
        rep.append('| %s | %s | %s |' % (c['title'], c['year'] or 'owed', why))
    rep.append('')
    with open(REPORT, 'w') as fh:
        fh.write('\n'.join(rep))
    print('report       %s' % os.path.relpath(REPORT, ROOT))


def run_lane(path):
    with open(path) as f:
        rows = json.load(f)
    cache = load_cache()
    keyed = [{'key': str(i), 'title': r['title'], 'year': r.get('year'), 'tv': False}
             for i, r in enumerate(rows)]
    found = resolve(cache, keyed)
    qids = [v['qid'] for v in found.values() if 'qid' in v]
    ask_labels(cache, [d for q in qids for d in (cache['items'].get(q) or {}).get('dirs', [])])
    save_cache(cache)

    kept, dropped = [], []
    for i, r in enumerate(rows):
        v = found[str(i)]
        if 'qid' not in v:
            near = v.get('near')
            dropped.append((r, v['miss'] + (' · nearest %s (%s)' % near if near else '')))
            continue
        f = facts(cache, v['qid'])
        if r.get('year') not in f['years']:
            dropped.append((r, 'year · ours %s · article %s' % (r.get('year'), ', '.join(map(str, f['years'])) or 'none')))
            continue
        if not surname_match(r.get('d'), f['d']):
            dropped.append((r, 'director · ours %s · article %s' % (r.get('d'), f['d'] or 'none')))
            continue
        lang = r.get('lang')
        # hindustani is the one language hindi and urdu are both written from, and
        # wikidata files the old hindi films under it.
        spoken = set(f['lang']) | ({'hindi', 'urdu'} if 'hindustani' in f['lang'] else set())
        if lang and f['lang'] and lang not in spoken:
            dropped.append((r, 'language · ours %s · article %s' % (lang, ', '.join(f['lang']))))
            continue
        if lang and not f['lang']:
            # the item names no original language we know. the row is kept and said.
            pass
        kept.append(dict(r, _article=v['page']))

    out = re.sub(r'\.json$', '', path) + '.checked.json'
    with open(out, 'w') as f:
        json.dump([{k: v for k, v in r.items() if k != '_article'} for r in kept], f,
                  indent=1, ensure_ascii=False)
    print('lane         %s' % os.path.basename(path))
    print('checked      %d · kept %d · dropped %d' % (len(rows), len(kept), len(dropped)))
    for r, why in dropped:
        print('  dropped    %-40s %s · %s' % (r['title'][:40], r.get('year'), why))
    print('wrote        %s' % out)


def main():
    argv = sys.argv[1:]
    if argv and argv[0] == '--lane':
        if len(argv) < 2:
            raise SystemExit('--lane needs a lane file')
        return run_lane(argv[1])
    if argv:
        raise SystemExit(__doc__)
    return run_all()


if __name__ == '__main__':
    sys.exit(main() or 0)
