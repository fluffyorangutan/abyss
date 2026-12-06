// app · the shell. the map is the app; the rest opens from the menu.
//
// the map fills the window and opens first (FL-22). the menu at the top right
// holds log, rapid fire, ledger, profile, channel, download data and import. each page
// opens as a full page over the map, and esc returns to the map where he left it.
// the tonight surface is gone (FL-23); an old #tonight bookmark opens the map.

import { APP_NAME } from './config.js';
import * as store from './store.js';
import { el, clear, download } from './util.js';
import { renderLog } from './views/log.js';
import { renderRapid } from './views/rapid.js';
import { renderLedger } from './views/ledger.js';
import { renderProfile } from './views/profile.js';
import { renderChannel } from './views/channel.js';
import { mountMap, refreshMap, mapEscape, focusBar, guardMap } from './views/map.js';

// 1 2 3 jump to a pick on the map now, so the pages moved from digits to letters.
const PAGES = [
  { key: 'log',     label: 'log',        letter: 'l', render: renderLog },
  { key: 'rapid',   label: 'rapid fire', letter: 'r', render: renderRapid },
  { key: 'ledger',  label: 'ledger',     letter: 'e', render: renderLedger },
  { key: 'profile', label: 'profile',    letter: 'p', render: renderProfile },
  // the tv page (FL-32). he comes here after a watch, to log it or add a show.
  { key: 'channel', label: 'channel',    letter: 'c', render: renderChannel }
];

let current = null;       // the page over the map, or null for the map alone
let backTo = null;        // what had the focus on the map when a page opened

const $ = id => document.getElementById(id);

function pageFromHash() {
  const h = location.hash.replace(/^#\/?/, '');
  return PAGES.find(p => p.key === h) || null;
}

export function go(key) {
  location.hash = '#/' + (key || '');
}

// one status line, wherever he is looking: the page foot on a page, the card when
// it is open, the legend line on the map otherwise.
export function status(text) {
  // an empty line takes no room, so the box that holds it is what is asked.
  const spots = current ? [['pagestatus', 'page']] : [['cardstatus', 'mapcard'], ['mapstatus', 'maplegend']];
  let bar = null;
  for (const [id, holder] of spots) {
    const h = $(holder);
    if (h && !h.hidden && h.getClientRects().length) { bar = $(id); break; }
  }
  if (!bar) return;
  document.querySelectorAll('.status').forEach(e => { if (e !== bar) e.textContent = ''; });
  bar.textContent = text || '';
  if (text) {
    clearTimeout(bar._t);
    bar._t = setTimeout(() => { bar.textContent = ''; }, 4000);
  }
}

// ---------------------------------------------------------------------------
// the menu
// ---------------------------------------------------------------------------
const MENU = [
  ...PAGES.map(p => ({ label: p.label, letter: p.letter, run: () => go(p.key) })),
  { label: 'download data', letter: 'd', run: () => doExport() },
  { label: 'import', letter: 'i', run: () => $('importfile').click() }
];

function menuOpen() {
  const list = $('menulist');
  return !!list && !list.hidden;
}

function toggleMenu(force, returnFocus) {
  const list = $('menulist');
  const btn = $('menubtn');
  const open = force === undefined ? list.hidden : force;
  list.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    const first = list.querySelector('.fmenu-item');
    if (first) first.focus();
    // the open list is a box over the map. a pick under it moves out.
    if (!current) guardMap();
  } else if (returnFocus) {
    btn.focus();
  }
}

function buildMenu() {
  const btn = el('button#menubtn.fmenubtn', {
    type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-controls': 'menulist',
    onclick: () => toggleMenu()
  }, el('span', { text: 'menu' }), el('span.fkey', { text: ' · m' }));
  const list = el('div#menulist.fmenu', { hidden: true, role: 'menu', 'aria-label': 'menu' },
    el('p.fmenu-mark', { text: APP_NAME }),
    MENU.map(it => el('button.fmenu-item', {
      type: 'button', role: 'menuitem', 'data-letter': it.letter,
      onclick: () => { toggleMenu(false); it.run(); }
    }, el('span', { text: it.label }), el('span.fmenu-key', { text: it.letter }))),
    el('input#importfile', { type: 'file', accept: 'application/json,.json', onchange: doImport, tabindex: '-1' })
  );
  // inside the menu the arrows move, a letter runs its line, and esc closes it.
  list.addEventListener('keydown', e => {
    const items = [...list.querySelectorAll('.fmenu-item')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next].focus();
      return;
    }
    const hit = items.find(b => b.dataset.letter === e.key);
    if (hit && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); hit.click(); }
  });
  // a click anywhere else puts it away.
  document.addEventListener('mousedown', e => {
    if (menuOpen() && !list.contains(e.target) && e.target !== btn && !btn.contains(e.target)) toggleMenu(false);
  });
  return el('div.fmenuwrap', {}, btn, list);
}

// ---------------------------------------------------------------------------
// pages over the map
// ---------------------------------------------------------------------------
function buildPage() {
  return el('div#page.page', { hidden: true },
    el('header.bar', {},
      el('p.mark', { text: APP_NAME }),
      el('h1#pagetitle.pagetitle'),
      el('div.baractions', {},
        el('button#pageback.btn', { type: 'button', onclick: () => go(null) }, 'back to the map · esc'))),
    el('main#view.view'),
    el('footer.foot', {},
      el('span#pagestatus.status', { 'aria-live': 'polite' }),
      el('span.keys', { html: 'keys · <b>esc</b> the map · <b>m</b> the menu · <b>?</b> full list' }),
      stamp()));
}

