// Campaign planner UI. Reads /api/game and /api/cards, edits the plan and saves it with PUT /api/plan.
import { mountVisual, stopVisual } from './visual.js';
import { mountModes, stopModes } from './modes.js';
const $ =(sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TIERS = Array.from({ length: 18 }, (_, i) => i + 1);

// ---- Card types (EDOPro bits) ----
const T = { MONSTER: 0x1, SPELL: 0x2, TRAP: 0x4, NORMAL: 0x10, EFFECT: 0x20, FUSION: 0x40, RITUAL: 0x80, SPIRIT: 0x200, UNION: 0x400, GEMINI: 0x800, TUNER: 0x1000, SYNCHRO: 0x2000, QUICK: 0x10000, CONT: 0x20000, EQUIP: 0x40000, FIELD: 0x80000, COUNTER: 0x100000, FLIP: 0x200000, TOON: 0x400000, XYZ: 0x800000, PENDULUM: 0x1000000, LINK: 0x4000000 };
const EXTRA_MASK = T.FUSION | T.SYNCHRO | T.XYZ | T.LINK;
const SUBTYPES = [['Normal', T.NORMAL], ['Effect', T.EFFECT], ['Fusion', T.FUSION], ['Ritual', T.RITUAL], ['Synchro', T.SYNCHRO], ['Xyz', T.XYZ], ['Pendulum', T.PENDULUM], ['Link', T.LINK], ['Tuner', T.TUNER], ['Spirit', T.SPIRIT], ['Union', T.UNION], ['Gemini', T.GEMINI], ['Flip', T.FLIP], ['Toon', T.TOON]];
const SPELLTRAP = [['Quick-Play', T.QUICK], ['Continuous', T.CONT], ['Equip', T.EQUIP], ['Field', T.FIELD], ['Counter', T.COUNTER], ['Ritual', T.RITUAL]];
const ATTRS = { 1: 'EARTH', 2: 'WATER', 4: 'FIRE', 8: 'WIND', 16: 'LIGHT', 32: 'DARK', 64: 'DIVINE' };
const RACES = ['Warrior', 'Spellcaster', 'Fairy', 'Fiend', 'Zombie', 'Machine', 'Aqua', 'Pyro', 'Rock', 'Winged Beast', 'Plant', 'Insect', 'Thunder', 'Dragon', 'Beast', 'Beast-Warrior', 'Dinosaur', 'Fish', 'Sea Serpent', 'Reptile', 'Psychic', 'Divine-Beast', 'Creator God', 'Wyrm', 'Cyberse', 'Illusion'];
const raceName = r => { const i = Math.log2(r); return Number.isInteger(i) ? RACES[i] || '' : ''; };
const isExtra = c => !!(c.type & EXTRA_MASK);
const kindOf = c => c.type & T.MONSTER ? (isExtra(c) ? 'extra' : 'monster') : c.type & T.SPELL ? 'spell' : 'trap';
function typeLine(c) {
  if (c.type & T.MONSTER) {
    const subs = SUBTYPES.filter(([, b]) => c.type & b).map(([n]) => n);
    const lvl = c.type & T.LINK ? `Link ${c.level}` : c.type & T.XYZ ? `Rank ${c.level}` : `Level ${c.level}`;
    return `${ATTRS[c.attribute] || ''} · ${raceName(c.race)} / ${subs.join(' / ')} · ${lvl}`;
  }
  const sub = SPELLTRAP.find(([, b]) => c.type & b);
  return `${sub ? sub[0] + ' ' : 'Normal '}${c.type & T.SPELL ? 'Spell' : 'Trap'}`;
}
const imgUrl = c => c.img === 'thumb' ? `/assets/cards-thumb/${c.id}.jpg` : c.img === 'local' ? `/assets/cards/${c.id}.jpg` : c.img === 'cached' ? `/carddb-images/${c.id}.jpg` : `https://images.ygoprodeck.com/images/cards_small/${c.id}.jpg`;
const bigUrl = c => c.img === 'thumb' || c.img === 'local' ? `/assets/cards/${c.id}.jpg` : imgUrl(c);

// ---- State ----
let game, plan, CARDS = new Map(), CARD_LIST = [], CHARS = new Map(), PACKS = new Map(), SETS = [], CARD_SOURCE = '';
let poolCache = new Map();
// Yu-Gi-Oh! Studio's duelist library (server.py build_library): suggestions per character and source.
let LIBRARY = { duelists: [], match: {}, sources: [] };
const STUDIO = new Map();
const STUDIO_SOURCE_NAMES = { anime: 'Anime', manga: 'Manga', legacy: 'Legacy of the Duelist', tag_force: 'Tag Force', duel_links_voice: 'Duel Links', custom: 'Custom' };
// The Studio duelist linked to a character: set by hand on the character page ('' unlinks), else matched by name.
const studioLink = ch => { const own = plan.characters[ch.id]?.studio; return STUDIO.get(own !== undefined ? own : LIBRARY.match[ch.id]) || null; };
// Studio's suggestions are hidden unless switched on in the header (Studio checkbox, kept per browser).
const showStudio = () => { try { return localStorage.getItem('planner-show-studio') === '1'; } catch { return false; } };
const studioFor = ch => showStudio() ? studioLink(ch) : null;
const studioCards = (d, source = '') => d ? [...new Set(source ? d.sources[source] || [] : Object.values(d.sources).flat())] : [];
const state = { route: [], poolFilter: { q: '', kind: '', attr: '', race: '', sort: 'name' }, poolLimit: 240, charFilter: { q: '', kind: '' } };

// ---- Loading ----
async function load() {
  const [g, c, p, pr, lib] = await Promise.all(['/api/game', '/api/cards', '/api/plan', '/api/products', '/api/library'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); })));
  game = g; plan = p;
  PRODUCTS = pr.products; PRODUCT_TYPES = pr.types;
  LIBRARY = lib; for (const d of lib.duelists) STUDIO.set(d.id, d);
  plan.cardTags ??= {};
  for (const x of PRODUCTS) PRODUCT_BY_NAME.set(x.name, x);
  const f = c.fields;
  for (const row of c.cards) { const o = {}; f.forEach((k, i) => o[k] = row[i]); o.lname = o.name.toLowerCase(); o.larch = (o.archetype || '').toLowerCase(); CARDS.set(o.id, o); }
  SETS = (c.sets || []).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  CARD_SOURCE = `${c.source || ''}${c.downloaded ? ', downloaded ' + c.downloaded : ''} · ${CARDS.size} cards`;
  for (const s of SETS) if (s.date && !SET_DATE.has(s.name)) SET_DATE.set(s.name, s.date);
  CARD_LIST = [...CARDS.values()].sort((a, b) => a.name.localeCompare(b.name));
  // Tier pools come only from packs now (2026-11-26): drop the old per-tier hand-added and removed lists.
  for (const tp of Object.values(plan.tiers)) {
    if (tp.add?.length || tp.remove?.length) console.warn('Ignoring old hand-added/removed tier cards', tp);
    delete tp.add; delete tp.remove;
    if (tp.notes?.startsWith('Seeded with era cards that no pack contains')) tp.notes = '';
  }
  plan.customCharacters ??= []; plan.products ??= {}; plan.settings ??= {}; plan.relics ??= {}; plan.customRelics ??= []; plan.sleeves ??= {}; plan.customSleeves ??= [];
  rebuildChars();
  for (const pk of game.packs) PACKS.set(pk.id, { ...pk, source: 'game' });
  for (const pk of plan.customPacks || []) PACKS.set(pk.id, { ...pk, source: 'custom' });
  setStatus('Loaded · ' + CARD_SOURCE);
  window.addEventListener('hashchange', route);
  route();
}

// The earliest-released TCG set a card was printed in.
const SET_DATE = new Map();
const firstSet = c => (c.sets || []).filter(s => SET_DATE.has(s)).sort((a, b) => SET_DATE.get(a).localeCompare(SET_DATE.get(b)))[0];
// A rough first tier for a release date (a starting guess, editable per pack): after GOAT's last set, then the
// first Synchro, Xyz, Pendulum and Link products.
const ERA_STARTS = [['2005-09-01', 4], ['2008-07-01', 7], ['2011-07-01', 10], ['2014-07-01', 13], ['2017-03-01', 16]];
const tierForDate = d => { let t = 1; for (const [start, tier] of ERA_STARTS) if (d && d >= start) t = tier; return t; };

// ---- Saving ----
let saveTimer = null;
function setStatus(text, cls = '') { const s = $('#save-status'); s.textContent = text; s.className = cls; }
function changed({ pools = false } = {}) {
  if (pools) { poolCache.clear(); packIndexCache = null; if (!enforcing) lastEnforce = enforceUniquePacks(); }
  setStatus('Unsaved changes…', 'dirty');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 800);
}
// Opening a relic or sleeve creates its planner entry; entries still at their defaults are left out of the saved file
// (only the copy that is saved, so an open page keeps editing the same object).
function savedPlan() {
  const out = { ...plan, relics: { ...plan.relics }, sleeves: { ...plan.sleeves } };
  for (const [id, rp] of Object.entries(out.relics))
    if (rp.enabled === !game.relics.find(r => r.id === id)?.retired && rp.fromTier === 1 && !rp.notes && !rp.image && !(plan.customRelics || []).some(r => r.id === id)) delete out.relics[id];
  for (const [id, sp] of Object.entries(out.sleeves))
    if (sp.enabled && !sp.notes && !sp.image && !sp.rule && sp.text == null && !(plan.customSleeves || []).some(s => s.id === id)) delete out.sleeves[id];
  return out;
}
async function save() {
  try {
    const r = await fetch('/api/plan', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(savedPlan()) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || r.status);
    setStatus('Saved ' + j.saved);
  } catch (e) { setStatus('Save failed: ' + e.message, 'error'); }
}
window.addEventListener('beforeunload', e => { if ($('#save-status').classList.contains('dirty')) { save(); e.preventDefault(); } });
// A file dropped outside an asset slot would otherwise make the browser open it and leave the planner.
for (const ev of ['dragover', 'drop']) window.addEventListener(ev, e => { if ([...(e.dataTransfer?.types || [])].includes('Files') && !e.target.closest?.('[data-asset]')) e.preventDefault(); });
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); }

// ---- Plan model ----
const eraOf = tier => plan.eras.find(e => e.tiers.includes(+tier)) || plan.eras[plan.eras.length - 1];
const charPlan = id => plan.characters[id] ??= { enabled: false, roles: {}, decks: {}, notes: '' };
const packPlan = id => plan.packs[id] ??= { source: PACKS.get(id)?.source || 'custom', fromTier: 1, enabled: true };
function packsForTier(tier) {
  return [...PACKS.values()].filter(p => { const pp = packPlan(p.id); return pp.enabled && !pp.deleted && pp.fromTier <= tier; });
}
// A game pack deleted in the planner is only marked (and switched off) so it can be restored; custom packs can also be
// removed outright from their page.
const isDeletedPack = id => !!plan.packs[id]?.deleted;
// Marks a pack or character entry deleted (and off); restoring brings back the on/off state it had before.
function setDeleted(entry, deleted) {
  if (deleted && !entry.deleted) { entry.deleted = true; entry.wasEnabled = entry.enabled; entry.enabled = false; }
  else if (!deleted && entry.deleted) { entry.enabled = entry.wasEnabled ?? true; delete entry.deleted; delete entry.wasEnabled; }
}
const livePacks = () => [...PACKS.values()].filter(p => !isDeletedPack(p.id));
function setPackDeleted(ids, deleted) {
  for (const id of ids) setDeleted(packPlan(id), deleted);
  changed({ pools: true });
}
// Cards a tier adds to the campaign without a pack (plan.tiers[t].cards; moved there on the Balance page).
const tierCards = t => plan.tiers[t]?.cards || [];
// A tier's pool: cards of every enabled pack opened by that tier, plus the pack-less cards of that tier and earlier ones.
function tierPool(tier) {
  tier = +tier;
  if (poolCache.has(tier)) return poolCache.get(tier);
  const pool = new Set();
  for (const p of packsForTier(tier)) for (const id of p.cards) pool.add(id);
  for (let t = 1; t <= tier; t++) for (const id of tierCards(t)) pool.add(id);
  poolCache.set(tier, pool);
  return pool;
}
// Card ID -> IDs of the enabled packs holding it (for "hide cards that other packs already have").
let packIndexCache = null;
// ---- Rule: newer packs never repeat cards (plan.settings.uniquePacks, on unless switched off on the Packs page) ----
// Packs in the campaign are ordered by the tier they open at, then release date, then name. A card belongs to the first
// pack holding it; custom packs later in the order lose it. Game packs cannot be edited, so their repeats are only counted.
const uniqueRule = () => plan.settings?.uniquePacks !== false;
const comparePacks = (a, b) => packPlan(a.id).fromTier - packPlan(b.id).fromTier || (a.date || 'z').localeCompare(b.date || 'z') || a.name.localeCompare(b.name);
const packsInOrder = () => [...PACKS.values()].filter(p => packPlan(p.id).enabled && !isDeletedPack(p.id)).sort(comparePacks);
let enforcing = false, lastEnforce = { removed: 0, per: new Map() };
// Where cards sit, in campaign order: each tier's packs (opening order), then that tier's pack-less cards ("tier:N").
function placements() {
  const packs = packsInOrder(), out = [];
  for (const t of TIERS) {
    for (const p of packs) if (packPlan(p.id).fromTier === t) out.push({ id: p.id, cards: p.cards });
    if (tierCards(t).length) out.push({ id: 'tier:' + t, cards: tierCards(t) });
  }
  return out;
}
// Repeats per place: Map(packId or "tier:N" -> [cardIds that an earlier place holds]).
function packRepeats() {
  const seen = new Set(), out = new Map();
  for (const p of placements()) {
    const ids = [...new Set(p.cards)], rep = ids.filter(id => seen.has(id));
    if (rep.length) out.set(p.id, rep);
    for (const id of ids) seen.add(id);
  }
  return out;
}
const canFix = id => id.startsWith('tier:') || PACKS.get(id)?.source === 'custom';
function enforceUniquePacks({ force = false } = {}) {
  const res = { removed: 0, per: new Map() };
  if (!uniqueRule() && !force) return res;
  for (const [id, rep] of packRepeats()) {
    const drop = new Set(rep);
    if (id.startsWith('tier:')) { const tp = plan.tiers[id.slice(5)]; tp.cards = tp.cards.filter(c => !drop.has(c)); }
    else { const own = plan.customPacks.find(x => x.id === id); if (!own) continue; own.cards = own.cards.filter(c => !drop.has(c)); Object.assign(PACKS.get(id), own); }
    res.per.set(id, rep.length); res.removed += rep.length;
  }
  if (res.removed) { enforcing = true; changed({ pools: true }); enforcing = false; }
  return res;
}
// "… left out (an earlier pack has them) · … taken out of later packs" for a toast after adding cards to pack id.
function ruleNote(id) {
  if (!lastEnforce.removed) return '';
  const own = lastEnforce.per.get(id) || 0, later = lastEnforce.removed - own;
  return [own && `${own} left out (already in an earlier pack or tier pool)`, later && `${later} taken out of later packs`].filter(Boolean).join(' · ');
}
function packIndex() {
  if (packIndexCache) return packIndexCache;
  packIndexCache = new Map();
  for (const p of PACKS.values()) if (packPlan(p.id).enabled) for (const id of p.cards) { const l = packIndexCache.get(id); if (l) { if (!l.includes(p.id)) l.push(p.id); } else packIndexCache.set(id, [p.id]); }
  return packIndexCache;
}
const limitOf = (tier, id) => { const v = eraOf(tier).banlist[id]; return v === undefined ? 3 : v; };
function deckIssues(deck, tier) {
  const era = eraOf(tier), r = era.rules, pool = tierPool(tier), issues = [];
  if (!deck) return ['No deck'];
  const n = deck.main.length, x = deck.extra.length, s = (deck.side || []).length;
  if (n < r.mainMin) issues.push(`Main Deck has ${n} cards (minimum ${r.mainMin})`);
  if (n > r.mainMax) issues.push(`Main Deck has ${n} cards (maximum ${r.mainMax})`);
  if (x > r.extraMax) issues.push(`Extra Deck has ${x} cards (maximum ${r.extraMax})`);
  if (s > r.sideMax) issues.push(`Side Deck has ${s} cards (maximum ${r.sideMax})`);
  const counts = new Map();
  for (const id of [...deck.main, ...deck.extra, ...(deck.side || [])]) counts.set(id, (counts.get(id) || 0) + 1);
  const outside = [...counts.keys()].filter(id => !pool.has(id));
  if (outside.length) issues.push(`${outside.length} card${outside.length > 1 ? 's' : ''} outside the Tier ${tier} pool: ${outside.slice(0, 4).map(id => CARDS.get(id)?.name || id).join(', ')}${outside.length > 4 ? '…' : ''}`);
  for (const [id, c] of counts) { const l = limitOf(tier, id); if (c > l) issues.push(`${CARDS.get(id)?.name || id}: ${c} copies, ${era.format} allows ${l}`); }
  const unknown = [...counts.keys()].filter(id => !CARDS.has(id));
  if (unknown.length) issues.push(`Unknown card IDs: ${unknown.join(', ')}`);
  return issues;
}
const slotStatus = (cid, tier) => { const d = charPlan(cid).decks[tier]; if (!d) return 'empty'; return deckIssues(d, tier).length ? 'warn' : 'ok'; };

// ---- Card rendering & hover detail ----
// ---- Card tags: which characters a card belongs to (plan.cardTags: {cardId: [characterIds]}) ----
const tagsOf = id => (plan.cardTags?.[id] || []).filter(c => !isDeletedChar(c));
function setTag(id, charId, on) {
  const list = (plan.cardTags ??= {})[id] ||= [];
  const i = list.indexOf(charId);
  if (on && i < 0) list.push(charId); else if (!on && i >= 0) list.splice(i, 1);
  if (!list.length) delete plan.cardTags[id];
}
// Tagged cards per character, counted in one pass (for lists of many characters).
function tagCounts() { const m = new Map(); for (const l of Object.values(plan.cardTags || {})) for (const c of l) m.set(c, (m.get(c) || 0) + 1); return m; }
const charCards = charId => Object.entries(plan.cardTags || {}).filter(([, l]) => l.includes(charId)).map(([id]) => +id);
const tagNames = id => tagsOf(id).map(i => CHARS.get(i)?.name || '#' + i);

// A card picture. focus: a character whose tagged cards get highlighted.
function cardTile(c, { count = 0, tier = null, extraClass = '', attrs = '', removable = false, focus = null } = {}) {
  if (!c) return '';
  const lim = tier ? limitOf(tier, c.id) : 3, tags = tagsOf(c.id), mine = focus != null && tags.includes(focus);
  return `<div class="card ${extraClass} ${mine ? 'mine' : ''}" data-id="${c.id}" ${attrs}>
    <img loading="lazy" src="${imgUrl(c)}" alt="" onerror="this.onerror=null;this.src='/assets/card-back.jpg'">
    ${tags.length ? `<span class="tag" title="${esc(tagNames(c.id).join(', '))}">${mine ? '★' : '◆'}${tags.length > 1 || !mine ? tags.length : ''}</span>` : ''}
    ${lim < 3 ? `<span class="lim l${lim}">${lim === 0 ? '✕' : lim}</span>` : ''}
    ${count ? `<span class="cnt">${count}</span>` : ''}
    ${removable ? '<button class="small x danger" data-act="remove" title="Remove">✕</button>' : ''}
    <div class="nm">${esc(c.name)}</div></div>`;
}
document.addEventListener('mouseover', e => {
  const el = e.target.closest('.card'); const d = $('#detail');
  if (!el) { d.hidden = true; return; }
  const c = CARDS.get(+el.dataset.id); if (!c) return;
  const stats = c.type & T.MONSTER ? `<div>ATK ${c.atk < 0 ? '?' : c.atk}${c.type & T.LINK ? '' : ` / DEF ${c.def < 0 ? '?' : c.def}`}</div>` : '';
  d.innerHTML = `<img src="${bigUrl(c)}" onerror="this.src='${imgUrl(c)}'"><b>${esc(c.name)}</b><div class="muted">${esc(typeLine(c))}</div>${stats}
    ${c.archetype ? `<div>Archetype: ${esc(c.archetype)}</div>` : ''}
    ${tagsOf(c.id).length ? `<div style="color:var(--accent)">Characters: ${esc(tagNames(c.id).join(', '))}</div>` : ''}
    <div class="muted">ID ${c.id}${c.tcgDate ? ' · TCG ' + c.tcgDate : ''}${c.ocgDate ? ' · OCG ' + c.ocgDate : ''}${!c.tcgDate && !c.ocgDate && c.date ? ' · ' + c.date : ''}</div>
    ${c.sets?.length ? `<div class="muted">First set: ${esc(firstSet(c) || c.sets[0])}${c.sets.length > 1 ? ` (+${c.sets.length - 1} more)` : ''}</div>` : ''}
    <div class="desc">${esc(c.desc)}</div>`;
  d.hidden = false;
});

