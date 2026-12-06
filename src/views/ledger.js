// ledger · the whole library on one dense surface, plus the one chart that matters.

import * as C from '../config.js';
import * as store from '../store.js';
import { el, clear, fmtScore, wikiUrl } from '../util.js';

const sort = { key: 'score', dir: -1 };
const filter = { register: '', decade: '', band: '', love: false };

// the line the scatter tests: love is expected to follow score above this.
const LOVE_EXPECTED_AT = 8.7;

function rows() {
  const state = store.get();
  return state.ratings.map(r => {
    const m = state.movies[r.movie_id];
    if (!m) return null;
    return {
      id: m.id, title: m.title, year: m.year, score: r.score, love: r.love,
      date: r.date, company: r.company, screen: r.screen, note: r.note,
      tags: m.tags || [], tv: m.tv, was: store.wasScore(m.id)
    };
  }).filter(Boolean);
}

function passes(row) {
  if (filter.love && !row.love) return false;
  if (filter.register) {
    const def = C.REGISTERS[filter.register];
    if (!def.favour.some(t => row.tags.includes(t))) return false;
  }
  if (filter.decade) {
    if (!row.year) return false;
    const d = Number(filter.decade);
    if (row.year < d || row.year > d + 9) return false;
  }
  if (filter.band) {
    if (row.score === null) return false;
    const [lo, hi] = filter.band.split('-').map(Number);
    if (row.score < lo || row.score >= hi) return false;
  }
  return true;
}

function sorted(list) {
  const k = sort.key;
  return [...list].sort((a, b) => {
    let av = a[k], bv = b[k];
    if (k === 'love') { av = a.love ? 1 : 0; bv = b.love ? 1 : 0; }
    if (av === null || av === undefined) return 1;
    if (bv === null || bv === undefined) return -1;
    if (typeof av === 'string') return sort.dir * av.localeCompare(bv);
    return sort.dir * (av - bv);
  });
}

function header(view, key, label, cls) {
  return el('th' + (cls ? '.' + cls : ''), {
    'aria-sort': sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none',
    onclick: () => {
      if (sort.key === key) sort.dir = -sort.dir; else { sort.key = key; sort.dir = key === 'title' ? 1 : -1; }
      redraw(view);
    }
  }, label);
}

function context(row) {
  const bits = [row.company, row.screen].filter(Boolean);
  return bits.length ? bits.join(' · ') : '';
}

// ---------------------------------------------------------------------------
// the love against score chart
// ---------------------------------------------------------------------------
// the strip is drawn at the width it will be shown at, so a 12px label renders at
// 12px and never scales down. the floor is the 700px min-width in app.css: under
// that the strip keeps its own width and the scroll box carries it sideways.
// the ceiling is the page column, 1168 of content inside 1280.
function stripWidth() {
  const pad = window.matchMedia('(max-width: 700px)').matches ? 20 : 56;
  const inner = Math.round(Math.min(window.innerWidth, 1280) - pad * 2);
  return Math.max(700, Math.min(1168, inner));
}

function scatter(list) {
  // one ruled strip, the way the board draws it. every score is a circle on the
  // same line; the two loved films are filled. no bands, no second axis.
  const W = stripWidth(), H = 80, L = 40, R = 18, yRule = 52, yDot = 30;
  const scored = list.filter(r => r.score !== null);
  // the low end follows the data. a 4.0 must not fall off the left of the strip.
  const lowest = scored.length ? Math.min(...scored.map(r => r.score)) : 6;
  const min = Math.min(6, Math.floor(lowest));
  const max = 10;
  const x = v => L + ((v - min) / (max - min)) * (W - L - R);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('class', 'chart');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label',
    'every score on one line. the loved films are filled. the line at ' + LOVE_EXPECTED_AT +
    ' is where love is expected to follow score.');

  const add = (tag, attrs, text) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    svg.append(n);
    return n;
  };

  add('line', { x1: L, y1: yRule, x2: W - R, y2: yRule, class: 'rule' });
  for (let v = min; v <= max; v++) {
    add('line', { x1: x(v), y1: yRule, x2: x(v), y2: yRule + 6, class: 'tick' });
    add('text', { x: x(v), y: yRule + 22, class: 'lab', 'text-anchor': 'middle' }, String(v));
  }

  const atX = x(LOVE_EXPECTED_AT);
  add('line', { x1: atX, y1: 8, x2: atX, y2: yRule, class: 'at' });
  // the left end of the strip follows the data, so the dashed line moves with it.
  // the label has to end inside the box wherever the line lands: it sits to the
  // right of the line when there is room and flips to the left when there is not.
  // 6px per character is a safe over-estimate of 12px crimson pro.
  const labText = LOVE_EXPECTED_AT + ' · love is expected to follow score from here';
  const labW = labText.length * 6;
  const right = atX + 6 + labW <= W - R;
  add('text', {
    x: right ? atX + 6 : Math.max(atX - 6, Math.min(labW, W - R)),
    y: 16, class: 'lab', 'text-anchor': right ? 'start' : 'end'
  }, labText);

  for (const r of scored) {
    // every dot on the one line, the way the board draws it. there is no second
    // axis here, so nothing is allowed to move up or down and imply one.
    const dot = add('circle', {
      cx: x(r.score), cy: yDot,
      r: r.love ? 5 : 3.5,
      class: r.love ? 'dot loved' : 'dot'
    });
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    t.textContent = r.title + ' · ' + r.score.toFixed(1) + (r.love ? ' · loved' : '');
    dot.append(t);
  }
  return svg;
}

