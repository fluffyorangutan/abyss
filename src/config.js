// config · every number the suggestion engine uses lives here.
// edit these, reload, and the ranking changes. nothing else is tuned anywhere.

// the app name. change it here and it changes everywhere.
export const APP_NAME = 'flicks';

// ---------------------------------------------------------------------------
// tag vocabulary
// ---------------------------------------------------------------------------
// every film carries tags from this list. the engine only knows tags, never genres.
export const TAGS = {
  big_scifi:        'big-feeling sci-fi',
  elite_animation:  'animation at the top of its craft',
  hangout:          'hangout or vibe picture',
  emotional_craft:  'emotional craft, made with control',
  ensemble:         'ensemble, everyone gets a turn',
  smart_dry:        'smart dry writing',
  farce:            'farce, timing is the engine',
  heist:            'heist or caper',
  spectacle:        'needs a screen',
  comfort:          'comfort rewatch',
  boys:             'a boys film, juvenile in a good way',
  meta_story_first: 'meta, but the story comes first',
  // the discount tags
  grim_no_warmth:   'grim with no warmth in it',
  action_no_feeling:'propulsion without feeling',
  broad_comedy:     'broad hollywood comedy',
  sequel:           'a sequel',
  shrug_ending:     'ends on a shrug',
  meta_on_nose:     'meta, and on the nose about it',
};

// ---------------------------------------------------------------------------
// the axes · read off the real ratings, editable on the profile page
// ---------------------------------------------------------------------------
// positive weights lift a film. negative weights push it down.
// units are points on the same 0 to 10 scale nevil rates on.
export const WEIGHTS = {
  // apex bonuses. these four registers hold his 9.0 and up shelf.
  big_scifi:         1.5,   // arrival 9.7 · matrix 9.5 · interstellar 9.5
  elite_animation:   1.4,   // spirited away 9.5 · spider-verse 9.4 · up 9.3
  hangout:           1.3,   // dazed 9.1 · lebowski 9.3 · everybody wants some 8.7
  emotional_craft:   1.3,   // whiplash 9.3 · la la land 9.2 · before sunrise 9.0

  // the mid-shelf bonuses.
  ensemble:          0.7,   // ocean's 8.5 · knives out 8.5 · caught stealing 8.1
  smart_dry:         0.9,   // arrested development 9.4 is the benchmark
  farce:             0.6,   // fawlty towers 9.2 · a fish called wanda 8.3
  heist:             0.4,
  comfort:           0.3,   // jurassic park 9.3 · die hard 8.1 · the karate kid 8.6
  boys:              0.5,   // heat 9.3 · hot fuzz 8.6 · die hard 8.1. nevil's own category.
  meta_story_first:  0.3,   // seven psychopaths 8.3

  // the discounts.
  grim_no_warmth:   -0.9,   // se7en 7.8 · gone girl 7.9
  action_no_feeling:-1.1,   // mi fallout 7.2 despite being maximally propulsive
  broad_comedy:     -1.0,   // step brothers 7.2 · napoleon dynamite 7.0
  sequel:           -0.5,   // glass onion 7.6 against knives out 8.5
  shrug_ending:     -1.2,   // burn after reading 6.7
  meta_on_nose:     -1.4,   // the dead don't die 6.2
};

// people he follows. the number is points added when the name is on the film.
export const AFFINITIES = {
  'Adam Driver':      1.2,  // all-time favourite
  'Ryan Gosling':     0.8,  // only in comedy. gated below.
  'Spike Lee':        1.0,
  'Steven Soderbergh':0.9,
  'Martin McDonagh':  1.0,
  'Steven Spielberg': 0.9,
  'Richard Linklater':1.0,
  'Edgar Wright':     0.8,
  'Taika Waititi':    0.8,
  'John Cleese':      0.9,  // and the cleese-era british farce bench
  'Armando Iannucci': 0.7,
  'Denis Villeneuve': 0.8,
  'Hayao Miyazaki':   0.9,
  'Bong Joon-ho':     0.8,
  'Rian Johnson':     0.5,
  'Joel Coen':        0.6,
  'Ethan Coen':       0.6,
};

// gosling only counts when the film is funny.
export const GOSLING_COMEDY_TAGS = ['smart_dry', 'farce', 'hangout', 'broad_comedy'];

// critics. hand-entered, small, and marked owed where it is thin.
export const CRITIC_WEIGHTS = {
  ebert_four_stars:  0.5,
  ebert_great_movie: 0.4,
  dargis_pick:       0.3,
};

