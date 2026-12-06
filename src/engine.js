// engine · plain heuristics. no model, no training, nothing hidden.
// rank with numbers, explain with sentences. the numbers never reach the screen.

import * as C from './config.js';
import * as store from './store.js';

// ---------------------------------------------------------------------------
// small lookups against the real ratings
// ---------------------------------------------------------------------------
function ratedRows(state) {
  return state.ratings
    .filter(r => r.score !== null && r.score !== undefined)
    .map(r => ({ r, m: state.movies[r.movie_id] }))
    .filter(x => x.m);
}

// his own top scorers carrying a tag. used to write the why line.
// a film whose strongest tag IS this tag reads better as evidence than one that
// merely also carries it, so whiplash beats arrival for emotional craft.
function exemplarsForTag(state, tag, n = 2, skipId = null) {
  const W = state.profile.weights;
  const primary = m => {
    const pos = (m.tags || []).filter(t => (W[t] || 0) > 0);
    if (!pos.length) return false;
    return pos.reduce((a, b) => (W[a] >= W[b] ? a : b)) === tag;
  };
  const rows = ratedRows(state).filter(x => x.m.id !== skipId && (x.m.tags || []).includes(tag));
  const strong = rows.filter(x => x.r.score >= C.EVIDENCE_FLOOR);
  return (strong.length ? strong : rows)
    .sort((a, b) => (primary(b.m) - primary(a.m)) || (b.r.score - a.r.score))
    .slice(0, n)
    .map(x => ({ title: x.m.title, score: x.r.score }));
}

function creditNames(m) {
  const names = [];
  if (m.director) String(m.director).split(', ').forEach(n => names.push(n));
  (m.writers || []).forEach(n => names.push(n));
  (m.cast || []).forEach(n => names.push(n));
  return names;
}

function exemplarsForPerson(state, name, n = 2, skipId = null) {
  return ratedRows(state)
    .filter(x => x.m.id !== skipId && creditNames(x.m).includes(name))
    .sort((a, b) => b.r.score - a.r.score)
    .slice(0, n)
    .map(x => ({ title: x.m.title, score: x.r.score }));
}

// "your the big lebowski" is broken english, so the possessive stays out of the list.
function fmt(list) {
  return list.map(e => e.title.toLowerCase() + ' at ' + e.score.toFixed(1)).join(' and ');
}

// ---------------------------------------------------------------------------
// scoring
// ---------------------------------------------------------------------------
// context is optional. without it this is a plain taste prediction.
export function predict(m, state, context = null) {
  const W = state.profile.weights;
  const A = state.profile.affinities;
  const reasons = [];
  let value = C.BASE;

  // bypass_register is the map's path. a neighbourhood is already an answer to
  // "what is this like", so asking the register to steer it a second time only
  // drags the picks back towards the register's own core tag. the gates are not
  // touched by this and never should be.
  const reg = (context && context.register && !context.bypass_register)
    ? C.REGISTERS[context.register] : null;
  const comp = context && context.company ? C.COMPANY[context.company] : null;
  const favoured = reg ? reg.favour : [];
  const forgiven = [...(reg ? reg.forgive : []), ...(comp && comp.forgive ? comp.forgive : [])];

  // one reason per tag, with the register and company lifts folded in.
  // kept together so a tag the chosen register asked for outranks a tag it did not.
  for (const tag of (m.tags || [])) {
    let pts = W[tag];
    if (pts === undefined) continue;
    if (pts < 0 && forgiven.includes(tag)) pts = pts * C.FORGIVE_FACTOR;
    const asked = favoured.includes(tag);
    if (asked) pts += (reg && reg.core === tag) ? C.REGISTER_CORE_LIFT : C.REGISTER_LIFT;
    if (comp && comp.favour.includes(tag)) pts += C.COMPANY_LIFT;
    if (pts === 0) continue;
    value += pts;
    reasons.push({ code: 'tag:' + tag, tag, points: pts, asked });
  }

  // asked for boys, got a french drama. the register has to actually steer.
  if (reg && !(m.tags || []).some(t => reg.favour.includes(t))) {
    value += C.REGISTER_MISS;
    reasons.push({ code: 'register_miss', points: C.REGISTER_MISS, register: reg.label });
  }

  // the room itself. a film tagged "needs a screen" is worth more when there is one.
  const scr = context && context.screen ? C.SCREENS[context.screen] : null;
  if (scr && scr.spectacle_lift > 0 && (m.tags || []).includes('spectacle')) {
    value += scr.spectacle_lift;
    reasons.push({ code: 'screen', points: scr.spectacle_lift, screen: scr.label });
  }

  for (const name of creditNames(m)) {
    const pts = A[name];
    if (!pts) continue;
    if (name === 'Ryan Gosling' && !(m.tags || []).some(t => C.GOSLING_COMEDY_TAGS.includes(t))) continue;
    value += pts;
    reasons.push({ code: 'affinity:' + name, name, points: pts });
  }

  const crit = state.critics[m.title];
  if (crit) {
    if (crit.four_stars) { value += C.CRITIC_WEIGHTS.ebert_four_stars; reasons.push({ code: 'critic:four_stars', points: C.CRITIC_WEIGHTS.ebert_four_stars }); }
    if (crit.great_movie) { value += C.CRITIC_WEIGHTS.ebert_great_movie; reasons.push({ code: 'critic:great_movie', points: C.CRITIC_WEIGHTS.ebert_great_movie }); }
    if (crit.dargis) { value += C.CRITIC_WEIGHTS.dargis_pick; reasons.push({ code: 'critic:dargis', points: C.CRITIC_WEIGHTS.dargis_pick }); }
  }

  const w = store.watchItem(m.id);
  if (w) reasons.push({ code: 'watchlist', points: 0, source: w.source, hint: w.context_hint });

  return { value: Math.max(0, Math.min(10, value)), raw: value, reasons };
}

