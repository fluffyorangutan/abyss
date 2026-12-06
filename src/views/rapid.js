// rapid fire · the way this dataset was built, turned into a feature.

import * as store from '../store.js';
import { predictScore } from '../engine.js';
import * as C from '../config.js';
import { el, clear, wikiUrl, wikiLanded, ebertUrl, nytUrl } from '../util.js';
import { status } from '../app.js';

let deck = [];
let deckKind = 'record';
let at = 0;
let buffer = '';
let session = [];
let running = false;

// two decks. the record: every film he has not scored. malayalam: forty of the best
// known from the lane (FL-26), most of them still on the shelf, shown from the
// shelf row without being written into the record.
function buildDeck(kind = deckKind) {
  const state = store.get();
  const out = [];
  const source = kind === 'malayalam'
    ? C.MALAYALAM_DECK.map(id => store.shelfMovie(id)).filter(Boolean)
    : Object.values(state.movies);
  for (const m of source) {
    if (m.tv) continue;
    if (store.isSuppressed(m.id)) continue;
    const r = store.ratingFor(m.id);
    if (r && r.score !== null) continue;          // already scored
    if (state.skips.some(s => s.movie_id === m.id)) continue;
    out.push(m);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// a shelf film enters the record the one way the map allows, by promote, and only
// when he scores it or wants it.
function inRecord(m) {
  if (store.movie(m.id)) return true;
  return !!store.promote(m.id);
}

// the line under the title. the hook is never drawn: he reads nothing about a plot
// before he picks (FL-37). the field stays in the data. with no director and no
// year the line is empty, and nothing is drawn there.
function hookFor(m) {
  const r = store.ratingFor(m.id);
  if (r && r.love) return 'you said you loved it, and never put a number on it.';
  const bits = [];
  if (m.director) bits.push(m.director.toLowerCase());
  if (m.year) bits.push(String(m.year));
  return bits.join(' · ');
}

function commit(view, action, score) {
  const m = deck[at];
  if (!m) return;
  const predicted = predictScore(m, store.get());
  if (action === 'score') {
    if (!inRecord(m)) return;
    store.logRating({ movie_id: m.id, score, love: false, company: null, screen: null, note: null });
    session.push({ m, action, score, predicted });
  } else if (action === 'skip') {
    store.recordSkip(m.id);
    // not seen, from the malayalam deck: lit faint on the map, so he can find it.
    if (m.shelf) store.reveal([m.id]);
    session.push({ m, action });
  } else if (action === 'want') {
    if (!inRecord(m)) return;
    store.addToWatchlist(m.id, 'rapid fire');
    session.push({ m, action });
  }
  buffer = '';
  at += 1;
  draw(view);
}

function end(view) {
  running = false;
  delete document.body.dataset.capturedigits;
  draw(view);
}

function onKey(view, e) {
  if (!running) return;
  if (e.key === 'Escape') { e.preventDefault(); end(view); return; }
  if (e.key === 's') { e.preventDefault(); commit(view, 'skip'); return; }
  if (e.key === 'w') { e.preventDefault(); commit(view, 'want'); return; }
  if (e.key === 'Backspace') { e.preventDefault(); buffer = buffer.slice(0, -1); draw(view); return; }
  if (/^[0-9.]$/.test(e.key)) {
    e.preventDefault();
    if (e.key === '.' && buffer.includes('.')) return;
    if (buffer.replace('.', '').length >= 3) return;
    if (buffer.includes('.') && buffer.split('.')[1].length >= 1) return;
    buffer += e.key;
    draw(view);
    return;
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    commitBuffer(view);
  }
}

// the buffer is read in one place, so the keys and the touch row cannot drift apart.
function commitBuffer(view) {
  if (!buffer) return;
  let v = Number(buffer);
  // two bare digits are a shorthand: 85 means 8.5. anything else is read as typed.
  if (!buffer.includes('.') && buffer.length === 2 && v > 10) v = v / 10;
  if (isNaN(v)) { buffer = ''; draw(view); return; }
  v = Math.round(Math.min(10, Math.max(0, v)) * 10) / 10;
  commit(view, 'score', v);
}

function start(view, kind = 'record') {
  deckKind = kind;
  deck = buildDeck(kind);
  at = 0; buffer = ''; session = []; running = true;
  document.body.dataset.capturedigits = '1';
  draw(view);
}

function draw(view) {
  clear(view);
  const state = store.get();

  if (!running) {
    if (session.length) { view.append(summary(view)); return; }
    const pool = buildDeck('record').length;
    const home = buildDeck('malayalam').length;
    view.append(el('div.rapidstart', {},
      el('h2', { text: 'rapid fire' }),
      el('p', { text: pool + ' films in the deck with no score yet.' }),
      el('p.hint', { text: 'type a number then enter · s if you have not seen it · w to want it · esc to stop' }),
      el('button.btn.primary', { type: 'button', onclick: () => start(view, 'record') }, 'start a session'),
      el('p', { text: 'the malayalam deck · ' + home + ' of ' + C.MALAYALAM_DECK.length + ' still to answer. a film you score comes onto the map rated; one you have not seen is lit on the map.' }),
      home ? el('button.btn', { type: 'button', onclick: () => start(view, 'malayalam') }, 'start the malayalam deck') : null
    ));
    return;
  }

  if (at >= deck.length) { end(view); return; }

  const m = deck[at];
  const scored = session.filter(s => s.action === 'score').length;
  view.append(el('div.card', {},
    el('div.cardcount', { text: (at + 1) + ' of ' + deck.length + ' · ' + scored + ' scored' }),
    // one wrapper, so the title, the year and the reading links share a baseline
    // the way the board draws them. no string and no handler changed.
    el('div.cardhead', {},
      el('h2.cardtitle', { text: m.title }),
      el('div.cardyear', { text: m.year ? String(m.year) : 'year owed' }),
      cardLinks(m)
    ),
    hookFor(m) ? el('p.cardhook', { text: hookFor(m) }) : null,
    el('div.buffer', { text: buffer || '_' }),
    el('div.cardkeys', { html: '<b>number</b> then <b>enter</b> · <b>s</b> not seen · <b>w</b> want it · <b>esc</b> stop' }),
    touchRow(view)
  ));
  view.focus();
}

// the same three actions as the keys, for a thumb. css shows this row on a small
// screen only. it calls the key handlers, it does not carry a second copy of them.
function touchRow(view) {
  const input = el('input.touchscore', {
    type: 'text', inputmode: 'decimal', value: buffer,
    placeholder: '0.0', 'aria-label': 'score out of ten'
  });
  input.addEventListener('input', () => {
    const cleaned = input.value.replace(/[^0-9.]/g, '');
    if (input.value !== cleaned) input.value = cleaned;
    buffer = cleaned;
    const shown = view.querySelector('.buffer');
    if (shown) shown.textContent = buffer || '_';
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); commitBuffer(view); }
    e.stopPropagation();
  });
  return el('div.cardtouch', {}, input,
    el('button.btn', { type: 'button', onclick: () => commitBuffer(view) }, 'save'),
    el('button.btn', { type: 'button', onclick: () => commit(view, 'skip') }, 'not seen'),
    el('button.btn', { type: 'button', onclick: () => commit(view, 'want') }, 'want to see')
  );
}

