// space · the similarity map, read only.
//
// src/space.json is derived data. tools/build_space.py builds it from the cards
// and nothing in the app writes it. this file loads it, answers questions about
// neighbours, and matches the words of a night against the cards.
//
// the contract holds here as it holds everywhere: rank with numbers, explain in
// sentences. the predicted value for a ghost is computed and never printed. the
// only numbers that reach the screen are nevil's own scores, cited by title.

import * as store from './store.js';
import { LEXICON } from './lexicon.js';
import { TAGS } from './config.js';

let DATA = null;
let BY_ID = new Map();
let LEX_XY = new Map();   // lexicon word -> {x, y}, empty on a placeholder space
let VEC = new Map();      // node id -> its 32 scores less the mean card, unit length
let LEX_VEC = new Map();  // lexicon word -> its 32 scores, unit length

export function loaded() { return DATA !== null; }
export function data() { return DATA; }
export function nodes() { return DATA ? DATA.nodes : []; }
export function node(id) { return BY_ID.get(id) || null; }
export function geometry() { return DATA ? DATA.geometry : null; }

// what the file says about how it was made. version 1 has none of this, so every
// field reads null there rather than throwing.
export function geometryMeta() {
  if (!DATA) return { geometry: null, model: null, embedded_on: null, dims: null, catalog_version: null };
  return {
    geometry: DATA.geometry || null,
    model: DATA.model || null,
    embedded_on: DATA.embedded_on || null,
    dims: DATA.dims || null,
    catalog_version: DATA.catalog_version || null
  };
}

export async function load() {
  if (!DATA) {
    // the space is loaded once per page load and held. tools/serve.py already
    // sends no-store, so there is nothing for a cache option to add here.
    const res = await fetch('src/space.json');
    if (!res.ok) throw new Error('space.json did not load · ' + res.status);
    DATA = await res.json();
    BY_ID = new Map(DATA.nodes.map(n => [n.id, n]));
    VOCAB = null;
    KNOWN_KEYS = null;
    LEX_XY = new Map();
    // version 2 carries a position for every night word. version 1 carries none,
    // and an empty map is the honest answer there.
    for (const row of (DATA.lexicon || [])) {
      if (row && row.word && typeof row.x === 'number' && typeof row.y === 'number') {
        LEX_XY.set(String(row.word).toLowerCase(), { x: row.x, y: row.y });
      }
    }
    readScores();
  }
  // the record is laid over the file on every call, including a cached one. the
  // file was built before tonight's rating existed, so without this a film he
  // rated an hour ago still draws as a ghost until the space is rebuilt.
  overlay();
  // the stamp is written on every call too. an imported record can arrive without
  // one, and the record should say which space the app is reading.
  stamp();
  return DATA;
}

// the kind a node reads as now. the file says dormant for every shelf title, but
// a promoted one is a ghost in the record and a rated one is rated, so the record
// has to win here too.
function kindFor(n, inRecord) {
  if (n.score !== null && n.score !== undefined) return 'rated';
  if (inRecord) return 'ghost';
  return n.dormant ? 'dormant' : 'ghost';
}

// the record wins over the file on the fields the record owns, and that includes
// a rating the record does not have: the file's number is never shown for a film
// the record calls unrated, or the map says "you gave it 9.3" and the engine
// offers it as new.
function overlay() {
  const s = store.get();
  if (!DATA || !s || !Array.isArray(s.ratings)) return;
  const by = new Map();
  for (const r of s.ratings) by.set(r.movie_id, r);
  const movies = s.movies || {};
  for (const n of DATA.nodes) {
    const r = by.get(n.id);
    if (r) {
      n.score = (r.score === undefined) ? null : r.score;
      n.love = !!r.love;
      if (r.note) n.note = r.note;
    } else {
      n.score = null; n.love = false; n.note = null;
    }
    n.kind = kindFor(n, !!movies[n.id]);
  }
}

