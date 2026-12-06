// map · the app. the expanse.
//
// the map fills the window and three things float over it: the bar at the top,
// the menu at the top right, and the card at the right when a film is chosen. one
// quiet legend line sits at the bottom left. the bar reads a title or a night, and
// a night comes back as three picks standing out on the map itself (FL-22, FL-23).
//
// wireframe pass. system font, hairlines, two inks, grey boxes. direction b owns
// the look of the pages in the menu and has not ruled on this one. this pass moves
// where things sit and leaves the look alone. any colour or type decision made
// here is a violation, not a bonus.

import * as C from '../config.js';
import * as store from '../store.js';
import * as space from '../space.js';
import { rank, gate, whyLine, HELD_OWED } from '../engine.js';
import { parseNight, saidFor } from '../night.js';
import { readLine, titleHits, isTitleWord } from '../read.js';
import { el, clear, wikiUrl, wikiLanded, ebertUrl, nytUrl, fmtRuntime } from '../util.js';
import { status } from '../app.js';

// the three zoom registers, in pixels per space unit.
const FAR = 520;      // below this: clusters, a few anchor labels
const NEAR = 1500;    // above this: one neighbourhood
const ANCHORS = 14;   // how many labels the far register allows
const MIN_SCALE = 60;
const MAX_SCALE = 6000;
// the closest a focus fit zooms. a film whose neighbours sit very near it would
// otherwise fill the window with four dots.
const FOCUS_MAX = 2600;

// the canvas cannot read a css variable, so the app's two inks are repeated
// once, here, and nothing on this surface uses a third. --ink is 16.8 : 1 on the
// paper and --ink-light is 5.5 : 1, so every label clears 4.5 : 1 and every
// hairline clears 3 : 1. the one stroke drawn at less than full ink is the faint
// ring below, and its own number is written beside it.
// a ghost is told apart by a dotted stroke, never by a lighter grey.
const INK = '#1c1b18';
const INK_LIGHT = '#6b675c';
// the paper, under a label, so a line passes under the name and never through it.
// it is the --paper token, not a third ink.
const PAPER = '#fdfcf8';

// the unexplored title: revealed by a click, not brought in. it is told apart by
// size and by a sparser dash, never by a lighter grey, because a lighter grey is
// how a stroke falls under its gate. --ink-light over the paper at this alpha
// measures 3.99 : 1, so the ring clears the 3 : 1 a non-text stroke owes.
const FAINT_ALPHA = 0.85;
const FAINT_DASH = [1, 3];        // sparser than the ghost's [1.6, 1.8]
const GHOST_DASH = [1.6, 1.8];

// the motion budget. new stars draw in on reveal, once. the camera has two moves
// and no third (FL-25): the nudge, when a click would leave the film under a box,
// and the flight, when the bar was asked to go somewhere. both ease in and out.
const REVEAL_MS = 240;
const NUDGE_MS = 500;
const FLIGHT_MS = 1100;
const FONT = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const FONT_BOLD = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';

const $ = id => document.getElementById(id);

// ---------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------
let cam = { x: 0, y: 0, scale: 560 };
let canvas = null;
let g = null;
let barInput = null;
let hover = null;         // node under the pointer
let rowNode = null;       // node of the drop row that has focus, drawn like hover
let focused = null;       // node the card is showing
let region = null;        // { x0, y0, x1, y1 } in space units, while shift-dragging
let frame = null;
// until the camera is moved, the map refits itself to whatever size the window
// settles at. the pane is often still laying out on the first paint.
let touched = false;
let lastSize = '';

// the travel · the stars the last click lit, named until the next click, and the
// films he has stood on this sitting, for backspace. neither rides in the json.
let fresh = new Set();
let freshAt = 0;
let path = [];

// the night. nothing said, nothing gated: all four start empty (FL-24). the
// gates merge across lines, so "solo" after "under 90, group" keeps the 90 minutes
// and swaps the company. each one is a button in the read-back that takes it off.
const gates = { time: null, screen: null, company: null, rewatch: false };
let night = null;
// the bar has three moods. idle · nothing typed, no night. typing · the line has
// changed since the last enter. night · the last enter read a night, or a title
// and the night around it (FL-37), and its picks stand on the map.
let mode = 'idle';
// set while enter hands the focus to the first row, so that focus does not move
// the camera the read has just placed.
let quietFocus = false;
// a pick sent away tonight stays away tonight. one coin per film per sitting, so
// a gate taken off never reshuffles ties (FL-8).
const declined = new Set();
const done = new Set();
// the picks put aside by again, for this sitting. a reload brings them back (FL-37).
const aside = new Set();
// every pick dealt in this sitting. it is written to shown once, and it does not
// sink while he is still looking at it: the sink is for the next sitting, so a
// re-rank after a gate, a rating or a page never reshuffles the night on screen.
const dealt = new Set();
const sink = id => (dealt.has(id) ? 0 : store.shownSink(id));
const coins = new Map();
const coin = m => {
  if (!coins.has(m.id)) coins.set(m.id, Math.random());
  return coins.get(m.id);
};

// ---------------------------------------------------------------------------
// camera
// ---------------------------------------------------------------------------
// the canvas box, read once per paint and once per pointer event. asking the dom
// for it inside the per-node loop is a layout read per node per frame.
let box = { width: 0, height: 0, left: 0, top: 0 };

function syncBox() {
  const r = canvas.getBoundingClientRect();
  box = { width: r.width, height: r.height, left: r.left, top: r.top };
  return box;
}

function toScreen(n) {
  return {
    x: (n.x - cam.x) * cam.scale + box.width / 2,
    y: (n.y - cam.y) * cam.scale + box.height / 2
  };
}

function toSpace(px, py) {
  return {
    x: (px - box.width / 2) / cam.scale + cam.x,
    y: (py - box.height / 2) / cam.scale + cam.y
  };
}

// the floating boxes, in canvas pixels. the canvas fills the window, so these are
// the same numbers the window uses.
const FLOATERS = ['mapbarbox', 'mapcard', 'menubtn', 'menulist', 'maplegend'];

function floaters() {
  const out = [];
  for (const id of FLOATERS) {
    const e = $(id);
    if (!e || e.hidden) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ id, x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
  }
  return out;
}

// the part of the window no floating box covers, as one rectangle. two are tried,
// under the bar and beside it, and the bigger one wins. the camera only ever puts
// what matters inside this, which is how no box ever sits on a pick or on the
// film the card is showing.
function freeRect() {
  const W = box.width, H = box.height, P = 14;
  const f = floaters();
  const get = id => f.find(r => r.id === id) || null;
  const bar = get('mapbarbox'), card = get('mapcard'), legend = get('maplegend');
  // the menu button, and the list under it while it is open, as one box.
  const mb = get('menubtn'), ml = get('menulist');
  const menu = (mb && ml) ? {
    x: Math.min(mb.x, ml.x), y: Math.min(mb.y, ml.y),
    w: Math.max(mb.x + mb.w, ml.x + ml.w) - Math.min(mb.x, ml.x),
    h: Math.max(mb.y + mb.h, ml.y + ml.h) - Math.min(mb.y, ml.y)
  } : mb;
  const sheet = !!card && card.w > W * 0.8;       // the phone's card rises from the bottom
  const right = (card && !sheet) ? card.x - P : W - P;
  let bottom = H - P;
  if (sheet) bottom = Math.min(bottom, card.y - P);
  const cands = [];

  let topA = bar ? bar.y + bar.h + P : P;
  if (menu && menu.x < right) topA = Math.max(topA, menu.y + menu.h + P);
  const botA = legend ? Math.min(bottom, legend.y - P) : bottom;
  cands.push({ x: P, y: topA, w: right - P, h: botA - topA });

  if (bar && !sheet) {
    const x = bar.x + bar.w + P;
    const top = (menu && menu.x < right && menu.x + menu.w > x) ? menu.y + menu.h + P : P;
    // the legend only costs this column the rows it reaches into.
    const bot = (legend && legend.x + legend.w > x) ? Math.min(bottom, legend.y - P) : bottom;
    cands.push({ x, y: top, w: right - x, h: bot - top });
  }
  const ok = cands.filter(c => c.w >= 160 && c.h >= 140).sort((a, b) => b.w * b.h - a.w * a.h);
  if (ok[0]) return ok[0];
  // a small window with everything open: the biggest scrap left beats the whole
  // window, which would put the picks under the boxes.
  const any = cands.filter(c => c.w > 40 && c.h > 40).sort((a, b) => b.w * b.h - a.w * a.h);
  return any[0] || { x: 0, y: 0, w: W, h: H };
}

// ---------------------------------------------------------------------------
// the two moves · the sky holds still (FL-25)
// ---------------------------------------------------------------------------
// a click does not move the camera when the film is on screen and clear of the
// boxes. when it has to move, it pans the least it can: the nudge. the long flight,
// which may zoom out and back in on the way, belongs to the bar alone.
let anim = null;

function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// where the camera is going, which is where it is when nothing is moving.
function camEnd() { return anim ? anim.to : cam; }

// he took the map himself. whatever was moving stops where it is.
function stopMove() { anim = null; }

function moveTo(target, how) {
  touched = true;
  if (!how || how === 'jump' || reducedMotion() || !canvas) { anim = null; cam = target; draw(); return; }
  const from = { ...cam };
  let dip = 1;
  if (how === 'flight') {
    // a trip longer than the window zooms out on the way, so he sees where he went.
    const s = Math.min(from.scale, target.scale);
    const px = Math.hypot(target.x - from.x, target.y - from.y) * s;
    const span = Math.max(box.width, box.height) || 1;
    if (px > span) dip = Math.max(0.25, span / px);
  }
  anim = { from, to: target, t0: performance.now(), dur: how === 'nudge' ? NUDGE_MS : FLIGHT_MS, dip, how };
  draw();
}

// one frame of the move. true while it is still going.
function stepAnim(now) {
  if (!anim) return false;
  const t = Math.min(1, (now - anim.t0) / anim.dur);
  const e = ease(t);
  const { from, to, dip } = anim;
  const ls = Math.log(from.scale) + (Math.log(to.scale) - Math.log(from.scale)) * e;
  cam = {
    x: from.x + (to.x - from.x) * e,
    y: from.y + (to.y - from.y) * e,
    scale: Math.exp(ls) * (1 - (1 - dip) * Math.sin(Math.PI * e))
  };
  if (t >= 1) { cam = { ...to }; anim = null; return false; }
  return true;
}

// the pan that brings every point clear of the window edge and the boxes, as small
// as it can be. null when nothing has to move, which is the usual answer. never a
// zoom: points that cannot all fit at this scale are centred in the free space.
const CLEAR = 24;
function nudgeFor(points) {
  if (!canvas) return null;
  syncBox();
  const base = camEnd();
  const f = floaters();
  const at = p => ({ x: (p.x - base.x) * base.scale + box.width / 2, y: (p.y - base.y) * base.scale + box.height / 2 });
  const clearOf = q => q.x >= CLEAR && q.y >= CLEAR && q.x <= box.width - CLEAR && q.y <= box.height - CLEAR
    && !f.some(r => q.x >= r.x - 8 && q.x <= r.x + r.w + 8 && q.y >= r.y - 8 && q.y <= r.y + r.h + 8);
  const pts = (points || []).filter(Boolean).map(at);
  if (!pts.length || pts.every(clearOf)) return null;
  const fr = freeRect();
  const shift = (lo, hi, a, b) => {
    if (hi - lo > b - a) return (a + b - lo - hi) / 2;
    if (lo < a) return a - lo;
    if (hi > b) return b - hi;
    return 0;
  };
  const xs = pts.map(q => q.x), ys = pts.map(q => q.y);
  // just inside the free space, so a film under the card moves about the card's
  // width at the very most, and less the nearer it sat to the card's edge.
  const M = 10;
  const dx = shift(Math.min(...xs), Math.max(...xs), fr.x + M, fr.x + fr.w - M);
  const dy = shift(Math.min(...ys), Math.max(...ys), fr.y + M, fr.y + fr.h - M);
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return null;
  return { x: base.x - dx / base.scale, y: base.y - dy / base.scale, scale: base.scale };
}

