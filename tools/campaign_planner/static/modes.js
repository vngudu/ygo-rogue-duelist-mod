// Modes view (2026-11-29): the Locals Gauntlet, Table One and Draft Night. Change any duelist's relic, deck, speed deck
// and deck name, the Gauntlet's starter pools (2026-12-04), the TCG Expansion menu cards, the OC portraits' relics, the wheels' cards, the menu cards, the mode backgrounds and the Gauntlet's
// table banners. Changes are saved to data/mode-overrides.json, which the game reads directly (mode_overrides.py);
// images go to assets/modes/. The generated mode files are never written.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MODE_KEYS = { gauntlet: 'gauntlet', tableone: 'table-one', draftnight: 'draft-night' };
let M = null;

export function stopModes() { if (M) { clearTimeout(M.saveTimer); M = null; } }

export async function mountModes(root, { toast, setStatus, game, cards }) {
  root.innerHTML = '<p class="muted">Loading the modes…</p>';
  const [data, over] = await Promise.all([fetch('/api/modes').then(r => r.json()), fetch('/api/modes/overrides').then(r => r.json())]);
  const saved = (() => { try { return JSON.parse(localStorage.getItem('planner-modes') || '{}'); } catch { return {}; } })();
  M = { root, toast, setStatus, data, over, cards, tab: saved.tab || 'gauntlet', q: '', fmt: data.tableOne.formats[0]?.id, cube: data.draftNight.cubes[0]?.id, sel: null, add: '', limit: 200 };
  // Rush cards (2026-11-30): not in the planner's card list; their art is in assets/cards.
  M.cards = new Map(cards); for (const c of data.rushCards || []) if (!M.cards.has(c.id)) M.cards.set(c.id, { name: c.name, type: c.type, img: 'local' });
  M.relics = new Map(game.relics.map(r => [r.id, r]));
  M.relicKeys = data.relicKeys.filter(k => M.relics.has(k)).sort((a, b) => M.relics.get(a).name.localeCompare(M.relics.get(b).name));
  root.addEventListener('click', click);
  root.addEventListener('change', change);
  root.addEventListener('input', input);
  render();
}

// ---- Helpers ----
// A duelist's portrait: a Gauntlet portrait id, or "studio/<id>" (the Rush characters' Yu-Gi-Oh Studio portraits).
const portraitSrc = p => String(p).startsWith('studio/') ? `/assets/personal/portraits/${p}.png` : `/assets/gauntlet/portraits/${p}.jpg`;
const card = id => M.cards.get(Number(id));
const cname = id => card(id)?.name || `#${id}`;
const thumb = id => { const c = card(id); return !c ? `/assets/cards-thumb/${id}.jpg` : c.img === 'thumb' ? `/assets/cards-thumb/${id}.jpg` : c.img === 'local' ? `/assets/cards/${id}.jpg` : c.img === 'cached' ? `/carddb-images/${id}.jpg` : `https://images.ygoprodeck.com/images/cards_small/${id}.jpg`; };
const relicName = k => k ? (M.relics.get(k)?.name || k) : 'No relic';
const relicArt = k => { const r = M.relics.get(k); return r?.artExists ? `/assets/relics/${encodeURIComponent(r.art)}` : ''; };
const sect = (name, mode) => { const s = M.over[name] ??= {}; return mode ? (s[mode] ??= {}) : s; };
// A failed save (the planner's server stopped, 2026-12-04: "it says not saved: failed to fetch") is retried every
// 5 seconds until it goes through, and leaving the page with changes not saved yet asks first.
function save(delay = 400) {
  M.setStatus('Saving…', 'saving'); clearTimeout(M.saveTimer); M.unsaved = true;
  M.saveTimer = setTimeout(async () => {
    const r = await fetch('/api/modes/overrides', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(M.over) }).then(r => r.json()).catch(e => ({ error: e.message }));
    if (!M) return;
    if (r.error) { M.setStatus('Not saved (' + r.error + '): retrying… Is the planner still running? Keep this page open.', 'error'); M.saveTimer = setTimeout(() => M && save(0), 5000); return; }
    M.unsaved = false; M.setStatus('Saved ' + r.saved, 'saved');
  }, delay);
}
window.addEventListener('beforeunload', e => { if (M?.unsaved) { e.preventDefault(); e.returnValue = ''; } });
const counts = list => { const m = new Map(); for (const id of list) m.set(id, (m.get(id) || 0) + 1); return m; };
// opts.other: copies in the other deck (shown as a second badge, for comparing the full and the speed deck);
// opts.send: an action for the small arrow button (full deck → speed deck); opts.bad: ids flagged red.
function tiles(list, action, opts = {}) {
  const other = opts.other ? counts(opts.other) : null;
  return `<div class="m-tiles">${[...counts(list)].map(([id, n]) => { const o = other?.get(id) || 0;
    return `<div class="m-tile${other && !o ? ' m-dim' : ''}${opts.bad?.has(id) ? ' m-bad' : ''}"><button class="m-tile-card" data-m="${action}" data-id="${id}" title="${esc(cname(id))}: click to take one out"><img loading="lazy" src="${thumb(id)}" alt="">${n > 1 ? `<b>${n}</b>` : ''}${other ? `<i class="m-other" title="${o} in the ${esc(opts.otherName)}">${o}</i>` : ''}<span>${esc(cname(id))}</span></button>${opts.send && o < n ? `<button class="m-send" data-m="${opts.send}" data-id="${id}" title="Add one to the speed deck">→</button>` : ''}</div>`; }).join('')}</div>`;
}