// the same thing for one id, after a save, so the node goes solid in place
// without a reload and without rereading 237 ratings.
export function refreshNode(id) {
  const n = node(id);
  const s = store.get();
  if (!n || !s || !Array.isArray(s.ratings)) return n;
  const r = s.ratings.find(x => x.movie_id === id);
  if (r) {
    n.score = (r.score === undefined) ? null : r.score;
    n.love = !!r.love;
    if (r.note) n.note = r.note;
  } else {
    n.score = null; n.love = false; n.note = null;
  }
  n.kind = kindFor(n, !!(s.movies && s.movies[id]));
  return n;
}

function stamp() {
  if (!DATA) return;
  store.setSpaceStamp({
    version: DATA.version,
    geometry: DATA.geometry,
    method: DATA.method,
    model: DATA.model || null,
    embedded_on: DATA.embedded_on || null,
    nodes: DATA.nodes.length,
    k: DATA.k
  });
}

// ---------------------------------------------------------------------------
// the fog · what is on screen and what is not
// ---------------------------------------------------------------------------
// a dormant node is a title on the unexplored shelf. it is invisible until a click
// near it reveals it, or until it is brought into the record. everything else is
// visible, which is what makes a version 1 file with no dormant field still draw.
export function isVisible(n) {
  if (!n) return false;
  if (!n.dormant) return true;
  if (store.isRevealed(n.id)) return true;
  const s = store.get();
  return !!(s && s.movies && s.movies[n.id]);
}

export function visibleNodes() { return nodes().filter(isVisible); }

// the k nearest dormant titles to a node. this is the list a click ignites.
export function darkNeighbours(id) {
  const n = node(id);
  if (!n || !Array.isArray(n.dark)) return [];
  return n.dark.map(e => ({ node: node(e.id), d: e.d })).filter(e => e.node);
}

// where a night word sits in the space. null on a placeholder space, and null
// for a word the scoring pass never covered or scored flat.
export function lexiconPlace(word) {
  const p = LEX_XY.get(String(word).toLowerCase());
  return p ? { x: p.x, y: p.y } : null;
}

// ---------------------------------------------------------------------------
// the 32 numbers · the sky search (FL-37)
// ---------------------------------------------------------------------------
// tools/build_space.py writes each scored node's 32 scores as v, one character per
// axis, 0 to 9 and a for 10, and the same for each scored night word. a film is
// compared less the mean card, so two films are near for what sets them apart, not
// for what every film shares. a word is kept as scored: it says which axes to lean
// towards. a node placed by facet has no v and stands in as the mean of its nbrs.
function decode(v) {
  if (typeof v !== 'string' || !/^[0-9a]+$/.test(v)) return null;
  return Array.from(v, c => (c === 'a' ? 10 : Number(c)));
}

function unit(v) {
  let m = 0;
  for (const x of v) m += x * x;
  m = Math.sqrt(m);
  return m ? v.map(x => x / m) : null;
}

function readScores() {
  VEC = new Map();
  LEX_VEC = new Map();
  const raw = [];
  for (const n of DATA.nodes) { const v = decode(n.v); if (v) raw.push([n.id, v]); }
  if (!raw.length) return;
  const dims = raw[0][1].length;
  const mean = new Array(dims).fill(0);
  for (const [, v] of raw) for (let i = 0; i < dims; i++) mean[i] += v[i] / raw.length;
  for (const [id, v] of raw) {
    const u = unit(v.map((x, i) => x - mean[i]));
    if (u) VEC.set(id, u);
  }
  for (const row of (DATA.lexicon || [])) {
    const v = row && decode(row.v);
    const u = v && v.length === dims ? unit(v) : null;
    if (u) LEX_VEC.set(String(row.word).toLowerCase(), u);
  }
}

// true when the space carries the numbers. a placeholder or embedded space does
// not, and the night falls back to the fixed lists.
export function hasScores() { return VEC.size > 0; }

// a film's place on the 32 axes. a node placed by facet stands in as the mean of
// its scored nbrs, and null when none is scored.
export function filmVector(id) {
  if (VEC.has(id)) return VEC.get(id);
  const n = node(id);
  if (!n || !Array.isArray(n.nbrs)) return null;
  const near = n.nbrs.map(e => VEC.get(e.id)).filter(Boolean);
  if (!near.length) return null;
  const sum = near[0].map((_, i) => near.reduce((a, v) => a + v[i], 0));
  return unit(sum);
}