// true when the points fit inside the free space at the scale the camera has.
function fitsNow(points) {
  syncBox();
  const fr = freeRect();
  const s = camEnd().scale;
  const pts = (points || []).filter(Boolean);
  if (pts.length < 2) return true;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  return (Math.max(...xs) - Math.min(...xs)) * s <= fr.w - 2 * CLEAR
    && (Math.max(...ys) - Math.min(...ys)) * s <= fr.h - 2 * CLEAR;
}

// the nudge, for whatever must stay in view. a set too wide for this scale is the
// one case a pan cannot answer, and the camera frames it instead.
// the nudge, for whatever must stay in view. never a zoom: a set too wide for this
// scale keeps the first of them in view, and the rest are where he left them.
function keepInView(points, how = 'nudge') {
  let pts = (points || []).filter(Boolean);
  if (!pts.length) return;
  if (!fitsNow(pts)) pts = pts.slice(0, 1);
  const t = nudgeFor(pts);
  if (t) moveTo(t, how);
}

// put the camera so every node in others sits inside the free rectangle. with a
// centre, that node lands in the middle of it, which is where the card's film
// goes. the room left at the edges is for the labels, which flip to whichever side
// has room. this is the flight's target; only the bar and a region asked for use it.
function frameOn(centre, others, keepTouched, how = 'flight') {
  if (!canvas) return;
  syncBox();
  const fr = freeRect();
  const PX = 96, PY = 30;
  const hw = Math.max(24, fr.w / 2 - PX);
  const hh = Math.max(24, fr.h / 2 - PY);
  const pts = (others || []).filter(Boolean);
  let cx, cy;
  let s = FOCUS_MAX;
  if (centre) {
    cx = centre.x; cy = centre.y;
    for (const o of pts) {
      const dx = Math.abs(o.x - cx), dy = Math.abs(o.y - cy);
      if (dx > 1e-9) s = Math.min(s, hw / dx);
      if (dy > 1e-9) s = Math.min(s, hh / dy);
    }
  } else {
    if (!pts.length) return;
    const xs = pts.map(o => o.x), ys = pts.map(o => o.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
    if (x1 > x0) s = Math.min(s, (2 * hw) / (x1 - x0));
    if (y1 > y0) s = Math.min(s, (2 * hh) / (y1 - y0));
  }
  s = Math.max(MIN_SCALE, Math.min(MAX_SCALE, s));
  const target = {
    scale: s,
    x: cx - (fr.x + fr.w / 2 - box.width / 2) / s,
    y: cy - (fr.y + fr.h / 2 - box.height / 2) / s
  };
  moveTo(target, how);
  if (keepTouched) touched = false;
}

// the whole visible map, in the free rectangle. what is on screen, not what
// exists: fitting the whole shelf would open on a field of fog.
function fitAll(how = 'jump') {
  const seen = space.visibleNodes();
  if (!seen.length || !canvas) return;
  syncBox();
  if (box.width < 40 || box.height < 40) return;
  frameOn(null, seen, true, how);
  touched = false;
}

// a point the words name when no card carries them. same scale rule the night
// box has always used.
function centreOn(p, scale, how = 'flight') {
  syncBox();
  const fr = freeRect();
  moveTo({
    scale,
    x: p.x - (fr.x + fr.w / 2 - box.width / 2) / scale,
    y: p.y - (fr.y + fr.h / 2 - box.height / 2) / scale
  }, how);
}

function zoomAt(px, py, factor) {
  stopMove();
  touched = true;
  const before = toSpace(px, py);
  cam.scale = Math.max(180, Math.min(MAX_SCALE, cam.scale * factor));
  const after = toSpace(px, py);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  draw();
}

// where the camera goes when the bar answers. this is the flight: the card's film
// with its neighbours and the picks, or with no card the picks, around the title
// the line named if it did. everything else that moves the camera is a nudge.
function reframe() {
  const picks = pickNodes();
  if (focused) {
    const near = space.neighbours(focused.id).map(e => e.node);
    frameOn(focused, [...near, ...picks]);
    return;
  }
  if (!night) return;
  if (night.lane && picks.length) { frameOn(null, picks); return; }
  const centre = night.centre && space.isVisible(night.centre) ? night.centre : null;
  if (picks.length) { frameOn(centre, picks); return; }
  if (centre) { frameOn(centre, space.neighbours(centre.id).map(e => e.node)); return; }
  if (night.hits.length) { frameOn(null, night.hits); return; }
}

// after anything floating changes size, check nothing that matters went under it.
// only then does the camera move, and only by the nudge. a pan he made himself is
// left alone otherwise.
function guard() {
  if (!canvas || !space.loaded() || anim) return;
  syncBox();
  const f = floaters();
  // only a keeper a box now sits on. one he panned off the window himself stays off.
  const covered = keepers().filter(n => {
    const p = toScreen(n);
    if (p.x < 0 || p.y < 0 || p.x > box.width || p.y > box.height) return false;
    return f.some(r => p.x >= r.x - 6 && p.x <= r.x + r.w + 6 && p.y >= r.y - 6 && p.y <= r.y + r.h + 6);
  });
  if (covered.length) keepInView(covered);
}

// ---------------------------------------------------------------------------
// drawing
// ---------------------------------------------------------------------------
function reducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function radiusOf(n, st) {
  // size is score and nothing else. a ghost has no score, so it has one size.
  // the far register draws the same sizes smaller, because 237 nodes at full
  // size inside a small fit is one mass, not a set of clusters.
  const zoom = cam.scale < FAR ? 0.58 : 1;
  if (n.score === null) {
    // faint is smaller than a ghost, which is half of how the two are told apart.
    // the dash is the other half. neither one is a lighter grey.
    return ((st || stateOf(n)) === 'faint' ? 2.2 : 3.2) * zoom;
  }
  return (2.6 + Math.max(0, n.score - 5.5) * 1.45) * zoom;
}

// the three states, and the only place they are decided.
// solid · he rated it. dotted · it is in the record and unrated, which is a ghost.
// faint · it is on the unexplored shelf, revealed by a click, not brought in yet.
function stateOf(n) {
  if (n.score !== null) return 'solid';
  if (!n.dormant) return 'dotted';
  const s = store.get();
  return (s && s.movies && s.movies[n.id]) ? 'dotted' : 'faint';
}

function pickNodes() {
  return night ? night.picks.map(p => p.node) : [];
}

// what no floating box may ever cover: the card's film and the picks.
function keepers() {
  return [focused, ...pickNodes()].filter(Boolean);
}

function pickIndex(id) {
  return night ? night.picks.findIndex(p => p.node.id === id) : -1;
}

function freshNodes() {
  return [...fresh].map(id => space.node(id)).filter(n => n && space.isVisible(n));
}

function draw() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = null; paint(); });
}

function paint() {
  if (!canvas) return;
  const moving = stepAnim(performance.now());
  const dpr = window.devicePixelRatio || 1;
  const r = syncBox();
  if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
  }
  const size = r.width + 'x' + r.height;
  if (size !== lastSize) {
    lastSize = size;
    if (!touched) fitAll();
  }

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, r.width, r.height);

  // the one move. a star lit by the last click grows in from nothing, once.
  const since = performance.now() - freshAt;
  const growing = fresh.size > 0 && since < REVEAL_MS && !reducedMotion();
  const t = growing ? since / REVEAL_MS : 1;
  const grow = 1 - Math.pow(1 - t, 3);      // ease-out

  // the fog. an unrevealed title on the shelf is not drawn, so it cannot be
  // hovered, labelled, hit or fitted either: every one of those reads this list.
  const nodes = space.visibleNodes();
  const pad = 60;
  const seen = [];
  for (const n of nodes) {
    const p = toScreen(n);
    if (p.x < -pad || p.y < -pad || p.x > r.width + pad || p.y > r.height + pad) continue;
    seen.push({ n, p, st: stateOf(n) });
  }

  const pickNo = new Map(pickNodes().map((n, i) => [n.id, i + 1]));

  // the card's film and its neighbours, joined, from the middle register in. the
  // camera does not chase them any more (FL-25): a neighbour off screen stays off
  // screen, its line stops at the edge of the open ground, and its name is set
  // there. a click on the name goes to it.
  edgeTags = [];
  if (focused && cam.scale >= FAR && space.isVisible(focused)) {
    g.save();
    g.strokeStyle = INK_LIGHT;
    g.setLineDash([2, 3]);        // dotted, because an edge is secondary to a node
    g.lineWidth = 1;
    const a = toScreen(focused);
    const ground = openGround();
    const within = q => q.x >= ground.x0 && q.x <= ground.x1 && q.y >= ground.y0 && q.y <= ground.y1;
    // the film itself panned out of view by hand: its lines are drawn whole, as
    // before, and no name is set at an edge it is not inside.
    const home = within(a);
    for (const e of space.neighbours(focused.id)) {
      const b = toScreen(e.node);
      const inside = !home || within(b);
      const end = inside ? b : clipTo(a, b, ground);
      if (!end) continue;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(end.x, end.y);
      g.stroke();
      if (!inside) edgeTags.push({ node: e.node, at: end, ground });
    }
    g.restore();
  }

  // the region being dragged out. letting go zooms to it.
  if (region) {
    const a = toScreen({ x: region.x0, y: region.y0 });
    const b = toScreen({ x: region.x1, y: region.y1 });
    g.save();
    g.strokeStyle = INK_LIGHT;
    g.setLineDash([3, 3]);
    g.lineWidth = 1;
    g.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    g.restore();
  }

  for (const { n, p, st } of seen) {
    const isNew = fresh.has(n.id);
    const rad = radiusOf(n, st) * (isNew ? grow : 1);
    const isFocus = focused && focused.id === n.id;
    const lit = isFocus || (hover && hover.id === n.id) || (rowNode && rowNode.id === n.id) || pickNo.has(n.id);

    g.beginPath();
    g.arc(p.x, p.y, rad, 0, Math.PI * 2);
    if (st === 'solid') {
      // solid · a film he has rated
      g.setLineDash([]);
      g.fillStyle = lit ? INK : INK_LIGHT;
      g.fill();
    } else if (st === 'dotted') {
      // dotted · a ghost. an unrated candidate, the tv set, or a star brought in.
      g.setLineDash(GHOST_DASH);
      g.lineWidth = 1.2;
      g.strokeStyle = lit ? INK : INK_LIGHT;
      g.stroke();
      g.setLineDash([]);
    } else {
      // faint · lit by a click, not in the record. a smaller ring with a sparser
      // dash, at an alpha that still clears 3 : 1 once it has grown in.
      g.save();
      g.globalAlpha = FAINT_ALPHA * (isNew ? grow : 1);
      g.setLineDash(FAINT_DASH);
      g.lineWidth = 1.2;
      g.strokeStyle = INK_LIGHT;
      g.stroke();
      g.restore();
      g.setLineDash([]);
    }

    // the love mark. a stroke rising from the node, never a size and never a
    // fill, so love and score stay two axes on screen as well as in the data.
    if (n.love) {
      g.beginPath();
      g.moveTo(p.x, p.y - rad - 1.5);
      g.lineTo(p.x, p.y - rad - 7);
      g.lineWidth = 1.2;
      g.strokeStyle = INK;
      g.stroke();
    }

    // a pick stands out by a heavier ring and its numeral, never by a colour.
    if (pickNo.has(n.id)) {
      g.beginPath();
      g.arc(p.x, p.y, rad + 4.5, 0, Math.PI * 2);
      g.lineWidth = 2.2;
      g.strokeStyle = INK;
      g.stroke();
    }
    if (isFocus) {
      g.beginPath();
      g.arc(p.x, p.y, rad + (pickNo.has(n.id) ? 9 : 4), 0, Math.PI * 2);
      g.lineWidth = 1;
      g.strokeStyle = INK;
      g.stroke();
    }
  }

  paintLabels(seen, r, pickNo);
  paintEdgeTags();
  if (growing || moving) draw();
}