// ---------------------------------------------------------------------------
// context
// ---------------------------------------------------------------------------
// what each register asks for. tags listed here get their weight doubled.
// core is the tag that defines the register. it gets the bigger lift, so asking for
// boys does not return a coen brothers comedy just because farce is also on the list.
export const REGISTERS = {
  mad_fun:        { label: 'mad fun',        core: 'farce',           favour: ['farce', 'broad_comedy', 'heist', 'ensemble'], forgive: ['broad_comedy'] },
  smart_dry:      { label: 'smart + dry',    core: 'smart_dry',       favour: ['smart_dry', 'meta_story_first', 'ensemble'],  forgive: [] },
  story_ride:     { label: 'story ride',     core: 'big_scifi',       favour: ['big_scifi', 'heist', 'spectacle'],            forgive: [] },
  big_feelings:   { label: 'big feelings',   core: 'emotional_craft', favour: ['emotional_craft', 'big_scifi', 'elite_animation'], forgive: [] },
  comfort_rewatch:{ label: 'comfort rewatch',core: 'comfort',         favour: ['comfort', 'hangout', 'farce'],                forgive: ['sequel', 'broad_comedy'] },
  // nevil's own: pacific rim · transformers · heat · fast & furious · godzilla · hot fuzz
  boys:           { label: 'boys',           core: 'boys',            favour: ['boys', 'spectacle', 'farce'],                 forgive: ['action_no_feeling', 'broad_comedy', 'sequel'] },
};

export const TIME_LIMITS = {
  under_90:  { label: 'under 90',  max: 90 },
  under_135: { label: 'under 2:15', max: 135 },
  under_180: { label: 'under 3',   max: 180 },
  any:       { label: 'whatever',  max: null },
};

// blocks_spectacle drops a film tagged "needs a screen" outright.
// spectacle_lift rewards one when the room can actually carry it.
export const SCREENS = {
  laptop:  { label: 'laptop',             blocks_spectacle: true,  spectacle_lift: 0 },
  tv_good: { label: 'tv + good speakers', blocks_spectacle: false, spectacle_lift: 0.6 },
  tv:      { label: 'tv',                 blocks_spectacle: false, spectacle_lift: 0.2 },
  cinema:  { label: 'cinema',             blocks_spectacle: false, spectacle_lift: 1.0 },
};

// who is on the sofa. favoured tags get a small lift on that night.
// forgive works like the register list: the discount is cut, not removed.
export const COMPANY = {
  solo:         { label: 'solo',         favour: [],                                            forgive: [] },
  friend:       { label: 'friend',       favour: ['ensemble', 'farce', 'hangout', 'heist'],     forgive: [] },
  dumb_friend:  { label: 'dumb friend',  favour: ['boys', 'farce', 'spectacle', 'broad_comedy'],forgive: ['broad_comedy', 'action_no_feeling', 'sequel'] },
  smart_friend: { label: 'smart friend', favour: ['smart_dry', 'meta_story_first', 'big_scifi'],forgive: [] },
  group:        { label: 'group',        favour: ['ensemble', 'farce', 'boys', 'comfort'],      forgive: ['broad_comedy'] },
};
export const COMPANY_LIFT = 0.4;

// the company values that count as a friend hang, for notes that say "not the friend hang".
export const FRIEND_NIGHTS = ['friend', 'dumb_friend', 'smart_friend', 'group'];