// a night word's 32 numbers, by the first of its forms the scoring pass covered.
// null for a word scored flat or never scored; that word keeps the facet match.
export function wordVector(forms) {
  for (const f of forms || []) {
    const v = LEX_VEC.get(String(f).toLowerCase());
    if (v) return v;
  }
  return null;
}

// a word that names a language a film carries ("hindi", "bengali"). a language is
// a fact on the row, not an energy, so the sky search keeps only its films.
let LANGS = null;
export function isLanguage(forms) {
  if (!LANGS) LANGS = new Set(nodes().map(n => n.lang).filter(Boolean));
  return (forms || []).some(f => LANGS.has(String(f).toLowerCase()));
}

// a weighted sum of vectors, unit length, or null when nothing was given.
export function blend(parts) {
  let out = null;
  for (const [v, w] of parts) {
    if (!v || !w) continue;
    if (!out) out = new Array(v.length).fill(0);
    for (let i = 0; i < v.length; i++) out[i] += v[i] * w;
  }
  return out ? unit(out) : null;
}

// every scored film in the sky, fog and all, by cosine distance to q, nearest
// first. tv is never in it. the fog is the caller's to keep: a film offered from
// here is lit, never brought in.
export function sky(q, skip = new Set()) {
  if (!q) return [];
  const out = [];
  for (const n of nodes()) {
    if (n.tv || skip.has(n.id)) continue;
    const v = VEC.get(n.id);
    if (!v) continue;
    let dot = 0;
    for (let i = 0; i < v.length; i++) dot += v[i] * q[i];
    out.push({ node: n, d: 1 - dot });
  }
  out.sort((a, b) => a.d - b.d);
  return out;
}

// the distance between two films, for the floor between picks. null when either
// has no numbers.
export function apart(a, b) {
  const va = filmVector(a), vb = filmVector(b);
  if (!va || !vb) return null;
  let dot = 0;
  for (let i = 0; i < va.length; i++) dot += va[i] * vb[i];
  return 1 - dot;
}

// ---------------------------------------------------------------------------
// neighbours
// ---------------------------------------------------------------------------
// every list below is filtered to what is on screen. a node nobody has revealed
// cannot be named in a rail, walked to with an arrow key, or sent to tonight.
export function neighbours(id) {
  const n = node(id);
  if (!n) return [];
  return n.nbrs.map(e => ({ node: node(e.id), d: e.d })).filter(e => e.node && isVisible(e.node));
}

export function ratedNeighbours(id, count = 3) {
  const n = node(id);
  if (!n) return [];
  return n.rated.slice(0, count)
    .map(e => ({ node: node(e.id), d: e.d }))
    .filter(e => e.node && e.node.score !== null);
}

// every node inside a radius on the drawn map. this is the neighbourhood a
// selection hands to tonight.
export function within(cx, cy, radius) {
  return visibleNodes().filter(n => Math.hypot(n.x - cx, n.y - cy) <= radius);
}

// one node plus its k nearest, which is what a single click hands over.
export function around(id) {
  const n = node(id);
  if (!n || !isVisible(n)) return [];
  return [n, ...neighbours(id).map(e => e.node)];
}

// grow a set of ids into the neighbourhood around them. a shortlist of ten is a
// list; a list plus what sits next to each of them is a neighbourhood, and the
// gates need something to filter before they can return three of anything.
export function expand(ids) {
  const out = new Set();
  for (const id of ids) {
    const n = node(id);
    if (n && isVisible(n)) out.add(id);
  }
  for (const id of [...out]) {
    neighbours(id).forEach(e => out.add(e.node.id));
  }
  return [...out];
}

// ---------------------------------------------------------------------------
// one film, one set of neighbours
// ---------------------------------------------------------------------------
// the hover line and the card cite the same list: the first rows of the node's
// own rated list. a ghost used to get a "sits between" sentence that picked two
// rows further down, so one film showed two sets of neighbours. it is gone. the
// guess it was built from was never printed and is no longer computed.
const lower = t => t.toLowerCase();
const cite = n => lower(n.title) + ' (' + n.score.toFixed(1) + ')';