// the ground the map is seen on: the window, less the card at the right or the
// sheet at the bottom. a neighbour's line stops at its edge.
function openGround() {
  const f = floaters();
  const card = f.find(q => q.id === 'mapcard');
  const legend = f.find(q => q.id === 'maplegend');
  const bar = f.find(q => q.id === 'mapbarbox');
  const sheet = !!card && card.w > box.width * 0.8;
  return {
    x0: 8, y0: bar ? bar.y + bar.h + 8 : 8,
    x1: (card && !sheet) ? card.x - 8 : box.width - 8,
    y1: sheet ? card.y - 8 : (legend ? legend.y - 8 : box.height - 8)
  };
}

// where the segment from a (inside) to b leaves the rectangle, or null.
function clipTo(a, b, q) {
  let t = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  if (dx > 0) t = Math.min(t, (q.x1 - a.x) / dx);
  if (dx < 0) t = Math.min(t, (q.x0 - a.x) / dx);
  if (dy > 0) t = Math.min(t, (q.y1 - a.y) / dy);
  if (dy < 0) t = Math.min(t, (q.y0 - a.y) / dy);
  if (!(t > 0)) return null;
  return { x: a.x + dx * t, y: a.y + dy * t };
}

// the names at the edge. each sits just inside the ground, on paper, and is a
// target for a click: its box is kept in edgeTags until the next frame.
let edgeTags = [];
function paintEdgeTags() {
  g.font = FONT;
  g.textBaseline = 'middle';
  for (const t of edgeTags) {
    const label = t.node.title + ' ›';
    const w = g.measureText(label).width;
    const q = t.ground;
    let x = t.at.x + 4, y = t.at.y;
    if (t.at.x >= q.x1 - 1) x = t.at.x - w - 4;
    else if (t.at.x > q.x0 + 1) x = t.at.x - w / 2;
    if (t.at.y <= q.y0 + 1) y = t.at.y + 9;
    else if (t.at.y >= q.y1 - 1) y = t.at.y - 9;
    x = Math.max(q.x0, Math.min(x, q.x1 - w));
    y = Math.max(q.y0 + 7, Math.min(y, q.y1 - 7));
    g.fillStyle = PAPER;
    g.fillRect(x - 3, y - 8, w + 6, 16);
    g.fillStyle = INK;
    g.fillText(label, x, y);
    t.box = { x: x - 3, y: y - 11, w: w + 6, h: 22 };
  }
}

function edgeTagAt(px, py) {
  const t = edgeTags.find(e => e.box && px >= e.box.x && px <= e.box.x + e.box.w && py >= e.box.y && py <= e.box.y + e.box.h);
  return t ? t.node : null;
}

// labels · a label is dropped when it would cover another label or a node, most
// important first. the card's film, the picks, the row or node under the pointer
// and the new stars always get one, and every label flips to the other side of
// its node when it would cross the window edge or slide under a floating box.
let labelBoxes = [];
function paintLabels(seen, r, pickNo) {
  const far = cam.scale < FAR;
  g.textBaseline = 'middle';

  const lead = n => {
    if (focused && focused.id === n.id) return 5;
    if (pickNo.has(n.id)) return 4;
    if ((hover && hover.id === n.id) || (rowNode && rowNode.id === n.id)) return 3;
    if (fresh.has(n.id)) return 2;
    return 0;
  };
  const order = [...seen].sort((a, b) =>
    (lead(b.n) - lead(a.n)) || ((b.n.score === null ? 0 : b.n.score) - (a.n.score === null ? 0 : a.n.score)));

  // every dot on screen is occupied ground before a single label is placed.
  const taken = seen.map(({ n, p, st }) => {
    const rad = radiusOf(n, st) + 2;
    return { x: p.x - rad, y: p.y - rad, w: rad * 2, h: rad * 2 };
  });
  const blocks = floaters();
  const hit = (b, q) => b.x < q.x + q.w && b.x + b.w > q.x && b.y < q.y + q.h && b.y + b.h > q.y;
  const offWindow = b => b.x < 2 || b.x + b.w > r.width - 2 || b.y < 2 || b.y + b.h > r.height - 2;
  const cost = b => (offWindow(b) ? 100 : 0) + (blocks.some(q => hit(b, q)) ? 50 : 0) + (taken.some(q => hit(b, q)) ? 1 : 0);

  let budget = far ? ANCHORS : Infinity;
  labelBoxes = [];
  for (const { n, p, st } of order) {
    const always = lead(n) > 0;
    if (!always && budget <= 0) continue;
    const rad = radiusOf(n, st);
    const no = pickNo.get(n.id);
    g.font = FONT_BOLD;
    const nw = no ? g.measureText(String(no)).width + 5 : 0;
    g.font = FONT;
    const w = nw + g.measureText(n.title).width;
    const right = { x: p.x + rad + (no ? 9 : 5), y: p.y - 7, w, h: 14 };
    const left = { x: p.x - rad - (no ? 9 : 5) - w, y: p.y - 7, w, h: 14 };
    const cr = cost(right), cl = cost(left);
    let label = null;
    if (always) label = cl < cr ? left : right;
    else if (cr === 0) label = right;
    else if (cl === 0) label = left;
    if (!label) continue;
    taken.push(label);
    labelBoxes.push(label);
    if (!always) budget--;
    g.fillStyle = PAPER;
    g.fillRect(label.x - 2, label.y, label.w + 4, label.h);
    // both greys clear 4.5 : 1 on the paper. a ghost is told apart by its dotted
    // dot, not by a lighter label, because a lighter label fails contrast.
    if (no) {
      g.font = FONT_BOLD;
      g.fillStyle = INK;
      g.fillText(String(no), label.x, p.y);
      g.font = FONT;
    }
    g.fillStyle = always ? INK : INK_LIGHT;
    g.fillText(n.title, label.x + nw, p.y);
  }
}

// ---------------------------------------------------------------------------
// hit testing
// ---------------------------------------------------------------------------
// the nearest node within reach, and nothing else. reach is per node because a
// 9.7 draws bigger than a ghost; the winner is decided on distance alone.
function nodeAt(px, py) {
  let best = null;
  let bestD = Infinity;
  for (const n of space.visibleNodes()) {
    const p = toScreen(n);
    const d = Math.hypot(p.x - px, p.y - py);
    if (d <= Math.max(14, radiusOf(n) + 4) && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

// ---------------------------------------------------------------------------
// hover · a name and one line, never on the card's own film
// ---------------------------------------------------------------------------
// the line is the first rows of the same list the card prints, so one film shows
// one set of neighbours. the box goes to whichever corner of the pointer covers
// none of the focused film, its neighbours or the picks.
function drawHover(px, py) {
  const tip = $('maphover');
  if (!tip) return;
  if (!hover || (focused && hover.id === focused.id)) { tip.hidden = true; return; }
  clear(tip);
  tip.hidden = false;
  // the name and one line (FL-25). the line never wraps: a long one is cut.
  tip.append(el('div.wire-line.fhover-name', { text: hover.title + (hover.year ? ' · ' + hover.year : '') }));
  tip.append(el('div.wire-dim.fhover-line', { text: space.neighbourLine(hover.id, 2) }));
  if (px === undefined) return;

  const w = tip.offsetWidth, h = tip.offsetHeight;
  const keep = [focused, ...(focused ? space.neighbours(focused.id).map(e => e.node) : []), ...pickNodes()]
    .filter(Boolean).map(toScreen);
  const blocks = floaters();
  const spots = [
    { x: px + 14, y: py + 14 }, { x: px + 14, y: py - 14 - h },
    { x: px - 14 - w, y: py + 14 }, { x: px - 14 - w, y: py - 14 - h }
  ];
  // a corner that covers a pick or the card's film costs most, then one under a
  // box, then one off the window. the cheapest corner wins, so a crowded screen
  // still never puts the box on a pick when any corner avoids it.
  const cost = s => {
    let c = 0;
    if (s.x < 4 || s.y < 4 || s.x + w > box.width - 4 || s.y + h > box.height - 4) c += 1;
    if (blocks.some(q => s.x < q.x + q.w && s.x + w > q.x && s.y < q.y + q.h && s.y + h > q.y)) c += 10;
    c += 100 * keep.filter(k => k.x >= s.x - 8 && k.x <= s.x + w + 8 && k.y >= s.y - 8 && k.y <= s.y + h + 8).length;
    // a label under the box is a name he cannot read. each one costs.
    c += 5 * labelBoxes.filter(q => s.x < q.x + q.w && s.x + w > q.x && s.y < q.y + q.h && s.y + h > q.y).length;
    return c;
  };
  const spot = spots.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  tip.style.left = Math.max(4, Math.min(spot.x, box.width - w - 4)) + 'px';
  tip.style.top = Math.max(4, Math.min(spot.y, box.height - h - 4)) + 'px';
}

// ---------------------------------------------------------------------------
// the card
// ---------------------------------------------------------------------------
// the wikipedia link lands on the article when the lookup found it, and says
// search when it did not. ebert and the times have no lookup, so they are searches
// and say so (FL-26).
function readLinks(n) {
  const out = [el('a', { href: wikiUrl(n), target: '_blank', rel: 'noopener' },
    wikiLanded(n) ? 'wikipedia · o' : 'wikipedia · search · o')];
  if (n.year && n.year <= C.EBERT_LAST_YEAR) {
    out.push(el('a', { href: ebertUrl(n), target: '_blank', rel: 'noopener' }, 'ebert · search'));
  }
  out.push(el('a', { href: nytUrl(n), target: '_blank', rel: 'noopener' }, 'nyt · search'));
  return el('div.wire-links', {}, out);
}

// what the night was, for a rating saved from it and for the record of a pick.
function nightCtx() {
  return {
    time: gates.time, screen: gates.screen, company: gates.company,
    register: gates.rewatch ? 'comfort_rewatch' : null
  };
}

function rated(id) {
  const r = store.ratingFor(id);
  return !!r && r.score !== null && r.score !== undefined;
}

// the FL-5 row. it opens showing what the record already says: eleven titles are
// loved and never scored, and a toggle that opened unpressed on one of those
// turned a save into an erasure. the night's gates travel with the rating as its
// company and screen, as they did from tonight; a gate never said is null.
// a rated film opens with his score, his love and his note in the row, so the card
// reads as a film he has seen, and a new number is a revision of the old (FL-25).
function scoreRow(n) {
  const had = store.ratingFor(n.id);
  const held = had && had.score !== null && had.score !== undefined;
  const score = el('input#cardscore.wire-in.wire-scorein', {
    type: 'text', inputmode: 'decimal', placeholder: held ? '' : 'score',
    value: held ? Number(had.score).toFixed(1) : '',
    'aria-label': 'score for ' + n.title
  });
  const note = el('input.wire-in.wire-notein', {
    type: 'text', placeholder: 'one line about it', 'aria-label': 'comment on ' + n.title,
    value: (had && had.note) || ''
  });
  const love = el('button.wire-chip', {
    type: 'button', 'aria-pressed': (had && had.love) ? 'true' : 'false',
    onclick: () => love.setAttribute('aria-pressed',
      love.getAttribute('aria-pressed') === 'true' ? 'false' : 'true')
  }, 'loved it');

  const save = () => {
    if (!store.movie(n.id)) { status('bring it in first.'); return; }
    const raw = score.value.trim();
    const loved = love.getAttribute('aria-pressed') === 'true';
    const v = raw === '' ? null : Number(raw);
    if (raw !== '' && (isNaN(v) || v < 0 || v > 10)) { status('score runs 0 to 10.'); score.focus(); return; }
    if (v === null && !loved && !note.value.trim()) {
      status('a score, a love, or a line. one of the three.'); score.focus(); return;
    }
    const ctx = nightCtx();
    const wasPick = pickIndex(n.id) >= 0;
    const before = held ? had.score : null;
    store.logRating({
      movie_id: n.id,
      score: v === null ? null : Math.round(v * 10) / 10,
      love: loved,
      company: ctx.company,
      screen: ctx.screen,
      note: note.value.trim() || null
    });
    space.refreshNode(n.id);
    if (wasPick) {
      store.recordRec(n.id, ctx, 'watched');
      done.add(n.id);
      rankNight();
      drawDrop();
      keepInView(keepers());
    }
    drawCard();
    drawLegend();
    draw();
    const moved = before !== null && v !== null && Math.round(v * 10) / 10 !== before;
    status('logged ' + n.title + (v === null ? '' : ' · ' + v.toFixed(1)) + (moved ? ', was ' + before.toFixed(1) : ''));
  };

  [score, note].forEach(f => f.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); save(); }
  }));

  return el('div.wire-scorerow', {}, score, love, note,
    el('button.wire-btn', { type: 'button', onclick: save }, 'save'));
}

