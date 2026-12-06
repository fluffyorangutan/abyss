// store · the json is the product. this file owns it.
// everything lives in one object, saved to localstorage, exportable as one file.

import { SEED, META, POOL, CRITICS, TV_SET, TV_ROSTER } from './seed.js';
import { DORMANT, DORMANT_VERSION } from './catalog_dormant.js';
import { LINKS, LINKS_ON, LINKS_SOURCE } from './links.js';
import { WEIGHTS, AFFINITIES, TV_KINDS, TV_DEFAULT_KIND, TV_FINALE_WEEK, TV_CONVERGE_WINDOW, TV_DARK_DAYS, SHOWN_SINK, SHOWN_DAYS } from './config.js';
import { lookup, showId, epsFor, ended, dayNo } from './channel.js';
import { slug, today } from './util.js';

const KEY = 'flicks.v1';
export const SCHEMA_VERSION = 1;

let state = null;
const listeners = [];

export function onChange(fn) { listeners.push(fn); }
function emit() { save(); listeners.forEach(fn => fn(state)); }

export function get() { return state; }

// ---------------------------------------------------------------------------
// building the first state out of the seed
// ---------------------------------------------------------------------------
export function metaFor(title, year) {
  return (year && META[title + ' ' + year]) || META[title] || {};
}

function movieFrom(title, extra = {}) {
  const year = extra.year !== undefined ? extra.year : (extra.yearFromPool || null);
  const meta = metaFor(title, year);
  return {
    id: slug(title, year),
    title,
    year: year || null,
    runtime_min: extra.r !== undefined ? extra.r : (meta.r !== undefined ? meta.r : null),
    director: extra.d || meta.d || null,
    writers: (extra.w || meta.w) ? String(extra.w || meta.w).split(', ') : [],
    cast: extra.cast || meta.cast || [],
    countries: [],
    animation: !!extra.animation,
    tv: !!extra.tv,
    tags: extra.t || meta.t || [],
    hook: extra.hook || null,
    lang: extra.lang || null,
    in_pool: !!extra.in_pool,
    metadata_source: 'hand'
  };
}

// ---------------------------------------------------------------------------
// the looked-up facts · src/links.js, written by tools/links.py (FL-26)
// ---------------------------------------------------------------------------
// the article and the wikidata facts for a title, or null. nothing here is a call:
// the file was written once, by hand, in a session.
export function linkFor(id) {
  return Object.prototype.hasOwnProperty.call(LINKS, id) ? LINKS[id] : null;
}
export const LINKS_DATE = LINKS_ON;

// a looked-up fact fills only a field the record has empty. a runtime he typed, and
// every fact the seed carries, stays as it is. each field it fills is named in
// m.facts, so the card can say where the number came from and a typed one can
// take the field back. the year is never filled: it is part of the id.
function applyFacts(m) {
  const l = linkFor(m.id);
  if (!l) return false;
  let changed = false;
  const mark = field => {
    m.facts = m.facts && typeof m.facts === 'object' ? m.facts : {};
    m.facts[field] = LINKS_SOURCE + ' ' + LINKS_ON;
    changed = true;
  };
  if ((m.runtime_min === null || m.runtime_min === undefined) && l.r) { m.runtime_min = l.r; mark('runtime_min'); }
  if (!m.director && l.d) { m.director = l.d; mark('director'); }
  return changed;
}