// ---------------------------------------------------------------------------
// the night, typed as a sentence
// ---------------------------------------------------------------------------
// the one bar on the map is the only way a night is asked for now (FL-23). this
// table is how "under 90, cinema, solo, something dumb" becomes gates. a phrase on
// the left, the gate key it sets on the right, written the way a person types it.
//
// rules · lowercase · the longest phrase that fits wins, so "dumb friend" beats
// "dumb" and "tv and good speakers" beats "tv" · one axis is set once, by its
// longest phrase, and the words it ate are taken out of what reaches the map ·
// a phrase starts and ends with a letter or a digit, because the match is on
// word boundaries · every key here is a key in the tables above.
//
// it is a table, not cleverness. a phrasing that misses gets a row, not a rule.
export const NIGHT_WORDS = {
  time: {
    under_90: ['under 90', 'under ninety', 'under an hour and a half',
      'an hour and a half', '90 minutes', 'ninety minutes', 'something short', 'short'],
    // "under 2 hours" has no gate of its own. the four gates are his (FL-2), and
    // the table already reads "about two hours" as 2:15, so this does too. the
    // read-back says "under 2:15" out loud, so the rounding is never hidden.
    under_135: ['under 2:15', 'under two fifteen', 'under 135', 'under 135 minutes',
      'under two and a bit', 'two hours ish', 'about two hours',
      'under 2 hours', 'under two hours', 'under 2 hrs', 'under 2h', 'under 2'],
    under_180: ['under 3', 'under 3 hours', 'under three hours', 'under 180',
      'under 180 minutes', 'up to three hours'],
    any: ['whatever', 'any length', 'no time limit', 'all night', 'as long as it wants'],
  },
  screen: {
    laptop: ['on the laptop', 'on my laptop', 'the laptop', 'laptop', 'in bed', 'on the small one'],
    tv_good: ['tv and good speakers', 'tv with good speakers', 'the good speakers',
      'good speakers', 'with the sound up', 'proper sound'],
    tv: ['on the tv', 'the tv', 'on the telly', 'telly', 'tv'],
    cinema: ['at the cinema', 'the cinema', 'cinema', 'on the big screen', 'big screen',
      'imax', 'out at the pictures'],
  },
  company: {
    solo: ['on my own', 'by myself', 'just me', 'solo', 'alone'],
    friend: ['with a friend', 'one friend', 'a friend', 'friend'],
    dumb_friend: ['with a dumb friend', 'the dumb friend', 'a dumb friend', 'dumb friend'],
    smart_friend: ['with a smart friend', 'the smart friend', 'a smart friend', 'smart friend'],
    group: ['with a group', 'a crowd', 'the lot of us', 'lots of people', 'everyone', 'a group', 'group'],
  },
  // the one register that is a gate. a film he has rated only comes back on a
  // rewatch night (REWATCH_FLOOR below), so these words open that gate and are not
  // sent to the match. it is its own axis so "a rewatch, something dumb" sets both.
  rewatch: {
    comfort_rewatch: ['comfort rewatch', 'a rewatch', 'rewatch', 'something we know', 'comfort'],
  },
  // the rest of the registers are never applied (FL-10). their words go to the
  // match, so "something dumb" finds silly and boys.
  register: {
    mad_fun: ['mad fun', 'something mad', 'a laugh', 'daft'],
    smart_dry: ['smart and dry', 'smart dry', 'something smart', 'well written', 'dry'],
    story_ride: ['a story ride', 'story ride', 'a proper story', 'something big', 'a ride'],
    big_feelings: ['big feelings', 'something sad', 'a good cry', 'feelings'],
    boys: ['something dumb', 'a boys film', 'boys night', 'juvenile', 'boys', 'lads', 'dumb'],
  },
};

// the words that turn a phrase off instead of on. "not on the laptop" names the
// laptop and asks for anything else, so the axis is left alone rather than set to
// the thing he just refused. a table, like the one above: a phrasing that misses
// gets a row, not a rule.
//
// the reach is two words. a negation counts when it sits directly before the
// phrase, or one word before it, so "not with a group" and "anything but a
// rewatch" both read as refusals and "no more than 90 minutes" does not.
export const NIGHT_NEGATIONS = ['not', 'no', 'without', 'never', 'anything but',
  'anything except', 'other than', 'nothing', 'skip', 'avoid'];

// the laptop gate. true means a film tagged "needs a screen" is dropped outright.
// set it to false and the penalty below is used instead.
// sinners 9.2 carries the note "needs a screen". obsession dropped on a laptop rewatch.
export const LAPTOP_EXCLUDES_SPECTACLE = true;
export const LAPTOP_SPECTACLE_PENALTY = -3.0;

// how much a favoured register tag is worth on top of its own weight.
export const REGISTER_LIFT = 0.8;
// the core tag of the chosen register is worth more than the rest of its list.
export const REGISTER_CORE_LIFT = 1.4;
// what it costs to carry none of the tags the chosen register asked for.
// without this a very good film outside the register still wins the night.
export const REGISTER_MISS = -2.0;
// a discount the chosen register forgives is cut to this fraction.
export const FORGIVE_FACTOR = 0.25;

// a film already rated is only offered back on a comfort rewatch night,
// and only if it scored at least this.
export const REWATCH_FLOOR = 8.5;
export const REWATCH_PENALTY = -0.6;  // a fresh film wins a tie against a rewatch

// how many picks a night returns on the map.
export const PICK_COUNT = 3;

// the map · how many faint, unexplored stars one click reveals around a node.
export const REVEAL_K = 6;

