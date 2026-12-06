// profile · the axes in plain words, editable, plus the data actions.

import * as C from '../config.js';
import * as store from '../store.js';
import { el, clear } from '../util.js';
import { status } from '../app.js';

const PLAIN = {
  big_scifi:        'sci-fi that is trying to make you feel something',
  elite_animation:  'animation made at the top of the craft',
  hangout:          'films where the plot is people hanging around',
  emotional_craft:  'made with control, and it lands emotionally',
  ensemble:         'a full cast, everyone gets a turn',
  smart_dry:        'writing that is smart and dry',
  farce:            'farce, where timing is the whole engine',
  heist:            'a heist or a caper',
  comfort:          'a comfort rewatch, the one you put on again',
  boys:             'a boys film · pacific rim, heat, hot fuzz, godzilla',
  meta_story_first: 'meta, but the story still comes first',
  grim_no_warmth:   'grim with no warmth in it',
  action_no_feeling:'action with nothing underneath',
  broad_comedy:     'broad hollywood comedy',
  sequel:           'a sequel',
  shrug_ending:     'it ends on a shrug',
  meta_on_nose:     'meta, and pleased with itself'
};

function slider(key, label, value, onset) {
  const num = el('output.wval', { text: value.toFixed(1) });
  const input = el('input.wslide', {
    type: 'range', min: '-2', max: '2', step: '0.1', value: String(value),
    'aria-label': label,
    oninput: e => { num.textContent = Number(e.target.value).toFixed(1); },
    onchange: e => onset(Number(e.target.value))
  });
  return el('div.weight', {}, el('div.wlabel', { text: label }), input, num);
}

// the words the map did not understand, newest last. each one is a lexicon row
// the next session writes: python3 tools/misses.py <the downloaded json> prints
// them ready to fill. clearing the list forgets them; it teaches the app nothing.
function missesSection(view) {
  const rows = store.misses();
  const out = [
    el('h3', { text: 'words the map did not know' }),
    el('p.muted', {
      text: rows.length
        ? rows.length + ' noted for the next session. download the data, and the session turns each one into a lexicon row.'
        : 'none yet. a word typed on the map that nothing understood is noted here for the next session.'
    })
  ];
  if (rows.length) {
    out.push(el('ul.misses', {}, rows.map(m => el('li', {},
      el('span', { text: m.word }),
      el('span.hint', { text: ' · "' + m.phrase + '" · ' + m.on })))));
    out.push(el('div.go', {},
      el('button.btn', {
        type: 'button',
        onclick: () => { store.clearMisses(); status('the word list is cleared.'); clear(view); renderProfile(view); }
      }, 'clear the list')));
  }
  return out;
}

function owedList() {
  const missing = Object.values(store.get().movies)
    .filter(m => !m.tv && (m.runtime_min === null || m.director === null))
    .map(m => m.title)
    .sort();
  return missing;
}

export function renderProfile(view) {
  const state = store.get();

  const weights = el('div.weights', {},
    Object.keys(C.WEIGHTS).map(k => slider(
      k, PLAIN[k] || k, state.profile.weights[k],
      v => { store.setWeight(k, v); }
    ))
  );

  const affinities = el('div.weights', {},
    Object.keys(state.profile.affinities).map(name => slider(
      name, name.toLowerCase(), state.profile.affinities[name],
      v => { store.setAffinity(name, v); }
    ))
  );

  const missing = owedList();

  view.append(
    el('div.profile', {},
      el('h2', { text: 'the profile' }),
      el('p.muted', { text: 'these numbers rank the picks. they never appear on the map, only the sentences do.' }),

      el('h3', { text: 'what a film gets, and what it costs' }),
      el('p.hint', { text: 'plus lifts a film. minus pushes it down. read off the real ratings, yours to change.' }),
      weights,

      el('h3', { text: 'names you follow' }),
      affinities,

      el('h3', { text: 'the rating rule, written down' }),
      el('p.rule', { text: 'a film is judged against what it is trying to be. a perfect dumb fun movie beats a failed masterpiece.' }),

      el('h3', { text: 'facts owed' }),
      el('p.muted', { text: missing.length + ' titles are missing a runtime or a director. a missing runtime cannot clear a hard time gate, so those films never appear on an under-90 night.' }),
      el('p.owed', { text: missing.join(' · ') || 'nothing owed' }),
      el('p.hint', { text: 'runtimes and credits in the seed were typed by hand, not pulled from a database. check anything you plan to lean on.' }),

      el('h3', { text: 'the data' }),
      el('div.go', {},
        el('button.btn', { type: 'button', onclick: () => { store.resetProfile(); status('weights back to the seed.'); clear(view); renderProfile(view); } }, 'reset the weights'),
        el('button.btn.danger', {
          type: 'button',
          onclick: () => {
            const box = document.getElementById('confirmreseed');
            box.hidden = !box.hidden;
          }
        }, 'start over from the seed')
      ),
      el('div#confirmreseed.confirm', { hidden: true },
        el('p', { text: 'this wipes every rating you have logged since the seed. download the data first.' }),
        el('button.btn.danger', {
          type: 'button',
          onclick: () => { store.reseed(); status('back to the seed.'); clear(view); renderProfile(view); }
        }, 'yes, wipe it')
      ),

      missesSection(view)
    )
  );
}