export function buildSeedState() {
  const movies = {};
  const ratings = [];

  for (const r of SEED.ratings) {
    const m = movieFrom(r.title, { year: r.year || null, animation: r.animation, tv: r.tv });
    movies[m.id] = m;
    ratings.push({
      movie_id: m.id,
      score: r.score,
      love: !!r.love,
      date: null,                 // owed · the chat did not record dates
      company: null,
      screen: null,
      note: r.note || null,
      source: 'chat',
      // the scores he gave before this one, oldest first. white chicks is the first.
      history: Array.isArray(r.history) ? r.history.map(h => ({ ...h })) : []
    });
  }

  // loved but never scored. love and score are separate axes, so this is real data.
  for (const title of SEED.loved_unrated) {
    const m = movieFrom(title, {});
    movies[m.id] = movies[m.id] || m;
    ratings.push({
      movie_id: movies[m.id].id, score: null, love: true,
      date: null, company: null, screen: null, note: null, source: 'chat', history: []
    });
  }

  const watchlist = SEED.watchlist.map(w => {
    const m = movieFrom(w.title, { year: w.year });
    movies[m.id] = movies[m.id] || m;
    return {
      movie_id: m.id, source: w.source, added_date: null, starred: false,
      context_hint: w.note || null
    };
  });

  const suppressions = [];
  for (const r of SEED.rejected) {
    const m = movieFrom(r.title, {});
    movies[m.id] = movies[m.id] || m;
    suppressions.push({ movie_id: m.id, reason: r.reason, date: null, kind: 'rejected' });
  }
  for (const v of SEED.vetoed) {
    const m = movieFrom(v.title, {});
    movies[m.id] = movies[m.id] || m;
    suppressions.push({ movie_id: m.id, reason: v.reason, date: null, kind: 'vetoed' });
  }

  for (const p of POOL) {
    const m = movieFrom(p.title, { year: p.year, r: p.r, d: p.d, cast: p.cast, t: p.t, hook: p.hook, in_pool: true, lang: p.lang });
    if (!movies[m.id]) movies[m.id] = m;
  }

  // the tv set. the engine's first gate drops anything with tv true, so these can
  // never reach a movie night. they are here so the map can draw them and link out.
  for (const t of TV_SET) {
    const m = movieFrom(t.title, { year: t.year, t: t.t, hook: t.hook, tv: true });
    if (!movies[m.id]) movies[m.id] = m;
  }

  for (const m of Object.values(movies)) applyFacts(m);

  return {
    version: SCHEMA_VERSION,
    created: today(),
    movies,
    ratings,
    watchlist,
    suppressions,
    rec_events: [],
    skips: [],
    pending: [],
    // the space stamp. src/space.json is derived data, rebuilt by
    // tools/build_space.py, so the record keeps which space the app read, not the
    // 330kb of it. losing the file never loses a rating.
    space: null,
    // the growth pass · faint stars a click has revealed, by id. exploration is data
    // and rides in the export. see DECISIONS FL-13.
    revealed: [],
    // which build of the unexplored shelf a promoted title was copied from. written
    // by promote() and by nothing else, so a record that never explored says null.
    catalog_version: null,
    // words typed on the map that nothing in the app understood, written down so
    // the next session can turn each into a lexicon row. see DECISIONS FL-19.
    misses: [],
    // the picks the map dealt and he did not open, one row per film: { id, on,
    // count }. a row sinks its film a little for a few days (FL-37).
    shown: [],
    // app settings. nothing lives here since the lens was cut (FL-21), and the
    // record holds no secret. kept as a block so a future setting has a home.
    settings: {},
    // the channel · tv shows on the air, every episode he logs, and the seasons he
    // finished. see DECISIONS FL-32 and tvSeed() below.
    tv: tvSeed(),
    critics: JSON.parse(JSON.stringify(CRITICS)),
    profile: {
      weights: { ...WEIGHTS },
      affinities: { ...AFFINITIES }
    }
  };
}

// ---------------------------------------------------------------------------
// load and save
// ---------------------------------------------------------------------------
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === SCHEMA_VERSION) {
        state = parsed;
        mergeSeedMovies();
        return state;
      }
    } catch (e) { /* fall through to a fresh seed */ }
  }
  state = buildSeedState();
  save();
  return state;
}

// the settings the app reads. a key not listed here is dropped on load.
const SETTINGS_KEPT = [];