// The duelists of the current tab: {key, mode, name, deckName, portrait, main, extra, pool}
function duelists() {
  const d = M.data;
  if (M.tab === 'gauntlet') {
    // By table (2026-11-30): a table's opponents in the table's order, or every deck.
    const t = d.gauntlet.tables.find(t => t.id === M.table), keys = t ? t.opponents.filter(k => d.gauntlet.decks[k]) : Object.keys(d.gauntlet.decks);
    return keys.map(k => { const x = d.gauntlet.decks[k]; return { key: k, mode: 'gauntlet', name: x.character, deckName: x.name, sub: x.concept, portrait: x.portrait, main: x.main, extra: x.extra, pool: null }; });
  }
  if (M.tab === 'tableone') { const f = d.tableOne.formats.find(f => f.id === M.fmt); return f.characters.map(c => ({ key: `${f.id}:${c.id}`, mode: 'table-one', name: c.name, deckName: c.deck, sub: c.era, portrait: c.portrait, main: c.main, extra: c.extra, pool: f.pool, rush: f.rush })); }
  const cb = d.draftNight.cubes.find(c => c.id === M.cube);
  return cb.opponents.map(o => ({ key: `${cb.id}:${o.id}`, mode: 'draft-night', name: o.name, deckName: o.deck, portrait: o.portrait, main: o.main, extra: o.extra, pool: cb.pool, rush: cb.rush }));
}
const changed = x => ['relics', 'decks', 'speed', 'names'].filter(s => M.over[s]?.[x.mode]?.[x.key] !== undefined);
const curDeck = x => sect('decks', x.mode)[x.key] || { main: x.main, extra: x.extra };
const defSpeed = x => M.data.speed[x.mode]?.[x.key] || [];
const curSpeed = x => sect('speed', x.mode)[x.key] || defSpeed(x);
const curRelic = x => { const o = M.over.relics?.[x.mode]; return o && x.key in o ? (o[x.key] || null) : (M.data.assigned[x.mode]?.[x.key] || null); };