// ---------------------------------------------------------------------------
// the sky search · a night flies by the 32 axes (FL-37)
// ---------------------------------------------------------------------------
// the query is the title's 32 numbers times SKY_TITLE_WEIGHT plus each scored
// word's times SKY_WORD_WEIGHT, each made unit length first. "like heat but funny"
// is heat plus funny. distance is the cosine on the scores less the mean card.
export const SKY_TITLE_WEIGHT = 1.0;
export const SKY_WORD_WEIGHT = 0.8;
// a film that carries a word's facet, tag, lane or language (hand-scored, so it
// stays) sits this much nearer, per word, as cosine distance. a word with no
// numbers of its own (82 scored flat: bengali, asian, recent) keeps its facet
// match as it was: only the films that carry it are in the running, when any do.
export const SKY_FACET_PULL = 0.04;
// the films that pass the gates, nearest first, are cut into bands: the first holds
// SKY_BAND_FIRST, and each band after it is SKY_BAND_GROWTH times the one before.
// a deal takes one pick from each of three bands in a row, his taste choosing
// inside each. "again" moves all three one band further out.
export const SKY_BAND_FIRST = 10;
export const SKY_BAND_GROWTH = 1.6;
// inside a band his taste chooses, less this many points from the band's nearest
// film to its farthest. with none, every band hands the pick to the same films
// his weights love (before sunset, hit man, paterson around when harry met
// sally), which is the "similar options" FL-37 set out to end.
export const SKY_NEAR_WEIGHT = 3;
// no two picks of one deal sit closer to each other than this, as cosine distance.
export const SKY_PICK_FLOOR = 0.12;
// a pick shown and not opened sinks: this much taste per showing, at most three
// showings, fading to nothing over SHOWN_DAYS days. a day counts one showing.
export const SHOWN_SINK = 1.5;
export const SHOWN_DAYS = 7;

// the starting point every film is scored from.
export const BASE = 7.0;

// roger ebert died on 4 april 2013, so nothing after that year carries an ebert link.
// films from 2013 itself are a coin toss and still get one.
export const EBERT_LAST_YEAR = 2013;

// a why line only cites a film he scored at least this. citing the pink panther 7.4
// as proof he likes farce is true and useless.
export const EVIDENCE_FLOOR = 8.0;

// ---------------------------------------------------------------------------
// the lanes the bar knows by name (FL-26)
// ---------------------------------------------------------------------------
// a word or phrase here names a lane on the shelf. the night then ranks the whole
// lane, the shelf included, and lights its three picks the way a found title is
// lit; the rest of the lane stays in the fog.
export const LANE_WORDS = {
  malayalam: ['malayalam', 'mallu', 'kerala', 'malayali']
};

// with a lane word, these ask for the lane's starting shelf: the rows marked start,
// a way in rather than the best of it. twelve malayalam rows carry the mark.
export const START_WORDS = ['start here', 'where to start', 'a way in', 'start'];

// rapid fire's malayalam deck. forty of the best known, across the four eras, so
// one sitting tells the map which he has seen. a film scored here is brought in
// and rated; one he wants is brought in and listed; one he has not seen is lit on
// the map, where he can find it again.
export const MALAYALAM_DECK = [
  'chemmeen-1965', 'elippathayam-1982', 'yavanika-1982', 'namukku-parkkan-munthiri-thoppukal-1986',
  'sanmanassullavarkku-samadhanam-1986', 'gandhinagar-2nd-street-1986', 'thoovanathumbikal-1987',
  'nadodikkattu-1987', 'oru-cbi-diary-kurippu-1988', 'chithram-1988', 'varavelpu-1989',
  'vadakkunokkiyantram-1989', 'ramji-rao-speaking-1989', 'kireedam-1989', 'oru-vadakkan-veeragatha-1989',
  'boeing-boeing-1985', 'in-harihar-nagar-1990', 'his-highness-abdullah-1990', 'sandesham-1991',
  'kilukkam-1991', 'godfather-1991', 'vietnam-colony-1992', 'manichitrathazhu-1993', 'devasuram-1993',
  'thenmavin-kombath-1994', 'spadikam-1995', 'meesa-madhavan-2002', 'ustad-hotel-2012',
  'drishyam-2013', 'bangalore-days-2014', 'premam-2015', 'maheshinte-prathikaaram-2016',
  'thondimuthalum-driksakshiyum-2017', 'angamaly-diaries-2017', 'kumbalangi-nights-2019',
  'ayyappanum-koshiyum-2020', 'minnal-murali-2021', 'manjummel-boys-2024', 'premalu-2024', 'aavesham-2024'
];