// a saved record was written before the seed grew. adding a title the seed now
// carries must never touch a rating, a suppression or a note, so this only adds
// ids the record does not have and never overwrites one it does.
export function mergeSeedMovies() {
  const seed = buildSeedState();
  const fresh = seed.movies;
  let added = 0;
  for (const [id, m] of Object.entries(fresh)) {
    if (!state.movies[id]) { state.movies[id] = m; added++; }
  }
  // a rating the seed carries and the record has no row for is added, as it stands.
  // the thirty chat ratings of 19 sep 2026 reach a record saved before them this
  // way. a row the record already has is his, and is never touched: not its score,
  // not its love, not its note.
  if (!Array.isArray(state.ratings)) state.ratings = [];
  const rated = new Set(state.ratings.map(r => r.movie_id));
  for (const r of seed.ratings) {
    if (rated.has(r.movie_id)) continue;
    state.ratings.push(r);
    rated.add(r.movie_id);
    added++;
  }
  // a record from before history existed loads clean: every row gains an empty one.
  for (const r of state.ratings) if (!Array.isArray(r.history)) r.history = [];
  // the looked-up facts fill what is empty, in any record, once.
  for (const m of Object.values(state.movies)) if (applyFacts(m)) added++;
  if (state.space === undefined) state.space = null;
  if (!Array.isArray(state.revealed)) state.revealed = [];
  else if (new Set(state.revealed).size !== state.revealed.length) {
    state.revealed = [...new Set(state.revealed)];   // an old file could carry a repeat
  }
  if (state.catalog_version === undefined) state.catalog_version = null;
  // a weight the config grew after the record was made is missing from it. his
  // record of 18 sep 2026 has no boys weight, so the profile page failed to draw
  // and the engine skipped the tag. the config's number fills the gap; a weight
  // the record already holds is never touched.
  if (!state.profile || typeof state.profile !== 'object') state.profile = {};
  if (!state.profile.weights || typeof state.profile.weights !== 'object') state.profile.weights = {};
  if (!state.profile.affinities || typeof state.profile.affinities !== 'object') state.profile.affinities = {};
  let filled = false;
  for (const [k, v] of Object.entries(WEIGHTS)) {
    if (typeof state.profile.weights[k] !== 'number') { state.profile.weights[k] = v; filled = true; }
  }
  // a hand-edited file can carry a broken row. a row with no word is dropped.
  if (!Array.isArray(state.misses)) state.misses = [];
  else state.misses = state.misses.filter(m => m && typeof m.word === 'string' && m.word.trim());
  // a record from before the discovery pass has no shown list, and gains an empty
  // one. a broken row is dropped.
  if (!Array.isArray(state.shown)) state.shown = [];
  else state.shown = state.shown.filter(r => r && typeof r.id === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(String(r.on)) && Number.isInteger(r.count) && r.count > 0);
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  // a record from before the channel has no tv block, and gains the starting
  // roster. a record with one keeps it; a broken list inside it is made empty.
  if (!state.tv || typeof state.tv !== 'object') { state.tv = tvSeed(); added++; }
  else tvTidy(state.tv);
  // the settings block keeps only what the app still reads, which today is
  // nothing. a record from before 18 sep 2026 carries the ask key (FL-19), which is
  // a secret, and the lens flag (FL-21), which nothing reads any more. a flag
  // nothing reads is a lie in the record, so both go here, and so would any other.
  let dropped = false;
  for (const key of Object.keys(state.settings)) {
    if (SETTINGS_KEPT.includes(key)) continue;
    delete state.settings[key];
    dropped = true;
  }
  if (added || dropped || filled) save();
  return added;
}

// ---------------------------------------------------------------------------
// the unexplored shelf · revealing and bringing in
// ---------------------------------------------------------------------------
// src/catalog_dormant.js is a shelf, not a record. nothing on it is merged into
// state.movies on load, ever. a dormant title enters the record one way only, by
// promote(), which is a click he made. the map draws the rest as fog.

// isRevealed() is asked once per node per frame, so the list is read through a set.
// it rebuilds itself when the array underneath is replaced, which an import does.
let revealedSet = new Set();
let revealedFrom = null;
function revealedIndex() {
  const arr = (state && Array.isArray(state.revealed)) ? state.revealed : [];
  if (arr !== revealedFrom || arr.length !== revealedSet.size) {
    revealedFrom = arr;
    revealedSet = new Set(arr);
  }
  return revealedSet;
}

export function revealed() {
  return (state && Array.isArray(state.revealed)) ? state.revealed : [];
}

export function isRevealed(id) { return revealedIndex().has(id); }

// adds, never removes. returns how many were new, so a click that reveals nothing
// can stay silent. exploration only ever grows.
export function reveal(ids) {
  if (!state) return 0;
  if (!Array.isArray(state.revealed)) state.revealed = [];
  const have = revealedIndex();
  let added = 0;
  for (const id of ids || []) {
    if (!id || have.has(id)) continue;
    have.add(id);
    state.revealed.push(id);
    added++;
  }
  if (added) emit();
  return added;
}

// the shelf, indexed by the id the map draws it under. built once.
let dormantIndex = null;
function dormantById() {
  if (!dormantIndex) dormantIndex = new Map(DORMANT.map(d => [slug(d.title, d.year), d]));
  return dormantIndex;
}

