// log · capture a watch in under fifteen seconds, without the mouse.

import * as C from '../config.js';
import * as store from '../store.js';
import { el, clear, mount, search, tidyTitle } from '../util.js';
import { status } from '../app.js';

let chosen = null;      // a movie object, or null when the title is freetext
let hi = -1;            // highlighted row in the suggestion list
let matches = [];
const pick = { love: false, company: null, screen: null };

function suggest(list, input) {
  clear(list);
  const q = input.value.trim();
  if (!q) { list.hidden = true; matches = []; hi = -1; return; }
  matches = search(q, store.allMovies(), m => m.title, 6);
  if (!matches.length) { list.hidden = true; hi = -1; return; }
  hi = 0;
  matches.forEach((m, i) => {
    const r = store.ratingFor(m.id);
    list.append(el('li.sug', {
      'aria-selected': i === 0 ? 'true' : 'false',
      onmousedown: e => { e.preventDefault(); choose(m, input, list); }
    },
      el('span', { text: m.title }),
      el('span.muted', { text: (m.year || 'year owed') + (r && r.score !== null ? ' · rated ' + r.score.toFixed(1) : '') })
    ));
  });
  list.hidden = false;
}

function choose(m, input, list) {
  chosen = m;
  input.value = m.title;
  list.hidden = true;
  document.getElementById('score').focus();
}

function moveHi(list, delta) {
  if (!matches.length) return;
  hi = Math.max(0, Math.min(matches.length - 1, hi + delta));
  [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === hi ? 'true' : 'false'));
}

function save(view) {
  const title = tidyTitle(document.getElementById('title').value);
  const scoreRaw = document.getElementById('score').value.trim();
  const note = document.getElementById('note').value.trim();
  if (!title) { status('a title first.'); document.getElementById('title').focus(); return; }

  const score = scoreRaw === '' ? null : Number(scoreRaw);
  if (score !== null && (isNaN(score) || score < 0 || score > 10)) {
    status('score runs 0 to 10, one decimal.');
    document.getElementById('score').focus();
    return;
  }
  if (score === null && !pick.love) {
    status('give it a score, or mark it loved. one of the two.');
    document.getElementById('score').focus();
    return;
  }

  let m = chosen && chosen.title.toLowerCase() === title.toLowerCase() ? chosen : store.byTitle(title);
  if (!m) m = store.addMovie({ title, year: null });

  store.logRating({
    movie_id: m.id,
    score: score === null ? null : Math.round(score * 10) / 10,
    love: pick.love,
    company: pick.company,
    screen: pick.screen,
    note: note || null
  });

  status('logged ' + m.title + (score === null ? ' · loved, no score' : ' · ' + score.toFixed(1)));
  reset(view);
}

function reset(view) {
  chosen = null; hi = -1; matches = [];
  pick.love = false; pick.company = null; pick.screen = null;
  clear(view);
  renderLog(view);
  document.getElementById('title').focus();
}

function toggleRow(label, options, key) {
  const chips = el('div.chips', {});
  for (const [value, def] of Object.entries(options)) {
    chips.append(el('button.chip', {
      type: 'button',
      'aria-pressed': pick[key] === value ? 'true' : 'false',
      onclick: () => {
        pick[key] = pick[key] === value ? null : value;
        [...chips.children].forEach((c, i) => {
          c.setAttribute('aria-pressed', pick[key] === Object.keys(options)[i] ? 'true' : 'false');
        });
      }
    }, def.label));
  }
  return el('div.row', {}, el('div.rowlabel', {}, label), chips);
}

export function renderLog(view) {
  const state = store.get();
  const input = el('input#title', { type: 'text', autocomplete: 'off', placeholder: 'title', 'aria-label': 'title' });
  const list = el('ul.sugs', { hidden: true });
  const score = el('input#score', { type: 'text', inputmode: 'decimal', placeholder: '0.0', 'aria-label': 'score out of ten' });
  const love = el('button#love.chip.love', {
    type: 'button', 'aria-pressed': 'false',
    onclick: () => { pick.love = !pick.love; love.setAttribute('aria-pressed', pick.love ? 'true' : 'false'); }
  }, 'loved it');
  const note = el('input#note', { type: 'text', placeholder: 'one line, if there is one', 'aria-label': 'note' });

  input.addEventListener('input', () => { chosen = null; suggest(list, input); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveHi(list, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveHi(list, -1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (!list.hidden && matches[hi]) choose(matches[hi], input, list);
      else { list.hidden = true; score.focus(); }
    } else if (e.key === 'Escape' && !list.hidden) {
      // the first esc closes the list. the page stays until the next one.
      e.preventDefault();
      list.hidden = true;
    }
  });
  score.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(view); } });
  note.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(view); } });

  const pending = state.pending.map(p => state.movies[p.movie_id]).filter(Boolean);

  // two columns, the way the board draws it: the film on the left, the night on
  // the right. the wrappers carry no logic; every id and handler is unchanged.
  const noteRow = el('div.row.stack', {}, el('div.rowlabel', {}, 'note'), el('div.field', {}, note));

  mount(view,
    el('div.logform', {},
      el('h2', { text: 'log a watch' }),
      el('div.logcol', {},
        el('div.row', {}, el('div.rowlabel', {}, 'title'), el('div.field', {}, input, list)),
        el('div.row', {}, el('div.rowlabel', {}, 'score'), el('div.field.inline', {}, score, love,
          el('span.hint', { text: '0 to 10, one decimal. love is its own axis: edge of tomorrow is a 7.9 and loved.' })))
      ),
      el('div.logcol.chipcol', {},
        toggleRow('company', C.COMPANY, 'company'),
        toggleRow('screen', C.SCREENS, 'screen'),
        noteRow,
        el('div.go', {},
          el('button.btn.primary', { type: 'button', onclick: () => save(view) }, 'save'),
          el('span.hint', { text: 'title, enter, score, enter. done.' })
        )
      )
    ),
    pending.length ? el('div.pending', {},
      el('h3', { text: 'waiting for a score' }),
      el('ul.plain', {}, pending.map(m => el('li', {},
        el('button.linkbtn', { type: 'button', onclick: () => { input.value = m.title; chosen = m; score.focus(); } }, m.title),
        el('span.muted', { text: ' · picked on the map' })
      )))
    ) : null
  );

  input.focus();
}