// ---------------------------------------------------------------------------
// the gates, applied before ranking
// ---------------------------------------------------------------------------
// the reason a film with no runtime is dropped from a timed night. the map counts
// it by this string and says how many were held back.
export const HELD_OWED = 'runtime owed, cannot clear a hard time gate';

// a gate left null is no gate. time null has no limit, screen null neither blocks
// nor lifts a film that wants a screen, company null lifts nothing. the map starts
// with all three null because nothing has been said yet.
export function gate(m, state, context) {
  if (m.tv) return 'tv, not a movie night';
  if (store.isSuppressed(m.id)) return 'on the never list';
  if (store.isPending(m.id)) return 'waiting for a rating';

  const rating = store.ratingFor(m.id);
  const rewatch = !!(rating && rating.score !== null);
  if (rewatch) {
    if (context.register !== 'comfort_rewatch') return 'already rated';
    if (rating.score < C.REWATCH_FLOOR) return 'rated below the rewatch floor';
  }

  const limit = C.TIME_LIMITS[context.time] ? C.TIME_LIMITS[context.time].max : null;
  if (limit !== null) {
    if (m.runtime_min === null || m.runtime_min === undefined) return HELD_OWED;
    if (m.runtime_min > limit) return 'longer than ' + limit + ' min';
  }

  const screen = C.SCREENS[context.screen];
  if (screen && screen.blocks_spectacle && C.LAPTOP_EXCLUDES_SPECTACLE && (m.tags || []).includes('spectacle')) {
    return 'wants a screen, and tonight is the laptop';
  }

  const w = store.watchItem(m.id);
  if (w && w.context_hint && C.FRIEND_NIGHTS.includes(context.company) && /not the friend/i.test(w.context_hint)) {
    return 'your own note says not the friend hang';
  }
  return null;
}

// ---------------------------------------------------------------------------
// ranking
// ---------------------------------------------------------------------------
export function rank(context, state, coin = Math.random) {
  const dropped = {};
  const scored = [];

  // context.pool narrows the candidates to a set of ids. the map always hands one
  // over: the neighbourhood the night landed on. nothing outside it is a candidate,
  // so it is not counted as dropped either; it was never in the running.
  const pool = context.pool ? new Set(context.pool) : null;

  for (const m of Object.values(state.movies)) {
    if (pool && !pool.has(m.id)) continue;
    const why = gate(m, state, context);
    if (why) { dropped[why] = (dropped[why] || 0) + 1; continue; }

    const p = predict(m, state, context);
    let value = p.raw;                              // unclamped, or good films all tie at ten
    const rating = store.ratingFor(m.id);
    if (rating && rating.score !== null) {
      // a rewatch is scored in the same currency as a fresh film, plus how far
      // his own score sat above or below the base. otherwise fresh always wins.
      value = p.raw + (rating.score - C.BASE) + C.REWATCH_PENALTY;
      p.reasons.unshift({ code: 'rewatch', points: 0, score: rating.score });
    }
    const screen = C.SCREENS[context.screen];
    if (screen && screen.blocks_spectacle && !C.LAPTOP_EXCLUDES_SPECTACLE && (m.tags || []).includes('spectacle')) {
      value += C.LAPTOP_SPECTACLE_PENALTY;
    }
    // the map's sky search sinks a pick he was shown and passed over (FL-37). the
    // map hands the function, so it can spare the night on screen. it moves the
    // order only; no reason is written, so no why line mentions it.
    if (typeof context.sink === 'function') value -= context.sink(m.id);
    scored.push({ movie: m, value, reasons: p.reasons, coin: coin(m) });
  }

  // ties break on a coin, not on the alphabet, so a second ask gives a second answer.
  // the caller may pass its own coin to keep ties still while chips are being tweaked.
  scored.sort((a, b) => b.value - a.value || b.coin - a.coin);
  const used = new Set();
  const picks = scored.slice(0, C.PICK_COUNT).map(s => ({ ...s, why: whyLine(s, state, context, used) }));
  // order is the whole ranking, best first, without why lines. the sky search
  // walks it to find a pick that keeps its distance from the others.
  return { picks, dropped, considered: scored.length, order: scored };
}