// a faint star becomes a ghost in the record. the shelf never carried a runtime; a
// guessed one clears a hard time gate silently while an owed one fails it, so the
// only runtime it gets is the one read off wikidata, marked as such (FL-26). no
// rating is written here, only the title.
export function promote(id) {
  if (!state) return null;
  if (state.movies[id]) return state.movies[id];
  const row = dormantById().get(id);
  if (!row) return null;
  state.movies[id] = {
    id,
    title: row.title,
    year: row.year || null,
    runtime_min: null,
    director: row.d || null,
    writers: [],
    cast: row.cast || [],
    countries: [],
    animation: false,
    tv: false,
    tags: row.t || [],
    hook: row.hook || null,
    lang: row.lang || null,
    in_pool: false,
    metadata_source: 'catalog'
  };
  applyFacts(state.movies[id]);
  state.catalog_version = DORMANT_VERSION;
  emit();
  return state.movies[id];
}

// the shelf row as the engine reads a movie, without writing it anywhere. the start
// shelf is ranked and the malayalam deck is shown from this; nothing enters the
// record until he brings it in, rates it or wants it.
export function shelfMovie(id) {
  if (state && state.movies[id]) return state.movies[id];
  const row = dormantById().get(id);
  if (!row) return null;
  const m = {
    id, title: row.title, year: row.year || null, runtime_min: null, director: row.d || null,
    writers: [], cast: row.cast || [], countries: [], animation: false, tv: false,
    tags: row.t || [], hook: row.hook || null, lang: row.lang || null, in_pool: false,
    metadata_source: 'catalog', shelf: true
  };
  applyFacts(m);
  return m;
}

// the way back off the record. a promotion is one click, so undoing it has to be
// one click too. it removes the title and nothing else: the star stays revealed,
// so it drops back to faint where he found it and the fog he burned off is kept.
//
// it refuses the moment the title carries anything of his. a rating, a watchlist
// row, a suppression or a pending row is a fact he wrote, and deleting the movie
// would leave that fact pointing at nothing.
export function demote(id) {
  if (!state || !state.movies[id]) return false;
  if (state.movies[id].metadata_source !== 'catalog') return false;
  if (ratingFor(id)) return false;
  if (watchItem(id)) return false;
  if (isSuppressed(id)) return false;
  if (isPending(id)) return false;
  delete state.movies[id];
  emit();
  return true;
}

// a runtime typed where the film stands. the shelf never carried one, and the
// profile page only ever listed what was owed, so this is the one place a number
// gets in. integer minutes, 1 to 600, and the source flips to typed because he
// typed it. nothing here guesses: a field left empty writes nothing at all.
export function setRuntime(id, minutes) {
  if (!state || !state.movies[id]) return null;
  const v = Number(minutes);
  if (!Number.isInteger(v) || v < 1 || v > 600) return null;
  state.movies[id].runtime_min = v;
  state.movies[id].metadata_source = 'typed';
  if (state.movies[id].facts) delete state.movies[id].facts.runtime_min;
  emit();
  return state.movies[id];
}

// ---------------------------------------------------------------------------
// the miss log · words the map did not understand, kept for the next session
// ---------------------------------------------------------------------------
// one row per word, { word, phrase, on }. a word typed again moves to the end
// with its newest phrase, so the list reads oldest first and a repeat is not two
// rows. past MISS_CAP the oldest go. python3 tools/misses.py turns an exported
// file's list into lexicon rows.
const MISS_CAP = 200;

export function misses() {
  return state && Array.isArray(state.misses) ? state.misses : [];
}

export function noteMiss(word, phrase) {
  const w = String(word || '').toLowerCase().trim();
  if (!w) return;
  if (!Array.isArray(state.misses)) state.misses = [];
  state.misses = state.misses.filter(m => m.word !== w);
  state.misses.push({ word: w, phrase: String(phrase || '').trim(), on: today() });
  if (state.misses.length > MISS_CAP) state.misses = state.misses.slice(-MISS_CAP);
  emit();
}

export function clearMisses() {
  state.misses = [];
  emit();
}

// ---------------------------------------------------------------------------
// shown · picks dealt and passed over (FL-37)
// ---------------------------------------------------------------------------
// a pick the map dealt is written here, and opening it takes it off. one day counts
// once, however often the same film is dealt that day, and a row older than
// SHOWN_DAYS is dropped on the next write, because it no longer sinks anything.
function shownList() {
  if (!Array.isArray(state.shown)) state.shown = [];
  return state.shown;
}