// the plain neighbour line for hover. the card lists the same rows.
export const RATED_SHOWN = 3;
export function neighbourLine(id, count = RATED_SHOWN) {
  const rows = ratedNeighbours(id, count);
  if (!rows.length) return 'no rated film sits near it';
  return 'nearest you have rated · ' + rows.map(r => cite(r.node)).join(' · ');
}

// ---------------------------------------------------------------------------
// the local keyword match · the whole of how a night becomes a place on the map
// ---------------------------------------------------------------------------
// no call is made, on any path. this is a plain match against the cards, good
// enough to fly the camera to the right part of the map and no more than that.
// a word it does not know is written down for the next session (FL-19).
const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'to', 'of', 'is', 'it', 'in', 'on',
  'for', 'with', 'something', 'some', 'thing', 'things', 'i', 'we', 'me', 'us', 'my',
  'want', 'wants', 'watch', 'watching', 'night', 'tonight', 'movie', 'movies', 'film',
  'films', 'recommend', 'recommends', 'recommendation', 'recommendations', 'please',
  'that', 'this', 'like', 'good', 'nice', 'bit', 'kind', 'sort', 'feel', 'feeling',
  'give', 'show', 'find', 'me', 'am', 'are', 'be', 'up', 'about', 'ish', 'y',
  // the small words a sentence is held together with. the near miss below would
  // otherwise read "just" as justice and "over" as overrated, and the miss log
  // would fill with words no lexicon row should ever hold.
  'just', 'really', 'very', 'maybe', 'more', 'less', 'much', 'too', 'not', 'but', 'no',
  'any', 'anything', 'so', 'what', 'how', 'can', 'could', 'should', 'would', 'let',
  'lets', 'get', 'got', 'go', 'going', 'have', 'has', 'had', 'do', 'does', 'did',
  'dont', 'yet', 'one', 'all', 'our', 'you', 'your', 'its', 'at', 'by', 'from', 'as',
  'if', 'then', 'than', 'was', 'were', 'been', 'being', 'will', 'im', 'ive', 'id',
  'cant', 'wont', 'over', 'into', 'out', 'else', 'other', 'which', 'who', 'where',
  'when', 'now', 'there', 'here', 'they', 'them', 'he', 'she', 'his', 'her',
  'kinda', 'sorta', 'quite', 'lot', 'lots', 'able',
  // the same small words with the apostrophe closed up, because that is how they
  // arrive: "haven't" is "havent" by the time it gets here.
  'didnt', 'isnt', 'doesnt', 'wasnt', 'couldnt', 'wouldnt', 'shouldnt', 'havent',
  'hasnt', 'hadnt', 'arent', 'werent', 'youre', 'thats', 'whats', 'theres',
  'youve', 'weve', 'lets',
  // and the words a night is asked in, bent into another tense or number.
  'seen', 'saw', 'watched', 'recommended', 'those', 'these', 'nothing', 'something',
  'anything', 'everything', 'ones', 'bits', 'kinds', 'sorts', 'wanted', 'wanna',
  'gonna', 'got', 'get', 'maybe', 'probably', 'still', 'also', 'again', 'already']);

// the bar asks this when it decides whether a title inside a sentence is a title
// or a few small words ("get out", "about time"). see src/read.js.
export function isStop(w) { return STOP.has(String(w || '').toLowerCase()); }

// a word the app itself knows: a lexicon row, a facet, a tag or a lane, in either
// of its plural forms. the bar asks it too: a title made only of these reads as
// words inside a sentence, and a one-word title that is one gets no hint.
export function isWord(w) {
  w = String(w || '').toLowerCase();
  return !!w && (known(w) || known(singular(w)));
}

// the table that maps a word he would type onto the vocabulary the cards carry now
// lives in src/lexicon.js, because the scoring pass reads it too. it moved there
// verbatim on 11 sep 2026 and this file imports it.