// the last line of every foot: the credits label and the release stamp. the stamp
// is read from the one file at the repo root, VERSION, once at boot.
function stamp() {
  return el('span.stamp', {},
    el('a.stampcredits', { href: 'CREDITS.md', target: '_blank', rel: 'noopener' }, 'credits'),
    el('span.stampsep', { text: ' · ' }),
    el('span.stampver'));
}

function readVersion() {
  fetch('VERSION', { cache: 'no-store' })
    .then(r => r.ok ? r.text() : '')
    .then(t => {
      const line = t.split('\n')[0].trim();
      document.querySelectorAll('.stampver').forEach(e => { e.textContent = line; });
    })
    .catch(() => {});
}

function renderRoute() {
  const def = pageFromHash();
  const page = $('page');
  const expanse = $('expanse');
  if (!def) {
    const wasPage = current !== null;
    current = null;
    page.hidden = true;
    document.body.classList.remove('paged');
    if (expanse) expanse.inert = false;
    document.title = APP_NAME;
    clear($('view'));
    delete document.body.dataset.capturedigits;
    if (wasPage) {
      refreshMap();
      if (backTo && backTo.isConnected) backTo.focus(); else focusBar();
    }
    return;
  }
  if (current === null && expanse && expanse.contains(document.activeElement)) backTo = document.activeElement;
  current = def.key;
  document.body.classList.add('paged');
  if (expanse) expanse.inert = true;
  page.hidden = false;
  page.scrollTop = 0;
  document.title = APP_NAME + ' · ' + def.label;
  $('pagetitle').textContent = def.label;
  const view = $('view');
  clear(view);
  view.className = 'view';
  def.render(view);
  // the focus goes onto the page, so a tab never wanders back to the map under it.
  if (!page.contains(document.activeElement)) {
    if (view.hasAttribute('tabindex')) view.focus({ preventScroll: true });
    else $('pageback').focus();
  }
}

function doExport() {
  download(APP_NAME + '-data.json', store.exportJSON());
  status('downloaded. that file is the whole record.');
}

function doImport(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      store.importJSON(String(reader.result));
      status('imported ' + file.name);
      if (current) renderRoute();
      refreshMap();
    } catch (err) {
      status('import failed · ' + err.message);
    }
    e.target.value = '';
  };
  reader.readAsText(file);
}

// ---------------------------------------------------------------------------
// the keys list
// ---------------------------------------------------------------------------
const HELP = [
  ['/', 'the bar · a title, or the night'],
  ['enter', 'read the line · open the row under the focus'],
  ['up / down', 'move through the rows under the bar · the map flies to each'],
  ['1 2 3', 'jump to a pick'],
  ['space', 'again'],
  ['w / n / x', 'watch it, not tonight, never (on the card of a pick)'],
  ['o', 'wikipedia for the film on the card'],
  ['backspace', 'back one film'],
  ['arrows', 'walk to a neighbour, when nothing has the focus'],
  ['enter', 'bring in the faint star the card is showing'],
  ['+ / -', 'zoom the map'],
  ['0', 'fit the whole map back on screen'],
  ['esc', 'close the card, then clear the bar, then the night'],
  ['m', 'the menu'],
  ['l / r / e / p / c', 'log, rapid fire, ledger, profile, channel'],
  ['up / down', 'channel · the log buttons'],
  ['w', 'channel · log'],
  ['u', 'channel · undo'],
  ['a / k', 'channel · add, catch me up'],
  ['d / i', 'download data, import (inside the menu)'],
  ['esc', 'back to the map from a page'],
  ['0 to 9 then enter', 'score a card in rapid fire'],
  ['s / w', 'not seen, want to see, in rapid fire'],
  ['?', 'show or hide this list']
];

function toggleHelp(force) {
  const box = $('help');
  const show = force === undefined ? box.hidden : force;
  clear(box);
  if (show) {
    box.append(el('h2', { text: 'keys' }),
      el('dl', {}, HELP.map(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]).flat()));
  }
  box.hidden = !show;
}

function typing(e) {
  const t = e.target;
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
}

function onKey(e) {
  if (e.key === '?' && !typing(e)) { e.preventDefault(); toggleHelp(); return; }
  if (e.key === 'Escape') {
    // rapid fire ends its session on esc, and a field can close its own list.
    // either one says so by taking the key, and the page stays.
    if (e.defaultPrevented) return;
    if (!$('help').hidden) { e.preventDefault(); toggleHelp(false); return; }
    if (menuOpen()) { e.preventDefault(); toggleMenu(false, true); return; }
    if (current) { e.preventDefault(); go(null); return; }
    if (mapEscape()) e.preventDefault();
    return;
  }
  if (typing(e) || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (menuOpen()) return;                              // the menu reads its own letters
  if (document.body.dataset.capturedigits) return;     // a rapid fire session is running
  if (e.key === 'm') { e.preventDefault(); toggleMenu(true); return; }
  const p = PAGES.find(x => x.letter === e.key);
  if (p && p.key !== current) { e.preventDefault(); go(p.key); }
}

function boot() {
  store.load();
  const root = $('root');
  clear(root);
  mountMap(root);
  root.append(buildMenu(), buildPage(), el('div#help.help', { hidden: true }));
  const legend = $('maplegend');
  if (legend) legend.append(stamp());
  readVersion();
  document.title = APP_NAME;
  renderRoute();
  window.addEventListener('hashchange', renderRoute);
  document.addEventListener('keydown', onKey);
}

boot();