export function noteShown(ids) {
  if (!state || !ids.length) return;
  const on = today();
  const now = dayNo(on);
  const list = shownList().filter(r => now - dayNo(r.on) < SHOWN_DAYS);
  let changed = list.length !== state.shown.length;
  for (const id of ids) {
    const r = list.find(x => x.id === id);
    if (!r) { list.push({ id, on, count: 1 }); changed = true; }
    else if (r.on !== on) { r.on = on; r.count += 1; changed = true; }
  }
  state.shown = list;
  if (changed) emit();
}

export function openedShown(id) {
  if (!state) return;
  const list = shownList();
  if (!list.some(r => r.id === id)) return;
  state.shown = list.filter(r => r.id !== id);
  emit();
}

// how much taste a film loses for having been passed over. never shown on screen.
export function shownSink(id) {
  const r = state && Array.isArray(state.shown) ? state.shown.find(x => x.id === id) : null;
  if (!r) return 0;
  const age = dayNo(today()) - dayNo(r.on);
  if (age < 0 || age >= SHOWN_DAYS) return 0;
  return SHOWN_SINK * Math.min(r.count, 3) * (1 - age / SHOWN_DAYS);
}

// ---------------------------------------------------------------------------
// the channel · tv on the air (FL-32)
// ---------------------------------------------------------------------------
// the tv block is his, like the ratings. every write here is a gesture he made:
// a log, an add, a count he typed, a season score. the solver in src/channel.js
// only reads it, and tvSettle() keeps the little it remembers between visits.
// nothing here has a deadline, and no write happens because time passed.
function tvShowFrom(name, kind, season, at) {
  const row = lookup(name);
  const title = row ? row.title : String(name).trim();
  return {
    id: showId(title), title,
    kind: TV_KINDS[kind] ? kind : TV_DEFAULT_KIND,
    season: Number.isInteger(season) && season > 0 ? season : 1,
    at: Number.isInteger(at) && at >= 0 ? at : null,
    eps: {},             // counts he typed, by season. his number wins.
    on_air: true,
    added: today()
  };
}

function tvSeed() {
  return {
    shows: TV_ROSTER.map(r => tvShowFrom(r.name, r.kind, r.season, r.at)),
    logs: [],            // one row per episode: { show, season, ep, on, back, finale }
    seasons: [],         // one row per finished season, with his score if he gives one
    week: null,          // a finale week once named: { members, since, done }
    solver: null         // the last plan: { on, group, night }
  };
}

function tvTidy(tv) {
  for (const k of ['shows', 'logs', 'seasons']) if (!Array.isArray(tv[k])) tv[k] = [];
  tv.shows = tv.shows.filter(s => s && typeof s.id === 'string' && typeof s.title === 'string');
  for (const s of tv.shows) {
    if (!s.eps || typeof s.eps !== 'object') s.eps = {};
    if (!Number.isInteger(s.season) || s.season < 1) s.season = 1;
    if (s.at !== null && !(Number.isInteger(s.at) && s.at >= 0)) s.at = null;
    if (!TV_KINDS[s.kind]) s.kind = TV_DEFAULT_KIND;
    if (typeof s.on_air !== 'boolean') s.on_air = true;
  }
  tv.logs = tv.logs.filter(l => l && typeof l.show === 'string' && typeof l.on === 'string' && Number.isInteger(l.season));
  tv.seasons = tv.seasons.filter(x => x && typeof x.show === 'string' && Number.isInteger(x.season));
  if (!tv.week || typeof tv.week !== 'object' || !Array.isArray(tv.week.members) || typeof tv.week.since !== 'string') tv.week = null;
  if (!tv.solver || typeof tv.solver !== 'object' || !Array.isArray(tv.solver.group)) tv.solver = null;
}

export function tv() {
  if (!state.tv || typeof state.tv !== 'object') state.tv = tvSeed();
  return state.tv;
}
export function tvShow(id) { return tv().shows.find(s => s.id === id) || null; }

// the season is over when he reaches its last episode. it is written down, open
// for a score he may or may not give, and the show goes on to its next season.
function tvRoll(show) {
  const eps = epsFor(show, show.season);
  if (eps === null || !Number.isInteger(show.at) || show.at < eps) return false;
  const t = tv();
  if (!t.seasons.some(x => x.show === show.id && x.season === show.season)) {
    t.seasons.push({ show: show.id, title: show.title, season: show.season, done: today(),
      score: null, love: false, note: null, scored: null });
  }
  show.season += 1;
  show.at = 0;
  return true;
}

