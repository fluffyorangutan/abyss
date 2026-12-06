#!/usr/bin/env python3
"""embed · the one batch. run it by hand, once, when a key is on the machine.

    FLICKS_EMBED_KEY=... FLICKS_EMBED_PROVIDER=voyage python3 tools/embed.py
    python3 tools/embed.py --dry-run

it reads the same cards tools/build_space.py reads, plus every word in
src/lexicon.js, sends them in as few requests as the provider allows, and writes
tools/vectors.json. that file is committed, so a rebuild reads it and never spends
again. tools/build_space.py never calls this tool, and the app never calls it at
all: the batch is a build step and the only api spend in the whole app.

owed · the request shapes were written from memory on 11 sep 2026 and have not been run. watch the first real run.

shelved, unused, 18 sep 2026 (FL-18). there is no embedding key on this mac and nevil
builds with claude only, so the vectors come from tools/score.py instead: claude scores
every card and word on 32 axes inside a session, and that file says geometry "scored".
this tool still works. if a real embedding key ever appears, run it with --force and the
build reads whichever file is there, and says "embedded".
"""

import datetime
import json
import os
import sys
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import cards as cardlib  # noqa: E402

DIMS = 256          # what src/space.json is built against. changing it means a rerun.
CHUNK = 128         # inputs per request. fewer requests is the point of the batch.
TIMEOUT = 120       # seconds. one request, no retry, so give it room.

PROVIDERS = {
    'voyage': {
        'url': 'https://api.voyageai.com/v1/embeddings',
        'model': 'voyage-3.5',
        'key_env': 'VOYAGE_API_KEY',
    },
    'openai': {
        'url': 'https://api.openai.com/v1/embeddings',
        'model': 'text-embedding-3-small',
        'key_env': 'OPENAI_API_KEY',
    },
}


def body_for(provider, model, inputs, kind):
    """the request body. voyage wants to know whether a text is a document or a
    query; openai has no such field, so the kind is dropped there."""
    if provider == 'voyage':
        return {
            'model': model,
            'input': inputs,
            'input_type': 'document' if kind == 'cards' else 'query',
            'output_dimension': DIMS,
        }
    return {
        'model': model,
        'input': inputs,
        'dimensions': DIMS,
    }


def post(url, key, body):
    """one request. a bad status prints itself and stops the run. no retry."""
    raw = json.dumps(body).encode('utf-8')
    req = urllib.request.Request(url, data=raw, method='POST')
    req.add_header('authorization', 'Bearer ' + key)
    req.add_header('content-type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
            if res.status != 200:
                raise SystemExit('stopped · status %s · %s'
                                 % (res.status, res.read().decode('utf-8', 'replace')[:2000]))
            return json.loads(res.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        raise SystemExit('stopped · status %s · %s'
                         % (e.code, e.read().decode('utf-8', 'replace')[:2000]))
    except urllib.error.URLError as e:
        raise SystemExit('stopped · the request did not reach the provider · %s' % e.reason)


def vectors_from(payload, expected):
    """both providers answer with data[] carrying an embedding and its index."""
    rows = payload.get('data')
    if not isinstance(rows, list) or len(rows) != expected:
        raise SystemExit('stopped · asked for %d vectors and the answer carried %s'
                         % (expected, 'none' if rows is None else len(rows)))
    rows = sorted(rows, key=lambda r: r.get('index', 0))
    out = []
    for r in rows:
        v = r.get('embedding')
        if not isinstance(v, list) or len(v) != DIMS:
            raise SystemExit('stopped · a vector came back at %s dimensions, not %d'
                             % ('no length' if v is None else len(v), DIMS))
        out.append([round(float(x), 5) for x in v])
    return out


def chunks(items, size=CHUNK):
    for i in range(0, len(items), size):
        yield items[i:i + size]


def run_batch(provider, model, url, key, texts, kind):
    out = []
    groups = list(chunks(texts))
    for n, group in enumerate(groups, 1):
        print('  %s %d of %d · %d inputs' % (kind, n, len(groups), len(group)))
        payload = post(url, key, body_for(provider, model, group, kind))
        out.extend(vectors_from(payload, len(group)))
    return out


def main():
    argv = sys.argv[1:]
    dry = '--dry-run' in argv
    force = '--force' in argv
    for a in argv:
        if a not in ('--dry-run', '--force'):
            raise SystemExit('unknown flag %r · the flags are --dry-run and --force' % a)

    name = os.environ.get('FLICKS_EMBED_PROVIDER', 'voyage').strip().lower()
    if name not in PROVIDERS:
        raise SystemExit('FLICKS_EMBED_PROVIDER is %r · it has to be voyage or openai' % name)
    spec = PROVIDERS[name]
    model = spec['model']

    cards, report = cardlib.load_cards()
    for line in cardlib.report_lines(cards, report):
        print(line)

    labels = cardlib.load_tags()
    ids = sorted(cards)
    card_texts = [cardlib.card_text(cards[i], labels) for i in ids]
    words = list(cardlib.load_lexicon())

    print('lexicon      %d words' % len(words))
    print('requests     %d for the cards · %d for the words · %d inputs a request'
          % (len(list(chunks(card_texts))), len(list(chunks(words))), CHUNK))
    print('provider     %s · %s · %d dimensions' % (name, model, DIMS))

    out_path = os.path.join(HERE, 'vectors.json')

    if dry:
        print('')
        print('the first three cards, as sent')
        for text in card_texts[:3]:
            print('  ---')
            for line in text.split('\n'):
                print('  ' + line)
        print('')
        print('one request body, the key left out')
        example = body_for(name, model, card_texts[:2] + ['... and %d more'
                                                          % max(0, len(card_texts) - 2)], 'cards')
        print(json.dumps(example, indent=1, ensure_ascii=False))
        print('')
        print('post %s · header authorization: Bearer <FLICKS_EMBED_KEY>' % spec['url'])
        print('dry run · nothing was sent and nothing was written')
        return

    if os.path.exists(out_path) and not force:
        raise SystemExit('tools/vectors.json is already here, so the batch is paid for · '
                         'delete it or pass --force to spend again')

    key = os.environ.get('FLICKS_EMBED_KEY') or os.environ.get(spec['key_env'])
    if not key:
        print('set FLICKS_EMBED_KEY to a %s api key and run it again · '
              'FLICKS_EMBED_KEY=... FLICKS_EMBED_PROVIDER=%s python3 tools/embed.py'
              % (name, name))
        return 1

    print('')
    card_vectors = run_batch(name, model, spec['url'], key, card_texts, 'cards')
    word_vectors = run_batch(name, model, spec['url'], key, words, 'words')

    out = {
        'provider': name,
        'model': model,
        'dims': DIMS,
        'embedded_on': datetime.date.today().isoformat(),
        'cards': {cid: v for cid, v in zip(ids, card_vectors)},
        'lexicon': {w: v for w, v in zip(words, word_vectors)},
    }
    with open(out_path, 'w') as f:
        json.dump(out, f, ensure_ascii=False)
    print('')
    print('wrote        tools/vectors.json · %d cards · %d words · %.0f kb'
          % (len(out['cards']), len(out['lexicon']), os.path.getsize(out_path) / 1024))
    print('next         python3 tools/build_space.py · the badge stops saying placeholder')
    return 0


if __name__ == '__main__':
    sys.exit(main() or 0)