// ---------------------------------------------------------------------------
// the channel · tv on the page after a watch (FL-32)
// ---------------------------------------------------------------------------
// the watcher acts and the schedule reacts. nothing below is a deadline: every
// number shapes a forecast, and silence only slows it. src/channel.js reads them.

// the four kinds a show can air as. rate is the starting pace in episodes a
// night, before any watch is logged; the observed pace takes over from there.
// a float has no pacing duty: it is never steered and airs only as he watches it.
export const TV_KINDS = {
  strip:    { label: 'strip',    rate: 1 },       // daily-ish, the heartbeat
  seasonal: { label: 'seasonal', rate: 3 / 7 },   // prestige, a few nights a week
  weekly:   { label: 'weekly',   rate: 1 / 7 },   // one night each
  float:    { label: 'float',    rate: 0 },       // the bureau · no pacing duty
};
// what an added show airs as when no kind is picked.
export const TV_DEFAULT_KIND = 'seasonal';

// the observed pace reads the last this many nights of logs.
export const TV_PACE_WINDOW = 14;
// this many nights of the kind's rate are blended into the observed pace. a show
// just added airs at its kind's rate; a fortnight of silence slows it to a third
// of that and never to zero, so the forecast refreshes and nothing stops.
export const TV_PACE_PRIOR = 7;
// how far the solver may bend a show's pace, either way, to land finales together.
// 0.5 lets a show air at half to one and a half times its observed pace.
export const TV_FLEX = 0.5;
// finales this many nights apart still count as one convergence.
export const TV_CONVERGE_WINDOW = 3;
// harbors (FL-34): a group is easy when none of its shows lands more than this
// many times sooner or later than its own pace would take it. 1.3 pairs five
// left with five left, keeps them from waiting on ten, and lets a binge that
// brings the ten down to five join them.
export const TV_EASY = 1.3;
// the solver looks this many nights ahead for a convergence. inside it, more
// shows beat an earlier night; past it, only the nearest counts.
export const TV_HORIZON = 42;
// a convergence this close is named finale week.
export const TV_FINALE_WEEK = 7;
// after a finale week lands, this many nights are dark: no episodes are listed.
export const TV_DARK_DAYS = 3;
// how many shows tonight lists. fewer air on a quiet night, and the nearest fill in.
export const TV_LISTINGS_MIN = 2;
export const TV_LISTINGS_MAX = 4;
// the most episodes of one show tonight lists.
export const TV_MAX_PER_NIGHT = 3;
// a finished season with no score shows on the page for this many nights after it
// lands, then rests in the record. a blank field that stays forever reads as a
// debt. a season he scored, loved or noted stays on the page.
export const TV_SEASON_OPEN = 14;

// ---------------------------------------------------------------------------
// the voyage · the picture on the channel (FL-33)
// ---------------------------------------------------------------------------
// one canvas: time runs left to right as water, and each show on the air sails
// its own lane (FL-34, harbors). behind the now-mark, its wake; ahead, its course
// to landfall, one point per episode left. src/voyage.js reads these.

// where the now-mark sits, as a share of the width right of the name gutter.
export const VOYAGE_NOW = 0.3;
// how many nights of wake the space left of the now-mark holds. the course ahead
// uses the same scale at the mark and draws the far nights closer together, so
// every landfall fits before the right edge.
export const VOYAGE_BEHIND = 14;
// the one ambient motion: the sky drifts left this many pixels a second. it runs
// on the clock, so a week away finds it somewhere else.
export const VOYAGE_DRIFT = 2;
// frames a second for the drift. a braid runs at the screen's own rate.
export const VOYAGE_FPS = 20;
// when a log or an add changes the courses, the lines ease to their new places
// over this many milliseconds. nothing else moves.
export const VOYAGE_BRAID_MS = 900;
// a log carries a day and no hour. it is drawn at this share of its night, or at
// the now-mark if that is later. the episodes of one night are this many nights
// apart, so a binge reads as a dive and not a single step.
export const VOYAGE_LOG_AT = 0.75;
export const VOYAGE_BINGE_STEP = 0.12;
// the names sit in a gutter this wide on the left. a phone uses a third of
// its width.
export const VOYAGE_GUTTER = 200;

// the ithaca law (FL-34): a series finale lands alone. nothing else lands within
// this many nights of it, where the pace allows.
export const TV_ITHACA_CLEAR = 1;