// the runtime, typed where the film stands, folded behind the words that say it
// is owed. a wrong runtime clears a hard time gate in silence while an owed one
// fails it, which is why the field says where the number comes from and nothing
// here guesses one.
function runtimeFold(n) {
  const input = el('input.wire-in.wire-runtimein', {
    type: 'number', min: '1', max: '600', step: '1', inputmode: 'numeric',
    placeholder: 'as printed on wikipedia', 'aria-label': 'runtime in minutes'
  });
  const save = () => {
    const raw = input.value.trim();
    if (!raw) { status('type the runtime in minutes, or leave it owed.'); input.focus(); return; }
    if (!store.setRuntime(n.id, raw)) {
      status('a runtime is whole minutes, 1 to 600.'); input.focus(); return;
    }
    // a runtime can change which films clear a timed night.
    if (night) { rankNight(); drawDrop(); }
    drawCard();
    status(n.title.toLowerCase() + ' · ' + fmtRuntime(store.movie(n.id).runtime_min));
  };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); save(); }
  });
  const body = el('div.wire-runtime', { hidden: true }, input,
    el('button.wire-btn', { type: 'button', onclick: save }, 'save'));
  const toggle = el('button.wire-btn', {
    type: 'button', 'aria-expanded': 'false',
    onclick: () => {
      body.hidden = !body.hidden;
      toggle.setAttribute('aria-expanded', body.hidden ? 'false' : 'true');
      if (!body.hidden) input.focus();
    }
  }, 'runtime owed');
  return el('div.wire-fold', {}, toggle, body);
}

// where the facts on the card came from, in one quiet line. the seed was typed by
// hand, the new lanes were checked against their articles, the older shelf is from
// memory, and a fact filled by the lookup says wikidata and the day (FL-26).
function provenance(n, f) {
  const filled = f && f.facts ? Object.keys(f.facts) : [];
  const names = { runtime_min: 'runtime', director: 'director' };
  const from = filled.length
    ? filled.map(k => names[k] || k).join(' and ') + ' from wikidata, ' + fmtDay(store.LINKS_DATE)
    : null;
  let base;
  const meta = n.dormant ? {} : store.metaFor(n.title, n.year);
  if (meta.src === 'shelf') base = 'director and cast from memory, carried over from the shelf';
  else if (meta.src === 'looked up') base = 'year read off its wikipedia article';
  else if (!n.dormant) base = 'typed by hand';
  else if (n.ysrc || n.dsrc) {
    // a row that came back after the check dropped it (FL-29): the year is wikidata's,
    // or the article's own where wikidata has none, and the card says which. the day
    // is the links run's, so a row checked after it (Moonstruck, FL-36) carries none.
    const day = store.linkFor(n.id) ? ', ' + fmtDay(store.LINKS_DATE) : '';
    base = (n.ysrc === 'article' ? 'year read off its wikipedia article' : 'year from wikidata' + day) +
      (n.dsrc === 'article' ? ' · director read off its wikipedia article'
        : n.dsrc === 'wikidata' ? ' · director from wikidata'
        : ' · director and language checked against wikipedia');
  }
  else if (n.lane === 'malayalam' || n.lane === 'indian') base = 'year, director and language checked against wikipedia, ' + fmtDay(store.LINKS_DATE);
  else {
    const l = store.linkFor(n.id);
    base = (l && l.y === n.year) ? 'year from memory, and its wikipedia article agrees' : 'year and director from memory, unverified';
  }
  return from ? base + ' · ' + from : base;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function fmtDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] : 'date owed';
}

// the way back from a promotion. the title leaves the record and the star stays
// lit, so it drops to faint exactly where he found it.
function putBack(n) {
  if (!store.demote(n.id)) {
    status('that one carries more than a title now. it stays in the record.');
    return;
  }
  space.refreshNode(n.id);
  drawCard();
  draw();
  status('put ' + n.title.toLowerCase() + ' back on the shelf');
}

function nameList(rows) {
  const list = el('ul.wire-list', {});
  for (const e of rows) {
    const m = e.node;
    list.append(el('li', {},
      el('button.wire-a', { type: 'button', onclick: () => openNode(m) }, m.title),
      el('span.wire-dim', { text: ' · ' + m.score.toFixed(1) })));
  }
  return list;
}

// the pick actions. they sit on a pick's card, with the keys they had on tonight.
function pickActs(n) {
  const reason = el('div.wire-reason', { hidden: true });
  const acts = el('div.wire-acts', {},
    el('button.wire-btn', { type: 'button', onclick: () => act(n, 'watch') }, 'watch it · w'),
    el('button.wire-btn', { type: 'button', onclick: () => act(n, 'not') }, 'not tonight · n'),
    el('button.wire-btn', { type: 'button', onclick: () => act(n, 'never') }, 'never · x'));
  return el('div', {}, acts, reason);
}

function act(n, what) {
  if (pickIndex(n.id) < 0) return;
  const ctx = nightCtx();
  // a pick from the shelf enters the record when he says he is watching it, and
  // the card redraws with the row to score it in. "never" waits for its save.
  if (what === 'watch' && !store.movie(n.id)) {
    if (!store.promote(n.id)) return;
    space.refreshNode(n.id);
    drawCard();
    draw();
  }
  if (what === 'watch') {
    store.markPending(n.id, ctx);
    store.recordRec(n.id, ctx, 'watched_pending');
    const box = $('cardscore');
    if (box) { box.focus(); box.scrollIntoView({ block: 'nearest' }); }
    status(n.title + ' is on. score it here when it ends.');
    return;
  }
  if (what === 'not') {
    declined.add(n.id);
    store.recordRec(n.id, ctx, 'declined');
    sendAway(n.title.toLowerCase() + ' kept for another night. the next one is up.');
    return;
  }
  if (what === 'never') {
    const box = document.querySelector('#mapcard .wire-reason');
    if (!box) return;
    clear(box);
    box.hidden = false;
    const input = el('input.wire-in', {
      type: 'text', placeholder: 'why never? this is taste data.', 'aria-label': 'why never'
    });
    const save = () => {
      if (!store.movie(n.id)) {
        if (!store.promote(n.id)) return;
        space.refreshNode(n.id);
      }
      store.suppress(n.id, input.value.trim() || null);
      store.recordRec(n.id, ctx, 'suppressed');
      sendAway(n.title.toLowerCase() + ' will not come back.');
    };
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
      // esc here puts the question away and leaves the card open.
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); box.hidden = true; }
    });
    box.append(input, el('button.wire-btn', { type: 'button', onclick: save }, 'save'));
    input.focus();
  }
}

// a pick he sends away is replaced by the next one in the ranking.
function sendAway(line) {
  closeCard();
  rankNight();
  drawDrop();
  keepInView(keepers());
  const first = document.querySelector('#mapdrop .frow');
  if (first) first.focus({ preventScroll: true });
  else if (barInput) barInput.focus();
  status(line);
}

function drawCard() {
  const card = $('mapcard');
  if (!card) return;
  const body = $('mapcardbody');
  clear(body);
  // on a phone the card is a sheet over the bottom half, so the drop folds away
  // while it is open and the map keeps the middle of the screen.
  const wrap = $('expanse');
  if (wrap) wrap.classList.toggle('card-open', !!focused);
  if (!focused) { card.hidden = true; return; }
  card.hidden = false;

  const n = focused;
  const st = stateOf(n);
  const m = store.movie(n.id);      // null while the star is still on the shelf
  const at = pickIndex(n.id);

  body.append(el('div.fcard-head', {},
    el('h3.wire-h', { text: n.title }),
    el('button.wire-btn', { type: 'button', onclick: () => { closeCard(); if (barInput) barInput.focus(); } }, 'close · esc')));
  if (at >= 0) body.append(el('p.wire-dim', { text: 'pick ' + (at + 1) + ' of ' + night.picks.length }));

  // the record wins over the file on the runtime. space.json was built before he
  // typed one, so reading the node alone would keep saying owed after he answered.
  // a title still on the shelf reads its facts off the shelf row and the lookup.
  const f = m || store.shelfMovie(n.id);
  const runtime = (f && f.runtime_min) || n.runtime_min;
  const director = (f && f.director) || n.director;
  const lang = n.lang || (f && f.lang);
  body.append(el('p.wire-meta', {
    text: [n.year ? String(n.year) : 'year owed',
      runtime ? fmtRuntime(runtime) : 'runtime owed',
      director ? director.toLowerCase() : 'director owed',
      lang,
      n.tv ? 'tv, not a movie night' : null].filter(Boolean).join(' · ')
  }));
  body.append(el('p.wire-dim', { text: provenance(n, f) }));
  if (st === 'faint') body.append(el('p.wire-line', { text: 'from the unexplored shelf · ' + (n.lane || 'lane owed') }));

  // the hook and the tone line are never drawn: he reads nothing about a plot
  // before he picks (FL-37). the fields stay in the data.
  body.append(readLinks(n));

  if (at >= 0) body.append(pickActs(n));
  if (st === 'faint') {
    body.append(el('div.wire-acts', {},
      el('button.wire-btn', { type: 'button', onclick: () => bringIn(n) }, 'bring it in · enter')));
  }

  const ratedRows = space.ratedNeighbours(n.id, space.RATED_SHOWN);
  if (ratedRows.length) {
    body.append(el('h4.wire-h4', { text: 'nearest you have rated' }));
    body.append(nameList(ratedRows));
  } else {
    body.append(el('p.wire-dim', { text: 'no rated film sits near it' }));
  }

  if (st !== 'faint') {
    if (st !== 'solid' && n.love) body.append(el('p.wire-line', { text: 'loved, never scored' }));
    // his rating, filled in and his to change. the score before this one is kept
    // and shown as one quiet line (FL-25).
    body.append(el('h4.wire-h4', { text: st === 'solid' ? 'your rating' : 'seen it' }));
    body.append(scoreRow(n));
    const was = store.wasScore(n.id);
    if (was !== null) body.append(el('p.wire-dim', { text: 'was ' + was.toFixed(1) }));
    // a promotion he has not written anything on can be undone. once it carries a
    // rating, a watchlist row or a suppression, the button is gone and store.demote
    // refuses anyway, because deleting the title would orphan the fact.
    if (m && m.metadata_source === 'catalog' && !store.ratingFor(n.id)) {
      body.append(el('div.wire-acts', {},
        el('button.wire-btn', { type: 'button', onclick: () => putBack(n) }, 'put it back on the shelf')));
    }
  }

  if (m && !m.runtime_min) body.append(runtimeFold(n));
}

