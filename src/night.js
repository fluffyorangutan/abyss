// night · the sentence, read as gates.
//
// "under 90, cinema, solo, something dumb" is three facts about the evening and one
// word about the film. this file pulls the facts out and hands back what is left,
// so the words can reach the match on their own.
//
// the whole vocabulary is NIGHT_WORDS in src/config.js. nothing is inferred here:
// a phrase is in the table or it is not understood, and an unknown fragment is
// handed back untouched rather than guessed at. pure function, no dom, no state.

import { NIGHT_WORDS, NIGHT_NEGATIONS } from './config.js';

// rewatch is an axis of its own, so "a rewatch, something dumb" sets both.
const AXES = ['time', 'screen', 'company', 'rewatch', 'register'];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// the negation half of the table, longest first so "anything but" wins over "no".
// one word may sit between the negation and the phrase, which is what "preceded
// within two words" means: "not with a group" and "not really the cinema" both
// read as refusals, "no more than 90 minutes" does not.
function negSource() {
  const list = (NIGHT_NEGATIONS || []).filter(Boolean);
  if (!list.length) return null;
  const alts = [...list].sort((a, b) => b.length - a.length).map(esc).join('|');
  return '\\b(?:' + alts + ')\\b(?:\\s+\\S+)?\\s+';
}

// one flat list, longest phrase first, built once. the sort is what makes
// "dumb friend" win over "dumb" and "tv and good speakers" win over "tv".
let TABLE = null;
function table() {
  if (TABLE) return TABLE;
  const rows = [];
  const neg = negSource();
  for (const axis of AXES) {
    for (const [key, phrases] of Object.entries(NIGHT_WORDS[axis] || {})) {
      for (const phrase of phrases) {
        // every phrase starts and ends with a letter or a digit, so \b is enough
        // to stop "tv" matching inside "tvs" and "dry" inside "dryer".
        const src = '\\b' + esc(phrase) + '\\b';
        const negSrc = neg ? neg + esc(phrase) + '\\b' : null;
        rows.push({
          axis, key, phrase,
          re: new RegExp(src), all: new RegExp(src, 'g'),
          neg: negSrc ? new RegExp(negSrc) : null,
          negAll: negSrc ? new RegExp(negSrc, 'g') : null
        });
      }
    }
  }
  rows.sort((a, b) => b.phrase.length - a.phrase.length || a.phrase.localeCompare(b.phrase));
  TABLE = rows;
  return TABLE;
}

// lowercase, punctuation out, colons and hyphens kept because "under 2:15" and
// "travel-ish" are both things he types. an apostrophe closes up instead of
// splitting, so "haven't" stays one word and never reaches the map as "haven".
function tidy(s) {
  return String(s).toLowerCase().replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9:\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

// gates · a key or null on each of the five axes.
// used · the phrases that were understood, longest first. a refused one reads
//        "not <phrase>", and it set nothing.
// rest · the sentence with those phrases taken out, for the map to match on.
export function parseNight(phrase) {
  const gates = { time: null, screen: null, company: null, rewatch: null, register: null };
  const used = [];
  let rest = ' ' + tidy(phrase) + ' ';

  for (const row of table()) {
    if (gates[row.axis]) continue;          // one axis, set once, by its longest phrase
    // a refusal is read before the phrase is, and it takes the negation away with
    // it. without that, "not with a group" would lose "with a group" and then set
    // the axis on the bare "group" left behind, which is the opposite of what he
    // said. the refused words do not reach the map either.
    if (row.neg && row.neg.test(rest)) {
      used.push('not ' + row.phrase);
      rest = rest.replace(row.negAll, ' ');
    }
    if (!row.re.test(rest)) continue;
    gates[row.axis] = row.key;
    used.push(row.phrase);
    rest = rest.replace(row.all, ' ');      // the words it ate do not reach the map twice
  }

  rest = rest.replace(/\s+/g, ' ').replace(/(^|\s)-+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
  return { gates, used, rest };
}

// the phrases from one axis that were understood. the map uses it to put the
// register's own words back into the match, because a register is never applied.
export function saidFor(parsed, axis) {
  const key = parsed.gates[axis];
  if (!key) return [];
  const list = (NIGHT_WORDS[axis] || {})[key] || [];
  return parsed.used.filter(p => list.includes(p));
}