// one episode, or a run of them. back is true when it came through catch me up.
// with the episode he is on owed, the log counts toward the pace and names no
// episode, because a number here would be a guess.
export function tvLog(id, n = 1, back = false) {
  const show = tvShow(id);
  if (!show || !show.on_air || ended(show)) return 0;
  const count = Math.max(0, Math.min(99, Math.floor(Number(n) || 0)));
  let done = 0;
  for (let i = 0; i < count; i++) {
    if (ended(show)) break;         // a run stops at the last episode the lookup knows
    const eps = epsFor(show, show.season);
    const ep = Number.isInteger(show.at) ? show.at + 1 : null;
    const row = { show: show.id, season: show.season, ep, on: today() };
    if (back) row.back = true;
    if (ep !== null && eps !== null && ep === eps) row.finale = true;
    tv().logs.push(row);
    if (ep !== null) show.at = ep;
    tvRoll(show);
    done++;
  }
  if (done) emit();
  return done;
}

// takes back the newest log, whatever show it was. a finale taken back reopens
// its season; the season's row goes too, unless he already scored it.
export function tvUndo() {
  const t = tv();
  const last = t.logs.pop();
  if (!last) return null;
  const show = tvShow(last.show);
  if (show) {
    if (show.season !== last.season) {
      const i = t.seasons.findIndex(x => x.show === show.id && x.season === last.season);
      if (i >= 0) {
        const x = t.seasons[i];
        if (x.score === null && !x.love && !x.note) t.seasons.splice(i, 1);
      }
      show.season = last.season;
    }
    if (last.ep !== null) show.at = last.ep - 1;
  }
  tvCheckWeek(t);
  emit();
  return last;
}

// "the wire", "the wire s2", "west wing s1e10". s is the season; e is how many of
// its episodes he has watched. a show already in the record comes back on the air
// where it was, or at the season he names.
export function tvAdd(text, kind) {
  let name = String(text || '').trim();
  let season = null, at = null;
  const m = name.match(/\s+s(\d{1,2})(?:\s*e(\d{1,3}))?$/i);
  if (m) { season = Number(m[1]); at = m[2] !== undefined ? Number(m[2]) : 0; name = name.slice(0, m.index).trim(); }
  if (!name || season === 0) return null;
  const fresh = tvShowFrom(name, kind, season, season === null ? 0 : at);
  // an episode past the season's count is refused, not guessed at.
  const eps = season === null ? null : epsFor(fresh, season);
  if (eps !== null && at > eps) return null;
  const t = tv();
  const have = t.shows.find(s => s.id === fresh.id);
  if (have) {
    const was = have.on_air;
    have.on_air = true;
    // back from off the air, it starts at its kind's rate again, as a new show
    // would. the nights it was off are not read as silence.
    if (!was) have.added = today();
    if (kind && TV_KINDS[kind]) have.kind = kind;
    if (season !== null) {
      const e = epsFor(have, season);
      if (e !== null && at > e) return null;
      have.season = season; have.at = at;
    }
    tvRoll(have);
    emit();
    return { show: have, fresh: false, back: !was };
  }
  t.shows.push(fresh);
  tvRoll(fresh);
  emit();
  return { show: fresh, fresh: true, back: false };
}

export function tvOff(id) {
  const show = tvShow(id);
  if (!show) return;
  show.on_air = false;
  emit();
}

// where he is in the season, typed. it moves the position and writes no log, so
// the pace is not touched: a correction is not a watch.
export function tvSetAt(id, n) {
  const show = tvShow(id);
  const v = Number(n);
  if (!show || !Number.isInteger(v) || v < 0 || v > 999) return false;
  const eps = epsFor(show, show.season);
  if (eps !== null && v > eps) return false;
  show.at = v;
  tvRoll(show);
  emit();
  return true;
}

// a season's episode count, typed. his number wins over the looked-up one.
export function tvSetEps(id, season, n) {
  const show = tvShow(id);
  const v = Number(n);
  if (!show || !Number.isInteger(v) || v < 1 || v > 999) return false;
  if (season === show.season && Number.isInteger(show.at) && v < show.at) return false;
  show.eps[season] = v;
  tvRoll(show);
  emit();
  return true;
}