// ---- Pool browser (shared by deck builder and tier editor) ----
function filterCards(source, f) {
  const q = f.q.trim().toLowerCase();
  let list = source.filter(c => (!q || c.lname.includes(q) || c.larch.includes(q) || (q.length > 3 && c.desc.toLowerCase().includes(q)))
    && (!f.kind || kindOf(c) === f.kind) && (!f.attr || c.attribute === +f.attr) && (!f.race || c.race === +f.race));
  const by = { name: (a, b) => a.name.localeCompare(b.name), atk: (a, b) => b.atk - a.atk, level: (a, b) => b.level - a.level, date: (a, b) => (a.date || '9').localeCompare(b.date || '9') }[f.sort];
  return list.sort(by);
}
function filterBar(f, idp) {
  return `<div class="filters">
    <input type="search" id="${idp}q" placeholder="Search name (or text, 4+ letters)" value="${esc(f.q)}">
    <select id="${idp}kind"><option value="">All types</option>${['monster', 'spell', 'trap', 'extra'].map(k => `<option ${f.kind === k ? 'selected' : ''} value="${k}">${k === 'extra' ? 'Extra Deck' : k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select>
    <select id="${idp}attr"><option value="">Attribute</option>${Object.entries(ATTRS).map(([b, n]) => `<option ${+f.attr === +b ? 'selected' : ''} value="${b}">${n}</option>`).join('')}</select>
    <select id="${idp}race"><option value="">Type</option>${RACES.map((n, i) => `<option ${+f.race === 2 ** i ? 'selected' : ''} value="${2 ** i}">${n}</option>`).join('')}</select>
    <select id="${idp}sort">${['name', 'atk', 'level', 'date'].map(s => `<option ${f.sort === s ? 'selected' : ''} value="${s}">Sort: ${s}</option>`).join('')}</select>
  </div>`;
}
function bindFilters(f, idp, rerender) {
  for (const k of ['q', 'kind', 'attr', 'race', 'sort']) {
    const el = $('#' + idp + k); if (!el) continue;
    el.addEventListener(k === 'q' ? 'input' : 'change', () => { f[k] = el.value; state.poolLimit = 240; rerender(); });
  }
}

// ---- Router ----
function route() {
  const parts = (location.hash.slice(1) || 'overview').split('/');
  state.route = parts;
  const tab = { character: 'characters', deck: 'characters', balance: 'packs' }[parts[0]] || parts[0];
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === tab));
  $('#detail').hidden = true;
  const views = { overview: viewOverview, characters: viewCharacters, character: viewCharacter, deck: viewDeck, eras: viewEras, tiers: viewTiers, banlists: viewBanlists, packs: viewPacks, balance: viewBalance, products: viewProducts, library: viewLibrary, relics: viewRelics, sleeves: viewSleeves, visual: viewVisual, modes: viewModes, export: viewExport };
  if (parts[0] !== 'visual') stopVisual();
  if (parts[0] !== 'modes') stopModes();
  (views[parts[0]] || viewOverview)(...parts.slice(1));
}
{ const box = document.getElementById('show-studio'); box.checked = showStudio();
  box.addEventListener('change', () => { try { localStorage.setItem('planner-show-studio', box.checked ? '1' : '0'); } catch { } route(); }); }
document.getElementById('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.view; });
// Each render gets a fresh #view element, so listeners from an earlier render never stack up.
const view = () => $('#view');
// The scrolling list on the left of a split view (packs, products, relics, sleeves, tiers) keeps its position when the
// view redraws for the next pick: saved here per view, restored once the view function has filled the new element.
const listScroll = {};
function resetView() {
  const el = $('#view'), old = el.querySelector('.list');
  if (old && el.dataset.view) listScroll[el.dataset.view] = old.scrollTop;
  const fresh = el.cloneNode(false);
  fresh.dataset.view = state.route[0] || 'overview';
  el.replaceWith(fresh); $('#detail').hidden = true;
  queueMicrotask(() => { const list = fresh.querySelector('.list'), top = listScroll[fresh.dataset.view]; if (list && top) list.scrollTop = top; });
}
// ---- Characters: the game's plus the ones created in the planner (plan.customCharacters) ----
let ALL_CHARS = [];
const FIRST_CUSTOM_ID = 1000; // planner-only IDs; the real ID is assigned when a character is pulled into the game
function customChar(cc) {
  const relic = [...game.relics, ...(plan.customRelics || [])].find(r => r.id === cc.startingRelic);
  return { id: cc.id, name: cc.name || 'New character', kind: cc.kind || 'opponent', theme: cc.theme || '', color: cc.color || '',
    sprite: '', spriteExists: false, background: '', backgroundExists: false, variantBackground: '', variantBackgroundExists: false,
    pack: null, startingPacks: cc.startingPacks || [], signatureCards: cc.signatureCards || [], startingRelic: cc.startingRelic || null,
    startingRelicName: relic?.name || null, unlock: cc.unlock || '', variant: null, gameDecks: [], custom: true,
    era: cc.era || '', series: cc.series || '', studioPortrait: cc.studioPortrait || '' };
}
// The era a character belongs to: set on planner-made ones; the game's own characters are all Duel Monsters era.
const charEra = ch => ch.era || (ch.custom ? '' : 'dm');
// Yu-Gi-Oh! Studio series -> planner era (series outside the game's eras are not offered for import).
const SERIES_ERA = { 'Duel Monsters': 'dm', 'The Dark Side of Dimensions': 'dm', GX: 'gx', "5D's": '5ds', ZEXAL: 'zexal', 'ARC-V': 'arcv', VRAINS: 'vrains' };
// ALL_CHARS: the characters in the plan. A game character deleted in the planner (plan.characters[id].deleted) is left
// out everywhere but stays in CHARS, so its page can restore it.
let DELETED_CHARS = [];
const isDeletedChar = id => !!plan.characters[id]?.deleted;
function rebuildChars() {
  const every = [...game.characters, ...plan.customCharacters.map(customChar)];
  CHARS = new Map(every.map(ch => [ch.id, ch]));
  ALL_CHARS = every.filter(ch => !isDeletedChar(ch.id));
  DELETED_CHARS = every.filter(ch => isDeletedChar(ch.id));
}
// Deleting a game character only marks it (the game's own data is never changed here); restoring clears the mark.
function setCharDeleted(ids, deleted) {
  for (const id of ids) setDeleted(charPlan(id), deleted);
  rebuildChars(); changed();
}

// ---- Assets: images dropped into the planner override the game's (stored in planner/assets/, see server.py) ----
const ASSET_SLOTS = { portrait: 'Portrait', background: 'Background', 'variant-background': 'Variant background' };
let assetBust = Date.now();
const plannerAsset = rel => `/planner-assets/${rel}?v=${assetBust}`;
function charAsset(ch, slot) {
  const own = plan.characters[ch.id]?.assets?.[slot];
  if (own) return { url: plannerAsset(own), source: 'planner', path: 'planner/assets/' + own };
  if (slot === 'portrait' && ch.studioPortrait) return { url: `/studio-portraits/${encodeURIComponent(ch.studioPortrait)}`, source: 'studio', path: 'dependencies/ygostudio/portraits/' + ch.studioPortrait };
  const [file, ok] = slot === 'portrait' ? [ch.sprite, ch.spriteExists] : slot === 'background' ? [ch.background, ch.backgroundExists] : [ch.variantBackground, ch.variantBackgroundExists];
  return ok ? { url: `/assets/${file}`, source: 'game', path: 'assets/' + file } : { url: null, source: null, path: file ? 'assets/' + file : '' };
}
function packArt(pk) {
  const own = plan.packs[pk.id]?.image;
  if (own) return { url: plannerAsset(own), source: 'planner', path: 'planner/assets/' + own };
  return pk.imageExists ? { url: `/assets/packs/${encodeURIComponent(pk.id)}.jpg`, source: 'game', path: `assets/packs/${pk.id}.jpg` } : { url: null, source: null, path: '' };
}
const charImg = ch => charAsset(ch, 'portrait').url || '/assets/card-back.jpg';
const missingAssets = ch => ['portrait', 'background'].filter(s => !charAsset(ch, s).url);

// A drop target for one image: shows the current one (planner upload, else the game's), takes a dropped or picked file.
function assetSlot(key, label, a, { wide = false } = {}) {
  return `<div class="asset ${wide ? 'wide' : ''} ${a.url ? '' : 'empty'}" data-asset="${key}" title="Drop an image here, or click to choose one">
    <div class="asset-img">${a.url ? `<img src="${a.url}" alt="">` : '<span>Drop image<br>or click</span>'}</div>
    <div class="asset-meta"><b>${esc(label)}</b> <span class="badge ${a.source === 'planner' ? 'info' : a.source ? 'ok' : 'bad'}">${a.source === 'planner' ? 'planner' : a.source === 'studio' ? 'Studio' : a.source ? 'game' : 'missing'}</span>
      <div class="muted dims"></div><div class="muted path">${esc(a.path)}</div>
      ${a.source === 'planner' ? '<button class="small" data-reset="1">Remove upload</button>' : ''}</div>
    <input type="file" accept="image/png,image/jpeg,image/webp" hidden></div>`;
}
// Wires every [data-asset] slot under root. upload(key, ext) returns the planner path to write; apply(key, path|null) stores it.
function bindAssetSlots(root, { pathFor, apply }) {
  const ext = f => ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[f.type]);
  async function put(slot, file) {
    if (!file) return;
    const e = ext(file); if (!e) return toast('Use a PNG, JPEG or WebP image.');
    const rel = pathFor(slot.dataset.asset, e);
    const r = await fetch('/api/asset?path=' + encodeURIComponent(rel), { method: 'PUT', body: file });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return toast('Upload failed: ' + (j.error || r.status));
    assetBust = Date.now(); apply(slot.dataset.asset, rel); changed(); toast(`Saved ${file.name} as planner/assets/${rel}`);
  }
  root.querySelectorAll('[data-asset]').forEach(slot => {
    const img = slot.querySelector('img');
    if (img) img.addEventListener('load', () => slot.querySelector('.dims').textContent = `${img.naturalWidth} × ${img.naturalHeight}`);
    const input = slot.querySelector('input[type=file]');
    slot.addEventListener('click', e => { if (e.target.dataset.reset) return; input.click(); });
    input.addEventListener('change', () => put(slot, input.files[0]));
    slot.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); slot.classList.add('over'); } });
    slot.addEventListener('dragleave', () => slot.classList.remove('over'));
    slot.addEventListener('drop', e => { e.preventDefault(); slot.classList.remove('over'); put(slot, e.dataTransfer.files[0]); });
    slot.querySelector('[data-reset]')?.addEventListener('click', async e => {
      e.stopPropagation();
      const own = slot.querySelector('.path').textContent.replace(/^planner\/assets\//, '');
      await fetch('/api/asset?path=' + encodeURIComponent(own), { method: 'DELETE' });
      apply(slot.dataset.asset, null); changed();
    });
  });
}
const kindBadge = k => `<span class="badge ${k === 'playable' ? 'ok' : k === 'collector' ? 'info' : ''}">${k === 'collector' ? 'Fallen Collector' : k}</span>`;

// ---- Overview ----
function viewOverview() {
  resetView();
  const f = state.charFilter;
  const chars = ALL_CHARS.filter(ch => matchesCharFilter(ch, f));
  const tierStats = TIERS.map(t => {
    const ready = ALL_CHARS.filter(ch => charPlan(ch.id).enabled && slotStatus(ch.id, t) === 'ok').length;
    return { t, ready, pool: tierPool(t).size, packs: packsForTier(t).filter(p => packPlan(p.id).fromTier === t).length };
  });
  view().innerHTML = `<h2>Overview</h2>
  <p class="muted">Each cell is one character's deck for one tier. Green: legal for that tier's pool, banlist and deck rules. Amber: has problems. Click a cell to open the deck builder.</p>
  <div class="row panel">
    <input type="search" id="ov-q" placeholder="Filter characters" value="${esc(f.q)}">
    <select id="ov-kind"><option value="">All characters</option>${['playable', 'opponent', 'collector'].map(k => `<option ${f.kind === k ? 'selected' : ''} value="${k}">${k === 'collector' ? 'Fallen Collectors' : k[0].toUpperCase() + k.slice(1) + 's'}</option>`).join('')}</select>
    ${eraSelect('ov-era', f.era)}
    <span class="muted">${chars.length} characters</span>
  </div>
  <table class="matrix"><thead>
    <tr><th></th>${plan.eras.map(e => `<th class="era" colspan="${e.tiers.length}" title="${esc(e.format)}">${esc(e.name)}<br><span class="muted">${esc(e.format)}</span></th>`).join('')}</tr>
    <tr><th>Character</th>${TIERS.map(t => `<th class="era">${t}</th>`).join('')}</tr>
    <tr><th class="muted">Ready decks / pool size</th>${tierStats.map(s => `<th class="era" title="${s.pool} cards in pool, ${s.packs} packs open at this tier">${s.ready}<br><span class="muted">${s.pool}</span></th>`).join('')}</tr>
  </thead><tbody>
  ${chars.map(ch => `<tr><td class="name" data-char="${ch.id}"><img class="portrait" src="${charImg(ch)}" loading="lazy">${esc(ch.name)} ${charPlan(ch.id).enabled ? '' : '<span class="badge">off</span>'}</td>
    ${TIERS.map(t => { const s = slotStatus(ch.id, t); const role = charPlan(ch.id).roles[t]; return `<td class="cell ${s}" data-char="${ch.id}" data-tier="${t}" title="Tier ${t}${role ? ' · ' + role : ''}">${s === 'empty' ? '·' : role === 'boss' ? 'B' : s === 'ok' ? '✓' : '!'}</td>`; }).join('')}</tr>`).join('')}
  </tbody></table>`;
  $('#ov-q').addEventListener('input', e => { f.q = e.target.value; viewOverview(); $('#ov-q').focus(); $('#ov-q').setSelectionRange(f.q.length, f.q.length); });
  $('#ov-kind').addEventListener('change', e => { f.kind = e.target.value; viewOverview(); });
  $('#ov-era').addEventListener('change', e => { f.era = e.target.value; viewOverview(); });
  view().querySelector('tbody').addEventListener('click', e => {
    const td = e.target.closest('[data-char]'); if (!td) return;
    location.hash = td.dataset.tier ? `deck/${td.dataset.char}/${td.dataset.tier}` : `character/${td.dataset.char}`;
  });
}

// ---- Characters ----
function newCharacter(base = null) {
  const id = Math.max(FIRST_CUSTOM_ID - 1, ...plan.customCharacters.map(c => c.id)) + 1;
  const cc = { id, name: base ? `${base.name} (new)` : 'New character', kind: base?.kind === 'collector' ? 'collector' : base?.kind || 'opponent',
    theme: base?.theme || '', color: base?.color || '', unlock: '', startingRelic: base?.startingRelic || null,
    signatureCards: [...(base?.signatureCards || [])], startingPacks: [...(base?.startingPacks || [])] };
  plan.customCharacters.push(cc);
  plan.characters[id] = { enabled: true, roles: {}, decks: base ? JSON.parse(JSON.stringify(charPlan(base.id).decks)) : {}, notes: base ? `Based on ${base.name} (#${base.id}).` : '' };
  if (base) { for (const cid of charCards(base.id)) setTag(cid, id, true); const s = studioLink(base); if (s) plan.characters[id].studio = s.id; }
  rebuildChars(); changed({ pools: true });
  location.hash = 'character/' + id;
}

function eraSelect(id, value) {
  return `<select id="${id}"><option value="">All eras</option>${plan.eras.map(e => `<option ${value === e.id ? 'selected' : ''} value="${e.id}">${esc(e.name)}</option>`).join('')}</select>`;
}
const matchesCharFilter = (ch, f) => (!f.kind || ch.kind === f.kind) && (!f.era || charEra(ch) === f.era) && (!f.q || ch.name.toLowerCase().includes(f.q.toLowerCase()));

// Studio duelists that can still be imported: in one of the game's eras and not yet linked to a character.
function importableDuelists() {
  const linked = new Set([...Object.values(LIBRARY.match), ...Object.values(plan.characters).map(c => c.studio).filter(Boolean)]);
  return LIBRARY.duelists.filter(d => SERIES_ERA[d.series] && !linked.has(d.id));
}
// Creates a planner character for each Studio duelist, with its portrait, era and description, tagged with its cards.
function importDuelists(duelists, { sources, enable }) {
  let id = Math.max(FIRST_CUSTOM_ID - 1, ...plan.customCharacters.map(c => c.id));
  let tags = 0;
  for (const d of duelists) {
    id += 1;
    plan.customCharacters.push({ id, name: d.name, kind: 'opponent', theme: '', color: '', unlock: '', startingRelic: null, signatureCards: [], startingPacks: [],
      era: SERIES_ERA[d.series], series: d.series, studioPortrait: d.portrait || '' });
    plan.characters[id] = { enabled: !!enable, roles: {}, decks: {}, notes: d.description || '', studio: d.id };
    for (const s of sources) for (const cid of d.sources[s] || []) { if (!tagsOf(cid).includes(id)) tags++; setTag(cid, id, true); }
  }
  rebuildChars(); changed();
  return tags;
}

function viewCharacters() {
  resetView();
  const f = state.charFilter;
  const deletedView = f.kind === 'deleted';
  const chars = (deletedView ? DELETED_CHARS : ALL_CHARS).filter(ch => deletedView ? (!f.q || ch.name.toLowerCase().includes(f.q.toLowerCase())) : matchesCharFilter(ch, f));
  const importable = importableDuelists();
  const tagCount = tagCounts();
  view().innerHTML = `<h2>Characters</h2>
  <div class="row panel">
    <button id="ch-new" class="primary">New character</button>
    ${LIBRARY.duelists.length && showStudio() ? `<button id="ch-import">Import from Yu-Gi-Oh! Studio (${importable.length})</button>` : ''}
    <input type="search" id="ch-q" placeholder="Filter characters" value="${esc(f.q)}">
    <select id="ch-kind"><option value="">All characters</option>${['playable', 'opponent', 'collector'].map(k => `<option ${f.kind === k ? 'selected' : ''} value="${k}">${k === 'collector' ? 'Fallen Collectors' : k[0].toUpperCase() + k.slice(1) + 's'}</option>`).join('')}<option ${deletedView ? 'selected' : ''} value="deleted">Deleted (${DELETED_CHARS.length})</option></select>
    ${eraSelect('ch-era', f.era)}
    <span class="muted">${chars.length} ${deletedView ? 'deleted characters: open one to see it, or restore them' : 'characters · a character is available in the campaign when it is switched on and has a legal deck for a tier'}</span>
    <span class="grow"></span>${chars.length ? (deletedView ? `<button id="ch-bulk" class="small">Restore all shown</button>` : `<button id="ch-bulk" class="small danger">Delete all shown</button>`) : ''}
  </div>
  <div id="ch-importpanel"></div>
  <div class="char-grid">${chars.slice(0, state.charLimit ??= 300).map(ch => {
    const cp = charPlan(ch.id), ok = TIERS.filter(t => slotStatus(ch.id, t) === 'ok').length, warn = TIERS.filter(t => slotStatus(ch.id, t) === 'warn').length, miss = missingAssets(ch), era = plan.eras.find(e => e.id === charEra(ch));
    return `<div class="panel char" data-char="${ch.id}"><img src="${charImg(ch)}" loading="lazy"><div>
      <b>${esc(ch.name)}</b> <span class="muted">#${ch.id}</span><br>${kindBadge(ch.kind)} ${era ? `<span class="badge">${esc(era.name)}</span>` : ''} ${ch.custom ? '<span class="badge info">new</span>' : ''} ${cp.enabled ? '<span class="badge ok">in campaign</span>' : '<span class="badge">off</span>'}
      <div class="muted">${ok} ready${warn ? `, <span style="color:var(--warn)">${warn} with issues</span>` : ''} of 18 tiers · ${tagCount.get(ch.id) || 0} cards</div>
      ${miss.length ? `<span class="badge warn">missing ${miss.join(' & ')}</span>` : ''}
    </div></div>`;
  }).join('')}</div>${chars.length > state.charLimit ? `<p><button id="ch-more" class="small">Show more (${chars.length - state.charLimit} left)</button></p>` : ''}`;
  $('#ch-new').addEventListener('click', () => newCharacter());
  $('#ch-more')?.addEventListener('click', () => { state.charLimit += 300; viewCharacters(); });
  $('#ch-bulk')?.addEventListener('click', () => {
    if (!deletedView && !confirm(`Delete ${chars.length} characters from the plan? They stay restorable under "Deleted".`)) return;
    setCharDeleted(chars.map(c => c.id), !deletedView); toast(`${deletedView ? 'Restored' : 'Deleted'} ${chars.length} characters.`); viewCharacters();
  });
  $('#ch-q').addEventListener('input', e => { f.q = e.target.value; viewCharacters(); $('#ch-q').focus(); $('#ch-q').setSelectionRange(f.q.length, f.q.length); });
  $('#ch-kind').addEventListener('change', e => { f.kind = e.target.value; viewCharacters(); });
  $('#ch-era').addEventListener('change', e => { f.era = e.target.value; viewCharacters(); });
  view().querySelector('.char-grid').addEventListener('click', e => { const c = e.target.closest('[data-char]'); if (c) location.hash = 'character/' + c.dataset.char; });
  $('#ch-import')?.addEventListener('click', () => {
    const box = $('#ch-importpanel');
    if (box.innerHTML) { box.innerHTML = ''; return; }
    const bySeries = {}; for (const d of importable) (bySeries[d.series] ??= []).push(d);
    const sources = LIBRARY.sources.filter(s => LIBRARY.duelists.some(d => d.sources[s]));
    box.innerHTML = `<div class="panel"><h3 style="margin-top:0">Import duelists from Yu-Gi-Oh! Studio</h3>
      <p class="muted" style="margin-top:0">Adds Studio's duelists from the game's eras as new characters (opponents), with their portrait, era and description, tagged with their cards. Duelists already linked to a character are skipped, so nothing is replaced.</p>
      <div class="row">${Object.keys(SERIES_ERA).filter(s => bySeries[s]).map(s => `<label><input type="checkbox" data-series="${esc(s)}" checked> ${esc(s)} <span class="muted">(${bySeries[s].length})</span></label>`).join('') || '<span class="muted">Every duelist from these eras is already imported.</span>'}</div>
      <div class="row" style="margin-top:6px"><span class="muted">Tag cards from</span>${sources.map(s => `<label><input type="checkbox" data-source="${s}" checked> ${esc(STUDIO_SOURCE_NAMES[s] || s)}</label>`).join('')}</div>
      <div class="row" style="margin-top:6px"><label><input type="checkbox" id="imp-cards" checked> Only duelists with cards</label><label><input type="checkbox" id="imp-on"> Switch them on in the campaign</label>
        <span class="grow"></span><span class="muted" id="imp-count"></span><button id="imp-go" class="primary">Import</button></div></div>`;
    const picked = () => {
      const series = [...box.querySelectorAll('[data-series]:checked')].map(i => i.dataset.series), srcs = [...box.querySelectorAll('[data-source]:checked')].map(i => i.dataset.source);
      const only = $('#imp-cards').checked;
      return { srcs, list: importable.filter(d => series.includes(d.series) && (!only || srcs.some(s => d.sources[s]?.length))) };
    };
    const count = () => { $('#imp-count').textContent = `${picked().list.length} duelists`; };
    box.addEventListener('change', count); count();
    $('#imp-go').addEventListener('click', () => {
      const { srcs, list } = picked(); if (!list.length) return toast('Nothing to import.');
      if (!confirm(`Add ${list.length} characters to the plan?`)) return;
      const tags = importDuelists(list, { sources: srcs, enable: $('#imp-on').checked });
      toast(`Imported ${list.length} characters and ${tags} card tags.`); viewCharacters();
    });
  });
}

function viewCharacter(id) {
  resetView();
  const ch = CHARS.get(+id); if (!ch) return viewCharacters();
  const cp = charPlan(ch.id), cc = ch.custom ? plan.customCharacters.find(c => c.id === ch.id) : null;
  const bg = charAsset(ch, 'background').url;
  const slots = ['portrait', 'background', ...(ch.variant || charAsset(ch, 'variant-background').url ? ['variant-background'] : [])];
  // Playable characters also have a duelist sleeve (the same entry as on the Sleeves tab).
  const sleeve = ch.kind === 'playable' ? allSleeves().find(s => s.id === `duelist-${ch.id}`) : null;
  const tagged = charCards(ch.id), studio = studioFor(ch);
  const packNames = ids => ids.filter(Boolean).map(p => PACKS.get(p)?.name || p).filter((v, i, a) => a.indexOf(v) === i).join(', ');
  const info = cc ? `<div class="form-grid cc-form" style="margin-top:8px">
      <label>Name <input data-cc="name" value="${esc(cc.name)}"></label>
      <label>Kind <select data-cc="kind">${['playable', 'opponent', 'collector'].map(k => `<option ${cc.kind === k ? 'selected' : ''} value="${k}">${k === 'collector' ? 'Fallen Collector' : k}</option>`).join('')}</select></label>
      <label>Era <select data-cc="era"><option value="">—</option>${plan.eras.map(e => `<option ${cc.era === e.id ? 'selected' : ''} value="${e.id}">${esc(e.name)}</option>`).join('')}</select></label>
      <label>Theme <input data-cc="theme" value="${esc(cc.theme)}" placeholder="e.g. Dragon / LIGHT"></label>
      <label>Colour <input type="color" data-cc="color" value="${esc(cc.color || '#d9a441')}"></label>
      <label>Starting relic <select data-cc="startingRelic"><option value="">None</option>${allRelics().map(r => `<option ${cc.startingRelic === r.id ? 'selected' : ''} value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>
      <label>Unlock <input data-cc="unlock" value="${esc(cc.unlock)}" placeholder="How the player unlocks this character"></label>
      <label style="grid-column:1/-1">Signature cards <input data-cc="signatureCards"value="${esc(cc.signatureCards.join(', '))}" placeholder="Card names, comma separated"></label>
      <label style="grid-column:1/-1">Starting packs <input data-cc="startingPacks" list="cc-packs" value="${esc(cc.startingPacks.join(', '))}" placeholder="Pack IDs, comma separated"></label>
      <datalist id="cc-packs">${livePacks().map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</datalist>
    </div>`
    : `<table style="margin-top:8px">
        <tr><td class="muted">Theme</td><td>${esc(ch.theme) || '—'}</td></tr>
        <tr><td class="muted">Unlock</td><td>${esc(ch.unlock) || '—'}</td></tr>
        <tr><td class="muted">Starting relic</td><td>${esc(ch.startingRelicName || ch.startingRelic) || '—'}</td></tr>
        <tr><td class="muted">Signature cards</td><td>${esc(ch.signatureCards.join(', ')) || '—'}</td></tr>
        <tr><td class="muted">Packs</td><td>${esc(packNames([ch.pack, ...ch.startingPacks])) || '—'}</td></tr>
        <tr><td class="muted">Game decks</td><td>${ch.gameDecks.map(d => esc(d.label)).join(', ') || '—'}</td></tr>
      </table>`;
  view().innerHTML = `<p><a href="#characters" class="muted">← Characters</a></p>
  ${cp.deleted ? `<div class="panel deleted-banner row"><b>Deleted from the plan.</b><span class="muted">It is left out of the overview, deck lists, library and sleeves.</span><span class="grow"></span><button class="small primary" id="c-restore">Restore</button></div>` : ''}
  <div class="panel char-head">
    <img class="hero" src="${bg || charImg(ch)}">
    <div class="grow">
      <h2><img class="portrait" style="width:48px;height:48px" src="${charImg(ch)}"> <span id="c-title">${esc(ch.name)}</span> <span class="muted">#${ch.id}${ch.custom ? ' (planner ID)' : ''}</span></h2>
      <div class="row">${kindBadge(ch.kind)} ${ch.custom ? '<span class="badge info">created in the planner</span>' : ''} ${ch.variant ? `<span class="badge">Variant: ${esc(ch.variant)}</span>` : ''}
        <label><input type="checkbox" id="c-enabled" ${cp.enabled ? 'checked' : ''}> Available in campaign</label>
        <span class="grow"></span>
        <button class="small" id="c-copy">New character based on this</button>
        ${ch.custom ? '<button class="small danger" id="c-delete">Delete character</button>' : cp.deleted ? '' : '<button class="small danger" id="c-hide">Delete character</button>'}</div>
      ${info}
      <h3>Planner notes</h3><textarea id="c-notes" placeholder="Story role, unlock idea, era appearances…">${esc(cp.notes)}</textarea>
    </div>
  </div>
  <div class="panel"><h3 style="margin-top:0">Assets</h3>
    <p class="muted" style="margin-top:0">Drop an image on a slot (or click it) to replace it. Uploads are kept in planner/assets/; the game's files are not changed.</p>
    <div class="asset-row">${slots.map(s => assetSlot(s, ASSET_SLOTS[s], charAsset(ch, s), { wide: s !== 'portrait' })).join('')}
      ${sleeve ? assetSlot('sleeve', 'Card sleeve', sleeveArt(sleeve)) : ''}</div>
    ${sleeve ? `<p class="muted" style="margin:6px 0 0">Sleeve unlock: ${esc(sleeveText(sleeve))} <a href="#sleeves/${encodeURIComponent(sleeve.id)}">Change unlock</a></p>` : ''}</div>
  <div class="panel"><div class="row"><h3 style="margin:0">Cards <span class="muted">(${tagged.length} tagged)</span></h3><span class="grow"></span><button class="small primary" data-lib="all">Tag cards in the library</button></div>
    ${LIBRARY.duelists.length && showStudio() ? `<div class="row" style="margin-top:8px"><span class="muted">Yu-Gi-Oh! Studio duelist</span>
      <input id="c-studio" list="c-studio-list" value="${esc(studio?.name || '')}" placeholder="Not linked: pick a duelist"><datalist id="c-studio-list">${LIBRARY.duelists.map(x => `<option value="${esc(x.name)}">${esc(x.series)}</option>`).join('')}</datalist>
      ${cp.studio !== undefined ? '<button class="small" id="c-studio-auto">Use automatic match</button>' : ''}
      ${studio ? Object.keys(studio.sources).map(s => { const ids = studioCards(studio, s), n = ids.filter(i => tagged.includes(i)).length; return `<button class="small" data-lib="studio:${s}" title="Review in the library">${esc(STUDIO_SOURCE_NAMES[s] || s)} ${n}/${ids.length}</button>`; }).join('') : ''}</div>` : ''}
    <div class="card-grid" id="c-cards" style="margin-top:8px">${tagged.map(i => CARDS.get(i)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)).map(c => cardTile(c, { focus: ch.id })).join('') || '<span class="muted" style="grid-column:1/-1">No cards tagged yet. Tagged cards are highlighted in this character\'s deck builder and marked in the pack editor.</span>'}</div>
    ${tagged.length ? '<p class="muted" style="margin:6px 0 0">Right-click a card to untag it.</p>' : ''}</div>
  ${plan.eras.map(era => `<h3>${esc(era.name)} <span class="muted">· ${esc(era.format)}</span></h3><div class="tier-slots">${era.tiers.map(t => {
    const d = cp.decks[t], s = slotStatus(ch.id, t), iss = d ? deckIssues(d, t) : [];
    return `<div class="slot ${s}"><div class="row"><b>Tier ${t}</b><span class="grow"></span>
      <select data-role="${t}" title="Role in the campaign"><option value="">Opponent</option><option ${cp.roles[t] === 'boss' ? 'selected' : ''} value="boss">Boss</option><option ${cp.roles[t] === 'excluded' ? 'selected' : ''} value="excluded">Not offered</option></select></div>
      <div class="muted">${d ? `${d.main.length} main · ${d.extra.length} extra · ${(d.side || []).length} side` : 'No deck yet'}</div>
      ${iss.length ? `<div style="color:var(--warn);font-size:12px">${iss.length} issue${iss.length > 1 ? 's' : ''}: ${esc(iss[0])}</div>` : d ? '<div style="color:var(--ok);font-size:12px">Legal</div>' : ''}
      <div class="row" style="margin-top:6px"><button class="small primary" data-open="${t}">${d ? 'Edit deck' : 'Build deck'}</button></div></div>`;
  }).join('')}</div>`).join('')}`;
  $('#c-enabled').addEventListener('change', e => { cp.enabled = e.target.checked; changed(); });
  $('#c-notes').addEventListener('input', e => { cp.notes = e.target.value; changed(); });
  view().addEventListener('change', e => { const r = e.target.dataset.role; if (r) { if (e.target.value) cp.roles[r] = e.target.value; else delete cp.roles[r]; changed(); } });
  view().addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) location.hash = `deck/${ch.id}/${b.dataset.open}`; });
  bindAssetSlots(view(), {
    pathFor: (slot, ext) => slot === 'sleeve' ? `sleeves/${sleeve.id}.${ext}` : `characters/${ch.id}/${slot}.${ext}`,
    apply: (slot, rel) => {
      const store = slot === 'sleeve' ? sleevePlan(sleeve.id) : (cp.assets ??= {}), field = slot === 'sleeve' ? 'image' : slot;
      if (rel) store[field] = rel; else delete store[field];
      viewCharacter(ch.id);
    },
  });
  $('#c-copy').addEventListener('click', () => newCharacter(ch));
  // A game character is only marked deleted (restorable); a planner-made one is removed outright (#c-delete below).
  $('#c-hide')?.addEventListener('click', () => {
    if (!confirm(`Delete ${ch.name} from the plan? Its decks and tags are kept, and you can restore it under Characters → Deleted.`)) return;
    setCharDeleted([ch.id], true); toast(`Deleted ${ch.name}.`); location.hash = 'characters';
  });
  $('#c-restore')?.addEventListener('click', () => { setCharDeleted([ch.id], false); viewCharacter(ch.id); toast(`Restored ${ch.name}.`); });
  view().querySelectorAll('[data-lib]').forEach(b => b.addEventListener('click', () => { state.libShow = b.dataset.lib; location.hash = 'library/' + ch.id; }));
  $('#c-cards').addEventListener('contextmenu', e => { const el = e.target.closest('.card'); if (!el) return; e.preventDefault(); setTag(+el.dataset.id, ch.id, false); changed(); viewCharacter(ch.id); });
  $('#c-studio')?.addEventListener('change', e => {
    const v = e.target.value.trim(), d = LIBRARY.duelists.find(x => x.name === v);
    if (v && !d) return toast('Pick a duelist from the list.');
    cp.studio = d ? d.id : ''; changed(); viewCharacter(ch.id);
  });
  $('#c-studio-auto')?.addEventListener('click', () => { delete cp.studio; changed(); viewCharacter(ch.id); });
  if (!cc) return;
  view().addEventListener('input', e => {
    const k = e.target.dataset.cc; if (!k) return;
    const v = e.target.value;
    cc[k] = k === 'signatureCards' || k === 'startingPacks' ? v.split(',').map(s => s.trim()).filter(Boolean) : k === 'startingRelic' ? v || null : v;
    rebuildChars(); changed();
    if (k === 'name') $('#c-title').textContent = v;
  });
  $('#c-delete').addEventListener('click', async () => {
    if (!confirm(`Delete ${cc.name}, its decks and its uploaded images?`)) return;
    for (const rel of Object.values(cp.assets || {})) await fetch('/api/asset?path=' + encodeURIComponent(rel), { method: 'DELETE' });
    plan.customCharacters = plan.customCharacters.filter(c => c.id !== cc.id); delete plan.characters[cc.id];
    for (const id of charCards(cc.id)) setTag(id, cc.id, false);
    rebuildChars(); changed(); location.hash = 'characters';
  });
}

// ---- Deck builder ----
function viewDeck(id, tier) {
  resetView();
  const ch = CHARS.get(+id); tier = +tier; if (!ch || !tier) return viewCharacters();
  const cp = charPlan(ch.id), era = eraOf(tier);
  const deck = () => cp.decks[tier] ??= { main: [], extra: [], side: [] };
  const poolCards = () => [...tierPool(tier)].map(i => CARDS.get(i)).filter(Boolean);
  const f = state.poolFilter;
  const sources = [...ch.gameDecks.map((d, i) => ({ key: 'g' + i, label: d.label, deck: d.deck })),
    ...Object.entries(cp.decks).filter(([t]) => +t !== tier).map(([t, d]) => ({ key: 't' + t, label: `Planner Tier ${t}`, deck: d }))];

  function counts() { const m = new Map(); if (cp.decks[tier]) for (const id of [...cp.decks[tier].main, ...cp.decks[tier].extra, ...(cp.decks[tier].side || [])]) m.set(id, (m.get(id) || 0) + 1); return m; }
  function add(id, zone) {
    const c = CARDS.get(id); if (!c) return;
    if (!tierPool(tier).has(id)) return toast(`${c.name} is not in the Tier ${tier} pool.`);
    if (zone === 'extra' && !isExtra(c)) zone = 'main';
    if (zone === 'main' && isExtra(c)) zone = 'extra';
    const n = counts().get(id) || 0, lim = limitOf(tier, id);
    if (n >= lim) return toast(lim === 0 ? `${c.name} is Forbidden in ${era.format}.` : `${c.name} is limited to ${lim} in ${era.format}.`);
    (deck()[zone] ??= []).push(id); changed(); renderDeck(); renderPool();
  }
  function remove(zone, index) { deck()[zone].splice(index, 1); changed(); renderDeck(); renderPool(); }

  view().innerHTML = `<p><a href="#character/${ch.id}" class="muted">← ${esc(ch.name)}</a></p>
  <div class="row panel"><img class="portrait" style="width:40px;height:40px" src="${charImg(ch)}">
    <h2 style="margin:0">${esc(ch.name)} · Tier ${tier}</h2>
    <span class="badge info">${esc(era.name)} · ${esc(era.format)}</span>
    <span class="muted">Main ${era.rules.mainMin}–${era.rules.mainMax} · Extra ≤ ${era.rules.extraMax} · Side ≤ ${era.rules.sideMax}</span>
    <span class="grow"></span>
    <select id="d-tier">${TIERS.map(t => `<option ${t === tier ? 'selected' : ''} value="${t}">Tier ${t} ${cp.decks[t] ? '●' : ''}</option>`).join('')}</select>
    <select id="d-import"><option value="">Copy deck from…</option>${sources.map(s => `<option value="${s.key}">${esc(s.label)}</option>`).join('')}</select>
    <button id="d-ydk">Download .ydk</button>
    <button id="d-clear" class="danger">Clear</button>
  </div>
  <div class="builder">
    <div class="panel pool"><div class="row"><h3 style="margin:0">Tier ${tier} card pool</h3>
      <select id="pf-tag"><option value="">Whole pool</option><option ${state.deckTag === 'mine' ? 'selected' : ''} value="mine">${esc(ch.name)}'s cards ★</option>${studioFor(ch) ? `<option ${state.deckTag === 'studio' ? 'selected' : ''} value="studio">Studio suggests</option>` : ''}<option ${state.deckTag === 'free' ? 'selected' : ''} value="free">Not tagged for anyone</option></select>
      <span class="muted" id="pool-count"></span></div>
      <p class="muted" style="margin:4px 0 8px">Drag cards into the deck, or click to add (Shift+click: Side Deck). Drag deck cards back here, or right-click them, to remove. ★ marks ${esc(ch.name)}'s tagged cards, ◆ other characters'.</p>
      ${filterBar(f, 'pf-')}<div id="pool" class="card-grid"></div><div id="pool-more"></div></div>
    <div><div class="panel" id="issues"></div><div id="zones"></div></div>
  </div>`;

  function renderPool() {
    const tag = state.deckTag === 'studio' && !studioFor(ch) ? '' : state.deckTag || '', sugg = tag === 'studio' ? new Set(studioCards(studioFor(ch))) : null;
    const src = poolCards().filter(c => !tag || (tag === 'mine' ? tagsOf(c.id).includes(ch.id) : tag === 'studio' ? sugg.has(c.id) : !tagsOf(c.id).length));
    const list = filterCards(src, f), cnt = counts();
    // This character's tagged cards first, so they are easy to find in a big pool.
    if (!tag) list.sort((a, b) => tagsOf(b.id).includes(ch.id) - tagsOf(a.id).includes(ch.id));
    $('#pool-count').textContent = `${list.length} of ${tierPool(tier).size} cards`;
    $('#pool').innerHTML = list.slice(0, state.poolLimit).map(c => {
      const lim = limitOf(tier, c.id), n = cnt.get(c.id) || 0;
      return cardTile(c, { count: n, tier, focus: ch.id, extraClass: n >= lim ? 'dim' : '', attrs: 'draggable="true" data-from="pool"' });
    }).join('');
    $('#pool-more').innerHTML = list.length > state.poolLimit ? `<button class="small" id="more">Show more (${list.length - state.poolLimit} left)</button>` : '';
    $('#more')?.addEventListener('click', () => { state.poolLimit += 480; renderPool(); });
  }
  function renderDeck() {
    const d = cp.decks[tier] || { main: [], extra: [], side: [] }, iss = deckIssues(d, tier), pool = tierPool(tier);
    $('#issues').innerHTML = !cp.decks[tier] ? '<span class="muted">Empty deck. Add cards from the pool, or copy a game deck.</span>'
      : iss.length ? `<b style="color:var(--warn)">${iss.length} issue${iss.length > 1 ? 's' : ''}</b><ul class="issues">${iss.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '<b style="color:var(--ok)">Legal for this tier.</b>';
    const sortZone = ids => ids.map((id, i) => ({ id, i, c: CARDS.get(id) })).sort((a, b) => kindOf(a.c || { type: 0 }).localeCompare(kindOf(b.c || { type: 0 })) || (a.c?.name || '').localeCompare(b.c?.name || ''));
    $('#zones').innerHTML = ['main', 'extra', 'side'].map(z => {
      const ids = d[z] || [], m = ids.filter(id => CARDS.get(id)?.type & T.MONSTER && !isExtra(CARDS.get(id))).length, s = ids.filter(id => CARDS.get(id)?.type & T.SPELL).length, t = ids.filter(id => CARDS.get(id)?.type & T.TRAP).length;
      return `<div class="zone" data-zone="${z}"><h3>${z === 'main' ? 'Main Deck' : z === 'extra' ? 'Extra Deck' : 'Side Deck'} <span class="badge">${ids.length}</span>
        ${z === 'main' ? `<span class="muted" style="font-size:12px;font-weight:400">${m} monsters · ${s} spells · ${t} traps</span>` : ''}</h3>
        <div class="card-grid">${sortZone(ids).map(({ id, i, c }) => c ? cardTile(c, { tier, extraClass: pool.has(id) ? '' : 'bad', attrs: `draggable="true" data-from="${z}" data-index="${i}"` }) : `<div class="card bad" data-from="${z}" data-index="${i}"><div class="nm">Unknown ${id}</div></div>`).join('')}</div></div>`;
    }).join('');
  }
  renderPool(); renderDeck();
  bindFilters(f, 'pf-', renderPool);
  $('#pf-tag').addEventListener('change', e => { state.deckTag = e.target.value; state.poolLimit = 240; renderPool(); });

  // Drag and drop
  view().addEventListener('dragstart', e => { const el = e.target.closest('.card'); if (!el) return; e.dataTransfer.setData('text/plain', JSON.stringify({ id: +el.dataset.id, from: el.dataset.from, index: +el.dataset.index })); e.dataTransfer.effectAllowed = 'move'; });
  view().addEventListener('dragover', e => { const z = e.target.closest('.zone, .pool'); if (z) { e.preventDefault(); z.classList.add('over'); } });
  view().addEventListener('dragleave', e => { const z = e.target.closest('.zone, .pool'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  view().addEventListener('drop', e => {
    const z = e.target.closest('.zone, .pool'); if (!z) return; e.preventDefault(); z.classList.remove('over');
    let data; try { data = JSON.parse(e.dataTransfer.getData('text/plain')); } catch { return; }
    const to = z.dataset.zone || 'pool';
    if (to === 'pool') { if (data.from !== 'pool') remove(data.from, data.index); return; }
    if (data.from === to) return;
    if (data.from !== 'pool') { deck()[data.from].splice(data.index, 1); }
    const before = JSON.stringify(cp.decks[tier]);
    add(data.id, to);
    if (data.from !== 'pool' && JSON.stringify(cp.decks[tier]) === before) { deck()[data.from].splice(data.index, 0, data.id); renderDeck(); }
  });
  $('#pool').addEventListener('click', e => { const el = e.target.closest('.card'); if (el) add(+el.dataset.id, e.shiftKey ? 'side' : 'main'); });
  $('#zones').addEventListener('contextmenu', e => { const el = e.target.closest('.card'); if (el) { e.preventDefault(); remove(el.dataset.from, +el.dataset.index); } });
  $('#d-tier').addEventListener('change', e => location.hash = `deck/${ch.id}/${e.target.value}`);
  $('#d-import').addEventListener('change', e => {
    const s = sources.find(x => x.key === e.target.value); e.target.value = ''; if (!s) return;
    if (cp.decks[tier] && !confirm(`Replace the Tier ${tier} deck with "${s.label}"?`)) return;
    cp.decks[tier] = JSON.parse(JSON.stringify({ main: s.deck.main, extra: s.deck.extra, side: s.deck.side || [] }));
    changed(); renderDeck(); renderPool();
  });
  $('#d-clear').addEventListener('click', () => { if (cp.decks[tier] && confirm(`Delete ${ch.name}'s Tier ${tier} deck?`)) { delete cp.decks[tier]; changed(); renderDeck(); renderPool(); } });
  $('#d-ydk').addEventListener('click', () => {
    const d = cp.decks[tier]; if (!d) return toast('The deck is empty.');
    const text = `#created by Campaign Planner\n#main\n${d.main.join('\n')}\n#extra\n${d.extra.join('\n')}\n!side\n${(d.side || []).join('\n')}\n`;
    download(`${ch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tier-${tier}.ydk`, text);
  });
}

// ---- Eras & rules ----
function viewEras() {
  resetView();
  view().innerHTML = `<h2>Eras &amp; Rules</h2><p class="muted">Each era groups three tiers and owns their rules and banlist. Rules here are planning values: the game currently only supports Master Rule 1 and 2, so later eras need engine and UI work before they can be played.</p>
  ${plan.eras.map((e, i) => `<div class="panel" data-era="${i}">
    <div class="row"><h3 style="margin:0">Tiers ${e.tiers.join(', ')}</h3>
      <input data-k="name" value="${esc(e.name)}" placeholder="Era name"><input data-k="format" value="${esc(e.format)}" placeholder="Format">
      <span class="muted">${Object.keys(e.banlist).length} banlist entries · pool at Tier ${e.tiers.at(-1)}: ${tierPool(e.tiers.at(-1)).size} cards</span>
      <a href="#banlists/${e.id}">Edit banlist</a> · <a href="#tiers/${e.tiers[0]}">Edit pools</a></div>
    <div class="form-grid" style="margin-top:8px">
      <label>Master Rule <select data-r="masterRule">${[1, 2, 3, 4, 5].map(n => `<option ${e.rules.masterRule === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Starting LP <input type="number" data-r="startingLP" value="${e.rules.startingLP}" step="500"></label>
      <label>Opening hand <input type="number" data-r="handSize" value="${e.rules.handSize}"></label>
      <label>Draws per turn <input type="number" data-r="drawPerTurn" value="${e.rules.drawPerTurn}"></label>
      <label>First player draws <input type="checkbox" data-r="firstPlayerDraws" ${e.rules.firstPlayerDraws ? 'checked' : ''}></label>
      <label>Main Deck min <input type="number" data-r="mainMin" value="${e.rules.mainMin}"></label>
      <label>Main Deck max <input type="number" data-r="mainMax" value="${e.rules.mainMax}"></label>
      <label>Extra Deck max <input type="number" data-r="extraMax" value="${e.rules.extraMax}"></label>
      <label>Side Deck max <input type="number" data-r="sideMax" value="${e.rules.sideMax}"></label>
    </div>
    <h3>Rule notes</h3><textarea data-r="notes" placeholder="Special rules, break-through event, story…">${esc(e.rules.notes)}</textarea>
  </div>`).join('')}`;
  view().addEventListener('input', e => {
    const box = e.target.closest('[data-era]'); if (!box) return; const era = plan.eras[+box.dataset.era];
    if (e.target.dataset.k) era[e.target.dataset.k] = e.target.value;
    const r = e.target.dataset.r; if (r) era.rules[r] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' || r === 'masterRule' ? +e.target.value : e.target.value;
    changed({ pools: true });
  });
}

// ---- Tier pools ----
// A tier's pool is the cards of every enabled pack opened by that tier. This view assigns packs to tiers and shows the
// resulting pool; cards go into packs in the pack editor.
function newCustomPack(name, fromTier = 1, cards = [], extra = {}) {
  const base = 'PLAN-' + name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  let id = base, n = 2;
  while (PACKS.has(id)) id = `${base}-${n++}`;
  const p = { id, name, date: '', region: 'CUSTOM', draftOnly: false, size: 9, cards: [...cards], ...extra };
  plan.customPacks.push(p); PACKS.set(id, { ...p, source: 'custom' }); plan.packs[id] = { source: 'custom', fromTier, enabled: true };
  changed({ pools: true });
  return id;
}

function viewTiers(tier = '1') {
  resetView();
  tier = +tier;
  const tp = plan.tiers[tier] ??= { notes: '' };
  const era = eraOf(tier);
  const f = state.tierFilter ??= { q: '', kind: '', attr: '', race: '', sort: 'name' };
  state.tierZone ??= 'new';
  const prev = tier > 1 ? tierPool(tier - 1) : new Set(), pool = tierPool(tier);
  const opening = livePacks().filter(p => packPlan(p.id).fromTier === tier).sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z') || a.name.localeCompare(b.name));
  const others = livePacks().filter(p => packPlan(p.id).fromTier !== tier || !packPlan(p.id).enabled);
  const newBy = p => p.cards.filter(i => !prev.has(i)).length;
  view().innerHTML = `<h2>Tier Pools</h2>
  <div class="split"><div class="panel list">${TIERS.map(t => `<div class="item ${t === tier ? 'active' : ''}" data-t="${t}"><b>Tier ${t}</b><span class="muted">${esc(eraOf(t).name)}</span><span class="grow"></span><span class="muted" style="font-size:11px">${[...PACKS.values()].filter(p => packPlan(p.id).enabled && packPlan(p.id).fromTier === t).length} packs</span><span class="badge">${tierPool(t).size}</span></div>`).join('')}</div>
  <div>
    <div class="panel"><h3 style="margin-top:0">Tier ${tier} · ${esc(era.name)} (${esc(era.format)})</h3>
      <p class="muted" style="margin:0">The pool is the cards of every pack opened by this tier, plus cards added to a tier without a pack: ${pool.size} cards, ${[...pool].filter(i => !prev.has(i)).length} new at this tier, from ${packsForTier(tier).length} packs${tierCards(tier).length ? ` and ${tierCards(tier).length} cards of this tier without a pack` : ''}. To change which cards a pack holds, open it in the pack editor or <a href="#balance/${tier}">Balance packs</a>.</p>
      <details style="margin-top:6px" ${tp.notes ? 'open' : ''}><summary class="muted">Notes</summary><textarea id="t-notes">${esc(tp.notes)}</textarea></details></div>
    <div class="panel"><div class="row"><h3 style="margin:0">Packs opening at Tier ${tier}</h3><span class="muted">${opening.length}</span></div>
      <div class="tpacks">${opening.map(p => { const pp = packPlan(p.id), art = packArt(p).url; return `<div class="tpack ${pp.enabled ? '' : 'off'}" data-pack="${esc(p.id)}">
        ${art ? `<img class="pack-thumb" src="${art}" loading="lazy">` : '<span class="pack-thumb none"></span>'}
        <div class="grow"><a href="#packs/${encodeURIComponent(p.id)}">${esc(p.name)}</a><div class="muted" style="font-size:11px">${p.source === 'custom' ? 'custom' : esc(p.region)}${p.date ? ' · ' + esc(p.date) : ''} · ${p.cards.length} cards, ${newBy(p)} new${pp.enabled ? '' : ' · <b>not in campaign</b>'}</div></div>
        <select data-move title="Move to another tier">${TIERS.map(t => `<option ${t === tier ? 'selected' : ''} value="${t}">Tier ${t}</option>`).join('')}</select>
        <label class="muted" title="Take the pack out of the campaign"><input type="checkbox" data-on ${pp.enabled ? 'checked' : ''}> on</label></div>`; }).join('') || '<p class="muted">No packs open at this tier yet.</p>'}</div>
      <div class="row" style="margin-top:10px">
        <input id="t-assign" list="t-assign-list" class="grow" placeholder="Assign a pack to Tier ${tier}…"><datalist id="t-assign-list">${others.map(p => `<option value="${esc(p.name)}">${esc(p.id)} · now Tier ${packPlan(p.id).fromTier}${packPlan(p.id).enabled ? '' : ', off'}</option>`).join('')}</datalist>
        <button id="t-assignbtn" class="small">Assign</button></div>
      <div class="row" style="margin-top:6px">${productPicker('t-product', '', 'New pack from a real product…')}<button id="t-fromproduct" class="small">Create here</button>
        <button id="t-newpack" class="small primary">New empty pack here</button></div></div>
    <div class="panel"><div class="row"><h3 style="margin:0">Card pool</h3>
      <select id="t-zonemode"><option value="new" ${state.tierZone === 'new' ? 'selected' : ''}>New at this tier</option><option value="pool" ${state.tierZone === 'pool' ? 'selected' : ''}>Whole pool</option></select>
      <span class="muted" id="t-count"></span></div>
      ${filterBar(f, 'tf-')}<div class="fixed-scroll"><div id="t-cards" class="card-grid"></div><div id="t-more"></div></div></div>
  </div></div>`;
  function render() {
    const ids = state.tierZone === 'new' ? [...pool].filter(i => !prev.has(i)) : [...pool];
    const list = filterCards(ids.map(i => CARDS.get(i)).filter(Boolean), f), idx = packIndex();
    $('#t-count').textContent = `${list.length} cards`;
    $('#t-cards').innerHTML = list.slice(0, state.poolLimit).map(c => { const in_ = (idx.get(c.id) || []).map(id => PACKS.get(id)?.name || id);
      return cardTile(c, { tier, extraClass: in_.length ? '' : 'nopack', attrs: `title="${in_.length ? 'In: ' + esc(in_.join(', ')) : 'No pack: a tier card (Balance packs)'}"` }); }).join('');
    $('#t-more').innerHTML = list.length > state.poolLimit ? `<button class="small" id="t-morebtn">Show more (${list.length - state.poolLimit} left)</button>` : '';
    $('#t-morebtn')?.addEventListener('click', () => { state.poolLimit += 480; render(); });
  }
  render(); bindFilters(f, 'tf-', render);
  $('#t-zonemode').addEventListener('change', e => { state.tierZone = e.target.value; state.poolLimit = 240; render(); });
  $('#t-notes').addEventListener('input', e => { tp.notes = e.target.value; changed(); });
  view().querySelector('.list').addEventListener('click', e => { const it = e.target.closest('[data-t]'); if (it) location.hash = 'tiers/' + it.dataset.t; });
  view().querySelector('.tpacks').addEventListener('change', e => {
    const row = e.target.closest('[data-pack]'); if (!row) return; const pp = packPlan(row.dataset.pack);
    if (e.target.matches('[data-move]')) pp.fromTier = +e.target.value; else pp.enabled = e.target.checked;
    changed({ pools: true }); viewTiers(tier);
  });
  $('#t-assignbtn').addEventListener('click', () => {
    const v = $('#t-assign').value.trim(), p = livePacks().find(x => x.name === v || x.id === v);
    if (!p) return toast('Pick a pack from the list.');
    Object.assign(packPlan(p.id), { fromTier: tier, enabled: true }); changed({ pools: true }); viewTiers(tier);
    toast(`${p.name} now opens at Tier ${tier}.`);
  });
  $('#t-fromproduct').addEventListener('click', () => {
    const prod = pickedProduct($('#t-product')); if (!prod) return toast('Pick a product from the list.');
    const r = packFromProduct(prod); Object.assign(packPlan(r.id), { fromTier: tier, enabled: true }); changed({ pools: true }); viewTiers(tier);
    toast(r.created ? `Created ${prod.name} at Tier ${tier}.` : `${prod.name} already had a pack; it now opens at Tier ${tier}.`);
  });
  $('#t-newpack').addEventListener('click', () => { const name = prompt('Name of the new pack'); if (name) location.hash = 'packs/' + encodeURIComponent(newCustomPack(name, tier)); });
}

// ---- Banlists ----
function viewBanlists(eraId) {
  resetView();
  const era = plan.eras.find(e => e.id === eraId) || plan.eras[0];
  const entries = Object.entries(era.banlist).map(([id, l]) => ({ c: CARDS.get(+id), id: +id, l })).sort((a, b) => a.l - b.l || (a.c?.name || '').localeCompare(b.c?.name || ''));
  view().innerHTML = `<h2>Banlists</h2>
  <div class="split"><div class="panel list">${plan.eras.map(e => `<div class="item ${e === era ? 'active' : ''}" data-era="${e.id}"><b>${esc(e.name)}</b><span class="muted">${esc(e.format)}</span><span class="grow"></span><span class="badge">${Object.keys(e.banlist).length}</span></div>`).join('')}</div>
  <div>
    <div class="panel"><h3 style="margin-top:0">${esc(era.name)} · ${esc(era.format)}</h3>
      <div class="row"><label>Source <input id="b-src" size="50" value="${esc(era.banlistSource)}" placeholder="Where this list comes from"></label></div>
      <div class="row" style="margin-top:8px">
        <select id="b-copy"><option value="">Copy from another era…</option>${plan.eras.filter(e => e !== era).map(e => `<option value="${e.id}">${esc(e.name)} (${Object.keys(e.banlist).length})</option>`).join('')}</select>
        <button id="b-clear" class="danger">Clear list</button></div></div>
    <div class="panel"><h3 style="margin-top:0">Add or change a card</h3>
      <div class="row"><input type="search" id="b-q" placeholder="Card name" class="grow">
        <select id="b-l"><option value="0">Forbidden</option><option value="1">Limited</option><option value="2">Semi-Limited</option><option value="3">Unlimited (remove)</option></select></div>
      <div id="b-results" class="card-grid" style="margin-top:8px"></div>
      <h3>Paste a list</h3><p class="muted">One card per line with a number for its limit, such as <code>Raigeki 0</code>, <code>1 Pot of Greed</code> or <code>Mirror Force: 1</code>. Forbidden/Limited/Semi-Limited headings also work.</p>
      <textarea id="b-paste"></textarea><button id="b-import">Import list</button></div>
    ${[0, 1, 2].map(l => `<div class="panel"><h3 style="margin-top:0">${['Forbidden', 'Limited', 'Semi-Limited'][l]} <span class="badge">${entries.filter(e => e.l === l).length}</span></h3>
      <div class="card-grid">${entries.filter(e => e.l === l).map(e => e.c ? cardTile(e.c, { attrs: 'data-ban="1"', removable: true }) : `<div class="card" data-id="${e.id}"><div class="nm">Unknown ${e.id}</div><button class="small x danger" data-act="remove">✕</button></div>`).join('')}</div></div>`).join('')}
  </div></div>`;
  const set = (id, l) => { if (+l >= 3) delete era.banlist[id]; else era.banlist[id] = +l; changed(); };
  view().querySelector('.list').addEventListener('click', e => { const it = e.target.closest('[data-era]'); if (it) location.hash = 'banlists/' + it.dataset.era; });
  $('#b-src').addEventListener('input', e => { era.banlistSource = e.target.value; changed(); });
  $('#b-copy').addEventListener('change', e => { const src = plan.eras.find(x => x.id === e.target.value); if (src && confirm(`Replace ${era.name}'s banlist with ${src.name}'s?`)) { era.banlist = { ...src.banlist }; changed(); viewBanlists(era.id); } });
  $('#b-clear').addEventListener('click', () => { if (confirm(`Clear ${era.name}'s banlist?`)) { era.banlist = {}; changed(); viewBanlists(era.id); } });
  $('#b-q').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    $('#b-results').innerHTML = q.length < 2 ? '' : CARD_LIST.filter(c => c.lname.includes(q)).slice(0, 40).map(c => cardTile(c, { attrs: 'data-pick="1"' })).join('');
  });
  $('#b-results').addEventListener('click', e => { const el = e.target.closest('.card'); if (el) { set(+el.dataset.id, $('#b-l').value); viewBanlists(era.id); } });
  view().addEventListener('click', e => { if (e.target.dataset.act === 'remove') { const el = e.target.closest('.card'); set(+el.dataset.id, 3); viewBanlists(era.id); } });
  $('#b-import').addEventListener('click', () => {
    const byName = new Map(CARD_LIST.map(c => [c.lname, c.id]));
    let section = null, ok = 0; const missed = [];
    for (let line of $('#b-paste').value.split('\n')) {
      line = line.trim(); if (!line) continue;
      const head = line.toLowerCase().replace(/[:\s]+$/, '');
      if (/^(forbidden|banned)( cards)?$/.test(head)) { section = 0; continue; }
      if (/^limited( cards)?$/.test(head)) { section = 1; continue; }
      if (/^semi-?limited( cards)?$/.test(head)) { section = 2; continue; }
      let m = line.match(/^(.*?)[\s:;,\t-]+([0-3])$/) || line.match(/^([0-3])[\s:;,\tx-]+(.*)$/);
      let name, lim;
      if (m && /^[0-3]$/.test(m[2])) { name = m[1]; lim = +m[2]; } else if (m) { name = m[2]; lim = +m[1]; } else { name = line; lim = section; }
      const id = /^\d+$/.test(name.trim()) ? +name.trim() : byName.get(name.trim().toLowerCase());
      if (id && lim !== null && lim !== undefined && CARDS.has(id)) { if (lim >= 3) delete era.banlist[id]; else era.banlist[id] = lim; ok++; } else missed.push(line);
    }
    changed(); viewBanlists(era.id);
    toast(`Imported ${ok} entries${missed.length ? `, ${missed.length} lines not matched: ${missed.slice(0, 3).join(' | ')}` : ''}`);
  });
}

// ---- Packs ----
// Custom packs are built here: a card browser (all cards, or one product's) on top, the pack's cards below. "Hide cards
// other packs have" keeps each card in as few packs as possible. Game packs keep their card lists (copy one to edit it).
function viewPacks(packId) {
  resetView();
  const all = [...PACKS.values()].sort((a, b) => packPlan(a.id).fromTier - packPlan(b.id).fromTier || (a.date || 'z').localeCompare(b.date || 'z') || a.name.localeCompare(b.name));
  const pk = PACKS.get(packId ? decodeURIComponent(packId) : '') || null;
  const lf = state.packListFilter ??= { q: '', only: '' };
  view().innerHTML = `<h2>Packs</h2>
  <div class="split"><div class="panel list">
    <div class="row" style="margin-bottom:6px"><button id="p-new" class="primary small">New custom pack</button><a class="small button-link" href="#balance">Balance packs</a><span class="muted" id="p-count"></span></div>
    ${PRODUCTS.length ? `<div class="row" style="margin-bottom:6px">${productPicker('p-set', '', `Pack from a real product (${PRODUCTS.length})…`)}<button id="p-fromset" class="small">Create</button></div>` : ''}
    <div class="row" style="margin-bottom:8px"><input type="search" id="p-lq" class="grow" placeholder="Filter packs" value="${esc(lf.q)}">
      <select id="p-lonly"><option value="">All</option><option ${lf.only === 'custom' ? 'selected' : ''} value="custom">Custom</option><option ${lf.only === 'game' ? 'selected' : ''} value="game">Game</option><option ${lf.only === 'off' ? 'selected' : ''} value="off">Off</option><option ${lf.only === 'deleted' ? 'selected' : ''} value="deleted">Deleted</option></select></div>
    <label class="row" style="margin-bottom:6px" title="A card belongs to the first pack holding it (by opening tier, then release date). Later custom packs lose it."><input type="checkbox" id="p-unique" ${uniqueRule() ? 'checked' : ''}> Newer packs never repeat cards</label>
    <div id="p-repeats"></div>
    <div class="row" style="margin-bottom:8px"><span class="grow"></span><button id="p-bulk" class="small ${lf.only === 'deleted' ? '' : 'danger'}">${lf.only === 'deleted' ? 'Restore all shown' : 'Delete all shown'}</button></div>
    <div id="p-list"></div>
  </div>
  <div id="p-detail">${pk ? '' : '<div class="panel muted">Pick a pack to set when it opens and edit its cards. Game packs keep their card lists; make an editable copy to change one.</div>'}</div></div>`;
  let listed = [];
  function renderList() {
    const q = lf.q.toLowerCase();
    const list = all.filter(p => (lf.only === 'deleted') === isDeletedPack(p.id) && (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
      && (!lf.only || lf.only === 'deleted' || (lf.only === 'off' ? !packPlan(p.id).enabled : p.source === lf.only)));
    listed = list;
    $('#p-count').textContent = `${list.length} of ${all.filter(p => !isDeletedPack(p.id)).length} packs${lf.only === 'deleted' ? ' (deleted)' : ''}`;
    $('#p-bulk').hidden = !list.length;
    $('#p-list').innerHTML = list.map(p => { const pp = packPlan(p.id), art = packArt(p).url; return `<div class="item ${p === pk ? 'active' : ''}" data-p="${esc(p.id)}" style="${pp.enabled ? '' : 'opacity:.5'}">${art ? `<img class="pack-thumb" src="${art}" loading="lazy">` : '<span class="pack-thumb none"></span>'}<span class="badge">T${pp.fromTier}</span><span class="grow">${esc(p.name)}</span><span class="muted">${p.source === 'custom' ? 'custom' : p.draftOnly ? 'draft' : esc(p.region)}</span></div>`; }).join('');
  }
  renderList();
  function renderRepeats() {
    const reps = packRepeats(), n = [...reps.values()].reduce((s, l) => s + l.length, 0);
    const fixable = [...reps.keys()].filter(canFix);
    $('#p-repeats').innerHTML = n ? `<div class="panel" style="padding:8px;margin-bottom:6px;border-color:var(--warn)"><b>${n} cards</b> repeat an earlier pack, in ${reps.size} pack${reps.size > 1 ? 's' : ''}.
      ${fixable.length ? `<button class="small primary" id="p-dedupe" style="margin-top:4px">Remove them from the later packs</button>` : '<span class="muted">Only game packs, which cannot be edited.</span>'}</div>` : '';
    $('#p-dedupe')?.addEventListener('click', () => {
      if (!confirm(`Remove ${n} repeated cards from ${fixable.length} later pack(s)? Each card stays in the first pack that has it.`)) return;
      const r = enforceUniquePacks({ force: true }); toast(`Removed ${r.removed} repeated cards from ${r.per.size} pack(s).`); viewPacks(packId);
    });
  }
  renderRepeats();
  $('#p-unique').addEventListener('change', e => {
    plan.settings.uniquePacks = e.target.checked;
    const r = e.target.checked ? enforceUniquePacks() : { removed: 0 };
    changed(); if (r.removed) toast(`Removed ${r.removed} repeated cards from later packs.`); viewPacks(packId);
  });
  $('#p-lq').addEventListener('input', e => { lf.q = e.target.value; renderList(); });
  $('#p-lonly').addEventListener('change', e => { lf.only = e.target.value; viewPacks(packId); });
  $('#p-bulk').addEventListener('click', () => {
    const restore = lf.only === 'deleted';
    if (!restore && !confirm(`Delete ${listed.length} packs from the plan? Game packs stay restorable under "Deleted"; custom packs too.`)) return;
    setPackDeleted(listed.map(p => p.id), !restore); toast(`${restore ? 'Restored' : 'Deleted'} ${listed.length} packs.`); viewPacks(packId);
  });
  $('#p-list').addEventListener('click', e => { const it = e.target.closest('[data-p]'); if (it) location.hash = 'packs/' + encodeURIComponent(it.dataset.p); });
  $('#p-new').addEventListener('click', () => { const name = prompt('Name of the new pack'); if (name) location.hash = 'packs/' + encodeURIComponent(newCustomPack(name)); });
  $('#p-fromset')?.addEventListener('click', () => {
    const prod = pickedProduct($('#p-set')); if (!prod) return toast('Pick a product from the list.');
    if (!prod.cards.length) return toast(`No engine-supported cards found in ${prod.name}.`);
    const r = packFromProduct(prod); location.hash = 'packs/' + encodeURIComponent(r.id);
    toast(r.created ? `Created ${prod.name}: ${productIds(prod).length} cards, opens at Tier ${plan.packs[r.id].fromTier} (from its release date; change it below).` : 'That product already has a pack.');
  });
  if (!pk) return;

  const pp = packPlan(pk.id), custom = pk.source === 'custom', planPack = custom ? plan.customPacks.find(p => p.id === pk.id) : null;
  const sf = state.packFilter ??= { q: '', kind: '', attr: '', race: '', sort: 'name' };
  state.packSource ??= 'all'; state.packHide ??= true;
  const cf = { q: '' };
  $('#p-detail').innerHTML = `${pp.deleted ? `<div class="panel deleted-banner row"><b>Deleted from the plan.</b><span class="muted">Its cards are in no tier pool.</span><span class="grow"></span><button class="small primary" id="p-restore">Restore</button></div>` : ''}
  <div class="panel pack-head">${assetSlot('art', 'Pack art', packArt(pk))}<div class="grow"><h3 style="margin-top:0">${esc(pk.name)} <span class="muted">${esc(pk.id)}</span></h3>
    <div class="row">
      <label>Opens at <select id="p-tier">${TIERS.map(t => `<option ${pp.fromTier === t ? 'selected' : ''} value="${t}">Tier ${t} (${esc(eraOf(t).name)})</option>`).join('')}</select></label>
      <label><input type="checkbox" id="p-enabled" ${pp.enabled ? 'checked' : ''}> In campaign</label>
      <span class="muted">${pk.date ? 'Released ' + pk.date + ' · ' : ''}<span id="p-ncards">${pk.cards.length}</span> cards${pk.draftOnly ? ' · character draft pack' : ''}</span>
      <span class="grow"></span>${custom ? '<button id="p-del" class="danger small">Delete pack</button>' : `<button id="p-copy" class="small primary">Make an editable copy</button>${pp.deleted ? '' : '<button id="p-hide" class="danger small">Delete pack</button>'}`}
    </div>
    ${custom ? `<div class="row" style="margin-top:8px"><label>Name <input id="p-name" value="${esc(pk.name)}"></label><label>Release date <input id="p-date" value="${esc(pk.date)}" placeholder="YYYY-MM-DD"></label><label>Cards per pack <input type="number" id="p-size" value="${pk.size || 9}"></label></div>` : '<p class="muted" style="margin-bottom:0">A game pack: its cards come from the game. Make an editable copy to change them; the copy replaces it in the campaign.</p>'}
  </div></div>
  ${custom ? `<div class="panel psource"><div class="row"><h3 style="margin:0">Add cards from</h3>
      <select id="p-src"><option value="all" ${state.packSource === 'all' ? 'selected' : ''}>All cards</option><option value="product" ${state.packSource === 'product' ? 'selected' : ''}>A product…</option></select>
      <span id="p-prodwrap" class="grow row" ${state.packSource === 'product' ? '' : 'hidden'}>${productPicker('p-product', state.packProduct || '', 'Type or pick a product')}</span>
      <label title="Leave out cards that another pack in the campaign already holds"><input type="checkbox" id="p-hide" ${state.packHide ? 'checked' : ''}> Hide cards other packs have</label>
      <select id="p-tagged" title="Character tags (Card Library)"><option value="">Any card</option><option ${state.packTag === 'tagged' ? 'selected' : ''} value="tagged">Tagged for a character ◆</option><option ${state.packTag === 'untagged' ? 'selected' : ''} value="untagged">Not tagged</option>${ALL_CHARS.filter(c => charCards(c.id).length).map(c => `<option ${state.packTag === 'c' + c.id ? 'selected' : ''} value="c${c.id}">${esc(c.name)}'s cards</option>`).join('')}</select>
      <span class="muted" id="p-scount"></span></div>
    <p class="muted" style="margin:4px 0 8px">Drag cards into the pack below, or click to add. The number badge counts the other packs that already hold a card, ◆ marks cards tagged for characters (hover for names), and faded cards are in this pack.</p>
    ${filterBar(sf, 'ps-')}<div class="row" style="margin-top:6px"><button class="small" id="p-addall">Add all shown</button></div>
    <div class="fixed-scroll"><div id="p-src-cards" class="card-grid"></div><div id="p-src-more"></div></div></div>` : ''}
  ${(() => { const rep = packRepeats().get(pk.id)?.length || 0, order = packsInOrder(), i = order.findIndex(x => x.id === pk.id);
      const place = i >= 0 ? `Pack ${i + 1} of ${order.length} in opening order.` : 'Not in the campaign.';
      return `<p class="muted" style="margin:0 0 8px">${place} ${uniqueRule() ? 'Newer packs never repeat cards: cards an earlier pack has are left out of this one.' : 'Packs may repeat cards (switch on the rule in the pack list).'}${rep ? ` <span class="badge warn">${rep} repeat an earlier pack</span>` : ''}</p>`; })()}
  <div class="${custom ? 'zone pzone' : 'panel'}"><div class="row"><h3 style="margin:0">Cards in this pack</h3><input type="search" id="p-cq" placeholder="Search the pack"><span class="muted" id="p-ccount"></span></div>
    ${custom ? '<p class="muted" style="margin:4px 0 8px">Right-click a card, or drag it back up, to take it out.</p>' : ''}
    <div class="fixed-scroll"><div class="card-grid" id="p-cards"></div></div>
    ${custom ? `<details style="margin-top:8px"><summary class="muted">Paste a card list</summary><div class="row"><textarea id="p-paste" class="grow" placeholder="Card names or IDs, one per line"></textarea><button id="p-import">Add pasted</button></div></details>` : ''}</div>`;

  const others = id => (packIndex().get(id) || []).filter(x => x !== pk.id);
  let shown = [];
  function renderSource() {
    if (!custom) return;
    const inPack = new Set(planPack.cards), prod = state.packSource === 'product' ? PRODUCT_BY_NAME.get(state.packProduct || '') : null;
    let src = state.packSource === 'product' ? (prod ? productIds(prod).map(i => CARDS.get(i)).filter(Boolean) : []) : CARD_LIST;
    const pt = state.packTag || '';
    if (pt) src = src.filter(c => { const t = tagsOf(c.id); return pt === 'tagged' ? t.length : pt === 'untagged' ? !t.length : t.includes(+pt.slice(1)); });
    const hidden = state.packHide ? src.filter(c => !inPack.has(c.id) && others(c.id).length).length : 0;
    if (state.packHide) src = src.filter(c => inPack.has(c.id) || !others(c.id).length);
    const list = filterCards(src, sf);
    shown = list.filter(c => !inPack.has(c.id)).map(c => c.id);
    $('#p-scount').textContent = state.packSource === 'product' && !prod ? 'pick a product' : `${list.length} cards${hidden ? ` · ${hidden} hidden (in other packs)` : ''}`;
    $('#p-src-cards').innerHTML = list.slice(0, state.poolLimit).map(c => { const o = others(c.id);
      return cardTile(c, { count: o.length, extraClass: inPack.has(c.id) ? 'dim' : '', attrs: `draggable="true" data-from="source"${o.length ? ` title="Also in: ${esc(o.map(id => PACKS.get(id)?.name || id).join(', '))}"` : ''}` }); }).join('');
    $('#p-src-more').innerHTML = list.length > state.poolLimit ? `<button class="small" id="p-srcmorebtn">Show more (${list.length - state.poolLimit} left)</button>` : '';
    $('#p-srcmorebtn')?.addEventListener('click', () => { state.poolLimit += 480; renderSource(); });
  }
  function renderCards() {
    const q = cf.q.trim().toLowerCase(), cards = (custom ? planPack.cards : pk.cards).map(i => CARDS.get(i)).filter(c => c && (!q || c.lname.includes(q))).sort((a, b) => a.name.localeCompare(b.name));
    $('#p-ccount').textContent = `${cards.length} cards`; $('#p-ncards').textContent = (custom ? planPack.cards : pk.cards).length;
    $('#p-cards').innerHTML = cards.map(c => cardTile(c, { attrs: custom ? 'draggable="true" data-from="pack"' : '' })).join('') || `<span class="muted" style="grid-column:1/-1">${custom ? 'Drop cards here.' : 'No cards.'}</span>`;
  }
  renderSource(); renderCards();

  $('#p-tier').addEventListener('change', e => { pp.fromTier = +e.target.value; changed({ pools: true }); viewPacks(pk.id); });
  $('#p-enabled').addEventListener('change', e => { pp.enabled = e.target.checked; changed({ pools: true }); viewPacks(pk.id); });
  $('#p-cq').addEventListener('input', e => { cf.q = e.target.value; renderCards(); });
  bindAssetSlots($('#p-detail'), {
    pathFor: (_, ext) => `packs/${pk.id}.${ext}`,
    apply: (_, rel) => { if (rel) pp.image = rel; else delete pp.image; viewPacks(pk.id); },
  });
  $('#p-hide')?.addEventListener('click', () => {
    if (!confirm(`Delete ${pk.name} from the plan? You can restore it under Packs → Deleted.`)) return;
    setPackDeleted([pk.id], true); toast(`Deleted ${pk.name}.`); location.hash = 'packs';
  });
  $('#p-restore')?.addEventListener('click', () => { setPackDeleted([pk.id], false); toast(`Restored ${pk.name}.`); viewPacks(pk.id); });
  $('#p-copy')?.addEventListener('click', () => {
    const id = newCustomPack(`${pk.name} (edit)`, pp.fromTier, pk.cards, { date: pk.date, region: pk.region, size: pk.size || 9 });
    pp.enabled = false; changed({ pools: true });
    toast(`Copied ${pk.name}. The copy opens at Tier ${pp.fromTier}; the original is taken out of the campaign.`);
    location.hash = 'packs/' + encodeURIComponent(id);
  });
  if (!custom) return;

  const sync = () => { Object.assign(PACKS.get(pk.id), planPack); changed({ pools: true }); };
  const addCards = ids => {
    const have = new Set(planPack.cards), add = ids.filter(i => !have.has(i)); planPack.cards.push(...add); sync();
    const kept = add.filter(i => planPack.cards.includes(i)).length, note = ruleNote(pk.id);
    if (note && add.length) toast(`${kept ? `Added ${kept}.` : 'Nothing added.'} ${note}.`);
    renderSource(); renderCards(); return kept;
  };
  const removeCard = id => { planPack.cards = planPack.cards.filter(x => x !== id); sync(); renderSource(); renderCards(); };
  bindFilters(sf, 'ps-', renderSource);
  $('#p-src').addEventListener('change', e => { state.packSource = e.target.value; $('#p-prodwrap').hidden = e.target.value !== 'product'; state.poolLimit = 240; renderSource(); });
  $('#p-product').addEventListener('input', e => { const prod = pickedProduct(e.target); if (!prod && e.target.value) return; state.packProduct = prod?.name || ''; state.poolLimit = 240; renderSource(); });
  $('#p-hide').addEventListener('change', e => { state.packHide = e.target.checked; renderSource(); });
  $('#p-tagged').addEventListener('change', e => { state.packTag = e.target.value; state.poolLimit = 240; renderSource(); });
  $('#p-addall').addEventListener('click', () => { if (!shown.length) return toast('Nothing to add.'); if (shown.length > 300 && !confirm(`Add ${shown.length} cards?`)) return; const n = addCards(shown), note = ruleNote(pk.id); toast(`Added ${n} cards.${note ? ' ' + note + '.' : ''}`); });
  $('#p-src-cards').addEventListener('click', e => { const el = e.target.closest('.card'); if (el) addCards([+el.dataset.id]); });
  $('#p-cards').addEventListener('contextmenu', e => { const el = e.target.closest('.card'); if (el) { e.preventDefault(); removeCard(+el.dataset.id); } });
  const target = e => e.target.closest('.pzone, .psource');
  $('#p-detail').addEventListener('dragstart', e => { const el = e.target.closest('.card[data-from]'); if (el) e.dataTransfer.setData('text/plain', JSON.stringify({ id: +el.dataset.id, from: el.dataset.from })); });
  $('#p-detail').addEventListener('dragover', e => { const z = target(e); if (z && ![...e.dataTransfer.types].includes('Files')) { e.preventDefault(); z.classList.add('over'); } });
  $('#p-detail').addEventListener('dragleave', e => { const z = target(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  $('#p-detail').addEventListener('drop', e => {
    const z = target(e); if (!z) return; let d; try { d = JSON.parse(e.dataTransfer.getData('text/plain')); } catch { return; }
    e.preventDefault(); z.classList.remove('over');
    if (z.classList.contains('pzone') && d.from === 'source') addCards([d.id]);
    else if (z.classList.contains('psource') && d.from === 'pack') removeCard(d.id);
  });
  $('#p-name').addEventListener('change', e => { planPack.name = e.target.value; sync(); viewPacks(pk.id); });
  $('#p-date').addEventListener('change', e => { planPack.date = e.target.value; sync(); });
  $('#p-size').addEventListener('change', e => { planPack.size = +e.target.value; sync(); });
  $('#p-del').addEventListener('click', () => { if (!confirm(`Delete ${pk.name}?`)) return; plan.customPacks = plan.customPacks.filter(p => p.id !== pk.id); delete plan.packs[pk.id]; PACKS.delete(pk.id); changed({ pools: true }); location.hash = 'packs'; });
  $('#p-import').addEventListener('click', () => {
    const byName = new Map(CARD_LIST.map(c => [c.lname, c.id])); const ids = [], missed = [];
    for (let line of $('#p-paste').value.split('\n')) { line = line.trim().replace(/^\d+x?\s+(?=\D)/, ''); if (!line) continue; const id = /^\d+$/.test(line) ? +line : byName.get(line.toLowerCase()); if (id && CARDS.has(id)) ids.push(id); else missed.push(line); }
    const n = addCards(ids), note = ruleNote(pk.id); $('#p-paste').value = ''; toast(`Added ${n} cards${note ? ` (${note})` : ''}${missed.length ? `, not found: ${missed.slice(0, 4).join(' | ')}` : ''}`);
  });
}

// ---- Balance packs: per tier, move cards between the tier's packs and the tier itself (cards without a pack) ----
// A place is a custom pack id or "tier:N" (plan.tiers[N].cards). A card is always moved from where it really is.
let lastMoves = null;
const placeName = id => id.startsWith('tier:') ? `Tier ${id.slice(5)} (no pack)` : PACKS.get(id)?.name || id;
function placeCards(id) { return id.startsWith('tier:') ? (plan.tiers[id.slice(5)] ??= { notes: '' }).cards ??= [] : plan.customPacks.find(x => x.id === id)?.cards; }
function setPlaceCards(id, cards) {
  if (id.startsWith('tier:')) (plan.tiers[id.slice(5)] ??= { notes: '' }).cards = cards;
  else { const own = plan.customPacks.find(x => x.id === id); own.cards = cards; Object.assign(PACKS.get(id), own); }
}
// Where a card of tier t is now: that tier's pack-less list, or the custom pack of tier t holding it.
function cardPlace(cardId, t) {
  if (tierCards(t).includes(cardId)) return 'tier:' + t;
  return (packIndex().get(cardId) || []).find(id => PACKS.get(id)?.source === 'custom' && packPlan(id).fromTier === t) || null;
}
// Moves cards to place `to`; returns [{ids, from, to}] for undo.
function moveCards(ids, to, t) {
  const groups = new Map();
  for (const id of ids) { const from = cardPlace(id, t); if (from && from !== to) groups.set(from, [...(groups.get(from) || []), id]); }
  const moves = [];
  for (const [from, list] of groups) {
    const go = new Set(list), dest = placeCards(to), have = new Set(dest);
    setPlaceCards(from, placeCards(from).filter(c => !go.has(c)));
    setPlaceCards(to, [...dest, ...list.filter(c => !have.has(c))]);
    moves.push({ ids: list, from, to });
  }
  if (moves.length) changed({ pools: true });
  return moves;
}
function viewBalance(tierArg) {
  resetView();
  const all = packsInOrder().filter(p => p.source === 'custom');
  const tier = TIERS.includes(+tierArg) ? +tierArg : (packPlan(all[0]?.id || '').fromTier || 1);
  const f = state.balanceFilter ??= { q: '', kind: '', attr: '', race: '', sort: 'name' };
  state.balanceShow ??= 'loose';
  const sel = new Set(); let anchor = null;
  const prevPool = () => tier > 1 ? tierPool(tier - 1) : new Set();
  view().innerHTML = `<h2>Balance packs <a class="small muted" href="#packs" style="font-size:13px;font-weight:400">← Packs</a></h2>
  <div class="panel"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">Pack sizes</h3><span class="muted" id="b-avg"></span></div><div id="b-sizes" class="bal-sizes"></div></div>
  <div class="row bal-tiers" id="b-tiers"></div>
  <div class="bal-sticky">${filterBar(f, 'bf-')}<div class="row" style="margin-top:6px"><span id="b-sel" class="muted"></span><button class="small" id="b-clear">Clear selection</button><span class="grow"></span><button class="small" id="b-undo">Undo last move</button></div></div>
  <div class="zone bal-zone bal-tier" data-place="tier:${tier}">
    <div class="row"><h3 style="margin:0">Tier ${tier} pool</h3>
      <select id="b-show"><option value="loose">Without a pack</option><option value="packed">In a pack</option><option value="all">All new at this tier</option></select>
      <span class="muted" data-count></span><span class="grow"></span><button class="small primary" data-here>Move selected here (no pack)</button></div>
    <div class="fixed-scroll" style="max-height:34vh"><div class="card-grid" data-grid></div></div></div>
  <div class="bal-packs" id="b-packs"></div>
  <p class="muted">Click cards to select them (Shift+click for a range within one box), then <b>Move selected here</b> on another box, or drag them there. Cards moved to the tier pool stay in the campaign from Tier ${tier} without being in a pack. A card is only ever in one place.</p>`;
  $('#b-show').value = state.balanceShow;
  const packs = () => all.filter(p => packPlan(p.id).fromTier === tier);
  const shown = {};
  function renderSizes() {
    const byTier = new Map();
    for (const p of all) { const tr = packPlan(p.id).fromTier; byTier.set(tr, [...(byTier.get(tr) || []), p.cards.length]); }
    const avg = l => l.reduce((x, y) => x + y, 0) / l.length, sizes = all.map(p => p.cards.length), max = Math.max(1, ...sizes);
    $('#b-avg').textContent = `${all.length} packs · ${sizes.reduce((x, y) => x + y, 0)} cards · average ${Math.round(avg(sizes) || 0)}`;
    $('#b-sizes').innerHTML = all.map(p => {
      const tr = packPlan(p.id).fromTier, ta = avg(byTier.get(tr)), d = Math.round(p.cards.length - ta);
      return `<div class="bal-row ${tr === tier ? 'is-a' : ''}" data-tier="${tr}"><span class="badge">T${tr}</span><span class="bal-name" title="${esc(p.name)}">${esc(p.name)}</span>
        <span class="bal-bar"><i style="width:${(100 * p.cards.length / max).toFixed(1)}%"></i><s style="left:${(100 * ta / max).toFixed(1)}%" title="Tier ${tr} average: ${Math.round(ta)}"></s></span>
        <b class="bal-n">${p.cards.length}</b><span class="bal-d ${d > 0 ? 'over' : d < 0 ? 'under' : ''}" title="Against the Tier ${tr} average (${Math.round(ta)})">${d > 0 ? '+' : ''}${d}</span></div>`;
    }).join('');
    const used = TIERS.filter(t => all.some(p => packPlan(p.id).fromTier === t) || tierCards(t).length);
    $('#b-tiers').innerHTML = used.map(t => `<button class="small ${t === tier ? 'primary' : ''}" data-goto="${t}">Tier ${t}${tierCards(t).length ? ` <span class="badge">${tierCards(t).length} without pack</span>` : ''}</button>`).join('');
  }
  function zoneCards(place) {
    if (place !== 'tier:' + tier) return placeCards(place) || [];
    const loose = tierCards(tier);
    if (state.balanceShow === 'loose') return loose;
    const prev = prevPool(), packed = packs().flatMap(p => p.cards).filter(i => !prev.has(i));
    return state.balanceShow === 'packed' ? packed : [...new Set([...loose, ...packed])];
  }
  function renderZone(z) {
    const place = z.dataset.place, ids = zoneCards(place), list = filterCards(ids.map(i => CARDS.get(i)).filter(Boolean), f), isTier = place.startsWith('tier:');
    shown[place] = list.map(c => c.id);
    const n = ids.length, s = list.filter(c => sel.has(c.id)).length;
    z.querySelector('[data-count]').textContent = `${n} cards${list.length < n ? ` · ${list.length} shown` : ''}${s ? ` · ${s} selected` : ''}`;
    z.querySelector('[data-grid]').innerHTML = list.map(c => {
      const where = isTier ? cardPlace(c.id, tier) : place;
      return cardTile(c, { extraClass: `${sel.has(c.id) ? 'sel' : ''} ${isTier && where && where !== place ? 'inpack' : ''}`, attrs: `draggable="true" data-place="${esc(place)}" title="${esc(where ? placeName(where) : '')}"` });
    }).join('') || '<span class="muted" style="grid-column:1/-1">Drop cards here.</span>';
    z.querySelector('[data-here]').disabled = !sel.size || [...sel].every(id => cardPlace(id, tier) === place);
  }
  function renderPacks() {
    const prev = packs();
    $('#b-packs').innerHTML = prev.map(p => `<div class="zone bal-zone" data-place="${esc(p.id)}"><div class="row"><a href="#packs/${encodeURIComponent(p.id)}"><b>${esc(p.name)}</b></a><span class="muted" data-count></span><span class="grow"></span><button class="small primary" data-here>Move selected here</button></div>
      <div class="fixed-scroll" style="max-height:30vh"><div class="card-grid" data-grid></div></div></div>`).join('') || `<div class="panel muted">No custom packs open at Tier ${tier}.</div>`;
  }
  function renderAll() {
    renderSizes();
    view().querySelectorAll('.bal-zone').forEach(renderZone);
    $('#b-sel').textContent = sel.size ? `${sel.size} selected` : 'Nothing selected';
    $('#b-undo').disabled = !lastMoves?.length;
  }
  renderPacks(); renderAll();
  function moveTo(place, ids) {
    const moves = moveCards(ids, place, tier); sel.clear();
    const n = moves.reduce((s, m) => s + m.ids.length, 0);
    if (n) { lastMoves = moves; toast(`Moved ${n} card${n > 1 ? 's' : ''} to ${placeName(place)}.`); }
    renderAll();
  }
  bindFilters(f, 'bf-', renderAll);
  $('#b-show').addEventListener('change', e => { state.balanceShow = e.target.value; renderAll(); });
  $('#b-clear').addEventListener('click', () => { sel.clear(); renderAll(); });
  $('#b-undo').addEventListener('click', () => {
    if (!lastMoves) return;
    for (const m of [...lastMoves].reverse()) moveCards(m.ids, m.from, tier);
    toast('Moved the cards back.'); lastMoves = null; renderAll();
  });
  $('#b-tiers').addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) location.hash = 'balance/' + b.dataset.goto; });
  $('#b-sizes').addEventListener('click', e => { const r = e.target.closest('[data-tier]'); if (r && +r.dataset.tier !== tier) location.hash = 'balance/' + r.dataset.tier; });
  view().addEventListener('click', e => {
    const here = e.target.closest('[data-here]'); if (here) return moveTo(here.closest('.bal-zone').dataset.place, [...sel]);
    const el = e.target.closest('.bal-zone .card'); if (!el) return;
    const place = el.dataset.place, id = +el.dataset.id;
    if (e.shiftKey && anchor?.place === place) {
      const l = shown[place], i = l.indexOf(anchor.id), j = l.indexOf(id);
      if (i >= 0 && j >= 0) for (const k of l.slice(Math.min(i, j), Math.max(i, j) + 1)) sel.add(k);
    } else { sel.has(id) ? sel.delete(id) : sel.add(id); anchor = { place, id }; }
    renderAll();
  });
  view().addEventListener('dragstart', e => {
    const el = e.target.closest('.bal-zone .card'); if (!el) return;
    const id = +el.dataset.id; e.dataTransfer.setData('text/plain', JSON.stringify({ ids: sel.has(id) ? [...sel] : [id] }));
  });
  view().addEventListener('dragover', e => { const z = e.target.closest('.bal-zone'); if (z) { e.preventDefault(); z.classList.add('over'); } });
  view().addEventListener('dragleave', e => { const z = e.target.closest('.bal-zone'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  view().addEventListener('drop', e => {
    const z = e.target.closest('.bal-zone'); if (!z) return; e.preventDefault(); z.classList.remove('over');
    let d; try { d = JSON.parse(e.dataTransfer.getData('text/plain')); } catch { return; }
    if (d?.ids?.length) moveTo(z.dataset.place, d.ids);
  });
}

// ---- Card library: search every card and tag cards with the characters they belong to ----
// Pick a character, then click cards to tag or untag them. "Studio suggests" lists the cards Yu-Gi-Oh! Studio's duelist
// library links to that character (import_studio.py), to accept one by one or all at once.
function viewLibrary(charId) {
  resetView();
  const f = state.libFilter ??= { q: '', kind: '', attr: '', race: '', sort: 'name' };
  if (charId !== undefined) state.libChar = +charId;
  state.libShow ??= 'all';
  const ch = CHARS.get(state.libChar) || null, d = ch ? studioFor(ch) : null;
  const shows = [['all', 'All cards'], ['tagged', 'Tagged for this character'], ...(d ? [['studio', 'Studio suggests (all sources)'], ...Object.keys(d.sources).map(s => ['studio:' + s, `Studio: ${STUDIO_SOURCE_NAMES[s] || s}`])] : []), ['untagged', 'Cards nobody has'], ['anyone', 'Tagged for anyone']];
  if (!shows.some(([v]) => v === state.libShow)) state.libShow = 'all';
  const sorted = [...ALL_CHARS].sort((a, b) => (a.kind === 'collector') - (b.kind === 'collector') || a.name.localeCompare(b.name));
  const tagCount = tagCounts();
  view().innerHTML = `<h2>Card Library</h2>
  <div class="panel"><div class="row">
    <label>Tag cards for <select id="l-char"><option value="">Pick a character…</option>${sorted.map(c => `<option ${c === ch ? 'selected' : ''} value="${c.id}">${esc(c.name)}${tagCount.get(c.id) ? ` (${tagCount.get(c.id)})` : ''}</option>`).join('')}</select></label>
    <select id="l-show">${shows.map(([v, l]) => `<option ${state.libShow === v ? 'selected' : ''} value="${v}">${esc(l)}</option>`).join('')}</select>
    <span class="muted" id="l-count"></span><span class="grow"></span>
    <button class="small" id="l-tagall">Tag all shown</button><button class="small" id="l-untagall">Untag all shown</button></div>
    <p class="muted" style="margin:6px 0 0">${ch ? `Click a card to tag or untag it for <a href="#character/${ch.id}">${esc(ch.name)}</a> (★ = tagged for them, ◆ = other characters). ${d ? `Studio duelist: <b>${esc(d.name)}</b> · ${Object.entries(d.sources).map(([s, l]) => `${STUDIO_SOURCE_NAMES[s] || s} ${l.length}`).join(' · ')}.` : LIBRARY.duelists.length ? 'No Studio duelist linked (link one on the character page).' : 'Import Yu-Gi-Oh! Studio\'s library for suggestions (tools/campaign_planner/import_studio.py).'}` : 'Pick a character to tag cards for. Tagged cards show on their character page, in the deck builder and in the pack editor.'}</p></div>
  <div class="panel">${filterBar(f, 'lf-')}<div id="l-cards" class="card-grid" style="margin-top:8px"></div><div id="l-more"></div></div>`;
  let shown = [];
  function render() {
    const mine = ch ? new Set(charCards(ch.id)) : new Set();
    const s = state.libShow;
    const src = s === 'tagged' ? [...mine].map(i => CARDS.get(i)).filter(Boolean)
      : s.startsWith('studio') ? studioCards(d, s.split(':')[1] || '').map(i => CARDS.get(i)).filter(Boolean)
      : s === 'untagged' ? CARD_LIST.filter(c => !tagsOf(c.id).length) : s === 'anyone' ? CARD_LIST.filter(c => tagsOf(c.id).length) : CARD_LIST;
    const list = filterCards(src, f);
    shown = list.map(c => c.id);
    const done = s.startsWith('studio') ? list.filter(c => mine.has(c.id)).length : 0;
    $('#l-count').textContent = `${list.length} cards${s.startsWith('studio') ? ` · ${done} already tagged` : ''}`;
    $('#l-cards').innerHTML = list.slice(0, state.poolLimit).map(c => cardTile(c, { focus: ch?.id })).join('');
    $('#l-more').innerHTML = list.length > state.poolLimit ? `<button class="small" id="l-morebtn">Show more (${list.length - state.poolLimit} left)</button>` : '';
    $('#l-morebtn')?.addEventListener('click', () => { state.poolLimit += 480; render(); });
  }
  render(); bindFilters(f, 'lf-', render);
  $('#l-char').addEventListener('change', e => { location.hash = e.target.value ? 'library/' + e.target.value : 'library'; if (!e.target.value) { state.libChar = null; viewLibrary(); } });
  $('#l-show').addEventListener('change', e => { state.libShow = e.target.value; state.poolLimit = 240; render(); });
  const need = () => { if (!ch) toast('Pick a character first.'); return !!ch; };
  $('#l-cards').addEventListener('click', e => {
    const el = e.target.closest('.card'); if (!el || !need()) return;
    const id = +el.dataset.id; setTag(id, ch.id, !tagsOf(id).includes(ch.id)); changed();
    el.outerHTML = cardTile(CARDS.get(id), { focus: ch.id });
  });
  const bulk = on => {
    if (!need() || !shown.length) return;
    if (shown.length > 200 && !confirm(`${on ? 'Tag' : 'Untag'} ${shown.length} cards for ${ch.name}?`)) return;
    for (const id of shown) setTag(id, ch.id, on);
    changed(); render(); toast(`${on ? 'Tagged' : 'Untagged'} ${shown.length} cards for ${ch.name}.`);
  };
  $('#l-tagall').addEventListener('click', () => bulk(true));
  $('#l-untagall').addEventListener('click', () => bulk(false));
}

// ---- Relics ----
// Game relics come from campaign.ARTIFACTS; plan.relics holds planner settings per relic ({enabled, fromTier, notes,
// image}) and plan.customRelics new ones ({id, name, price, text, tag}).
const RELIC_TAGS = ['offense', 'defense', 'economy', 'draw', 'healing', 'summoning', 'other'];
const allRelics = () => [...game.relics, ...(plan.customRelics || []).map(r => ({ ...r, custom: true, startingFor: ALL_CHARS.filter(c => c.startingRelic === r.id).map(c => c.name), parts: [] }))];
const relicPlan = id => plan.relics[id] ??= { enabled: !game.relics.find(r => r.id === id)?.retired, fromTier: 1, notes: '' };
function relicArt(r) {
  const own = plan.relics[r.id]?.image;
  if (own) return { url: plannerAsset(own), source: 'planner', path: 'planner/assets/' + own };
  return r.artExists ? { url: `/assets/relics/${encodeURIComponent(r.art)}`, source: 'game', path: 'assets/relics/' + r.art } : { url: null, source: null, path: '' };
}

function viewRelics(relicId) {
  resetView();
  plan.relics ??= {}; plan.customRelics ??= [];
  const f = state.relicFilter ??= { q: '', tag: '', status: '' };
  const all = allRelics();
  const r = all.find(x => x.id === (relicId && decodeURIComponent(relicId))) || null;
  const visible = () => all.filter(x => {
    const rp = plan.relics[x.id], on = rp ? rp.enabled : !x.retired, q = f.q.toLowerCase();
    return (!q || x.name.toLowerCase().includes(q) || x.text.toLowerCase().includes(q))
      && (!f.tag || x.tag === f.tag)
      && (!f.status || (f.status === 'off' ? !on : f.status === 'custom' ? x.custom : f.status === 'uploaded' ? !!rp?.image : f.status === 'starting' ? x.startingFor.length : true));
  });
  view().innerHTML = `<h2>Relics</h2>
  <div class="split"><div class="panel list">
    <div class="row" style="margin-bottom:6px"><button id="r-new" class="primary small">New relic</button><span class="muted" id="r-count"></span></div>
    <div class="row" style="margin-bottom:6px"><input type="search" id="r-q" class="grow" placeholder="Search name or text" value="${esc(f.q)}"></div>
    <div class="row" style="margin-bottom:8px">
      <select id="r-tag"><option value="">All tags</option>${RELIC_TAGS.map(t => `<option ${f.tag === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <select id="r-status"><option value="">All relics</option>${[['off', 'Not in campaign'], ['custom', 'New in planner'], ['uploaded', 'With uploaded art'], ['starting', 'Starting relics']].map(([v, l]) => `<option ${f.status === v ? 'selected' : ''} value="${v}">${l}</option>`).join('')}</select></div>
    <div id="r-list"></div>
  </div><div id="r-detail"></div></div>`;
  function renderList() {
    const list = visible();
    $('#r-count').textContent = `${list.length} of ${all.length}`;
    $('#r-list').innerHTML = list.map(x => { const rp = plan.relics[x.id], on = rp ? rp.enabled : !x.retired, art = relicArt(x).url;
      return `<div class="item ${x === r ? 'active' : ''}" data-r="${esc(x.id)}" style="${on ? '' : 'opacity:.5'}">${art ? `<img class="relic-thumb" src="${art}" loading="lazy">` : '<span class="relic-thumb none"></span>'}<span class="grow">${esc(x.name)}</span>${x.custom ? '<span class="badge info">new</span>' : ''}<span class="badge">T${rp?.fromTier || 1}</span></div>`; }).join('');
  }
  renderList();
  $('#r-q').addEventListener('input', e => { f.q = e.target.value; renderList(); });
  $('#r-tag').addEventListener('change', e => { f.tag = e.target.value; renderList(); });
  $('#r-status').addEventListener('change', e => { f.status = e.target.value; renderList(); });
  $('#r-list').addEventListener('click', e => { const it = e.target.closest('[data-r]'); if (it) location.hash = 'relics/' + encodeURIComponent(it.dataset.r); });
  $('#r-new').addEventListener('click', () => {
    const name = prompt('Name of the new relic'); if (!name) return;
    const id = 'plan_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (all.some(x => x.id === id)) return toast('A relic with that name exists.');
    plan.customRelics.push({ id, name, price: 60, text: '', tag: 'other' });
    plan.relics[id] = { enabled: true, fromTier: 1, notes: '' };
    changed(); location.hash = 'relics/' + encodeURIComponent(id);
  });
  if (!r) { $('#r-detail').innerHTML = '<div class="panel muted">Pick a relic to see it, change its art, or set when it becomes available. "New relic" plans one that does not exist yet.</div>'; return; }
  const rp = relicPlan(r.id), cr = r.custom ? plan.customRelics.find(x => x.id === r.id) : null;
  $('#r-detail').innerHTML = `<div class="panel pack-head">${assetSlot('art', 'Relic art', relicArt(r))}<div class="grow">
    <h3 style="margin-top:0">${esc(r.name)} <span class="muted">${esc(r.id)}</span></h3>
    <div class="row">${r.retired ? '<span class="badge warn">retired in the game</span>' : ''}${r.parts.length ? `<span class="badge info">fused from ${esc(r.parts.map(p => all.find(x => x.id === p)?.name || p).join(' + '))}</span>` : ''}${r.custom ? '<span class="badge info">created in the planner</span>' : ''}</div>
    ${cr ? `<div class="form-grid cc-form" style="margin-top:8px">
        <label>Name <input data-cr="name" value="${esc(cr.name)}"></label>
        <label>Shop price <input type="number" data-cr="price" value="${cr.price}" step="5"></label>
        <label>Tag <select data-cr="tag">${RELIC_TAGS.map(t => `<option ${cr.tag === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label style="grid-column:1/-1">Effect text <textarea data-cr="text" placeholder="What the relic does, as the player reads it">${esc(cr.text)}</textarea></label></div>`
      : `<table style="margin-top:8px">
        <tr><td class="muted">Effect</td><td>${esc(r.text)}</td></tr>
        <tr><td class="muted">Shop price</td><td>${r.price}</td></tr>
        <tr><td class="muted">Tag</td><td>${esc(r.tag) || '—'}</td></tr>
        <tr><td class="muted">Engine effect</td><td>${esc(r.effect || '—')}${r.amount ? ' · ' + r.amount : ''}${r.filter ? ' · ' + esc(r.filter) : ''}</td></tr></table>`}
    <table style="margin-top:6px"><tr><td class="muted">Starting relic of</td><td>${esc(r.startingFor.join(', ')) || '—'}</td></tr></table>
    <div class="row" style="margin-top:8px">
      <label><input type="checkbox" id="r-enabled" ${rp.enabled ? 'checked' : ''}> In campaign</label>
      <label>Available from <select id="r-tier">${TIERS.map(t => `<option ${rp.fromTier === t ? 'selected' : ''} value="${t}">Tier ${t} (${esc(eraOf(t).name)})</option>`).join('')}</select></label>
      <span class="grow"></span>${cr ? '<button id="r-del" class="danger small">Delete relic</button>' : ''}</div>
    <h3>Notes</h3><textarea id="r-notes" placeholder="Balance ideas, era theme, unlock…">${esc(rp.notes)}</textarea>
  </div></div>`;
  $('#r-enabled').addEventListener('change', e => { rp.enabled = e.target.checked; changed(); renderList(); });
  $('#r-tier').addEventListener('change', e => { rp.fromTier = +e.target.value; changed(); renderList(); });
  $('#r-notes').addEventListener('input', e => { rp.notes = e.target.value; changed(); });
  bindAssetSlots($('#r-detail'), {
    pathFor: (_, ext) => `relics/${r.id}.${ext}`,
    apply: (_, rel) => { if (rel) rp.image = rel; else delete rp.image; viewRelics(r.id); },
  });
  if (!cr) return;
  $('#r-detail').addEventListener('input', e => {
    const k = e.target.dataset.cr; if (!k) return;
    cr[k] = k === 'price' ? +e.target.value : e.target.value; changed();
    if (k === 'name') renderList();
  });
  $('#r-del').addEventListener('click', async () => {
    if (!confirm(`Delete ${cr.name}?`)) return;
    if (rp.image) await fetch('/api/asset?path=' + encodeURIComponent(rp.image), { method: 'DELETE' });
    plan.customRelics = plan.customRelics.filter(x => x.id !== cr.id); delete plan.relics[cr.id];
    for (const c of plan.customCharacters) if (c.startingRelic === cr.id) c.startingRelic = null;
    rebuildChars(); changed(); location.hash = 'relics';
  });
}

// ---- Sleeves ----
// Duelist sleeves: one per playable character (the game unlocks it on Challenge Level 6). Card sleeves: data/card-sleeves.json,
// each with an unlock rule (sleeve_progress.py). plan.sleeves holds planner changes per sleeve ({enabled, image, text, rule,
// notes}); plan.customSleeves new card sleeves ({id, art, text, rule, card}).
const RULE_KINDS = {
  level6: { label: 'Win a run on Challenge Level 6 with this duelist (duelist sleeves)', fields: [] },
  win_control: { label: 'Win a duel while controlling cards', fields: ['cards'] },
  win: { label: 'Win a duel with a value (hand size, LP, …)', fields: ['key', 'min', 'max', 'equals'] },
  duel: { label: 'Do something in one duel', fields: ['key', 'min', 'max', 'equals'] },
  lifetime: { label: 'Lifetime count across runs', fields: ['key', 'min'] },
  lifetime_all: { label: 'Several lifetime counts', fields: ['keys'] },
  streak: { label: 'Win duels in a row without taking damage', fields: ['min'] },
  run: { label: 'Win a run with a condition', fields: ['key'] },
  mark: { label: 'Special event', fields: ['key'] },
  duelists: { label: 'Win runs with N different duelists', fields: ['min'] },
  duelists_level: { label: 'Win runs on a Challenge Level with N duelists', fields: ['level', 'min'] },
  level6_all: { label: 'Win Challenge Level 6 with every duelist', fields: [] },
};
const RULE_FIELD_LABELS = { cards: 'Cards (comma separated)', key: 'Counter / condition', min: 'At least', max: 'At most', equals: 'Exactly', keys: 'Counts (one "key: amount" per line)', level: 'Challenge Level' };
const ruleKeys = kind => [...new Set(game.sleeves.cards.filter(s => s.rule?.kind === kind && s.rule.key).map(s => s.rule.key))].sort();
// A counter the game already tracks: one an existing sleeve uses, or a lifetime pattern sleeve_progress.py counts for any
// card, text or opponent ('wins:name:<card>', 'wins:nameHas:<text>', 'beat:<opponent>', 'wins:race:<one of five types>').
const knownRuleKey = (kind, key) => ruleKeys(kind).includes(key)
  || kind === 'lifetime' && /^(wins:name:.+|wins:nameHas:.+|beat:.+|wins:race:(Warrior|Zombie|Machine|Thunder|Reptile))$/.test(key);
function ruleText(rule) {
  if (!rule) return '';
  const k = RULE_KINDS[rule.kind]?.label || rule.kind, bits = [];
  if (rule.cards?.length) bits.push(rule.cards.join(', '));
  if (rule.key) bits.push(rule.key);
  if (rule.keys) bits.push(Object.entries(rule.keys).map(([a, b]) => `${a} ≥ ${b}`).join(', '));
  if (rule.level != null) bits.push('Level ' + rule.level);
  if (rule.min != null) bits.push('≥ ' + rule.min);
  if (rule.max != null) bits.push('≤ ' + rule.max);
  if (rule.equals != null) bits.push('= ' + rule.equals);
  return k + (bits.length ? ': ' + bits.join(' · ') : '');
}
function allSleeves() {
  const duel = [...game.sleeves.duelist.filter(s => !isDeletedChar(s.character)), ...plan.customCharacters.filter(c => c.kind === 'playable' && !isDeletedChar(c.id)).map(c => ({ id: `duelist-${c.id}`, character: c.id, name: c.name, image: '', imageExists: false, text: `Win a run on Challenge Level 6 with ${c.name} to unlock this sleeve.` }))]
    .map(s => ({ ...s, kind: 'duelist', art: s.name, rule: { kind: 'level6' } }));
  const cards = [...game.sleeves.cards.map(s => ({ ...s, kind: 'card' })), ...(plan.customSleeves || []).map(s => ({ ...s, kind: 'card', custom: true, image: '', imageExists: false }))];
  return [...duel, ...cards];
}
const sleevePlan = id => plan.sleeves[id] ??= { enabled: true, notes: '' };
function sleeveArt(s) {
  const own = plan.sleeves[s.id]?.image;
  if (own) return { url: plannerAsset(own), source: 'planner', path: 'planner/assets/' + own };
  return s.imageExists ? { url: `/assets/${s.image}`, source: 'game', path: 'assets/' + s.image } : { url: null, source: null, path: s.image ? 'assets/' + s.image : '' };
}
const sleeveRule = s => plan.sleeves[s.id]?.rule || s.rule;
const sleeveText = s => plan.sleeves[s.id]?.text ?? s.text;

function viewSleeves(sleeveId) {
  resetView();
  plan.sleeves ??= {}; plan.customSleeves ??= [];
  const f = state.sleeveFilter ??= { q: '', kind: '' };
  const all = allSleeves();
  const s = all.find(x => x.id === (sleeveId && decodeURIComponent(sleeveId))) || null;
  view().innerHTML = `<h2>Sleeves</h2>
  <div class="split"><div class="panel list">
    <div class="row" style="margin-bottom:6px"><button id="s-new" class="primary small">New card sleeve</button><span class="muted" id="s-count"></span></div>
    <div class="row" style="margin-bottom:6px"><input type="search" id="s-q" class="grow" placeholder="Search name or unlock" value="${esc(f.q)}"></div>
    <div class="row" style="margin-bottom:8px"><select id="s-kind">${[['', 'All sleeves'], ['duelist', 'Duelist sleeves'], ['card', 'Card sleeves'], ['custom', 'New in planner'], ['changed', 'Changed in planner']].map(([v, l]) => `<option ${f.kind === v ? 'selected' : ''} value="${v}">${l}</option>`).join('')}</select></div>
    <div id="s-list"></div></div><div id="s-detail"></div></div>`;
  function renderList() {
    const q = f.q.toLowerCase();
    const list = all.filter(x => (!q || x.art.toLowerCase().includes(q) || sleeveText(x).toLowerCase().includes(q))
      && (!f.kind || (f.kind === 'custom' ? x.custom : f.kind === 'changed' ? plan.sleeves[x.id] && (plan.sleeves[x.id].image || plan.sleeves[x.id].rule || plan.sleeves[x.id].text != null) : x.kind === f.kind)));
    $('#s-count').textContent = `${list.length} of ${all.length}`;
    $('#s-list').innerHTML = list.map(x => { const sp = plan.sleeves[x.id], art = sleeveArt(x).url;
      return `<div class="item ${x === s ? 'active' : ''}" data-s="${esc(x.id)}" style="${!sp || sp.enabled ? '' : 'opacity:.5'}">${art ? `<img class="pack-thumb" src="${art}" loading="lazy">` : '<span class="pack-thumb none"></span>'}<span class="grow">${esc(x.art)}</span>${x.tier ? `<span class="badge">${esc(x.tier)}</span>` : ''}<span class="muted">${x.kind === 'duelist' ? 'duelist' : x.custom ? 'new' : ''}</span></div>`; }).join('');
  }
  renderList();
  $('#s-q').addEventListener('input', e => { f.q = e.target.value; renderList(); });
  $('#s-kind').addEventListener('change', e => { f.kind = e.target.value; renderList(); });
  $('#s-list').addEventListener('click', e => { const it = e.target.closest('[data-s]'); if (it) location.hash = 'sleeves/' + encodeURIComponent(it.dataset.s); });
  $('#s-new').addEventListener('click', () => {
    const name = prompt('Name of the new sleeve (usually the card its art shows)'); if (!name) return;
    const id = 'plan-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (all.some(x => x.id === id)) return toast('A sleeve with that name exists.');
    const card = CARD_LIST.find(c => c.lname === name.toLowerCase());
    plan.customSleeves.push({ id, art: name, text: '', rule: { kind: 'lifetime', key: '', min: 1 }, card: card?.id || null });
    plan.sleeves[id] = { enabled: true, notes: '' };
    changed(); location.hash = 'sleeves/' + encodeURIComponent(id);
  });
  if (!s) { $('#s-detail').innerHTML = `<div class="panel muted">Pick a sleeve to see its art and unlock, replace the art, or give it a different unlock. ${esc(game.sleeves.note || '')}</div>`; return; }
  const sp = sleevePlan(s.id), cs = s.custom ? plan.customSleeves.find(x => x.id === s.id) : null;
  const rule = JSON.parse(JSON.stringify(sleeveRule(s))), card = CARDS.get(cs ? cs.card : s.card);
  const ruleChanged = !cs && !!sp.rule, textChanged = !cs && sp.text != null;
  $('#s-detail').innerHTML = `<div class="panel pack-head">${assetSlot('art', 'Sleeve art', sleeveArt(s))}<div class="grow">
    <h3 style="margin-top:0">${esc(s.art)} <span class="muted">${esc(s.id)}</span></h3>
    <div class="row">${s.kind === 'duelist' ? `<a href="#character/${s.character}" class="badge info">duelist sleeve: ${esc(s.name)}</a>` : '<span class="badge">card sleeve</span>'}${s.tier ? `<span class="badge">${esc(s.tier)}</span>` : ''}${cs ? '<span class="badge info">created in the planner</span>' : ''}</div>
    ${cs ? `<div class="form-grid cc-form" style="margin-top:8px"><label>Name <input data-cs="art" value="${esc(cs.art)}"></label>
      <label>Card shown (name or ID) <input data-cs="card" value="${esc(card ? card.name : cs.card || '')}"></label></div>` : ''}
    <h3>Unlock ${ruleChanged || textChanged ? '<span class="badge info">changed in planner</span>' : ''}</h3>
    <label class="cc-form" style="display:flex">Text the player sees <textarea id="s-text" placeholder="How to unlock this sleeve">${esc(sleeveText(s))}</textarea></label>
    <div class="form-grid cc-form" style="margin-top:8px" id="s-rule">
      <label style="grid-column:1/-1">Rule <select id="s-kindsel">${Object.entries(RULE_KINDS).filter(([k]) => k !== 'level6' || s.kind === 'duelist').map(([k, v]) => `<option ${rule.kind === k ? 'selected' : ''} value="${k}">${esc(v.label)}</option>`).join('')}</select></label>
      ${(RULE_KINDS[rule.kind]?.fields || []).map(fl => `<label ${fl === 'cards' || fl === 'keys' ? 'style="grid-column:1/-1"' : ''}>${RULE_FIELD_LABELS[fl]}
        ${fl === 'keys' ? `<textarea data-rf="keys">${esc(Object.entries(rule.keys || {}).map(([a, b]) => `${a}: ${b}`).join('\n'))}</textarea>`
          : fl === 'cards' ? `<input data-rf="cards" value="${esc((rule.cards || []).join(', '))}">`
          : fl === 'key' ? `<input data-rf="key" list="s-keys" value="${esc(rule.key || '')}"><datalist id="s-keys">${ruleKeys(rule.kind).map(k => `<option value="${esc(k)}">`).join('')}</datalist>`
          : `<input type="number" data-rf="${fl}" value="${rule[fl] ?? ''}">`}</label>`).join('')}
    </div>
    <p class="muted" style="margin:6px 0">${esc(ruleText(rule))}${rule.kind !== 'level6' && !['win_control', 'level6_all', 'duelists', 'duelists_level', 'streak'].includes(rule.kind) && rule.key && !knownRuleKey(rule.kind, rule.key) ? ' · <span style="color:var(--warn)">new counter: the game would need code to track it</span>' : ''}</p>
    <div class="row">${ruleChanged || textChanged ? '<button class="small" id="s-revert">Use the game\'s unlock</button>' : ''}
      <label><input type="checkbox" id="s-enabled" ${sp.enabled ? 'checked' : ''}> In the game</label><span class="grow"></span>${cs ? '<button id="s-del" class="danger small">Delete sleeve</button>' : ''}</div>
    ${card ? `<h3>Card</h3><div class="card-grid" style="max-width:100px">${cardTile(card)}</div>` : ''}
    <h3>Notes</h3><textarea id="s-notes">${esc(sp.notes)}</textarea>
  </div></div>`;
  // Rule and text changes to a game sleeve are kept as planner overrides; a new sleeve stores them directly.
  const setRule = r => { if (cs) cs.rule = r; else sp.rule = r; changed(); };
  $('#s-kindsel').addEventListener('change', e => {
    const k = e.target.value;
    if (!cs && k === s.rule.kind) { delete sp.rule; changed(); }  // back to the game's own rule
    else setRule({ kind: k, ...(RULE_KINDS[k].fields.includes('min') ? { min: 1 } : {}) });
    viewSleeves(s.id);
  });
  $('#s-rule').addEventListener('change', e => {
    const fl = e.target.dataset.rf; if (!fl) return;
    const v = e.target.value.trim();
    if (fl === 'cards') rule.cards = v.split(',').map(x => x.trim()).filter(Boolean);
    else if (fl === 'keys') rule.keys = Object.fromEntries(v.split('\n').map(l => l.split(':').map(x => x.trim())).filter(([a, b]) => a && b).map(([a, b]) => [a, +b]));
    else if (fl === 'key') rule.key = v;
    else if (v === '') delete rule[fl]; else rule[fl] = +v;
    setRule(rule); viewSleeves(s.id);
  });
  $('#s-text').addEventListener('input', e => { if (cs) cs.text = e.target.value; else sp.text = e.target.value; changed(); });
  $('#s-revert')?.addEventListener('click', () => { delete sp.rule; delete sp.text; changed(); viewSleeves(s.id); });
  $('#s-enabled').addEventListener('change', e => { sp.enabled = e.target.checked; changed(); renderList(); });
  $('#s-notes').addEventListener('input', e => { sp.notes = e.target.value; changed(); });
  bindAssetSlots($('#s-detail'), {
    pathFor: (_, ext) => `sleeves/${s.id}.${ext}`,
    apply: (_, rel) => { if (rel) sp.image = rel; else delete sp.image; viewSleeves(s.id); },
  });
  if (!cs) return;
  $('#s-detail').addEventListener('change', e => {
    const k = e.target.dataset.cs; if (!k) return;
    if (k === 'art') { cs.art = e.target.value; renderList(); }
    else { const v = e.target.value.trim(); const c = /^\d+$/.test(v) ? CARDS.get(+v) : CARD_LIST.find(x => x.lname === v.toLowerCase()); if (v && !c) return toast('Card not found.'); cs.card = c?.id || null; viewSleeves(s.id); }
    changed();
  });
  $('#s-del').addEventListener('click', async () => {
    if (!confirm(`Delete ${cs.art}?`)) return;
    if (sp.image) await fetch('/api/asset?path=' + encodeURIComponent(sp.image), { method: 'DELETE' });
    plan.customSleeves = plan.customSleeves.filter(x => x.id !== cs.id); delete plan.sleeves[cs.id];
    changed(); location.hash = 'sleeves';
  });
}

// ---- Products: every real product from YGOPRODeck's set list (server.py build_products) ----
// A product's cards are the engine-supported cards printed in it, as [cardId, setNumber, rarity].
let PRODUCTS = [], PRODUCT_TYPES = [];
const PRODUCT_BY_NAME = new Map();
const productIds = p => [...new Set(p.cards.map(r => r[0]))];
const productLabel = p => `${p.code || '—'} · ${p.date || 'no date'} · ${p.type} · ${productIds(p).length}/${p.count} cards`;
// An input with every product as a suggestion; returns the product whose name was typed or picked.
const productPicker = (id, value = '', placeholder = 'Pick a product…') =>
  `<input id="${id}" list="${id}-list" class="grow" placeholder="${placeholder}" value="${esc(value)}"><datalist id="${id}-list">${PRODUCTS.map(p => `<option value="${esc(p.name)}">${esc(productLabel(p))}</option>`).join('')}</datalist>`;
const pickedProduct = el => PRODUCT_BY_NAME.get(el.value.trim()) || null;
// Adds cards to a custom pack (skipping ones it has). Returns how many were added.
function addToPack(packId, ids) {
  const p = plan.customPacks.find(x => x.id === packId); if (!p) return 0;
  const have = new Set(p.cards), add = [...new Set(ids)].filter(i => !have.has(i));
  p.cards.push(...add); Object.assign(PACKS.get(packId), p); changed({ pools: true });
  return add.length;
}
// Adds cards to a tier pool without a pack (plan.tiers[t].cards). Returns how many are in it after the rule ran.
function addToTier(tier, ids) {
  const tp = plan.tiers[tier] ??= { notes: '' }, have = new Set(tp.cards ??= []), add = [...new Set(ids)].filter(i => !have.has(i));
  tp.cards.push(...add); changed({ pools: true });
  const now = new Set(plan.tiers[tier].cards || []);
  return add.filter(i => now.has(i)).length;
}
// A planner pack holding a product's cards (or the existing one), opening at the tier its release date suggests.
function packFromProduct(p) {
  const id = 'SET-' + (p.code || p.name).toUpperCase().replace(/[^A-Z0-9]+/g, '-');
  if (PACKS.has(id)) return { id, created: false };
  const pk = { id, name: p.name, date: p.date || '', region: 'TCG', draftOnly: false, size: 9, cards: productIds(p), setCode: p.code };
  plan.customPacks.push(pk); PACKS.set(id, { ...pk, source: 'custom' }); plan.packs[id] = { source: 'custom', fromTier: tierForDate(p.date), enabled: true };
  changed({ pools: true });
  return { id, created: true };
}

// Progress through the products (plan.products[name] = {status: 'merged' | 'skipped', packs: [packIds], at}).
// Coverage: how many of a product's playable cards some enabled pack already holds, whether or not it was recorded.
const productDone = x => plan.products[x.name];
function productCoverage(x) {
  const ids = productIds(x), idx = packIndex(), packs = new Map(), tierOf = new Map();
  for (const tr of TIERS) for (const id of tierCards(tr)) if (!tierOf.has(id)) tierOf.set(id, 'tier:' + tr);
  let have = 0;
  for (const id of ids) {
    const l = [...(idx.get(id) || []), ...(tierOf.has(id) ? [tierOf.get(id)] : [])];
    if (l.length) { have++; for (const pk of l) packs.set(pk, (packs.get(pk) || 0) + 1); }
  }
  return { have, total: ids.length, packs: [...packs].sort((a, b) => b[1] - a[1]) };
}
function markProduct(x, status, packId = null) {
  if (!status) delete plan.products[x.name];
  else {
    const prev = plan.products[x.name];
    const packs = status === 'merged' ? [...new Set([...(prev?.status === 'merged' ? prev.packs : []), ...(packId ? [packId] : [])])] : [];
    plan.products[x.name] = { status, packs, at: new Date().toISOString().slice(0, 10) };
  }
  changed();
}
function productBadge(x) {
  const d = productDone(x);
  if (d?.status === 'merged') {
    const n = d.packs.map(placeName);
    return `<span class="badge ok" title="Merged into ${esc(n.join(', '))}">✓ ${esc(n[0] || 'done')}${n.length > 1 ? ` +${n.length - 1}` : ''}</span>`;
  }
  if (d?.status === 'skipped') return '<span class="badge">skipped</span>';
  if (!x.cards.length) return '<span class="muted" style="font-size:11px">no cards</span>';
  const c = productCoverage(x);
  if (!c.have) return '';
  return c.have === c.total ? '<span class="badge info" title="Every card is already in a pack or tier pool, but the product is not marked done">all placed</span>'
    : `<span class="badge warn" title="${c.have} of ${c.total} cards are already in a pack or tier pool">${Math.round(100 * c.have / c.total)}% placed</span>`;
}

function viewProducts(name) {
  resetView();
  const f = state.productFilter ??= { q: '', type: '', era: '', only: '' };
  const p = name ? PRODUCT_BY_NAME.get(decodeURIComponent(name)) : null;
  view().innerHTML = `<h2>Products</h2>
  <p class="muted" style="margin-top:0">Every real product on YGOPRODeck (${PRODUCTS.length}), with the cards the engine can run. Types are guessed from the product name. Make a product into a planner pack (it opens at the tier its date suggests), or add its cards to one of your custom packs.</p>
  <div class="split"><div class="panel list">
    <div class="row" style="margin-bottom:6px"><input type="search" id="pr-q" class="grow" placeholder="Search name or code" value="${esc(f.q)}"></div>
    <div class="row" style="margin-bottom:6px">
      <select id="pr-type"><option value="">All types</option>${PRODUCT_TYPES.map(t => `<option ${f.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <select id="pr-era"><option value="">All eras</option>${plan.eras.map(e => `<option ${f.era === e.id ? 'selected' : ''} value="${e.id}">${esc(e.name)}</option>`).join('')}</select></div>
    <div class="row" style="margin-bottom:6px"><select id="pr-only"><option value="">All products</option>${[['todo', 'Not done yet'], ['merged', 'Merged into packs'], ['skipped', 'Skipped'], ['packs', 'Already planner packs'], ['cards', 'With playable cards']].map(([v, l]) => `<option ${f.only === v ? 'selected' : ''} value="${v}">${l}</option>`).join('')}</select><span class="muted" id="pr-count"></span></div>
    <div class="row" style="margin-bottom:8px"><button id="pr-next" class="primary small" title="The next product in this list (oldest first) that is not merged or skipped yet">Continue →</button><span class="muted" id="pr-progress"></span></div>
    <div id="pr-list"></div></div><div id="pr-detail"></div></div>`;
  const isPack = x => PACKS.has('SET-' + (x.code || x.name).toUpperCase().replace(/[^A-Z0-9]+/g, '-'));
  const todo = x => x.cards.length && !productDone(x);
  const ONLY = { packs: isPack, cards: x => x.cards.length, todo, merged: x => productDone(x)?.status === 'merged', skipped: x => productDone(x)?.status === 'skipped' };
  const filtered = () => {
    const q = f.q.toLowerCase(), era = plan.eras.find(e => e.id === f.era);
    return PRODUCTS.filter(x => (!q || x.name.toLowerCase().includes(q) || x.code.toLowerCase() === q) && (!f.type || x.type === f.type)
      && (!era || era.tiers.includes(tierForDate(x.date))) && (!f.only || ONLY[f.only]?.(x)));
  };
  // The next product to work on: the first one not done after the open one (in list order), else from the top.
  const nextTodo = () => {
    const l = filtered(), i = p ? l.indexOf(p) : -1;
    return l.slice(i + 1).find(x => x !== p && todo(x)) || l.find(x => x !== p && todo(x)) || null;
  };
  function renderList() {
    const list = filtered();
    $('#pr-count').textContent = `${list.length} of ${PRODUCTS.length}`;
    const withCards = list.filter(x => x.cards.length), done = withCards.filter(x => productDone(x)).length;
    $('#pr-progress').textContent = withCards.length ? `${done} of ${withCards.length} with cards done` : '';
    $('#pr-next').disabled = !nextTodo();
    $('#pr-list').innerHTML = list.slice(0, 400).map(x => `<div class="item ${x === p ? 'active' : ''}" data-pr="${esc(x.name)}">${x.image ? `<img class="pack-thumb" src="${esc(x.image)}" loading="lazy" onerror="this.style.visibility='hidden'">` : '<span class="pack-thumb none"></span>'}
      <span class="grow">${esc(x.name)}<br><span class="muted" style="font-size:11px">${esc(x.code)} · ${esc(x.date || 'no date')} · ${esc(x.type)}</span></span>${productBadge(x)}</div>`).join('')
      + (list.length > 400 ? `<p class="muted">${list.length - 400} more: narrow the search.</p>` : '');
  }
  renderList();
  $('#pr-q').addEventListener('input', e => { f.q = e.target.value; renderList(); });
  for (const k of ['type', 'era', 'only']) $('#pr-' + k).addEventListener('change', e => { f[k] = e.target.value; renderList(); });
  $('#pr-list').addEventListener('click', e => { const it = e.target.closest('[data-pr]'); if (it) location.hash = 'products/' + encodeURIComponent(it.dataset.pr); });
  $('#pr-next').addEventListener('click', () => { const n = nextTodo(); if (n) location.hash = 'products/' + encodeURIComponent(n.name); });
  // Keep the open product in view in a long list.
  queueMicrotask(() => $('#pr-list .item.active')?.scrollIntoView({ block: 'center' }));
  if (!p) { $('#pr-detail').innerHTML = '<div class="panel muted">Pick a product to see its cards.</div>'; return; }
  const ids = productIds(p), guess = tierForDate(p.date), packId = 'SET-' + (p.code || p.name).toUpperCase().replace(/[^A-Z0-9]+/g, '-');
  const rows = [...p.cards].sort((a, b) => a[1].localeCompare(b[1], undefined, { numeric: true }));
  $('#pr-detail').innerHTML = `<div class="panel pack-head">
    <div class="asset-img" style="width:120px;height:200px;background:#0006">${p.image ? `<img src="${esc(p.image)}" style="object-fit:contain">` : '<span>No image</span>'}</div>
    <div class="grow"><h3 style="margin-top:0">${esc(p.name)} <span class="muted">${esc(p.code)}</span></h3>
      <table><tr><td class="muted">Released (TCG)</td><td>${esc(p.date || '—')}</td></tr>
        <tr><td class="muted">Type</td><td>${esc(p.type)} <span class="muted">(guessed from the name)</span></td></tr>
        <tr><td class="muted">Era by date</td><td>Tier ${guess} · ${esc(eraOf(guess).name)}</td></tr>
        <tr><td class="muted">Status</td><td id="pr-status"></td></tr>
        <tr><td class="muted">Already placed</td><td id="pr-cover"></td></tr>
        <tr><td class="muted">Cards</td><td>${ids.length} of ${p.count} different cards the engine can run${ids.length < p.count ? ` <span class="badge warn">${p.count - ids.length} missing</span>` : ' <span class="badge ok">all</span>'} <span class="muted">· ${p.printings} printings</span></td></tr></table>
      <div class="row" style="margin-top:10px">
        ${PACKS.has(packId) ? `<a class="badge ok" href="#packs/${encodeURIComponent(packId)}">Planner pack ${esc(packId)} →</a>` : `<button id="pr-pack" class="primary small" ${ids.length ? '' : 'disabled'}>Make a planner pack</button>`}
        <span class="muted">Add its cards to</span><select id="pr-target">
          ${plan.customPacks.length ? `<optgroup label="A pack">${plan.customPacks.filter(x => !isDeletedPack(x.id)).sort(comparePacks).map(x => `<option value="${esc(x.id)}">${esc(x.name)} (Tier ${packPlan(x.id).fromTier})</option>`).join('')}</optgroup>` : ''}
          <optgroup label="A tier pool, without a pack">${TIERS.map(tr => `<option value="tier:${tr}">Tier ${tr} pool (no pack)${tr === guess ? ' · by date' : ''}</option>`).join('')}</optgroup></select>
        <button id="pr-add" class="small" ${ids.length ? '' : 'disabled'}>Add</button></div></div></div>
  <div class="panel"><h3 style="margin-top:0">Cards <span class="muted">(${rows.length} printings)</span></h3>
    <div class="card-grid">${rows.map(([id, code, rarity]) => { const c = CARDS.get(id); return c ? `<div class="printing">${cardTile(c)}<div class="muted">${esc(code)} <b>${esc(rarity.replace(/[()]/g, ''))}</b></div></div>` : ''; }).join('')}</div></div>`;
  const packLink = id => id.startsWith('tier:') ? `<a href="#balance/${id.slice(5)}">${esc(placeName(id))}</a>` : `<a href="#packs/${encodeURIComponent(id)}">${esc(PACKS.get(id)?.name || id)}</a>`;
  function renderStatus() {
    const d = productDone(p), c = productCoverage(p), next = nextTodo();
    const state = d?.status === 'merged' ? `${d.packs.length ? `<span class="badge ok">Merged</span> into ${d.packs.map(packLink).join(', ')}` : '<span class="badge ok">Done</span>'} <span class="muted">(${esc(d.at)})</span>`
      : d?.status === 'skipped' ? `<span class="badge">Skipped</span> <span class="muted">(${esc(d.at)})</span>` : '<span class="badge warn">Not done yet</span>';
    const buttons = (d?.status !== 'merged' ? '<button class="small" data-mark="merged">Mark done</button>' : '')
      + (d?.status !== 'skipped' ? '<button class="small" data-mark="skipped" title="Leave this product out on purpose">Skip</button>' : '')
      + (d ? '<button class="small" data-mark="">Not done</button>' : '')
      + (next ? `<button class="small primary" data-next title="${esc(next.name)}">Next: ${esc(next.name.length > 28 ? next.name.slice(0, 27) + '…' : next.name)} →</button>` : '');
    $('#pr-status').innerHTML = `${state}<div class="row" style="margin-top:4px">${buttons}</div>`;
    $('#pr-cover').innerHTML = !c.total ? '<span class="muted">No playable cards</span>'
      : `${c.have} of ${c.total}${c.have === c.total ? ' <span class="badge ok">all</span>' : ''}`
        + (c.packs.length ? ` <span class="muted">·</span> ${c.packs.slice(0, 6).map(([id, n]) => `${packLink(id)} <span class="muted">(${n})</span>`).join(', ')}${c.packs.length > 6 ? ` <span class="muted">+${c.packs.length - 6} more</span>` : ''}` : '');
  }
  renderStatus();
  $('#pr-status').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.next !== undefined) { const n = nextTodo(); if (n) location.hash = 'products/' + encodeURIComponent(n.name); return; }
    markProduct(p, b.dataset.mark || null); renderStatus(); renderList();
  });
  $('#pr-pack')?.addEventListener('click', () => { const r = packFromProduct(p), note = ruleNote(r.id); markProduct(p, 'merged', r.id); toast(`Created pack ${p.name}: ${PACKS.get(r.id).cards.length} cards, opens at Tier ${plan.packs[r.id].fromTier}.${note ? ' ' + note + '.' : ''}`); viewProducts(p.name); });
  const target = $('#pr-target');
  if (state.productTarget && [...target.options].some(o => o.value === state.productTarget)) target.value = state.productTarget;
  else target.value = `tier:${guess}`;
  target.addEventListener('change', () => { state.productTarget = target.value; });
  $('#pr-add')?.addEventListener('click', () => {
    const id = target.value; state.productTarget = id;
    const n = id.startsWith('tier:') ? addToTier(+id.slice(5), ids) : addToPack(id, ids), note = ruleNote(id);
    markProduct(p, 'merged', id);
    toast((n ? `Added ${n} cards to ${placeName(id)}.` : note ? `Nothing added to ${placeName(id)}.` : `${placeName(id)} already has all of them.`) + (note ? ' ' + note[0].toUpperCase() + note.slice(1) + '.' : ''));
    renderStatus(); renderList();
  });
}

// ---- Export ----
// ---- Visual: the game in a frame with a layout and image editor (visual.js, planner/visual/) ----
function viewVisual() { resetView(); mountVisual(view(), { toast, setStatus }); }
// ---- Modes: the Locals Gauntlet, Table One and Draft Night (modes.js, data/mode-overrides.json) ----
function viewModes() { resetView(); mountModes(view(), { toast, setStatus, game, cards: CARDS }).catch(e => { view().innerHTML = `<div class="panel" style="color:var(--bad)">Could not load the modes: ${esc(e.message)}</div>`; }); }

function download(name, text, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function viewExport() {
  resetView();
  const rows = [];
  for (const ch of ALL_CHARS) { const cp = charPlan(ch.id); if (!cp.enabled) continue; for (const t of TIERS) { const d = cp.decks[t]; if (!d) continue; const iss = deckIssues(d, t); if (iss.length) rows.push({ ch, t, iss }); } }
  const decks = ALL_CHARS.reduce((n, ch) => n + Object.keys(charPlan(ch.id).decks).length, 0);
  view().innerHTML = `<h2>Export</h2>
  <div class="panel"><p>The plan is saved automatically to <code>planner/campaign-plan.json</code> in the repository (the previous version is kept as <code>.json.bak</code>). Nothing in the game changes until the plan is pulled into the real data files.</p>
    <div class="row"><button class="primary" id="x-json">Download plan JSON</button><button id="x-ydk">Download all decks (.ydk bundle as JSON)</button></div>
    <p class="muted">${plan.eras.length} eras · ${decks} decks · ${plan.customPacks.length} custom packs · ${Object.values(plan.eras).reduce((n, e) => n + Object.keys(e.banlist).length, 0)} banlist entries</p></div>
  <div class="panel"><h3 style="margin-top:0">Validation <span class="badge ${rows.length ? 'warn' : 'ok'}">${rows.length ? rows.length + ' decks with issues' : 'all decks legal'}</span></h3>
    <p class="muted">Decks of characters that are in the campaign, checked against their tier's pool, banlist and deck size rules.</p>
    <table>${rows.map(r => `<tr><td><a href="#deck/${r.ch.id}/${r.t}">${esc(r.ch.name)} · Tier ${r.t}</a></td><td>${r.iss.map(esc).join('<br>')}</td></tr>`).join('')}</table></div>`;
  $('#x-json').addEventListener('click', () => download('campaign-plan.json', JSON.stringify(plan, null, 1), 'application/json'));
  $('#x-ydk').addEventListener('click', () => {
    const out = {};
    for (const ch of ALL_CHARS) for (const [t, d] of Object.entries(charPlan(ch.id).decks)) out[`${ch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tier-${t}.ydk`] = `#main\n${d.main.join('\n')}\n#extra\n${d.extra.join('\n')}\n!side\n${(d.side || []).join('\n')}\n`;
    download('planner-decks.json', JSON.stringify(out, null, 1), 'application/json');
  });
}

load().catch(e => { view().innerHTML = `<div class="panel" style="color:var(--bad)">Could not load: ${esc(e.message)}</div>`; setStatus('Error', 'error'); });