// one plain plural rule, and both forms are kept. "kids" has to reach the kids
// facet and "boys" has to reach the boys tag, so neither form is thrown away.
function singular(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

// the near miss. a typed word nothing holds is read as a word that is known: a
// lexicon row, or a facet, tag or lane the cards carry. first a y that turned into
// an i comes back, so "cosier", "cosiest", "cosily" and "cosiness" find cosy and
// "sillier" finds silly. then a word that runs on past a known word of 4 letters or
// more takes the longest one it runs past: "heisty" finds heist, "absurdly" finds
// absurd. a word ending in "less" is left alone, because "loveless" is not love.
// last, a word of 5 letters or more with one letter missing off the end finds the
// word it was cut from: "thrille" finds thriller. a wider cut-short rule read
// "under" as underdog and "come" as comedy, so it stops at one letter (FL-20).
// one function, no table, and the read-back always says which word it took.
let KNOWN_KEYS = null;
function knownKeys() {
  if (!KNOWN_KEYS) KNOWN_KEYS = [...new Set([...Object.keys(LEXICON), ...vocab()])].sort();
  return KNOWN_KEYS;
}
function known(w) { return inLexicon(w) || vocab().has(w); }

export function nearMiss(w) {
  w = String(w || '').toLowerCase();
  if (!w || known(w)) return null;
  const back = w.replace(/i(er|est|ly|ness)$/, 'y');
  if (back !== w && known(back)) return back;
  if (w.endsWith('less')) return null;
  let past = null;      // a known word the typed word runs on past
  for (const k of knownKeys()) {
    if (k.length >= 4 && w.length > k.length && w.startsWith(k)) {
      if (!past || k.length > past.length) past = k;
    }
  }
  if (past) return past;
  if (w.length < 5) return null;
  for (const k of knownKeys()) {
    if (k.length === w.length + 1 && k.startsWith(w)) return k;
  }
  return null;
}

// the words the cards themselves carry, which are understood without a lexicon row.
let VOCAB = null;
function vocab() {
  if (VOCAB) return VOCAB;
  VOCAB = new Set(Object.keys(TAGS));
  for (const n of nodes()) {
    (n.facets || []).forEach(f => VOCAB.add(f));
    (n.tags || []).forEach(t => VOCAB.add(t));
    if (n.lane) VOCAB.add(n.lane);
    if (n.lang) VOCAB.add(n.lang);
  }
  return VOCAB;
}

function inLexicon(w) { return Object.prototype.hasOwnProperty.call(LEXICON, w); }

// one group per word as typed, with its plural pair beside it.
function groupsOf(phrase) {
  const out = [];
  const seen = new Set();
  const tidy = String(phrase).toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9\s-]/g, ' ');
  for (const raw of tidy.split(/[\s-]+/)) {
    // a stop word bent into a plural ("shows") is still a stop word.
    if (raw.length < 2 || STOP.has(raw) || STOP.has(singular(raw)) || seen.has(raw)) continue;
    seen.add(raw);
    const forms = [...new Set([raw, singular(raw)])].filter(w => w.length > 1 && !STOP.has(w));
    out.push({ raw, forms });
  }
  return out;
}

