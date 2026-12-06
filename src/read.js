// read · one line in the bar, read three ways, in order, with no model.
//
// 1. a title. the whole line is a title in the space, the shelf included.
//    "children of men" lands on Children of Men. "heat 1995" picks the year.
// 2. a title inside a sentence. "like heat but funny" · "more like the prestige,
//    under 2 hours". the longest title found becomes the centre, and the rest of
//    the line is read as a night.
// 3. a night. parseNight() and space.match() read whatever is left (FL-14, FL-20).
//
// the collision rule, for a title that is also a word ("up", "heat", "her"):
// the whole line is always the title. inside a longer line, a title is taken
// when `like` sits right before it, and a title after `like` beats a longer one
// found by accident. without `like`, three things must all hold:
//   · it holds two words that are not small words, and one of them is a word the
//     app does not know ("old school", "home alone" and every one-word title fail)
//   · it opens the line, or a clause after a comma
//   · everything else in the line is gates and small words
// so "children of men, under 90" and "spirited away, solo" find the film, while
// "a cold war spy film" reads as words. a title passed over is named in the
// read-back with "type like ...". the table is in DECISIONS FL-24. pure
// functions, no dom.

import { NIGHT_WORDS, NIGHT_NEGATIONS } from './config.js';
import * as store from './store.js';
import { isVisible, isStop, isWord } from './space.js';

const ARTICLES = new Set(['the', 'a', 'an']);