// ---------------------------------------------------------------------------
// the travel · a click lights the shelf around what it opened
// ---------------------------------------------------------------------------
// every node carries the nearest titles on the unexplored shelf. opening one lights
// the first few of those that are still dark. exploration only ever grows, and it
// is saved, so the fog he has burned off is his and rides in the export.
function ignite(n) {
  const dark = space.darkNeighbours(n.id)
    .filter(e => !space.isVisible(e.node))
    .slice(0, C.REVEAL_K)
    .map(e => e.node.id);
  if (!dark.length) return 0;
  store.reveal(dark);
  fresh = new Set(dark);
  freshAt = performance.now();
  drawLegend();
  return dark.length;
}

function pushPath(id) {
  if (id && path[path.length - 1] !== id) path.push(id);
  if (path.length > 200) path = path.slice(-200);
}

// the card opens on a film. from a click the sky holds still: the camera moves
// only if the film would sit under a box or off the window, and then by the least
// pan that clears it. from the bar it flies (FL-25).
function focusNode(n, how = 'nudge') {
  if (!n) return;
  // a pick opened is a pick not passed over, so it stops sinking (FL-37).
  if (pickIndex(n.id) >= 0) store.openedShown(n.id);
  if (focused && focused.id !== n.id) pushPath(focused.id);
  focused = n;
  hover = null;
  drawHover();
  drawCard();
  if (how === 'flight') reframe();
  else { const t = nudgeFor([n]); if (t) moveTo(t, 'nudge'); else draw(); }
}

function closeCard() {
  if (!focused) return;
  pushPath(focused.id);
  focused = null;
  drawCard();
  draw();
  // on a phone the drop comes back when the card goes, and can land on the picks.
  guard();
}

// backspace · one film back along the trail of this sitting.
function back() {
  while (path.length) {
    const n = space.node(path.pop());
    if (n && space.isVisible(n) && (!focused || focused.id !== n.id)) {
      focused = n;
      hover = null;
      drawHover();
      drawCard();
      { const t = nudgeFor([n]); if (t) moveTo(t, 'nudge'); else draw(); }
      return;
    }
  }
  status('nothing to go back to.');
}

// a faint star becomes a ghost in the record, and lights its own neighbours in turn.
function bringIn(n) {
  const m = store.promote(n.id);
  if (!m) { status('that title is not on the shelf.'); return; }
  space.refreshNode(n.id);
  fresh = new Set();
  const lit = ignite(n);
  drawLegend();
  focusNode(n);
  status('brought in ' + m.title.toLowerCase() + (lit ? ' · ' + lit + ' more lit up' : ''));
}

// one click, one rule: open it, and light what is dark next to it. a faint star is
// the exception, because opening it is what brings it in.
function openNode(n) {
  fresh = new Set();
  if (stateOf(n) === 'faint') { bringIn(n); return; }
  ignite(n);
  drawLegend();
  focusNode(n);
}

// a title found by the bar. the bar reaches through the fog: a title never
// revealed is lit by being found, and its card opens with the one button that
// brings it in. finding a title never brings it in by itself.
function openFound(n) {
  if (!space.isVisible(n)) store.reveal([n.id]);
  fresh = new Set();
  if (stateOf(n) !== 'faint') ignite(n);
  drawLegend();
  focusNode(n, 'flight');
}

function openPick(i) {
  if (!night || !night.picks[i]) return;
  const n = night.picks[i].node;
  fresh = new Set();
  focusNode(n);
}

// ---------------------------------------------------------------------------
// the night · what the bar read, ranked on the map
// ---------------------------------------------------------------------------
// nodes whose centre is inside the window right now.
function onScreen() {
  syncBox();
  return space.visibleNodes().filter(n => {
    const p = toScreen(n);
    return p.x >= 0 && p.y >= 0 && p.x <= box.width && p.y <= box.height;
  }).map(n => n.id);
}

// a film, its neighbours and theirs. "more like the prestige" ranks here.
function ring(id) {
  return space.expand(space.expand([id])).filter(x => x !== id);
}

// the phrase he refused, and the gate it names. "not on the laptop" after the
// laptop was set takes the laptop off; before, it sets nothing.
function refusedGate(phrase) {
  const p = phrase.replace(/^not /, '');
  for (const axis of ['time', 'screen', 'company', 'rewatch']) {
    for (const [key, list] of Object.entries(C.NIGHT_WORDS[axis] || {})) {
      if (list.includes(p)) return { axis, key };
    }
  }
  return null;
}

// a lane named in the line, and whether the line asks where to start in it. the
// phrases are cut out of what the match reads, so "start" is not written down as a word nobody knows.
function laneIn(text) {
  let rest = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
  let lane = null;
  for (const [key, words] of Object.entries(C.LANE_WORDS)) {
    for (const w of [...words].sort((a, b) => b.length - a.length)) {
      if (rest.includes(' ' + w + ' ')) { lane = key; rest = rest.split(' ' + w + ' ').join(' '); }
    }
  }
  let start = false;
  if (lane) {
    for (const w of [...C.START_WORDS].sort((a, b) => b.length - a.length)) {
      if (rest.includes(' ' + w + ' ')) { start = true; rest = rest.split(' ' + w + ' ').join(' '); }
    }
  }
  return { lane, start, rest: rest.trim() };
}

function readNight(reading, raw) {
  const named = laneIn(reading.rest);
  if (named.lane) reading = { ...reading, rest: named.rest };
  const parsed = parseNight(reading.rest);
  // time, screen and company carry over from the last line, as FL-14 built: "solo"
  // after "under 90, group" keeps the 90 minutes. rewatch does not. it was a
  // register, and a register never carried over, so it holds only for the line
  // that says it.
  for (const key of ['time', 'screen', 'company']) {
    if (parsed.gates[key]) gates[key] = parsed.gates[key];
  }
  gates.rewatch = !!parsed.gates.rewatch;
  // a refusal is read last, so it wins inside its own line too: "solo, not solo"
  // sets nothing, and "not on the laptop" after "laptop" takes the laptop off.
  const off = [];
  for (const phrase of parsed.used.filter(p => p.indexOf('not ') === 0)) {
    const hit = refusedGate(phrase);
    if (!hit) continue;
    if (hit.axis === 'rewatch' ? gates.rewatch : gates[hit.axis] === hit.key) {
      if (hit.axis === 'rewatch') gates.rewatch = false; else gates[hit.axis] = null;
      off.push(phrase);
    }
  }

  // the rewatch words are a gate here and are not sent to the match. every other
  // register is only words, and they go to the match as they always did (FL-10).
  const words = [parsed.rest, saidFor(parsed, 'register').join(' ')].filter(Boolean).join(' ').trim();

  night = {
    typed: raw, centre: reading.centre, liked: reading.liked, words,
    refused: parsed.used.filter(p => p.indexOf('not ') === 0), off,
    titleWords: [], said: [], unknown: [], unplaced: [], hits: [], place: null,
    pool: [], primary: null, source: '', picks: [], held: 0,
    lane: named.lane, start: named.start, lit: 0
  };
  declined.clear();
  done.clear();

  // a title named inside the line is found the way the bar finds any title,
  // through the fog: lit if it was dark, never brought in.
  if (night.centre && !space.isVisible(night.centre)) {
    store.reveal([night.centre.id]);
    night.centreNew = true;
  }

  // a lane named: the whole lane is in the running, the shelf included, and the
  // rest of the words order it. the fog holds: only the picks are lit (FL-26).
  if (night.lane) {
    const all = space.nodes().filter(n => (n.lane === night.lane || n.lang === night.lane) && !n.tv);
    const set = night.start ? all.filter(n => n.start) : all;
    night.pool = set.map(n => n.id);
    const m2 = words ? space.match(words, 5000, set) : null;
    if (m2 && m2.said.length) {
      night.said = m2.said;
      for (const x of m2.said) if (!x.known) { night.unknown.push(x.word); store.noteMiss(x.word, raw); }
      night.primary = m2.hits.filter(h => h.why.length).map(h => h.node.id);
    }
    night.source = night.start
      ? 'where to start in ' + night.lane + ' · ' + set.length + ' marked'
      : 'the ' + night.lane + ' lane · ' + set.length + ' titles';
    rankNight();
    mode = 'night';
    drawDrop();
    reframe();
    drawCard();
    drawLegend();
    draw();
    return;
  }

  // a line of small words only ("get out, solo") has nothing for the match, and
  // reads as gates alone.
  const m = words ? space.match(words, 5000) : null;
  // a title made only of small words is read as those words, and said so.
  for (const w of reading.titleWords || []) if (w.includes(' ')) night.titleWords.push(w);
  if (m && m.said.length) {
    night.said = m.said;
    night.unplaced = m.unplaced;
    night.place = m.place;
    // a word nothing understood is written into the record for the next session,
    // unless it is the name of a film: "whiplash" is not a gap in the lexicon.
    for (const s of m.said) {
      const title = !s.as && isTitleWord(s.word, space.nodes());
      // "heat, under 90" reads heat as a word, because it is one here. when the
      // app knows the word only as a title, the read-back says how to ask for
      // the film. a word the lexicon holds ("war", "heist") needs no such line.
      if (s.known) {
        if (title && !space.isWord(s.word)) night.titleWords.push(s.word);
        continue;
      }
      if (title) { night.titleWords.push(s.word); continue; }
      night.unknown.push(s.word);
      store.noteMiss(s.word, raw);
    }
  }

  // the sky search (FL-37). the title's 32 numbers and the numbers of every word
  // that has them make one query, and the night is dealt from the whole sky by
  // distance. a line with neither falls through to the fixed lists below.
  const q = skyQuery(night.centre, night.said);
  if (q) {
    // the facets are matched across the whole sky, fog and all, as the search is.
    // a word with numbers pulls its carriers a little nearer. a word without them,
    // or one that names a language, keeps its facet match: only the films that
    // carry it are in the running, when any do.
    const all = space.nodes();
    const wide = words ? space.match(words, 5000, all) : null;
    const pull = new Map((wide ? wide.hits : []).map(h => [h.node.id, C.SKY_FACET_PULL * (h.words || 0)]));
    let must = null;
    for (const s of night.said) {
      if (!s.known || (space.wordVector(s.forms) && !space.isLanguage(s.forms))) continue;
      const carry = new Set(space.match(s.forms.join(' '), 5000, all).hits.map(h => h.node.id));
      if (!carry.size) continue;
      must = must ? new Set([...must].filter(id => carry.has(id))) : carry;
    }
    // two such words no film carries together are read as no filter at all.
    night.sky = { q, deal: 0, pull, must: must && must.size ? must : null };
    night.source = night.centre ? 'around ' + night.centre.title.toLowerCase() : '';
  } else if (m && m.said.length) {
    if (night.centre) {
      // a space with no numbers · the films that carry the words, nearest heat
      // first. the rest of heat's neighbourhood fills in behind them when the
      // gates leave fewer than three.
      const c = night.centre;
      const far = h => Math.hypot(h.node.x - c.x, h.node.y - c.y);
      const strong = m.hits.filter(h => h.why.length && h.node.id !== c.id);
      const any = m.hits.filter(h => h.node.id !== c.id);
      night.primary = (strong.length ? strong : any).sort((a, b) => far(a) - far(b))
        .map(h => h.node.id);
      night.pool = ring(c.id);
      night.source = 'around ' + c.title.toLowerCase();
    } else if (m.hits.length) {
      const top = m.hits.slice(0, 10);
      night.hits = top.map(h => h.node);
      night.pool = space.expand(top.map(h => h.node.id));
      night.source = 'around the ' + top.length + ' titles that carry those words';
    } else if (m.place) {
      // no card carries the words, but they have a place of their own in the
      // scored space (FL-20). the camera goes there and the night is what it sees.
      centreOn(m.place, Math.max(cam.scale, 900));
      night.pool = onScreen();
      night.source = 'no card carries those words, so from the ' + night.pool.length + ' titles around where they sit';
    }
  } else if (night.centre) {
    night.pool = ring(night.centre.id);
    night.source = 'around ' + night.centre.title.toLowerCase();
  } else {
    // nothing but gates: the night is ranked from what the map is showing.
    night.pool = onScreen();
    night.source = 'from the ' + night.pool.length + ' titles on screen';
  }

  rankNight();
  mode = 'night';
  drawDrop();
  reframe();
  drawCard();
  drawLegend();
  draw();
}