// score every card against the phrase. only a facet, tag, lane or language hit
// counts, because those are hand-scored. a spelling counts for nothing (FL-37).
//
// said is one row per word as he typed it: known or not, and the lexicon word it
// was read as when it was a near miss. the map reads it back and writes the words
// nothing understood into the miss log.
// among · the nodes to score. the map passes a lane, fog and all, when a lane word
// was said (FL-26); every other call scores what is on screen.
export function match(phrase, limit = 10, among = null) {
  const groups = groupsOf(phrase);
  const words = [];
  for (const g of groups) for (const f of g.forms) if (!words.includes(f)) words.push(f);
  if (!words.length) return { words: [], hits: [], place: null, unplaced: [], said: [] };

  const said = [];
  for (const g of groups) {
    if (g.forms.some(known)) {
      said.push({ word: g.raw, as: null, known: true, forms: g.forms });
      continue;
    }
    let as = null;
    for (const f of g.forms) { as = nearMiss(f); if (as) break; }
    // a word found only by its spelling, in a title or a hook, is not understood:
    // "moon" does not mean moon films (FL-37). it goes to the miss log.
    if (as) said.push({ word: g.raw, as, known: true, forms: [as] });
    else said.push({ word: g.raw, as: null, known: false, forms: g.forms });
  }

  const wanted = new Map();     // vocabulary word -> weight
  // a lexicon row with an empty list is a word the lexicon knows and no facet
  // holds yet, like hindi or korean. it is read back as understood, it never
  // scores a card, and once the space is scored its own position places it.
  const unplaced = [];
  const take = w => {
    // own keys only. "constructor" is on every object, and it is not a row.
    const mapped = inLexicon(w) ? LEXICON[w] : null;
    if (mapped) {
      if (!mapped.length && !unplaced.includes(w)) unplaced.push(w);
      mapped.forEach(v => wanted.set(v, Math.max(wanted.get(v) || 0, 3)));
    }
    wanted.set(w, Math.max(wanted.get(w) || 0, 3));
  };
  for (const w of words) take(w);
  for (const s of said) if (s.as) take(s.as);
  // the vocabulary each typed word with numbers reaches, so a hit can say how many
  // of those words it carries. the sky search pulls a film nearer by that count
  // (FL-37).
  const reach = said.filter(s => s.known).map(s => {
    const set = new Set();
    for (const f of s.forms) {
      set.add(f);
      if (inLexicon(f) && LEXICON[f]) LEXICON[f].forEach(v => set.add(v));
    }
    return { set, scored: !!wordVector(s.forms) };
  });

  const hits = [];
  // the fog is real. an unrevealed dormant title is never ranked, never listed and
  // never sent anywhere, so a shortlist can only name what is already on screen.
  for (const n of (among || visibleNodes())) {
    let score = 0;
    const why = [];
    for (const [v, weight] of wanted) {
      if (n.facets.includes(v)) { score += weight; why.push(v); }
      else if (n.tags.includes(v)) { score += weight; why.push(v); }
      // the lane is the shelf a dormant title was curated into. typing its name
      // is worth what a facet is worth, so "indian" ranks the indian lane.
      else if (n.lane && n.lane === v) { score += weight; why.push(v); }
      // the language a row carries counts the same, so "tamil" finds nayakan.
      else if (n.lang && n.lang === v) { score += weight; why.push(v); }
    }
    // no point for a word found in a title, a hook, a tone line or a note. a
    // spelling is not a mood (FL-37); only the hand-scored words above count.
    // a whole register of films can tie on the same two words, and the sort would
    // then fall back to the alphabet. his own score breaks the tie instead, so a
    // film he rated 9.3 outranks an unseen one that matched the same words. it is
    // a tiebreak only: half a point at most, never enough to beat a better match,
    // and a ghost with one more matched word still leads.
    if (score > 0) {
      const anchor = n.score === null ? 0 : n.score / 20;
      const carries = new Set(why);
      const words = reach.filter(r => r.scored && [...r.set].some(v => carries.has(v))).length;
      hits.push({ node: n, score: score + anchor, matched: score, why: [...carries], words });
    }
  }
  hits.sort((a, b) => b.score - a.score || a.node.title.localeCompare(b.node.title));
  return { words, hits: hits.slice(0, limit), place: lexiconCentre(said), unplaced, said };
}

// the camera target the words themselves name, once the space is scored (or
// embedded) and every night word has a position in it. the map uses it when no
// card on screen matches the words, so "masala" centres the map on where masala
// sits with no card carrying it. when cards do match, the map follows them
// instead (FL-20). the shortlist always comes from the facet match, so nothing on
// screen is named by a guess.
//
// one typed word without a position and this returns null, because a mean of half
// the sentence is a worse answer than the match's own centre. a word counts as
// placed when any of its forms is, so "zombies" stands where zombie or zombies
// stands. null means today's behaviour, which is what a placeholder space gets.
function lexiconCentre(said) {
  const g = geometry();
  if (!g || g === 'placeholder' || !said.length) return null;
  let x = 0, y = 0;
  for (const s of said) {
    let p = null;
    for (const f of s.forms) { p = lexiconPlace(f); if (p) break; }
    if (!p) return null;
    x += p.x; y += p.y;
  }
  return { x: x / said.length, y: y / said.length };
}

// the camera target for a phrase · the weighted centre of what it matched.
export function centroid(hits) {
  if (!hits.length) return null;
  let x = 0, y = 0, w = 0;
  for (const h of hits) { x += h.node.x * h.score; y += h.node.y * h.score; w += h.score; }
  return { x: x / w, y: y / w };
}