// ---------------------------------------------------------------------------
// the why line · sentences that cite real ratings, never a match percentage
// ---------------------------------------------------------------------------
function sentence(reason, s, state, context, short = false) {
  const m = s.movie;
  switch (true) {
    case reason.code === 'rewatch':
      return 'you gave it ' + reason.score.toFixed(1) + ' already, and tonight is a rewatch night';

    case reason.code === 'watchlist': {
      let t = 'it is already on your list, from ' + reason.source;
      if (reason.hint) t += ' (' + reason.hint + ')';
      return t;
    }

    case reason.code === 'screen':
      return 'it wants a screen, and ' + reason.screen + ' is one';

    case reason.code === 'critic:four_stars':
      return 'ebert gave it four stars';

    case reason.code === 'critic:great_movie':
      return 'ebert put it on his great movies list';

    case reason.code === 'critic:dargis':
      return 'dargis made it a critic pick in the times';

    case reason.code.startsWith('affinity:'): {
      const ex = exemplarsForPerson(state, reason.name, 2, m.id);
      const role = m.director && m.director.includes(reason.name) ? 'directed it'
        : (m.writers || []).includes(reason.name) ? 'wrote it' : 'is in it';
      if (!ex.length) return reason.name.toLowerCase() + ' ' + role + ', and you follow the name';
      if (short) return 'and ' + reason.name.toLowerCase() + ' also made ' + fmt(ex.slice(0, 1));
      return reason.name.toLowerCase() + ' ' + role + ', and you put ' + fmt(ex) + ' on the shelf';
    }

    case reason.code.startsWith('tag:'): {
      const label = C.TAGS[reason.tag] || reason.tag;
      if (reason.points < 0) return 'it is ' + label + ', which usually costs a film with you';
      const ex = exemplarsForTag(state, reason.tag, short ? 1 : 2, m.id);
      if (!ex.length) return 'it is ' + label;
      if (short) return 'also ' + label + ', like ' + fmt(ex);
      return label + ', where you put ' + fmt(ex);
    }
    default:
      return null;
  }
}

// used · the lead clauses already spent on earlier picks in the same set.
// three picks that open with the same sentence read like a form letter.
export function whyLine(s, state, context, used = new Set()) {
  const ordered = [...s.reasons].sort((a, b) => b.points - a.points);
  const seen = new Set();
  const out = [];

  // the rewatch and watchlist facts lead when they are there.
  const fact = ordered.find(r => r.code === 'rewatch') || ordered.find(r => r.code === 'watchlist');
  if (fact) { out.push(sentence(fact, s, state, context)); seen.add(fact.code); }

  const positive = ordered.filter(r => r !== fact && r.points > 0);
  const fresh = positive.filter(r => !used.has(r.code));
  const lead = fresh[0] || positive[0];
  if (lead) {
    out.push(sentence(lead, s, state, context, out.length > 0));
    seen.add(lead.code);
    used.add(lead.code);
  }

  for (const r of positive) {
    if (out.length >= 2) break;
    if (seen.has(r.code)) continue;
    seen.add(r.code);
    const t = sentence(r, s, state, context, out.length > 0);
    if (t) out.push(t);
  }

  if (!out.length) out.push('nothing in your ratings argues against it, and it is well made');

  // the hard facts of the night, appended plainly.
  const bits = [out.join(' · ')];
  if (s.movie.runtime_min) bits.push('runs ' + s.movie.runtime_min + ' min');
  else bits.push('runtime owed');
  return bits.join(' · ');
}

// a plain prediction for rapid fire, so a session can show real surprises.
export function predictScore(m, state) {
  return predict(m, state, null).value;
}