// the engine ranks the neighbourhood. the register lift is off and the gates are
// on (FL-10). on a rewatch night only films he has scored are in the running, and
// the engine's own floor keeps the ones under 8.5 out.
function rankNight() {
  if (!night) return;
  let state = store.get();
  const sky = night.sky ? skyList() : null;
  // a lane night and a sky night rank the shelf too. the engine is handed a copy of
  // the record with the shelf rows beside it; nothing is written into the record.
  if (night.lane || sky) {
    const extra = {};
    for (const id of (sky ? sky.map(e => e.node.id) : night.pool)) {
      if (!state.movies[id]) { const m = store.shelfMovie(id); if (m) extra[id] = m; }
    }
    state = { ...state, movies: { ...state.movies, ...extra } };
  }
  const eligible = id => !!state.movies[id] && !declined.has(id) && !done.has(id) && !aside.has(id)
    && !(night.centre && id === night.centre.id)
    && (!gates.rewatch || rated(id));
  // a pick he was shown and passed over sinks a little for a few days (FL-37).
  const ctx = { ...nightCtx(), bypass_register: true, sink };
  let picks = [];
  if (sky) picks = dealSky(sky, state, eligible, ctx);
  else {
    const take = ids => {
      const pool = ids.filter(id => eligible(id) && !picks.some(p => p.movie.id === id));
      if (!pool.length || picks.length >= C.PICK_COUNT) return;
      for (const p of rank({ ...ctx, pool }, state, coin).picks) {
        if (picks.length < C.PICK_COUNT) picks.push(p);
      }
    };
    // words said near a title rank first, then the rest of the neighbourhood. the
    // twelve nearest that could be offered at all are ranked; a film already seen,
    // on the never list or waiting for a score is passed over before the count.
    if (night.primary && night.primary.length) {
      const open = id => eligible(id) && !store.isSuppressed(id) && !store.isPending(id)
        && !state.movies[id].tv && (gates.rewatch || !rated(id));
      take(night.primary.filter(open).slice(0, 12));
    }
    take(night.pool);
    const all = night.pool.filter(eligible);
    night.held = all.length ? (rank({ ...ctx, pool: all }, state, coin).dropped[HELD_OWED] || 0) : 0;
    night.eligible = all.length;
  }
  night.picks = picks
    .map(p => ({ node: space.node(p.movie.id), movie: p.movie, why: p.why }))
    .filter(p => p.node);
  // a pick still on the shelf is lit, the way a title found by the bar is lit.
  // it is never brought in by being offered.
  const dark = night.picks.map(p => p.node).filter(n => !space.isVisible(n)).map(n => n.id);
  if (dark.length) { night.lit += dark.length; store.reveal(dark); }
  // every pick dealt is written down once, and opening it takes it off again
  // (FL-37). a pick already dealt this sitting is not written a second time, so
  // one he opened stays off.
  const newly = night.picks.map(p => p.node.id).filter(id => !dealt.has(id));
  newly.forEach(id => dealt.add(id));
  store.noteShown(newly);
  // the card of a film that just stopped being a pick loses its pick buttons.
  if (focused) drawCard();
  draw();
}

// the query for the sky search: the centre's 32 numbers and each scored word's,
// weighted. null when the space has no numbers, when the centre has none, or when
// nothing in the line has any; the night then reads as it did before FL-37.
function skyQuery(centre, said) {
  if (!space.hasScores()) return null;
  const parts = [];
  if (centre) {
    const v = space.filmVector(centre.id);
    if (!v) return null;
    parts.push([v, C.SKY_TITLE_WEIGHT]);
  }
  for (const s of said || []) {
    if (!s.known) continue;
    const v = space.wordVector(s.as ? [s.as] : s.forms);
    if (v) parts.push([v, C.SKY_WORD_WEIGHT]);
  }
  return space.blend(parts);
}

// every scored film in the sky by distance to the query, with the films that carry
// a typed word's facet, tag, lane or language pulled nearer by word, and only the
// carriers of a word with no numbers when it has any. the centre and what again
// put aside are not in it.
function skyList() {
  const skip = new Set(aside);
  if (night.centre) skip.add(night.centre.id);
  let list = space.sky(night.sky.q, skip);
  if (night.sky.must) list = list.filter(e => night.sky.must.has(e.node.id));
  if (night.sky.pull.size) {
    for (const e of list) {
      const w = night.sky.pull.get(e.node.id);
      if (w) e.d -= w;
    }
    list.sort((a, b) => a.d - b.d);
  }
  return list;
}

// the band edges over n films, nearest first: the first band holds SKY_BAND_FIRST,
// and each after it SKY_BAND_GROWTH times the one before.
function bandEdges(n) {
  const edges = [0];
  let size = C.SKY_BAND_FIRST;
  while (edges[edges.length - 1] < n) {
    edges.push(Math.min(n, edges[edges.length - 1] + Math.max(1, Math.round(size))));
    size *= C.SKY_BAND_GROWTH;
  }
  return edges;
}

// three picks at three distances (FL-37). the films that pass the gates are cut
// into bands by distance; deal k takes one pick from each of bands k, k+1 and k+2,
// his taste choosing inside each, tempered by SKY_NEAR_WEIGHT so the band's nearer
// films hold their own. a pick that sits closer to an earlier pick than the floor
// is passed over; a band with nothing far enough reaches into the next.
function dealSky(list, state, eligible, ctx) {
  const passing = list.filter(e => eligible(e.node.id) && !gate(state.movies[e.node.id], state, ctx));
  const dOf = new Map(passing.map(e => [e.node.id, e.d]));
  const choose = ids => {
    const lo = dOf.get(ids[0]), hi = dOf.get(ids[ids.length - 1]);
    const near = id => (hi > lo ? (dOf.get(id) - lo) / (hi - lo) : 0);
    return rank({ ...ctx, pool: ids }, state, coin).order
      .map(o => ({ o, v: o.value - C.SKY_NEAR_WEIGHT * near(o.movie.id) }))
      .sort((a, b) => b.v - a.v || b.o.coin - a.o.coin)
      .map(x => x.o);
  };
  night.pool = list.map(e => e.node.id);
  const edges = bandEdges(passing.length);
  night.sky.bands = edges.length - 1;
  // a film the gates alone keep out still counts as in the running, so an empty
  // deal reads as the gates working, not as an empty record.
  night.eligible = list.filter(e => eligible(e.node.id)).length;
  const chosen = [];
  let reach = 0;
  const k = night.sky.deal;
  // a pick still on screen keeps its slot while it still clears the gates, so a
  // "not tonight" on pick 2 replaces pick 2 and nothing else.
  const was = night.sky.slotsDeal === k ? (night.sky.slots || []) : [];
  const ok = new Set(passing.map(e => e.node.id));
  const slots = [];
  for (let b = k; b < k + C.PICK_COUNT && b < edges.length - 1; b++) {
    const keep = was[b - k];
    if (keep && ok.has(keep) && !chosen.some(c => c.movie.id === keep)) {
      const s = rank({ ...ctx, pool: [keep] }, state, coin).order[0];
      if (s) { chosen.push(s); slots.push(keep); continue; }
    }
    slots.push(null);
    for (const end of [edges[b + 1], edges[Math.min(b + 2, edges.length - 1)]]) {
      const band = passing.slice(edges[b], end).map(e => e.node.id)
        .filter(id => !chosen.some(c => c.movie.id === id));
      reach = Math.max(reach, end);
      if (!band.length) continue;
      const s = choose(band).find(o => chosen.every(c => {
        const d = space.apart(o.movie.id, c.movie.id);
        return d === null || d >= C.SKY_PICK_FLOOR;
      }));
      if (s) { chosen.push(s); slots[slots.length - 1] = s.movie.id; break; }
    }
  }
  night.sky.slots = slots;
  night.sky.slotsDeal = k;
  // held back: a film near enough to have been in the running that a time gate
  // kept out for an owed runtime.
  const edge = reach && passing.length ? passing[Math.min(reach, passing.length) - 1].d : Infinity;
  night.held = list.filter(e => e.d <= edge && eligible(e.node.id)
    && gate(state.movies[e.node.id], state, ctx) === HELD_OWED).length;
  const used = new Set();
  return chosen.map(s => ({ ...s, why: whyLine(s, state, ctx, used) }));
}

// whether again has anything further out to deal. a sky night stops at its last
// band; any other night stops when no pick is left to deal.
function canAgain() {
  if (!night || !night.picks.length) return false;
  return !night.sky || night.sky.deal + 1 < (night.sky.bands || 0);
}

// again · the three shown go aside for this sitting, and the next three are dealt
// one band further out (FL-37). a night without the sky deals the next in line.
function again() {
  if (!canAgain()) return;
  const shown = night.picks.map(p => p.node.id);
  shown.forEach(id => aside.add(id));
  if (night.sky) night.sky.deal += 1;
  rankNight();
  // nothing left to deal: the three come back, as if the key was never pressed.
  if (!night.picks.length) {
    shown.forEach(id => aside.delete(id));
    if (night.sky) night.sky.deal -= 1;
    rankNight();
  }
  drawDrop();
  reframe();
  focusAnswer();
}