// ---- Profile images (2026-11-30): replace any portrait the modes use; the planner crops it square ----
const IMAGE_SETS = [['icon', 'OC portraits', '/assets/gauntlet/icons/', '.jpg'], ['duelist', 'Duelist portraits', '/assets/gauntlet/portraits/', '.jpg'], ['studio', 'Yu-Gi-Oh Studio (personal import)', '/assets/personal/portraits/studio/', '.png']];
async function loadImages(force) {
  if (!M.images || force) M.images = await fetch('/api/portraits').then(r => r.json()).catch(() => ({ duelists: [], studio: [], replaced: {} }));
}
function renderImages() {
  const I = M.images, q = (M.imgQ || '').toLowerCase(), set = M.imgSet || 'icon', bust = M.bust ? `?v=${M.bust}` : '';
  const rows = set === 'icon' ? M.data.icons.map(i => ({ id: i.id, name: i.name || i.id })) : set === 'duelist' ? I.duelists.map(d => ({ id: d.id, name: d.names.join(', ') || d.id, tables: d.tables || [] })) : I.studio.map(s => ({ id: s.id, name: `${s.name} · ${s.series}`, series: s.series, rush: s.rush }));
  // Filters (2026-11-30): the Studio portraits the Rush mode profiles use, or one series; the duelists of one Gauntlet table.
  const filters = set === 'studio' ? [['', 'All Studio portraits'], ['rush', 'Rush mode profiles'], ['series:SEVENS', 'SEVENS'], ['series:GO RUSH!!', 'GO RUSH!!']]
    : set === 'duelist' ? [['', 'All duelist portraits'], ...(I.tables || []).map(t => ['table:' + t.id, 'Gauntlet table: ' + t.label])] : [];
  const f = filters.some(([k]) => k === M.imgFilter) ? M.imgFilter : '';
  const keepRow = r => !f || (f === 'rush' ? r.rush : f.startsWith('series:') ? r.series === f.slice(7) : f.startsWith('table:') ? r.tables.includes(f.slice(6)) : true);
  const [, , dir, ext] = IMAGE_SETS.find(s => s[0] === set), replaced = new Set(I.replaced?.[set] || []);
  const list = rows.filter(keepRow).filter(r => !q || r.name.toLowerCase().includes(q) || String(r.id).includes(q) || (q === 'replaced' && replaced.has(String(r.id))));
  return `<p class="muted">Replace a profile image with your own: it is cropped to a square at the original's size and written in its place. The original is kept (temp/portrait-originals), so "Restore" brings it back. Rebuild the web or Android app to see a change in the game.</p>
   <div class="m-toolbar"><select data-m-imgset>${IMAGE_SETS.map(([k, l]) => `<option value="${k}" ${set === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    ${filters.length ? `<select data-m-imgfilter>${filters.map(([k, l]) => `<option value="${esc(k)}"${k === f ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
    <input type="search" data-m-imgq placeholder="Search names or ids, or type replaced" value="${esc(M.imgQ || '')}"><span class="muted">${list.length} images${replaced.size ? ` · ${replaced.size} replaced` : ''}</span></div>
   <div class="m-icons">${list.slice(0, M.imgLimit || 240).map(r => `<div class="m-icon panel${replaced.has(String(r.id)) ? ' m-replaced' : ''}"><img src="${dir}${encodeURIComponent(r.id)}${ext}${bust}" alt="" loading="lazy"><strong>${esc(r.name)}</strong>
     <label class="m-btn">Replace<input type="file" accept="image/*" hidden data-m-img-up="${esc(set)}" data-id="${esc(r.id)}"></label>${replaced.has(String(r.id)) ? `<button data-m="img-restore" data-set="${esc(set)}" data-id="${esc(r.id)}">Restore</button>` : ''}</div>`).join('')}</div>
   ${list.length > (M.imgLimit || 240) ? '<button data-m="img-more">Show more</button>' : ''}`;
}
async function replaceImage(set, id, file) {
  const r = await fetch(`/api/portrait?set=${set}&id=${encodeURIComponent(id)}`, { method: 'PUT', body: file }).then(r => r.json()).catch(e => ({ error: String(e) }));
  if (r.error) return M.toast(r.error);
  M.bust = Date.now(); await loadImages(true); render(); M.toast('Image replaced');
}
async function restoreImage(set, id) {
  const r = await fetch(`/api/portrait?set=${set}&id=${encodeURIComponent(id)}`, { method: 'DELETE' }).then(r => r.json()).catch(e => ({ error: String(e) }));
  if (r.error) return M.toast(r.error);
  M.bust = Date.now(); await loadImages(true); render(); M.toast('Original restored');
}

// ---- Render ----
function render() {
  try { localStorage.setItem('planner-modes', JSON.stringify({ tab: M.tab })); } catch { }
  const tabs = [['gauntlet', 'Gauntlet duelists'], ['tableone', 'Table One duelists'], ['draftnight', 'Draft Night duelists'], ['starters', 'Starter pools'], ['portraits', 'OC portraits'], ['images', 'Profile images'], ['wheels', 'Wheel cards'], ['art', 'Menu cards & art']];
  M.root.innerHTML = `<h2>Modes</h2>
   <p class="muted">Locals Gauntlet, Table One and Draft Night. Changes are live: they are saved to <code>data/mode-overrides.json</code>, which the game reads, and images to <code>assets/modes/</code>. Rebuild the web or Android game to ship them.</p>
   <nav class="m-tabs">${tabs.map(([k, l]) => `<button data-m="tab" data-id="${k}" class="${M.tab === k ? 'active' : ''}">${l}</button>`).join('')}</nav>
   <div id="m-body"></div>`;
  const body = M.root.querySelector('#m-body');
  if (M.tab === 'portraits') body.innerHTML = renderPortraits();
  else if (M.tab === 'starters') body.innerHTML = renderStarters();
  else if (M.tab === 'images') { body.innerHTML = '<p class="muted">Loading…</p>'; loadImages().then(() => { if (M.tab === 'images') body.innerHTML = renderImages(); }); }
  else if (M.tab === 'wheels') body.innerHTML = renderWheels();
  else if (M.tab === 'art') body.innerHTML = renderArt();
  else body.innerHTML = renderDuelists();
}

function relicSelect(cur, assigned, attr) {
  return `<select ${attr}><option value="__default"${cur === assigned ? ' selected' : ''}>Assigned: ${esc(relicName(assigned))}</option><option value=""${cur === null && assigned ? ' selected' : ''}>No relic</option>${M.relicKeys.map(k => `<option value="${esc(k)}"${k === cur && k !== assigned ? ' selected' : ''}>${esc(relicName(k))}</option>`).join('')}</select>`;
}

function renderDuelists() {
  const list = duelists(), q = M.q.trim().toLowerCase();
  const shown = list.filter(x => !q || x.name.toLowerCase().includes(q) || String(x.deckName).toLowerCase().includes(q) || (q === 'changed' && changed(x).length));
  const sel = list.find(x => x.key === M.sel) || shown[0];
  const pick = M.tab === 'tableone' ? `<select data-m-fmt>${M.data.tableOne.formats.map(f => `<option value="${f.id}"${f.id === M.fmt ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select>`
    : M.tab === 'gauntlet' ? `<select data-m-table><option value="">All tables</option>${M.data.gauntlet.tables.map(t => `<option value="${esc(t.id)}"${t.id === M.table ? ' selected' : ''}>${esc(t.label)}${t.product ? ' · ' + esc(t.product) : ''}</option>`).join('')}</select>`
    : M.tab === 'draftnight' ? `<select data-m-cube>${M.data.draftNight.cubes.map(c => `<option value="${c.id}"${c.id === M.cube ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : '';
  const portrait = portraitSrc;
  return `<div class="m-split"><div class="m-list panel">
    <div class="row">${pick}<input type="search" data-m-q placeholder="Search ${list.length} duelists (or: changed)" value="${esc(M.q)}"></div>
    <div class="m-rows">${shown.slice(0, M.limit).map(x => `<button class="m-row${x === sel ? ' active' : ''}" data-m="sel" data-id="${esc(x.key)}"><img loading="lazy" src="${portrait(x.portrait)}" alt=""><span><strong>${esc(x.name)}</strong><small>${esc(sect('names', x.mode)[x.key] || x.deckName)}</small></span>${changed(x).length ? `<i class="badge warn">${changed(x).length}</i>` : ''}${relicArt(curRelic(x)) ? `<img class="m-relic-mini" src="${relicArt(curRelic(x))}" alt="" title="${esc(relicName(curRelic(x)))}">` : ''}</button>`).join('')}${shown.length > M.limit ? `<button data-m="more">Show more (${shown.length - M.limit})</button>` : ''}</div>
   </div><div class="m-edit panel">${sel ? renderEditor(sel) : '<p class="muted">No duelist matches.</p>'}</div></div>`;
}

function renderEditor(x) {
  const d = curDeck(x), sp = curSpeed(x), assigned = M.data.assigned[x.mode]?.[x.key] || null, relic = curRelic(x);
  const name = sect('names', x.mode)[x.key] ?? '';
  const spSet = counts(d.main), bad = sp.filter((id, i) => sp.slice(0, i + 1).filter(y => y === id).length > (spSet.get(id) || 0));
  const results = M.add.trim().length > 1 ? addResults(x) : [];
  return `<div class="m-head"><img src="${portraitSrc(x.portrait)}" alt=""><div><h3>${esc(x.name)}</h3><p class="muted">${esc(x.sub || '')} · <code>${esc(x.key)}</code></p></div></div>
   <label class="m-field"><span>Deck name</span><input data-m-name value="${esc(name)}" placeholder="${esc(x.deckName)}"></label>
   <label class="m-field"><span>Relic</span>${relic ? `<img class="m-relic-art" src="${relicArt(relic)}" alt="">` : ''}${relicSelect(relic, assigned, 'data-m-relic')}</label>
   <p class="muted">${esc(M.relics.get(relic)?.text || '')}</p>
   <h4>Decks <small class="muted">full and speed deck side by side · click a card to take one out</small> ${M.over.decks?.[x.mode]?.[x.key] ? '<button data-m="reset-deck">Reset to the game\'s deck</button>' : ''}</h4>
   <div class="row"><input type="search" data-m-add placeholder="Add a card: type a name${x.pool ? ' (this format\'s or cube\'s pool)' : ''}" value="${esc(M.add)}"></div>
   ${results.length ? `<div class="m-tiles">${results.map(id => `<button class="m-tile" data-m="add" data-id="${id}" title="${esc(cname(id))}"><img loading="lazy" src="${thumb(id)}" alt=""><span>${esc(cname(id))}</span></button>`).join('')}</div>` : ''}
   <div class="m-compare">
    <section><h5>Full deck · Main ${d.main.length}</h5><p class="muted">Corner number: copies in the speed deck (dim: none). → adds one to the speed deck.</p>${tiles(d.main, 'rm-main', { other: sp, otherName: 'speed deck', send: 'add-speed' })}<h5>Extra ${d.extra.length}</h5>${tiles(d.extra, 'rm-extra')}</section>
    ${x.rush ? '<section><h5>Speed deck</h5><p class="muted">Rush has no speed duel: Rush Duels already play on three zones.</p></section>' : `<section><h5>Speed deck · Main ${sp.length} / 20 ${M.over.speed?.[x.mode]?.[x.key] ? '<button data-m="reset-speed">Reset to the prepared one</button>' : ''}</h5><p class="muted">Corner number: copies in the full deck. Click a card to take it out. The Extra Deck is the full deck's.</p>
     ${bad.length ? `<p class="bad">Not in the full deck (or more copies): ${[...new Set(bad)].map(id => esc(cname(id))).join(', ')}. Speed decks should only use the deck's own cards.</p>` : ''}
     ${tiles(sp, 'rm-speed', { other: d.main, otherName: 'full deck', bad: new Set(bad) })}</section>`}
   </div>`;
}

function addResults(x) {
  const q = (M.tab === 'starters' ? M.stAdd || '' : M.add).trim().toLowerCase(), pool = x.pool ? x.pool : [...M.cards.keys()];
  const out = [];
  for (const id of pool) { const c = card(id); if (c && c.name.toLowerCase().includes(q)) { out.push(id); if (out.length >= 40) break; } }
  return out;
}

// ---- Starter pools (2026-12-04): the Gauntlet's starter decks. A run's pool is the starter's Main and Extra Deck plus a
// reserve of random cards from the first table's set (its slots and preferences). Edits and new starters are saved in
// mode-overrides.json "starters"; a new starter copies the slots and preferences of the starter it was made from.
const gameStarters = () => M.data.gauntlet.starters;
function starterRows() {
  const over = sect('starters'), base = new Map(gameStarters().map(s => [s.id, s]));
  const rows = gameStarters().map(s => ({ ...s, ...(over[s.id] || {}), id: s.id, game: s, changed: !!over[s.id] }));
  for (const [id, o] of Object.entries(over)) if (!base.has(id) && base.has(o.base)) rows.push({ ...base.get(o.base), ...o, id, game: null, isNew: true, changed: true });
  return rows;
}
function renderStarters() {
  const rows = starterRows(), sel = rows.find(r => r.id === M.starter) || rows[0];
  return `<p class="muted">The Gauntlet's starter decks, as the game offers them (the mod's added staples and Exodia's Call included). A run's card pool is the starter's Main and Extra Deck plus a reserve of random cards from the first table's set. Changes are live (<code>mode-overrides.json</code> "starters"); the wheel card is set under Wheel cards.</p>
   <div class="m-split"><div class="m-list panel"><div class="m-rows">${rows.map(r => `<button class="m-row${r === sel ? ' active' : ''}" data-m="st-sel" data-key="${esc(r.id)}"><img loading="lazy" src="${thumb(M.over.faces?.starters?.[r.id] || r.main[0])}" alt=""><span><strong>${esc(r.label)}</strong><small>${r.main.length} + ${r.extra.length} · reserve ${r.reserve ?? 30}</small></span>${r.isNew ? '<i class="badge">new</i>' : r.changed ? '<i class="badge warn">changed</i>' : ''}</button>`).join('')}</div></div>
   <div class="m-edit panel">${sel ? starterEditor(sel) : ''}</div></div>`;
}
function starterEditor(r) {
  const results = (M.stAdd || '').trim().length > 1 ? addResults({ pool: null }) : [];
  return `<div class="m-head"><div><h3>${esc(r.label)}</h3><p class="muted"><code>${esc(r.id)}</code>${r.isNew ? ` · new, made from ${esc(gameStarters().find(s => s.id === r.base)?.label || r.base)}` : ''}</p></div></div>
   <label class="m-field"><span>Name</span><input data-m-st="label" value="${esc(r.label)}"></label>
   <label class="m-field"><span>Description</span><input data-m-st="text" value="${esc(r.text || '')}"></label>
   <label class="m-field"><span>Reserve</span><input type="number" min="0" max="80" data-m-st="reserve" value="${r.reserve ?? 30}"> <small class="muted">random cards from the set added to the pool (game default ${r.game?.reserve ?? 30})</small></label>
   <div class="row">${r.changed && !r.isNew ? '<button data-m="st-reset">Reset to the game\'s starter</button>' : ''}<button data-m="st-copy">Copy as a new starter</button>${r.isNew ? '<button data-m="st-delete">Delete this starter</button>' : ''}</div>
   <h4>Cards <small class="muted">click a card to take one out</small></h4>
   <div class="row"><input type="search" data-m-st-add placeholder="Add a card: type a name (Extra Deck monsters go to the Extra Deck)" value="${esc(M.stAdd || '')}"></div>
   ${results.length ? `<div class="m-tiles">${results.map(id => `<button class="m-tile" data-m="st-add" data-id="${id}" title="${esc(cname(id))}"><img loading="lazy" src="${thumb(id)}" alt=""><span>${esc(cname(id))}</span></button>`).join('')}</div>` : ''}
   <h5>Main Deck ${r.main.length}${r.main.length < 40 ? ' <span class="bad">(under 40)</span>' : ''}</h5>${tiles(r.main, 'st-rm-main')}
   <h5>Extra Deck ${r.extra.length}</h5>${tiles(r.extra, 'st-rm-extra')}`;
}
function editStarter(fn) {
  const r = starterRows().find(x => x.id === M.starter) || starterRows()[0]; if (!r) return;
  const o = sect('starters')[r.id] ??= r.isNew ? { base: r.base } : {};
  o.main ??= [...r.main]; o.extra ??= [...r.extra];
  fn(o, r); save(); render();
}

function renderPortraits() {
  const icons = M.data.icons;
  return `<p class="muted">The player's portraits in the Gauntlet (Table One's and Draft Night's custom decks use the same). Each has a relic, pre-selected in its relic slot; the player can still change it. Duelists' own portraits use their first Gauntlet deck's relic.</p>
   <div class="m-icons">${icons.map(i => { const assigned = M.data.assigned.portraits?.[i.id] || null, o = M.over.relics?.portraits, cur = o && i.id in o ? (o[i.id] || null) : assigned;
    return `<div class="m-icon panel"><img src="/assets/gauntlet/icons/${i.id}.jpg" alt=""><strong>${esc(i.name || i.id)}</strong>${cur ? `<img class="m-relic-art" src="${relicArt(cur)}" alt="">` : ''}${relicSelect(cur, assigned, `data-m-icon-relic="${esc(i.id)}"`)}</div>`; }).join('')}</div>`;
}

function renderWheels() {
  const g = M.data.gauntlet, faces = sect('faces');
  const starter = s => { const cur = faces.starters?.[s.id], ids = [...new Set([...s.extra, ...s.main])].sort((a, b) => cname(a).localeCompare(cname(b)));
    return `<div class="m-face panel">${cur ? `<img src="${thumb(cur)}" alt="">` : '<span class="m-auto">auto</span>'}<strong>${esc(s.label)}</strong><select data-m-face="starters" data-key="${esc(s.id)}"><option value="">Game's pick (fewest shared cards)</option>${ids.map(id => `<option value="${id}"${id === cur ? ' selected' : ''}>${esc(cname(id))}</option>`).join('')}</select></div>`; };
  const focus = f => { const cur = faces.focus?.[f.key], show = cur || f.face, ids = [...new Set(f.cards)].sort((a, b) => cname(a).localeCompare(cname(b)));
    return `<div class="m-face panel">${show ? `<img src="${thumb(show)}" alt="">` : ''}<strong>${esc(f.label)}</strong><select data-m-face="focus" data-key="${esc(f.key)}"><option value="">Game's pick: ${esc(cname(f.face))}</option>${ids.map(id => `<option value="${id}"${id === cur ? ' selected' : ''}>${esc(cname(id))}</option>`).join('')}</select></div>`; };
  return `<p class="muted">The card each wheel slot shows. Starters: the starter wheel at the beginning of a Gauntlet run. Focuses: the reward focus wheel (one card of the focus's cards).</p>
   <h3>Starters</h3><div class="m-faces">${starterRows().map(starter).join('')}</div>
   ${g.boosters.filter(b => b.focus.length > 1).map(b => `<h3>${esc(b.pack)} <small class="muted">${esc(b.id)}</small></h3><div class="m-faces">${b.focus.map(focus).join('')}</div>`).join('')}`;
}

function renderArt() {
  const menu = sect('menu'), bg = sect('backgrounds'), banners = sect('banners');
  const screen = ([k, label]) => { const cur = menu[k] || M.data.menuDefault[k];
    return `<div class="m-art panel"><h3>${esc(label)}</h3>
     <div class="m-art-row"><div><h5>Menu card</h5><img class="m-menu-card" src="${thumb(cur)}" alt=""><p>${esc(cname(cur))}${menu[k] ? ' <button data-m="menu-reset" data-id="' + k + '">Reset</button>' : ' <span class="muted">(game default)</span>'}</p>
       <input type="search" data-m-menu="${k}" placeholder="Find a card for the menu" value="${esc(M.menuQ?.[k] || '')}"><div class="m-tiles">${menuResults(k).map(id => `<button class="m-tile" data-m="menu-set" data-key="${k}" data-id="${id}"><img loading="lazy" src="${thumb(id)}" alt=""><span>${esc(cname(id))}</span></button>`).join('')}</div>
       <p class="muted">The menu shows the card's art crop; the build makes it (tools/generate_art_crops.py).</p></div>
      <div><h5>Background</h5>${bg[k] ? `<img class="m-bg" src="/${esc(bg[k])}?v=${M.bust || 0}" alt="">` : '<p class="muted">The app\'s own background.</p>'}
       <label class="m-drop" data-kind="background" data-key="${k}">Drop an image here or <input type="file" accept="image/png,image/jpeg,image/webp" data-m-file="background" data-key="${k}"></label>${bg[k] ? `<button data-m="img-remove" data-kind="background" data-key="${k}">Remove</button>` : ''}</div></div></div>`; };
  const tables = M.data.gauntlet.tables;
  const menuOnly = ([k, label]) => { const cur = menu[k] || M.data.menuDefault[k];
    return `<div class="m-art panel"><h3>${esc(label)}</h3><div class="m-art-row"><div><h5>Menu card</h5><img class="m-menu-card" src="${thumb(cur)}" alt=""><p>${esc(cname(cur))}${menu[k] ? ' <button data-m="menu-reset" data-id="' + k + '">Reset</button>' : ' <span class="muted">(game default)</span>'}</p>
     <input type="search" data-m-menu="${k}" placeholder="Find a card for the menu" value="${esc(M.menuQ?.[k] || '')}"><div class="m-tiles">${menuResults(k).map(id => `<button class="m-tile" data-m="menu-set" data-key="${k}" data-id="${id}"><img loading="lazy" src="${thumb(id)}" alt=""><span>${esc(cname(id))}</span></button>`).join('')}</div></div></div></div>`; };
  return `${Object.entries(M.data.menuOnly || {}).map(menuOnly).join('')}${Object.entries(M.data.screens).map(screen).join('')}
   <div class="panel"><h3>Gauntlet table banners</h3><p class="muted">The product art on a table's panel. An upload replaces the game's banner for that table.</p>
    <div class="m-banners">${tables.map(t => { const own = banners[t.id], src = own ? `/${own}?v=${M.bust || 0}` : t.art ? `/assets/gauntlet/banners/${t.id}.jpg` : '';
      return `<div class="m-banner"><strong>${esc(t.label)}</strong><small>${esc(t.product)}</small>${src ? `<img loading="lazy" src="${esc(src)}" alt="">` : '<p class="muted">No banner</p>'}<label class="m-drop small" data-kind="banner" data-key="${esc(t.id)}">Drop or <input type="file" accept="image/png,image/jpeg,image/webp" data-m-file="banner" data-key="${esc(t.id)}"></label>${own ? `<button data-m="img-remove" data-kind="banner" data-key="${esc(t.id)}">Remove</button>` : ''}</div>`; }).join('')}</div></div>`;
}
function menuResults(k) {
  const q = (M.menuQ?.[k] || '').trim().toLowerCase(); if (q.length < 2) return [];
  const out = []; for (const [id, c] of M.cards) { if (c.name.toLowerCase().includes(q)) { out.push(id); if (out.length >= 24) break; } } return out;
}

// ---- Events ----
function current() { return duelists().find(x => x.key === M.sel) || duelists().filter(x => !M.q || x.name.toLowerCase().includes(M.q.toLowerCase()))[0]; }
function editDeck(x, fn) { const d = curDeck(x); const n = { main: [...d.main], extra: [...d.extra] }; fn(n); sect('decks', x.mode)[x.key] = n; save(); render(); }
function editSpeed(x, fn) { const s = [...curSpeed(x)]; fn(s); sect('speed', x.mode)[x.key] = s; save(); render(); }
const isExtra = id => { const t = card(id)?.type || 0; return !!(t & (0x40 | 0x2000 | 0x800000 | 0x4000000)); };

function click(e) {
  { const b = e.target.closest('[data-m="img-restore"]'); if (b) return restoreImage(b.dataset.set, b.dataset.id);
    if (e.target.closest('[data-m="img-more"]')) { M.imgLimit = (M.imgLimit || 240) + 240; return render(); } }
  const el = e.target.closest('[data-m]'); if (!el) return;
  const a = el.dataset.m, id = Number(el.dataset.id), x = ['tab', 'sel', 'more', 'menu-set', 'menu-reset', 'img-remove'].includes(a) || a.startsWith('st-') ? null : current();
  if (a === 'tab') { M.tab = el.dataset.id; M.sel = null; M.q = ''; M.add = ''; return render(); }
  if (a === 'sel') { M.sel = el.dataset.id; M.add = ''; return render(); }
  if (a === 'more') { M.limit += 400; return render(); }
  if (a === 'rm-main' || a === 'rm-extra') return editDeck(x, d => { const p = a === 'rm-main' ? d.main : d.extra, i = p.indexOf(id); if (i >= 0) p.splice(i, 1); });
  if (a === 'add') return editDeck(x, d => (isExtra(id) ? d.extra : d.main).push(id));
  if (a === 'reset-deck') { delete sect('decks', x.mode)[x.key]; save(); return render(); }
  if (a === 'rm-speed') return editSpeed(x, s => { const i = s.indexOf(id); if (i >= 0) s.splice(i, 1); });
  if (a === 'add-speed') return editSpeed(x, s => s.push(id));
  if (a === 'reset-speed') { delete sect('speed', x.mode)[x.key]; save(); return render(); }
  if (a === 'menu-set') { sect('menu')[el.dataset.key] = id; (M.menuQ ??= {})[el.dataset.key] = ''; save(); return render(); }
  if (a === 'menu-reset') { delete sect('menu')[el.dataset.id]; save(); return render(); }
  if (a === 'img-remove') return removeImage(el.dataset.kind, el.dataset.key);
  if (a === 'st-sel') { M.starter = el.dataset.key; M.stAdd = ''; return render(); }
  if (a === 'st-rm-main' || a === 'st-rm-extra') return editStarter(o => { const p = a === 'st-rm-main' ? o.main : o.extra, i = p.indexOf(id); if (i >= 0) p.splice(i, 1); });
  if (a === 'st-add') return editStarter(o => (isExtra(id) ? o.extra : o.main).push(id));
  if (a === 'st-reset') { const r = starterRows().find(x => x.id === M.starter) || starterRows()[0]; delete sect('starters')[r.id]; save(); return render(); }
  if (a === 'st-delete') { if (!confirm('Delete this starter?')) return; delete sect('starters')[M.starter]; M.starter = null; save(); return render(); }
  if (a === 'st-copy') {
    const r = starterRows().find(x => x.id === M.starter) || starterRows()[0], base = r.isNew ? r.base : r.id;
    const label = prompt('Name of the new starter', r.label + ' II'); if (!label) return;
    let id = 'plan-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'plan-starter';
    while (starterRows().some(x => x.id === id)) id += '-2';
    sect('starters')[id] = { base, label, text: r.text || '', main: [...r.main], extra: [...r.extra], reserve: r.reserve ?? 30 };
    M.starter = id; save(); return render();
  }
}
function change(e) {
  if (e.target.matches('[data-m-imgset]')) { M.imgSet = e.target.value; M.imgLimit = 240; return render(); }
  if (e.target.matches('[data-m-img-up]')) { const f = e.target.files[0]; if (f) replaceImage(e.target.dataset.mImgUp, e.target.dataset.id, f); return; }
  const t = e.target;
  if (t.matches('[data-m-fmt]')) { M.fmt = t.value; M.sel = null; return render(); }
  if (t.matches('[data-m-cube]')) { M.cube = t.value; M.sel = null; return render(); }
  if (t.matches('[data-m-table]')) { M.table = t.value; M.sel = null; return render(); }
  if (t.matches('[data-m-imgfilter]')) { M.imgFilter = t.value; M.imgLimit = 240; return render(); }
  if (t.matches('[data-m-relic]')) { const x = current(); setRelic(x.mode, x.key, t.value); return; }
  if (t.matches('[data-m-icon-relic]')) return setRelic('portraits', t.dataset.mIconRelic, t.value);
  if (t.matches('[data-m-face]')) { const s = sect('faces')[t.dataset.mFace] ??= {}; if (t.value) s[t.dataset.key] = Number(t.value); else delete s[t.dataset.key]; save(); return render(); }
  if (t.matches('[data-m-name]')) { const x = current(), v = t.value.trim(); if (v) sect('names', x.mode)[x.key] = v; else delete sect('names', x.mode)[x.key]; save(); return render(); }
  if (t.matches('[data-m-file]') && t.files[0]) return uploadImage(t.dataset.mFile, t.dataset.key, t.files[0]);
  if (t.matches('[data-m-st]')) {
    const f = t.dataset.mSt, v = f === 'reserve' ? Math.max(0, Math.min(80, Number(t.value) || 0)) : t.value.trim();
    return editStarter((o, r) => { if (f !== 'reserve' && !v) delete o[f]; else if (!r.isNew && v === (r.game?.[f] ?? (f === 'reserve' ? 30 : ''))) delete o[f]; else o[f] = v; });
  }
}
function setRelic(mode, key, v) { const s = sect('relics', mode); if (v === '__default') delete s[key]; else s[key] = v; save(); render(); }
function input(e) {
  if (e.target.matches('[data-m-imgq]')) { M.imgQ = e.target.value; const pos = e.target.selectionStart; render(); const s = M.root.querySelector('[data-m-imgq]'); s?.focus(); s?.setSelectionRange(pos, pos); return; }
  const t = e.target;
  const keep = sel => { render(); const n = M.root.querySelector(sel); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  if (t.matches('[data-m-q]')) { M.q = t.value; M.limit = 200; return keep('[data-m-q]'); }
  if (t.matches('[data-m-add]')) { M.add = t.value; return keep('[data-m-add]'); }
  if (t.matches('[data-m-st-add]')) { M.stAdd = t.value; return keep('[data-m-st-add]'); }
  if (t.matches('[data-m-menu]')) { (M.menuQ ??= {})[t.dataset.mMenu] = t.value; return keep(`[data-m-menu="${t.dataset.mMenu}"]`); }
}
async function uploadImage(kind, key, file) {
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[file.type]; if (!ext) return M.toast('PNG, JPEG or WebP only');
  const r = await fetch(`/api/mode-image?kind=${kind}&key=${encodeURIComponent(key)}&ext=${ext}`, { method: 'PUT', body: file }).then(r => r.json());
  if (r.error) return M.toast(r.error);
  sect(kind === 'background' ? 'backgrounds' : 'banners')[key] = r.path; M.bust = Date.now(); save(); render(); M.toast('Image saved');
}
async function removeImage(kind, key) {
  const s = sect(kind === 'background' ? 'backgrounds' : 'banners'), path = s[key] || '', ext = path.split('.').pop() || 'jpg';
  await fetch(`/api/mode-image?kind=${kind}&key=${encodeURIComponent(key)}&ext=${ext}`, { method: 'DELETE' });
  delete s[key]; save(); render();
}
// Drag and drop onto the drop zones.
document.addEventListener('dragover', e => { if (M && e.target.closest?.('.m-drop')) e.preventDefault(); });
document.addEventListener('drop', e => { const z = M && e.target.closest?.('.m-drop'); if (!z) return; e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) uploadImage(z.dataset.kind, z.dataset.key, f); });