// a season score is his, 0 to 10 with one decimal, the way he scores a film. blank
// is fine and stays blank. a session never writes one.
export function tvRateSeason(showIdValue, season, { score, love, note }) {
  const row = tv().seasons.find(x => x.show === showIdValue && x.season === season);
  if (!row) return false;
  if (score !== undefined) {
    if (score === null) row.score = null;
    else {
      const v = Number(score);
      if (!Number.isFinite(v) || v < 0 || v > 10) return false;
      row.score = Math.round(v * 10) / 10;
    }
  }
  if (love !== undefined) row.love = !!love;
  if (note !== undefined) row.note = String(note || '').trim() || null;
  row.scored = today();
  emit();
  return true;
}

// a finale week's members are done when each one has moved past the season it
// was on when the week was named, or has gone off the air.
// a member taken off the air leaves the week. a week with no member left lapses:
// no finale happened, so no dark days follow.
function tvCheckWeek(t) {
  if (!t.week || !Array.isArray(t.week.members)) return;
  t.week.members = t.week.members.filter(m => { const s = t.shows.find(x => x.id === m.id); return s && s.on_air; });
  if (!t.week.members.length) { t.week = null; return; }
  const all = t.week.members.every(m => t.shows.find(x => x.id === m.id).season > m.season);
  if (all && !t.week.done) t.week.done = today();
  if (!all && t.week.done) t.week.done = null;
}

// what the solver remembers between visits, written after each plan. a finale
// week is named when the plan says one is on, closes into the dark days when its
// finales land, and lapses without a word if they do not. returns true when the
// week changed, so the page asks the solver again.
export function tvSettle(p) {
  const t = tv();
  const before = JSON.stringify([t.week, t.solver]);
  const weekBefore = JSON.stringify(t.week);
  const day = p.day;
  const age = iso => dayNo(day) - dayNo(iso);
  // a week that closes or lapses here was still in the plan, so a new one is
  // named only on the next plan, from the solver's own reading.
  let closed = false;
  if (t.week && t.week.done && age(t.week.done) >= TV_DARK_DAYS) { t.week = null; closed = true; }
  if (t.week && !t.week.done && age(t.week.since) > TV_FINALE_WEEK + TV_CONVERGE_WINDOW) { t.week = null; closed = true; }
  if (!closed && !t.week && p.finaleWeek && p.weekMembers && p.weekMembers.length >= 2) {
    t.week = { members: p.weekMembers.map(m => ({ id: m.id, season: m.season })), since: day, done: null };
  }
  tvCheckWeek(t);
  const g = p.groups.find(x => !x.week) || null;
  t.solver = { on: day, group: g ? g.ids : [], night: g ? Math.round(g.night * 10) / 10 : null };
  if (JSON.stringify([t.week, t.solver]) !== before) save();
  return JSON.stringify(t.week) !== weekBefore;
}

// the space is rebuilt outside the app. this records which build the app read.
export function setSpaceStamp(meta) {
  state.space = meta;
  save();
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode, ignore */ }
}

export function reseed() { state = buildSeedState(); emit(); }

// the download is the whole record, revealed stars and the miss log included.
// there is no secret in it to strip.
export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !parsed.movies || !parsed.ratings) {
    throw new Error('that file has no movies and ratings in it');
  }
  if (parsed.version !== SCHEMA_VERSION) {
    throw new Error('that file is version ' + parsed.version + ', this app reads version ' + SCHEMA_VERSION);
  }
  state = parsed;
  // a file exported before the seed grew is missing whatever was added since.
  // load() merges those in; an import has to do the same or the record stays
  // short a title for the rest of the session.
  mergeSeedMovies();
  emit();
}

// ---------------------------------------------------------------------------
// reading
// ---------------------------------------------------------------------------
export function movie(id) { return state.movies[id] || null; }
export function allMovies() { return Object.values(state.movies); }
export function ratingFor(id) { return state.ratings.find(r => r.movie_id === id) || null; }
export function scoreOf(id) { const r = ratingFor(id); return r ? r.score : null; }
// the score before the one he holds now, or null. the card and the ledger print it.
export function wasScore(id) {
  const r = ratingFor(id);
  const h = r && Array.isArray(r.history) ? r.history.filter(x => x && x.score !== null && x.score !== undefined) : [];
  return h.length ? h[h.length - 1].score : null;
}
export function isSuppressed(id) { return state.suppressions.some(s => s.movie_id === id); }
export function isPending(id) { return state.pending.some(p => p.movie_id === id); }
export function watchItem(id) { return state.watchlist.find(w => w.movie_id === id) || null; }

