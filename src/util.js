// util · small helpers. no framework, no dependencies.

import { LINKS } from './links.js';

export function slug(title, year) {
  const base = String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return year ? base + '-' + year : base;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

// build a dom node. tag is 'div.class#id'. attrs is an object. kids are nodes or strings.
export function el(tag, attrs = {}, ...kids) {
  const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const node = document.createElement(m && m[1] ? m[1] : 'div');
  if (m && m[2]) {
    m[2].split(/(?=[.#])/).forEach(part => {
      if (part[0] === '.') node.classList.add(part.slice(1));
      if (part[0] === '#') node.id = part.slice(1);
    });
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') { node.textContent = v; continue; }
    if (k === 'html') { node.innerHTML = v; continue; }
    if (k.startsWith('on') && typeof v === 'function') { node.addEventListener(k.slice(2), v); continue; }
    node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

// append that drops nulls. node.append(null) writes the word "null" into the page.
export function mount(node, ...kids) {
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    node.append(kid);
  }
  return node;
}

// fuzzy match · subsequence with a bonus for a prefix hit. returns null when it does not match.
export function fuzzy(needle, hay) {
  const n = needle.toLowerCase().trim();
  const h = hay.toLowerCase();
  if (!n) return 0;
  if (h.startsWith(n)) return 1000 - h.length;
  const at = h.indexOf(n);
  if (at >= 0) return 800 - at - h.length * 0.1;
  let i = 0, score = 400, last = -1;
  for (const ch of n) {
    const found = h.indexOf(ch, i);
    if (found < 0) return null;
    if (last >= 0 && found === last + 1) score += 3;
    last = found;
    i = found + 1;
  }
  return score - h.length * 0.1;
}

export function search(query, items, keyFn, limit = 8) {
  const hits = [];
  for (const item of items) {
    const s = fuzzy(query, keyFn(item));
    if (s !== null) hits.push([s, item]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  return hits.slice(0, limit).map(h => h[1]);
}

export function fmtScore(v) {
  return (v === null || v === undefined) ? 'owed' : Number(v).toFixed(1);
}

export function fmtRuntime(v) {
  return (v === null || v === undefined) ? 'owed' : v + ' min';
}

// title-case a title for display only when it arrives as freetext in lower case.
export function tidyTitle(s) {
  return String(s).trim().replace(/\s+/g, ' ');
}

// outside reading for one film.
//
// the wikipedia link lands on the article when tools/links.py found it: the url is
// the article title wikipedia itself returned, looked up once, offline, and kept in
// src/links.js (FL-26). nothing here types or guesses one. a title the lookup could
// not land keeps the search below, and the card says search.
function linked(m) {
  return m && m.id && Object.prototype.hasOwnProperty.call(LINKS, m.id) ? LINKS[m.id] : null;
}

export function wikiLanded(m) { return !!linked(m); }

// the fallback, and ebert and the times always: site searches, not guessed article urls. a guessed slug is a 404 waiting
// to happen, and the facts rule says do not invent one. wikipedia's Go jumps straight
// to the article when the search text is an article title or a redirect to one.
//
// so the search text is written the way wikipedia writes its own titles: the
// parenthesis form. "Heat (1995 film)" is an article, so Go lands on it instead of
// the results page the plain words used to return. a title with no article under
// that exact name still shows results, which is FL-4 working, not failing.
// measured on 18 of his own titles, 11 sep 2026: this form lands 7 of 18, the bare
// "(film)" form lands 15 of 18, and neither lands both Heat and The Core. the
// numbers are in the handoff notes; the choice is Nevil's.
export function wikiUrl(m) {
  const l = linked(m);
  if (l) return 'https://en.wikipedia.org/wiki/' + encodeURIComponent(l.w.replace(/ /g, '_'));
  // tv is asked for by name, because the film words can never reach a tv article.
  const kind = m.tv ? ' (TV series)' : (m.year ? ' (' + m.year + ' film)' : ' (film)');
  return 'https://en.wikipedia.org/wiki/Special:Search?go=Go&search=' + encodeURIComponent(m.title + kind);
}

export function ebertUrl(m) {
  return 'https://www.rogerebert.com/search?q=' + encodeURIComponent(m.title);
}

// one link covers dargis and a. o. scott. nyt search cannot filter by byline from a url,
// so the critic is whoever wrote it, not a name this app can promise.
export function nytUrl(m) {
  return 'https://www.nytimes.com/search?query=' + encodeURIComponent(m.title + ' review');
}

export function download(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