function cardLinks(m) {
  const out = [el('a', { href: wikiUrl(m), target: '_blank', rel: 'noopener' }, wikiLanded(m) ? 'wikipedia' : 'wikipedia · search')];
  if (m.year && m.year <= C.EBERT_LAST_YEAR) {
    out.push(el('a', { href: ebertUrl(m), target: '_blank', rel: 'noopener' }, 'ebert · search'));
  }
  out.push(el('a', { href: nytUrl(m), target: '_blank', rel: 'noopener' }, 'nyt · search'));
  return el('div.reads', {}, out);
}

function summary(view) {
  const scored = session.filter(s => s.action === 'score');
  const skips = session.filter(s => s.action === 'skip').length;
  const wants = session.filter(s => s.action === 'want').length;

  const surprises = scored
    .map(s => ({ ...s, delta: s.score - s.predicted }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 4);

  return el('div.summary', {},
    el('h2', { text: 'session done' }),
    el('p', { text: scored.length + ' scored · ' + skips + ' not seen · ' + wants + ' added to the list' }),
    surprises.length ? el('h3', { text: 'where the profile was wrong' }) : null,
    surprises.length ? el('ul.plain', {}, surprises.map(s => el('li', {},
      el('b', { text: s.m.title }),
      el('span', { text: ' · you said ' + s.score.toFixed(1) + ', the profile expected ' + s.predicted.toFixed(1) + ' · ' +
        (s.delta > 0 ? 'under-read by ' : 'over-read by ') + Math.abs(s.delta).toFixed(1) })
    ))) : el('p.muted', { text: 'nothing scored, so nothing to compare.' }),
    el('button.btn.primary', { type: 'button', onclick: () => { session = []; draw(view); } }, 'again')
  );
}

export function renderRapid(view) {
  view.setAttribute('tabindex', '0');
  running = false;
  session = [];
  delete document.body.dataset.capturedigits;
  if (!view.dataset.rapidbound) {
    view.dataset.rapidbound = '1';
    view.addEventListener('keydown', e => onKey(view, e));
  }
  draw(view);
}