// find a movie by title, case insensitive.
export function byTitle(title) {
  const t = String(title).toLowerCase().trim();
  return allMovies().find(m => m.title.toLowerCase() === t) || null;
}

// ---------------------------------------------------------------------------
// writing
// ---------------------------------------------------------------------------
export function addMovie(fields) {
  const id = slug(fields.title, fields.year);
  if (!state.movies[id]) {
    state.movies[id] = {
      id, title: fields.title, year: fields.year || null,
      runtime_min: fields.runtime_min || null, director: fields.director || null,
      writers: [], cast: [], countries: [], animation: false, tv: false,
      tags: fields.tags || [], hook: null, in_pool: false, metadata_source: 'typed'
    };
    emit();
  }
  return state.movies[id];
}

// a save is an edit, not a fresh row. eleven titles are loved and never scored, and
// a save that wrote love false over one of them would delete a fact he stated.
// love comes from the call, because the toggle opens showing what the row says, so
// turning it off is an act. an empty note field is not an act: the line he wrote
// stays until he writes another one.
export function logRating({ movie_id, score, love, company, screen, note }) {
  const existing = state.ratings.find(r => r.movie_id === movie_id);
  const typed = (note === null || note === undefined) ? '' : String(note).trim();
  // a save with no score never erases one. a note-only save on a rated film keeps
  // his number; the score field is the only thing that can change a score, and
  // only by carrying a new one. never edit a rating by accident.
  const blank = score === null || score === undefined;
  const kept = existing && existing.score !== null && existing.score !== undefined;
  const row = {
    movie_id, score: (blank && kept) ? existing.score : score, love: !!love,
    // the date is when the score was given. a note or a love saved over a score
    // he already holds keeps that score's date.
    date: (existing && kept && (blank || score === existing.score)) ? existing.date : today(),
    company: company || null, screen: screen || null,
    note: typed || (existing ? existing.note : null) || null,
    source: 'logged'
  };
  // a new number over an old one is a revision, and the old one is kept with the
  // love, the note and the date it had (FL-25). his to revise, never a session's.
  const history = existing && Array.isArray(existing.history) ? existing.history : [];
  if (kept && row.score !== existing.score) {
    history.push({ score: existing.score, love: !!existing.love, note: existing.note || null, date: existing.date || null });
  }
  row.history = history;
  if (existing) Object.assign(existing, row);
  else state.ratings.push(row);
  state.pending = state.pending.filter(p => p.movie_id !== movie_id);
  emit();
  return row;
}

export function markPending(movie_id, context) {
  if (!isPending(movie_id)) state.pending.push({ movie_id, date: today(), context: context || null });
  emit();
}

export function suppress(movie_id, reason) {
  if (!isSuppressed(movie_id)) {
    state.suppressions.push({ movie_id, reason: reason || null, date: today(), kind: 'never' });
  }
  emit();
}

export function unsuppress(movie_id) {
  state.suppressions = state.suppressions.filter(s => s.movie_id !== movie_id);
  emit();
}

export function addToWatchlist(movie_id, source) {
  if (!watchItem(movie_id)) {
    state.watchlist.push({ movie_id, source: source || 'rapid fire', added_date: today(), starred: true, context_hint: null });
  }
  emit();
}

export function recordSkip(movie_id) {
  if (!state.skips.some(s => s.movie_id === movie_id)) {
    state.skips.push({ movie_id, date: today() });
  }
  emit();
}

export function recordRec(movie_id, context_inputs, outcome) {
  state.rec_events.push({ movie_id, date: today(), context_inputs, outcome });
  emit();
}

export function setWeight(key, value) {
  state.profile.weights[key] = value;
  emit();
}

export function setAffinity(name, value) {
  state.profile.affinities[name] = value;
  emit();
}

export function resetProfile() {
  state.profile = { weights: { ...WEIGHTS }, affinities: { ...AFFINITIES } };
  emit();
}

// tmdb seam · not wired for v1. the fetch lives here when it arrives.
export async function fetchMetadata(/* title, year */) {
  return { ok: false, reason: 'tmdb is out of scope for v1. type the runtime by hand.' };
}