function removeGate(key) {
  if (key === 'rewatch') gates.rewatch = false;
  else gates[key] = null;
  if (night) { rankNight(); keepInView(keepers()); }
  drawDrop();
  const next = document.querySelector('#mapdrop .fgate');
  if (next) next.focus(); else if (barInput) barInput.focus();
}

function clearNight() {
  night = null;
  gates.time = null; gates.screen = null; gates.company = null; gates.rewatch = false;
  declined.clear();
  done.clear();
  rowNode = null;
  if (barInput) barInput.value = '';
  mode = 'idle';
  drawDrop();
  drawCard();
  draw();
}

// ---------------------------------------------------------------------------
// the drop · the bar's answer, under the bar
// ---------------------------------------------------------------------------
const GATE_LABEL = {
  time: k => C.TIME_LIMITS[k].label,
  screen: k => C.SCREENS[k].label,
  company: k => C.COMPANY[k].label
};

// the gates, one 44px button each. pressing one takes it off. that is the whole
// correction path, so it sits first in the drop.
function readBack() {
  const out = el('div.freadback', {});
  const row = el('div.fgates', {});
  const add = (key, label) => row.append(el('button.wire-btn.fgate', {
    type: 'button', 'aria-label': 'take off ' + label, title: 'take off ' + label,
    onclick: () => removeGate(key)
  }, label));
  for (const key of ['time', 'screen', 'company']) if (gates[key]) add(key, GATE_LABEL[key](gates[key]));
  if (gates.rewatch) add('rewatch', 'rewatch');
  if (row.children.length) {
    row.append(el('span.wire-dim', { text: 'press a gate to take it off' }));
  } else {
    row.append(el('span.wire-dim', { text: 'no gates set' }));
  }
  out.append(row);
  if (!night) return out;

  // what was understood, then what was not, in one or two plain lines.
  const read = [];
  if (night.source) read.push(night.source + (night.centreNew ? ', unexplored' : '') + (night.lit ? ' · ' + night.lit + ' lit from the shelf' : ''));
  const understood = night.said.filter(s => s.known).map(s => s.as ? 'read ' + s.word + ' as ' + s.as : s.word);
  if (understood.length) read.push('then: ' + understood.join(' · '));
  for (const p of night.refused) read.push(p + (night.off.includes(p) ? ', so that gate is off' : ', so nothing set'));
  if (read.length) out.append(el('p.wire-line', { text: read.join(' · ') }));

  const notes = [];
  // a word nothing knows is a mark, not a sentence (FL-36): "zorbly" · unknown.
  for (const w of night.unknown) notes.push('"' + w + '" · unknown');
  // the fog holds here too: a title still on the shelf is named only as one.
  for (const w of night.titleWords) {
    const r = readLine(w, space.nodes());
    const seen = r.kind === 'title' && r.nodes.some(n => space.isVisible(n));
    notes.push('"' + w + '" is also a title' + (seen ? '' : ' on the unexplored shelf') + ' · type like ' + w + ' for the film');
  }
  if (!night.pool.length && night.unplaced.length) {
    notes.push('the lexicon knows ' + night.unplaced.join(' · ') + ', and no card is placed under it yet');
  }
  if (notes.length) out.append(el('p.wire-dim', { text: notes.join(' · ') }));
  return out;
}

function why(text) {
  return el('span.frow-why', { text });
}

// the three picks, as rows. each carries its why line, in his own titles and
// numbers. no score and no percentage, ever.
function pickRows() {
  const list = el('ol.frows', {});
  night.picks.forEach((p, i) => {
    const n = p.node;
    const b = el('button.frow', { type: 'button', 'data-id': n.id, onclick: () => openPick(i) },
      el('span.frow-head', {},
        el('b.frow-no', { text: String(i + 1) }),
        el('span.frow-title', { text: n.title + (n.year ? ' · ' + n.year : '') })),
      why(p.why));
    b.addEventListener('focus', () => { rowNode = n; if (!quietFocus) keepInView([n]); else draw(); });
    b.addEventListener('blur', () => { rowNode = null; draw(); });
    b.addEventListener('mouseenter', () => { rowNode = n; draw(); });
    b.addEventListener('mouseleave', () => { if (document.activeElement !== b) { rowNode = null; draw(); } });
    list.append(el('li', {}, b));
  });
  return list;
}

// title hits, as the old search showed them: the year, and unexplored for a title
// still on the shelf.
function titleList(nodes) {
  const list = el('ul.frows', {});
  for (const n of nodes) {
    const tail = (n.year ? ' · ' + n.year : '') + (stateOf(n) === 'faint' ? ' · unexplored' : '');
    const b = el('button.frow', { type: 'button', 'data-id': n.id, onclick: () => openFound(n) },
      el('span.frow-title', { text: n.title + tail }));
    b.addEventListener('focus', () => {
      rowNode = space.isVisible(n) ? n : null;
      if (quietFocus) draw();
      else if (space.isVisible(n)) frameOn(n, [...space.neighbours(n.id).map(e => e.node), ...keepers()]);
      else centreOn(n, Math.max(cam.scale, NEAR));
    });
    b.addEventListener('blur', () => { rowNode = null; draw(); });
    list.append(el('li', {}, b));
  }
  return list;
}

function nightBody() {
  const out = [];
  if (night.picks.length) {
    out.push(pickRows());
    if (canAgain()) {
      out.push(el('div.wire-acts', {},
        el('button.wire-btn', { type: 'button', 'aria-keyshortcuts': 'Space', onclick: again }, 'again · space')));
    }
  }
  else if (night.pool.length) {
    out.push(el('p.wire-line', {
      text: night.eligible ? 'nothing here clears those gates. take one off, or move the map and read it again.'
        : (gates.rewatch ? 'nothing here you have scored 8.5 or more. move the map and read it again.'
          : 'nothing here is in the record yet. bring a film in, or move the map.')
    }));
  } else if (night.hits.length === 0 && !night.unknown.length && !night.titleWords.length) {
    out.push(el('p.wire-line', { text: 'no card on the map carries those words yet.' }));
  }
  // fewer than three under hard gates is the gates working, said with a number.
  if (night.held) out.push(el('p.wire-dim', { text: night.held + ' held back, runtime owed' }));
  // a title typed whole that names two films: the other ones, to pick instead.
  if (night.also && night.also.length) out.push(titleList(night.also));
  return out;
}

function drawDrop() {
  const drop = $('mapdrop');
  if (!drop) return;
  clear(drop);
  const q = barInput ? barInput.value.trim() : '';
  const parts = [];
  if (night) parts.push(readBack());
  if (mode === 'typing' && q) {
    const hits = titleHits(q, space.nodes());
    if (hits.length) {
      parts.push(titleList(hits));
      parts.push(el('p.wire-dim', { text: 'enter reads the whole line · down arrow picks a title' }));
    } else {
      parts.push(el('p.wire-dim', { text: 'enter reads it as the night' }));
    }
  } else if (night) {
    parts.push(...nightBody());
  }
  if (!parts.length) { drop.hidden = true; guard(); return; }
  drop.hidden = false;
  drop.append(...parts);
  guard();
}

function dropRows() {
  return [...document.querySelectorAll('#mapdrop .frow')];
}

// after enter, the focus leaves the bar for the first row of the answer, so the
// keys that act on it (1 2 3, w n x, o, backspace, the arrows) work at once. / or
// the up arrow goes back to the bar.
function focusAnswer() {
  const first = dropRows()[0];
  if (!first) return;
  quietFocus = true;
  first.focus({ preventScroll: true });
  quietFocus = false;
}

// ---------------------------------------------------------------------------
// the bar · one box for a title and for a night
// ---------------------------------------------------------------------------
function readBar() {
  if (!space.loaded()) { status('the map is still loading.'); return; }
  const raw = barInput.value.trim();
  if (!raw) {
    mode = night ? 'night' : 'idle';
    drawDrop();
    return;
  }
  const reading = readLine(raw, space.nodes());
  if (reading.kind === 'title') {
    // a title typed whole is a night around it (FL-37): three films are dealt from
    // the sky by its 32 numbers, and its card opens. a second film of the same name
    // is listed under the picks.
    readNight({ kind: 'night', centre: reading.nodes[0], liked: false, rest: '', titleWords: [] }, raw);
    night.also = reading.nodes.slice(1, 7);
    openFound(reading.nodes[0]);
    drawDrop();
    focusAnswer();
    return;
  }
  readNight(reading, raw);
  focusAnswer();
}

function buildBar() {
  barInput = el('input#mapbar.wire-in.fbar-in', {
    type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-controls': 'mapdrop',
    placeholder: 'a title, or the night',
    'aria-label': 'a title, or the night'
  });
  const drop = el('div#mapdrop.fdrop', { hidden: true });

  barInput.addEventListener('input', () => {
    mode = barInput.value.trim() ? 'typing' : (night ? 'night' : 'idle');
    drawDrop();
  });
  barInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); readBar(); return; }
    if (e.key === 'ArrowDown') {
      const rows = dropRows();
      if (rows.length) { e.preventDefault(); rows[0].focus(); }
    }
  });

  // the arrows move through the rows, and up from the first goes back to the bar.
  drop.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rows = dropRows();
    const i = rows.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    if (e.key === 'ArrowDown' && i < rows.length - 1) rows[i + 1].focus();
    if (e.key === 'ArrowUp') (i > 0 ? rows[i - 1] : barInput).focus();
  });

  return el('div#mapbarbox.fbarbox', {}, barInput, drop);
}

// ---------------------------------------------------------------------------
// pointer
// ---------------------------------------------------------------------------
// the drag state lives here, not in a closure, because the window listener below
// is bound once, ever.
let dragging = false;
let selecting = false;
let last = null;
let moved = 0;
let touchStart = null;
let touchLast = null;
let touchGap = 0;
let touchMoved = 0;

function endDrag(clientX, clientY) {
  if (selecting && region) {
    const x0 = Math.min(region.x0, region.x1), x1 = Math.max(region.x0, region.x1);
    const y0 = Math.min(region.y0, region.y1), y1 = Math.max(region.y0, region.y1);
    region = null;
    selecting = false;
    dragging = false;
    last = null;
    // a region is a zoom now. there is no handoff to send it to, and a night read
    // with no words ranks what is on screen, so zooming to it is how it is asked.
    if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4) frameOn(null, [{ x: x0, y: y0 }, { x: x1, y: y1 }]);
    else draw();
    return;
  }
  if (dragging && moved < 4) {
    const r = syncBox();
    const edge = edgeTagAt(clientX - r.left, clientY - r.top);
    const hit = edge || nodeAt(clientX - r.left, clientY - r.top);
    if (hit) openNode(hit);
    else if (fresh.size) { fresh = new Set(); drawLegend(); draw(); }
  }
  dragging = false;
  last = null;
}