// the eleven he said he loved and never scored. they cannot plot, so they get a line.
function lovedNoScore() {
  const list = rows().filter(r => r.love && r.score === null).map(r => r.title);
  if (!list.length) return null;
  return el('div.lovedline', {},
    el('p', { text: 'loved, no score yet · ' + list.join(' · ') + ' · rapid fire will ask.' }));
}

// ---------------------------------------------------------------------------
function redraw(view) {
  const body = view.querySelector('#ledgerbody');
  const all = rows().filter(passes);
  const list = sorted(all);
  clear(body);

  const table = el('table.table', {},
    el('thead', {}, el('tr', {},
      el('th.rowno', {}, 'no'),
      header(view, 'title', 'title'),
      header(view, 'year', 'year', 'num'),
      header(view, 'score', 'score', 'num'),
      header(view, 'love', 'love', 'num'),
      header(view, 'date', 'date'),
      el('th', {}, 'context'),
      el('th', {}, 'note')
    )),
    el('tbody', {}, list.map((r, i) => el('tr', { 'data-tv': r.tv ? '1' : null },
      el('td.rowno', { text: String(i + 1).padStart(2, '0') }),
      el('td', {}, el('a.titlelink', { href: wikiUrl(r), target: '_blank', rel: 'noopener' }, r.title),
        r.tv ? el('span.muted', { text: ' · tv' }) : null),
      el('td.num', { text: r.year || 'owed' }),
      // the score before a revision sits under the one he holds now, quietly (FL-25).
      el('td.num.score', {}, fmtScore(r.score),
        r.was !== null ? el('span.muted.was', { text: ' was ' + r.was.toFixed(1) }) : null),
      el('td.num', { text: r.love ? 'yes' : '' }),
      el('td.when', { text: r.date || 'owed' }),
      el('td.with', { text: context(r) }),
      el('td.note', { text: r.note || '' })
    )))
  );

  const scoredCount = all.filter(r => r.score !== null).length;
  body.append(
    el('p.muted', { text: list.length + ' rows · ' + scoredCount + ' with a score · ' + all.filter(r => r.love).length + ' loved' }),
    // the table scrolls sideways inside its own box. the page body never does.
    el('div.tablewrap', {}, table)
  );
}

export function renderLedger(view) {
  // both numbers are counted off the data every time this page is drawn. neither
  // one is written down anywhere: logging a loved film moves them on the spot.
  const loved = rows().filter(r => r.love);
  const lovedScored = loved.filter(r => r.score !== null).length;
  const lovedUnscored = loved.length - lovedScored;
  const decades = [...new Set(rows().map(r => r.year).filter(Boolean).map(y => Math.floor(y / 10) * 10))].sort((a, b) => b - a);

  const sel = (label, key, options) => el('label.filter', {}, label,
    el('select', {
      onchange: e => { filter[key] = e.target.value; redraw(view); }
    }, el('option', { value: '' }, 'all'), options.map(([v, t]) => el('option', { value: v }, t)))
  );

  view.append(
    el('div.filters', {},
      sel('register', 'register', Object.entries(C.REGISTERS).map(([k, d]) => [k, d.label])),
      sel('decade', 'decade', decades.map(d => [String(d), d + 's'])),
      sel('score', 'band', [['9-11', '9 and up'], ['8-9', '8 to 8.9'], ['7-8', '7 to 7.9'], ['0-7', 'under 7']]),
      el('label.filter.check', {}, el('input', {
        type: 'checkbox', onchange: e => { filter.love = e.target.checked; redraw(view); }
      }), 'loved only')
    ),
    el('div.chartbox', {},
      el('h3', { text: 'love against score' }),
      el('p.muted', { text: 'the two axes are independent. a filled dot is loved. the line at ' +
        LOVE_EXPECTED_AT + ' is where love is expected to follow score.' }),
      // the same scroll box the table uses. the page body never scrolls sideways.
      el('div.tablewrap', {}, scatter(rows())),
      el('p.hint', { text: 'a filled dot is a loved film with a score. there are ' + lovedScored +
        '. the other ' + lovedUnscored + ' loved titles have no score yet, so they sit under the strip. ' +
        'an open dot means unmarked, not disliked.' }),
      lovedNoScore()
    ),
    el('div#ledgerbody')
  );
  redraw(view);
}
