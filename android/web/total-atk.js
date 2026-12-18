// Total ATK display (user, 2026-12-18: "Total ATK mechanics should be copied" from the All-in-One mod's Total ATK
// Display; written anew here, as the mod is AGPL and this game is CC0).
// Two boxes beside the field, yours on the left, the opponent's on the right:
//  TOTAL  the ATK of all face-up Attack Position monsters;
//  LEFT   their ATK times the attacks each one has left this turn (extra attacks count; 0 after the Battle Phase).
//         For the player whose turn it is not, what those monsters could swing for on their own turn.
// Controls, as in the mod: tap or click TURN between the LP bars to pin the boxes for this duel; hold the middle mouse
// button to look while it is held; a double middle-click pins too. Escape or leaving the duel unpins.
import {t as tr} from './i18n.js';

const ZONES = '.duel .field-wrap';
const SELECT_BATTLECMD = 10;
let pinned = false, held = false, lastPress = -Infinity, layer = null, boxes = null, timer = 0;
let getEngine = () => null;

// The mod draws its own boxes unless this is set before it loads: the game's display takes its place.
globalThis[Symbol.for('rd.total-atk.v1')] = true;

// Attacks left for monster i of player p: the core's count (engine.attacksLeft), narrowed in the Battle Phase to what
// the battle prompt offers right now.
function attacksLeft(engine, values, p, i) {
  const pending = engine?.pending, turnPlayer = engine?.player;
  let left = values?.[p]?.[i];
  if (left == null) left = p === turnPlayer && engine?.phase >= 0x100 ? 0 : 1;
  if (p === turnPlayer && pending?.type === SELECT_BATTLECMD && pending.player === p && Array.isArray(pending.attacks))
    return pending.attacks.some(c => c.location === 4 && c.sequence === i) ? Math.max(1, left) : 0;
  return left;
}

// Sums from the drawn field: a zone shows its monster's current ATK (data-value), and the classes say face-down
// (no stat), Defense Position (defense) or empty. data-zone is "player,location,sequence".
export function totals(field, engine) {
  const values = typeof engine?.attacksLeft === 'function' ? engine.attacksLeft() : null;
  const total = [0, 0], left = [0, 0], seen = new Set();
  for (const zone of field.querySelectorAll('.zone[data-zone]')) {
    const [p, loc, i] = zone.dataset.zone.split(',').map(Number);
    if (loc !== 4 || (p !== 0 && p !== 1) || !(i >= 0 && i <= 6)) continue;
    if (zone.classList.contains('empty') || zone.classList.contains('defense')) continue;
    const stat = zone.querySelector('[data-stat="attack"]');
    if (!stat || seen.has(zone.dataset.zone)) continue;
    seen.add(zone.dataset.zone);
    const atk = Math.max(0, Number(stat.dataset.value) || 0);
    total[p] += atk;
    left[p] += atk * attacksLeft(engine, values, p, i);
  }
  return {total, left};
}

function box(label) {
  const el = document.createElement('div');
  el.className = 'total-atk';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', label);
  el.innerHTML = `<span class="total-atk-swords" aria-hidden="true">⚔</span><span class="total-atk-label">${tr('TOTAL')}</span><b class="total-atk-sum"></b><span class="total-atk-label left">${tr('LEFT')}</span><b class="total-atk-left"></b>`;
  return el;
}

function hide() {
  clearTimeout(timer);
  layer?.remove();
  layer = boxes = null;
}

function draw() {
  clearTimeout(timer);
  const field = document.querySelector(ZONES);
  if (!field) return reset();
  if (document.hidden || document.querySelector('dialog[open]')) { hide(); if (pinned) timer = setTimeout(draw, 250); return; }
  const rows = [0, 1].map(p => field.querySelector(`.zone[data-zone="${p},4,2"]`)?.getBoundingClientRect());
  const area = field.getBoundingClientRect();
  if (!rows[0] || !rows[1] || !area.width) { hide(); if (pinned) timer = setTimeout(draw, 250); return; }
  const {total, left} = totals(field, getEngine());
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'total-atk-layer';
    boxes = [box(tr('Total ATK of your monsters')), box(tr("Total ATK of your opponent's monsters"))];
    layer.append(...boxes);
    document.body.append(layer);
  }
  // Between the two monster rows, at the outer edges of the field: yours lower left, theirs upper right.
  const middle = (rows[0].top + rows[1].bottom) / 2, gap = Math.max(0, rows[0].top - rows[1].bottom);
  const width = Math.round(Math.max(92, Math.min(180, area.width * .17))), height = Math.round(width * .42);
  const shift = Math.min(height * .6, Math.max(0, gap / 2 - height / 2) + height * .5);
  boxes.forEach((el, p) => {
    el.querySelector('.total-atk-sum').textContent = String(total[p]);
    el.querySelector('.total-atk-left').textContent = String(left[p]);
    Object.assign(el.style, {
      width: width + 'px', height: height + 'px', fontSize: width / 11 + 'px',
      left: (p ? area.right - width - 6 : area.left + 6) + 'px',
      top: (middle + (p ? -shift : shift) - height / 2) + 'px'
    });
  });
  timer = setTimeout(draw, 120);
}

function pin(value) {
  pinned = value;
  lastPress = -Infinity;
  document.documentElement.toggleAttribute('data-total-atk', value);
  if (pinned) draw(); else if (!held) hide();
}
function reset() { held = false; pinned = false; lastPress = -Infinity; document.documentElement.removeAttribute('data-total-atk'); hide(); }
const inDuel = () => !!document.querySelector(ZONES) && !document.querySelector('dialog[open]');

export function installTotalAtk({engine}) {
  getEngine = engine;
  // Pointer and mouse events can both come for one press: held guards the second.
  const press = e => {
    if (e.button !== 1 || !inDuel()) return;
    e.preventDefault();
    if (held) return;
    held = true;
    const now = performance.now();
    if (now - lastPress <= 350) { pin(!pinned); return; }
    lastPress = now;
    if (!pinned) draw();
  };
  const release = e => { if (e.button !== 1 || !held) return; held = false; if (!pinned) hide(); };
  for (const name of ['pointerdown', 'mousedown']) addEventListener(name, press, true);
  for (const name of ['pointerup', 'mouseup']) addEventListener(name, release, true);
  addEventListener('auxclick', e => { if (e.button === 1 && inDuel()) e.preventDefault(); }, true);
  addEventListener('click', e => {
    if (e.button !== 0 || !e.target?.closest?.('.duel .lpbar .turn') || !inDuel()) return;
    e.preventDefault(); e.stopPropagation();
    pin(!pinned);
  }, true);
  const drop = () => { held = false; if (!pinned) hide(); };
  addEventListener('blur', drop);
  addEventListener('pointercancel', drop);
  addEventListener('pagehide', reset);
  addEventListener('keydown', e => { if (e.key === 'Escape' && (pinned || layer)) reset(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else if (pinned) draw(); });
}