function bindCanvas() {
  canvas.addEventListener('mousedown', e => {
    const r = syncBox();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    moved = 0;
    last = { x: px, y: py };
    stopMove();
    if (e.shiftKey) {
      selecting = true;
      const s = toSpace(px, py);
      region = { x0: s.x, y0: s.y, x1: s.x, y1: s.y };
    } else {
      dragging = true;
    }
  });

  canvas.addEventListener('mousemove', e => {
    const r = syncBox();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    if (selecting && region) {
      const s = toSpace(px, py);
      region.x1 = s.x; region.y1 = s.y;
      draw();
      return;
    }
    if (dragging && last) {
      moved += Math.abs(px - last.x) + Math.abs(py - last.y);
      touched = true;
      cam.x -= (px - last.x) / cam.scale;
      cam.y -= (py - last.y) / cam.scale;
      last = { x: px, y: py };
      draw();
      return;
    }
    canvas.style.cursor = edgeTagAt(px, py) ? 'pointer' : '';
    const hit = nodeAt(px, py);
    if (hit !== hover) {
      hover = hit;
      drawHover(px, py);
      draw();
    } else if (hover) {
      drawHover(px, py);
    }
  });

  canvas.addEventListener('mouseleave', () => { hover = null; drawHover(); draw(); });

  // trackpad · two fingers pan, pinch zooms. a pinch arrives as ctrl and a wheel.
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const r = syncBox();
    if (e.ctrlKey || e.metaKey) {
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.01));
    } else {
      stopMove();
      touched = true;
      cam.x += e.deltaX / cam.scale;
      cam.y += e.deltaY / cam.scale;
      draw();
    }
  }, { passive: false });

  canvas.addEventListener('dblclick', e => {
    const r = syncBox();
    zoomAt(e.clientX - r.left, e.clientY - r.top, 1.8);
  });

  bindTouch();
}

// touch · one finger pans, two fingers pinch, a finger put down and lifted in
// the same place opens the card. the canvas sets touch-action none, so without
// these the map is drawn and then cannot be moved or tapped.
function bindTouch() {
  const at = t => {
    const r = syncBox();
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  };
  const spread = ts => Math.hypot(
    ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) || 1;
  const middle = ts => {
    const r = syncBox();
    return {
      x: (ts[0].clientX + ts[1].clientX) / 2 - r.left,
      y: (ts[0].clientY + ts[1].clientY) / 2 - r.top
    };
  };

  canvas.addEventListener('touchstart', e => {
    const ts = e.touches;
    stopMove();
    if (ts.length === 1) {
      touchLast = at(ts[0]);
      touchStart = touchLast;
      touchMoved = 0;
      touchGap = 0;
    } else if (ts.length === 2) {
      touchGap = spread(ts);
      touchLast = null;
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    const ts = e.touches;
    if (ts.length === 2 && touchGap) {
      const gap = spread(ts);
      const mid = middle(ts);
      zoomAt(mid.x, mid.y, gap / touchGap);
      touchGap = gap;
      return;
    }
    if (ts.length === 1 && touchLast) {
      const p = at(ts[0]);
      touchMoved += Math.abs(p.x - touchLast.x) + Math.abs(p.y - touchLast.y);
      touched = true;
      cam.x -= (p.x - touchLast.x) / cam.scale;
      cam.y -= (p.y - touchLast.y) / cam.scale;
      touchLast = p;
      draw();
    }
  }, { passive: false });

  canvas.addEventListener('touchend', () => {
    if (touchStart && touchMoved < 10 && !touchGap) {
      const hit = edgeTagAt(touchStart.x, touchStart.y) || nodeAt(touchStart.x, touchStart.y);
      if (hit) openNode(hit);
    }
    touchStart = null;
    touchLast = null;
    touchGap = 0;
    touchMoved = 0;
  }, { passive: true });
}

// ---------------------------------------------------------------------------
// keys
// ---------------------------------------------------------------------------
// the map is showing when it is mounted and no page from the menu is over it.
function showing() {
  return !!canvas && !document.body.classList.contains('paged');
}

function onKey(e) {
  if (!showing() || e.defaultPrevented) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  // the arrows walk the map only when nothing else has the focus. on a row they
  // move through the drop, on a button they belong to the button.
  const loose = !t || t === document.body || t === canvas;
  const inDrop = !!(t && t.closest && t.closest('#mapdrop'));
  const k = e.key;
  const take = () => { e.preventDefault(); return true; };
  const onRow = !!(t && t.classList && t.classList.contains('frow'));
  // a held space deals once, not until the bands run out.
  if (k === ' ' && e.repeat && (loose || onRow)) { e.preventDefault(); return; }
  if (handle(k, loose, take, onRow)) return;
  // a letter the map has no use for, typed on a row under the bar, goes back into
  // the bar. he is starting the next line, and "log" must not open the log page.
  // a line he was still typing goes on; a line already read starts over, as it
  // does after /.
  if (inDrop && k.length === 1 && k !== ' ' && k !== '?') {
    e.preventDefault();
    barInput.focus();
    barInput.value = mode === 'typing' ? barInput.value + k : k;
    barInput.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

// one key, one action. true when the key did something.
function handle(k, loose, take, onRow = false) {
  if (k === '/') {
    take();
    barInput.focus();
    barInput.select();
    return true;
  }
  if (k === '1' || k === '2' || k === '3') {
    const i = Number(k) - 1;
    if (night && night.picks[i]) { take(); openPick(i); return true; }
    return false;
  }
  if (k === 'w' || k === 'n' || k === 'x') {
    if (focused && pickIndex(focused.id) >= 0) {
      take();
      act(focused, k === 'w' ? 'watch' : (k === 'n' ? 'not' : 'never'));
      return true;
    }
    return false;
  }
  if (k === 'o') {
    if (focused) { take(); window.open(wikiUrl(focused), '_blank', 'noopener'); return true; }
    return false;
  }
  // space on a row under the bar, or with nothing focused, deals again. it is not
  // a letter, so the first letter of the next line still goes into the bar.
  if (k === ' ' && (loose || onRow)) {
    if (!night || !night.picks.length) return false;
    take();
    if (canAgain()) again();
    return true;
  }
  if (k === 'Backspace') { take(); back(); return true; }
  // zoom anchors on the middle of the free space; anchoring on 0,0 walks the map
  // off the corner.
  if (k === '+' || k === '=' || k === '-' || k === '_') {
    take();
    syncBox();
    const fr = freeRect();
    zoomAt(fr.x + fr.w / 2, fr.y + fr.h / 2, (k === '+' || k === '=') ? 1.3 : 1 / 1.3);
    return true;
  }
  if (k === '0') { take(); fitAll('flight'); draw(); return true; }

  if (!loose || !focused) return false;
  // enter on a faint star brings it in, which is the same thing a click on one does.
  if (k === 'Enter') {
    if (stateOf(focused) === 'faint') { take(); bringIn(focused); return true; }
    return false;
  }
  const list = space.neighbours(focused.id).map(x => x.node);
  if (!list.length) return false;
  // a walk moves the card and lights nothing, as it always did. a click lights.
  if (k === 'ArrowRight' || k === 'ArrowDown') { take(); focusNode(list[0]); return true; }
  if (k === 'ArrowLeft' || k === 'ArrowUp') { take(); focusNode(list[Math.min(1, list.length - 1)]); return true; }
  return false;
}

// esc on the map, called by the shell once the help list, the menu and any page
// have had their turn. the card closes first, then typed text goes, then the night.
export function mapEscape() {
  if (!showing()) return false;
  if (focused) { closeCard(); if (barInput) barInput.focus(); return true; }
  if (mode === 'typing' && night) {
    barInput.value = '';
    mode = 'night';
    drawDrop();
    return true;
  }
  if (night || (barInput && barInput.value)) { clearNight(); return true; }
  return false;
}

// ---------------------------------------------------------------------------
// the legend line
// ---------------------------------------------------------------------------
function legendText() {
  const geo = space.geometry();
  const parts = [space.visibleNodes().length + ' of ' + space.nodes().length + ' titles',
    'solid is rated · dotted is a ghost · faint is unexplored · the stroke above a node is love · size is his score'];
  if (fresh.size) parts.push(fresh.size + ' new');
  // the honest label on the geometry. a placeholder is a debt and says so. a
  // scored space is a fact about how the picture was made, never an embedding.
  if (geo === 'scored') parts.push('geometry · scored by claude on 32 axes');
  else if (geo !== 'embedded') parts.push('geometry · placeholder · built from hand-scored facets, not embeddings');
  return parts.join(' · ');
}

function drawLegend() {
  const e = $('mapcount');
  if (e && space.loaded()) e.textContent = legendText();
}

// ---------------------------------------------------------------------------
// mount and refresh
// ---------------------------------------------------------------------------
// the record changed somewhere else: a page in the menu logged a film, or a file
// was imported. the space lays the record over itself again, and the night ranks
// again with the same coins, so nothing reshuffles that did not have to.
export function refreshMap() {
  if (!canvas || !space.loaded()) return;
  space.load().then(() => {
    if (focused && !space.isVisible(focused)) focused = null;
    fresh = new Set([...fresh].filter(id => space.isVisible(space.node(id))));
    if (night) rankNight();
    drawDrop();
    drawCard();
    drawLegend();
    draw();
    guard();
  });
}

export function focusBar() {
  if (barInput) barInput.focus();
}

// the shell calls this when the menu opens over the map.
export function guardMap() {
  guard();
}

// read only, for a test in the console: where the card's film and the picks sit
// on screen, and the boxes floating over the map. nothing in the app calls it.
// import('/src/views/map.js').then(m => m.probe())
export function probe() {
  if (!canvas) return null;
  syncBox();
  const boxes = floaters();
  const at = n => {
    const p = toScreen(n);
    const under = boxes.filter(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h).map(r => r.id);
    const inWindow = p.x >= 0 && p.y >= 0 && p.x <= box.width && p.y <= box.height;
    return { id: n.id, x: Math.round(p.x), y: Math.round(p.y), inWindow, under };
  };
  return {
    scale: Math.round(cam.scale), cam: { ...camEnd() }, moving: !!anim, free: freeRect(), boxes,
    // every visible node's place on screen, so a test can click where a film is.
    seen: space.visibleNodes().map(at).filter(q => q.inWindow),
    edges: edgeTags.map(t => ({ id: t.node.id, box: t.box })),
    focused: focused ? at(focused) : null,
    picks: pickNodes().map(at),
    gates: { ...gates }, mode
  };
}

export function mountMap(root) {
  const cv = el('canvas#mapcanvas.fcanvas', {});
  const card = el('aside#mapcard.fcard', { hidden: true, 'aria-label': 'the film' },
    el('div#mapcardbody', {}),
    el('p#cardstatus.status', { 'aria-live': 'polite' }));
  const legend = el('p#maplegend.flegend', {},
    el('span#mapstatus.status', { 'aria-live': 'polite' }),
    el('span#mapcount', { text: 'loading the space' }));
  const tip = el('div#maphover.fhover', { hidden: true });
  const wrap = el('div#expanse.expanse.wire', {}, cv, buildBar(), card, legend, tip);
  root.append(wrap);

  canvas = cv;
  g = canvas.getContext('2d');
  bindCanvas();
  document.addEventListener('keydown', onKey);
  // some browsers click a focused button when space comes back up. on a row
  // under the bar space means again, so the keyup is not a click there.
  document.addEventListener('keyup', e => {
    const t = e.target;
    if (e.key === ' ' && night && t && t.classList && t.classList.contains('frow')) e.preventDefault();
  });
  window.addEventListener('resize', () => { if (canvas) { draw(); guard(); } });
  // a drag that ends outside the canvas still has to end, so mouseup is on the
  // window.
  window.addEventListener('mouseup', e => { if (dragging || selecting) endDrag(e.clientX, e.clientY); });
  barInput.focus();

  space.load().then(() => {
    touched = false;
    lastSize = '';
    drawLegend();
    draw();
  }).catch(err => {
    const count = $('mapcount');
    if (count) count.textContent = 'the space did not load · ' + err.message + ' · rebuild it · python3 tools/build_space.py';
  });
}