// the form every title and every line is compared in. case, accents, apostrophes
// and punctuation go; "&" reads as "and". "Amélie" and "amelie" are one key, and
// "Mission: Impossible" is "mission impossible".
export function norm(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

// the same, keeping the characters a night is typed with ("2:15", "travel-ish"),
// so a title can be cut out of the line and the rest still parses as it was typed.
function loose(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['\u2019]/g, '');
}

// the small words: the stop words the match skips, the negations, and every word
// in a night phrase. a title made only of these ("get out", "being there") reads as
// an ordinary sentence far more often than as a film, so it needs `like`.
let SMALL = null;
function small(w) {
  if (!SMALL) {
    SMALL = new Set();
    for (const n of NIGHT_NEGATIONS) n.split(' ').forEach(x => SMALL.add(x));
    for (const axis of Object.values(NIGHT_WORDS)) {
      for (const list of Object.values(axis)) list.forEach(p => norm(p).split(' ').forEach(x => SMALL.add(x)));
    }
  }
  return SMALL.has(w) || isStop(w) || /^\d+$/.test(w);
}

// every title twice when it opens with an article: "the prestige" and "prestige".
// content is the words after the article, which is what the collision rule counts.
let INDEX = null;
let INDEXED = null;
function index(nodes) {
  if (INDEX && INDEXED === nodes) return INDEX;
  const forms = [];
  const byKey = new Map();
  const add = (key, node, alt) => {
    const words = key.split(' ');
    const content = (!alt && words.length > 1 && ARTICLES.has(words[0])) ? words.slice(1) : words;
    const strong = content.filter(w => !small(w));
    const f = {
      key, node, alt, words,
      needsLike: strong.length < 2 || strong.every(isWord),
      re: new RegExp('(^|[^a-z0-9])(' + words.join('[^a-z0-9]+') + ')(?=[^a-z0-9]|$)')
    };
    forms.push(f);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(f);
  };
  for (const n of nodes) {
    const key = norm(n.title);
    if (!key) continue;
    add(key, n, false);
    const words = key.split(' ');
    if (words.length > 1 && ARTICLES.has(words[0])) add(words.slice(1).join(' '), n, true);
  }
  INDEX = { forms, byKey };
  INDEXED = nodes;
  return INDEX;
}

// two films can share a title (Queen, The Italian Job). the one in the record comes
// first, then one already on screen, then the newer one.
function rankSame(a, b) {
  const s = store.get();
  const inRec = n => (s && s.movies && s.movies[n.id]) ? 1 : 0;
  return (inRec(b) - inRec(a)) || (isVisible(b) - isVisible(a)) || ((b.year || 0) - (a.year || 0));
}

function nodesFor(key, nodes) {
  const list = index(nodes).byKey.get(key) || [];
  return [...new Set(list.map(f => f.node))].sort(rankSame);
}

// step 1 · the whole line is a title. a year on the end picks between two films of
// the same name, and is ignored when no film of that name carries it.
function wholeTitle(line, nodes) {
  const whole = norm(line);
  if (!whole) return [];
  const exact = nodesFor(whole, nodes);
  if (exact.length) return exact;
  const m = whole.match(/^(.*\S)\s+((?:18|19|20)\d\d)$/);
  if (m) {
    const named = nodesFor(m[1], nodes);
    const dated = named.filter(n => n.year === Number(m[2]));
    if (dated.length) return dated;
  }
  return [];
}

// step 2 · the title inside the line that the collision rule lets through, the
// longest one, and one after `like` before any other. liked says whether `like`
// came right before it. words lists the titles passed over and read as words, so
// the read-back can say "like cold war" finds the film.
function titleInside(line, nodes) {
  const text = loose(line);
  let best = null;
  const words = [];
  for (const f of index(nodes).forms) {
    const m = f.re.exec(text);
    if (!m) continue;
    const start = m.index + m[1].length;
    const end = start + m[2].length;
    const before = text.slice(0, start);
    const liked = /(^|[^a-z0-9])like[^a-z0-9]*$/.test(before);
    if (!liked) {
      const opens = /^[^a-z0-9]*$/.test(before) || /[,;:.!?][^a-z0-9]*$/.test(before);
      const rest = norm(before + ' ' + text.slice(end)).split(' ').filter(Boolean);
      if (f.needsLike || !opens || !rest.every(small)) {
        if (!words.includes(f.key)) words.push(f.key);
        continue;
      }
    }
    const len = end - start;
    // a title he named with `like` beats any title found without it, however long.
    const better = !best
      || (liked && !best.liked)
      || (liked === best.liked && (len > best.len || (len === best.len && rankSame(f.node, best.form.node) < 0)));
    if (better) best = { form: f, start, end, len, liked };
  }
  // "the dark knight" and "dark knight" are one title said once.
  const once = list => list.filter(w => !list.some(o => o !== w && (' ' + o + ' ').includes(' ' + w + ' ')));
  if (!best) return { found: null, words: once(words) };
  const rest = (text.slice(0, best.start) + ' ' + text.slice(best.end)).replace(/\s+/g, ' ').trim();
  // a word that sat inside the title that was taken is not a word of its own.
  const inside = best.form.key.split(' ');
  return {
    found: { node: best.form.node, key: best.form.key, liked: best.liked, rest },
    words: once(words.filter(w => !(w.split(' ').every(x => inside.includes(x)))))
  };
}

// the whole reading. kind is 'empty', 'title' or 'night'.
//   title · nodes, best first.
//   night · centre (a node or null), rest (the line without the title, for the
//           night parse), titleWords (titles in the line that were passed over and
//           read as words).
export function readLine(line, nodes) {
  const raw = String(line || '').trim();
  if (!raw) return { kind: 'empty' };
  const exact = wholeTitle(raw, nodes);
  if (exact.length) return { kind: 'title', nodes: exact };
  const inside = titleInside(raw, nodes);
  if (inside.found) {
    return { kind: 'night', centre: inside.found.node, liked: inside.found.liked,
      rest: inside.found.rest, titleWords: inside.words };
  }
  return { kind: 'night', centre: null, liked: false, rest: raw, titleWords: inside.words };
}

// is this one word, as typed, a title of one word? the map asks before it writes a
// word into the miss log: "whiplash" is a film, not a gap in the lexicon.
export function isTitleWord(w, nodes) {
  const key = norm(w);
  return !!key && !key.includes(' ') && (index(nodes).byKey.get(key) || []).length > 0;
}

// the live list under the bar while he types. a title that starts with the line
// comes first, then one with a word that starts with it, then one that holds it
// anywhere. a line that is plainly a sentence matches no title and shows none.
export function titleHits(line, nodes, limit = 7) {
  const q = norm(line);
  if (!q) return [];
  // one row per film, at the best score any of its two forms earned.
  const best = new Map();
  for (const f of index(nodes).forms) {
    let s = null;
    if (f.key === q) s = 3000;
    else if (f.key.startsWith(q)) s = 2000 - f.key.length;
    else if (f.key.includes(' ' + q)) s = 1500 - f.key.length;
    else if (f.key.includes(q)) s = 1000 - f.key.length;
    if (s === null) continue;
    const had = best.get(f.node.id);
    if (!had || s > had.s) best.set(f.node.id, { s, node: f.node });
  }
  const hits = [...best.values()];
  hits.sort((a, b) => b.s - a.s || rankSame(a.node, b.node));
  return hits.slice(0, limit).map(h => h.node);
}
