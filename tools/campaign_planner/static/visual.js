// Visual view: the real game (served from android/web at /game/) in a frame, with an editor layer on top.
// Edit mode: click to select an element, drag to move, drag the handles to resize, drop images on elements.
// Play mode: the frame is the game; play or click through to the screen you want to restyle.
// Edits are saved to planner/visual/layout.json and compiled by visual_layer.py into visual-theme.css, which the
// frame loads after mobile.css and the web/Android builds include. The game's own files are never changed.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PRESETS = [
  { id: 'phone-portrait', name: 'Phone portrait', w: 390, h: 844 },
  { id: 'phone-landscape', name: 'Phone landscape', w: 844, h: 390 },
  { id: 'tablet-portrait', name: 'Tablet portrait', w: 820, h: 1180 },
  { id: 'tablet-landscape', name: 'Tablet landscape', w: 1180, h: 820 },
  { id: 'desktop', name: 'Desktop', w: 1600, h: 900 },
  { id: 'desktop-hd', name: 'Desktop 1080p', w: 1920, h: 1080 },
];
// Same breakpoints as visual_layer.LAYOUTS (and the game's mobile.css).
const layoutOf = p => p.h >= p.w ? 'portrait' : p.h <= 500 ? 'phone-landscape' : 'landscape';
const LAYOUT_NAMES = { all: 'All layouts', portrait: 'Portrait', 'phone-landscape': 'Phone landscape', landscape: 'Landscape (tablet, desktop)' };
// Classes that only mark a passing state; selectors built from them would stop matching.
const STATE_CLASS = /^(active|selected|hover|focus|focused|hidden|disabled|open|closed|show|shown|visible|current|on|off|new|dirty|pressed|dragging|drag-over|is-.*|has-.*|anim.*|enter.*|leave.*|fade.*|flash.*|pulse.*|glow.*)$/;
const PROPS = ['x', 'y', 'w', 'h', 'rotate', 'z', 'opacity'];

let V = null; // the view's state while it is open
export function stopVisual() { if (V) { V.stop(); V = null; } }

export function mountVisual(root, { toast, setStatus }) {
  if (V) V.stop();
  const saved = (() => { try { return JSON.parse(localStorage.getItem('planner-visual') || '{}'); } catch { return {}; } })();
  V = {
    root, toast, setStatus, data: { version: 1, applyToBuilds: true, edits: [] },
    preset: PRESETS.find(p => p.id === saved.preset) || PRESETS[4], scope: saved.scope === 'all' ? 'all' : 'layout',
    mode: 'edit', zoom: 'fit', sel: null, hover: null, drag: null, undo: [], redo: [], assets: { files: [], overrides: [] },
    assetQuery: '', assetFolder: saved.assetFolder || '', onlyReplaced: false, bust: Date.now(), timer: 0, raf: 0, stopped: false,
  };
  V.stop = () => { V.stopped = true; cancelAnimationFrame(V.raf); window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', fit); };
  root.innerHTML = `<div class="vis">
    <aside class="vis-assets">
      <div class="vis-head"><b>Assets</b> <span class="muted" id="va-count"></span></div>
      <input id="va-q" placeholder="Search images…">
      <div class="row"><select id="va-folder" class="grow"></select><label class="muted"><input type="checkbox" id="va-replaced"> Replaced</label></div>
      <p class="muted vis-tip">Drop a file on an image to replace it everywhere. Drag an image onto an element in the game to use it there.</p>
      <div id="va-list" class="va-list"></div>
    </aside>
    <section class="vis-center">
      <div class="vis-bar row">
        <div class="seg" id="vb-mode"><button data-mode="edit">Edit</button><button data-mode="play">Play</button></div>
        <select id="vb-preset">${PRESETS.map(p => `<option value="${p.id}">${esc(p.name)} ${p.w}×${p.h}</option>`).join('')}</select>
        <select id="vb-zoom"><option value="fit">Fit</option><option value="1">100%</option><option value="0.75">75%</option><option value="0.5">50%</option></select>
        <label title="Where new changes apply">Changes apply to <select id="vb-scope"><option value="layout"></option><option value="all">All layouts</option></select></label>
        <button id="vb-undo" title="Ctrl+Z">Undo</button><button id="vb-redo" title="Ctrl+Y">Redo</button>
        <button id="vb-reload" title="Reload the game (keeps your edits)">Reload game</button>
        <label class="muted" title="The web and Android builds include this layer"><input type="checkbox" id="vb-builds"> Use in builds</label>
      </div>
      <div class="vis-stage" id="vs"><div class="vis-wrap" id="vw"><iframe id="vf" title="Game" src="/game/"></iframe><div class="vis-ov" id="vo"></div></div></div>
    </section>
    <aside class="vis-inspect" id="vi"></aside>
  </div>`;
  const $ = s => root.querySelector(s);
  $('#vb-preset').value = V.preset.id; $('#vb-scope').value = V.scope;
  $('#vb-mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
  $('#vb-preset').addEventListener('change', e => { V.preset = PRESETS.find(p => p.id === e.target.value); remember(); fit(); renderScope(); inspect(); });
  $('#vb-zoom').addEventListener('change', e => { V.zoom = e.target.value; fit(); });
  $('#vb-scope').addEventListener('change', e => { V.scope = e.target.value; remember(); inspect(); });
  $('#vb-undo').addEventListener('click', undo); $('#vb-redo').addEventListener('click', redo);
  $('#vb-reload').addEventListener('click', () => { V.sel = null; frame().contentWindow.location.reload(); inspect(); });
  $('#vb-builds').addEventListener('change', e => { snapshot(); V.data.applyToBuilds = e.target.checked; save(); });
  $('#va-q').addEventListener('input', e => { V.assetQuery = e.target.value.toLowerCase(); renderAssets(); });
  $('#va-folder').addEventListener('change', e => { V.assetFolder = e.target.value; remember(); renderAssets(); });
  $('#va-replaced').addEventListener('change', e => { V.onlyReplaced = e.target.checked; renderAssets(); });
  bindOverlay(); bindAssetList();
  window.addEventListener('keydown', onKey, true); window.addEventListener('resize', fit);
  frame().addEventListener('load', () => { V.sel = null; hitTesting(); inspect(); });
  setMode('edit'); fit(); renderScope();
  Promise.all([fetch('/api/visual').then(r => r.json()), fetch('/api/visual/assets').then(r => r.json())]).then(([data, assets]) => {
    V.data = data; V.data.edits ??= []; V.assets = assets;
    $('#vb-builds').checked = V.data.applyToBuilds !== false;
    renderFolders(); renderAssets(); inspect();
  }).catch(e => toast('Could not load the visual layer: ' + e.message));
  loop();
}

// ---- Basics ----
const q = s => V.root.querySelector(s);
const frame = () => q('#vf');
const doc = () => { try { return frame().contentDocument; } catch { return null; } };
const layoutKey = () => V.scope === 'all' ? 'all' : layoutOf(V.preset);
function remember() { try { localStorage.setItem('planner-visual', JSON.stringify({ preset: V.preset.id, scope: V.scope, assetFolder: V.assetFolder })); } catch { } }
function renderScope() { q('#vb-scope option[value=layout]').textContent = 'This layout: ' + LAYOUT_NAMES[layoutOf(V.preset)]; }
function scale() { return Number(q('#vw').dataset.scale) || 1; }
function fit() {
  if (!V || V.stopped) return;
  const stage = q('#vs'), wrap = q('#vw'), f = frame(), p = V.preset;
  const s = V.zoom === 'fit' ? Math.min(1, (stage.clientWidth - 24) / p.w, (stage.clientHeight - 24) / p.h) : Number(V.zoom);
  f.style.width = wrap.style.width = p.w + 'px'; f.style.height = wrap.style.height = p.h + 'px';
  wrap.style.transform = `scale(${s})`; wrap.dataset.scale = s;
  wrap.style.left = Math.max(12, (stage.clientWidth - p.w * s) / 2) + 'px'; wrap.style.top = Math.max(12, (stage.clientHeight - p.h * s) / 2) + 'px';
  wrap.style.setProperty('--hs', 1 / s);
}
function setMode(mode) {
  V.mode = mode; V.hover = null;
  q('#vb-mode').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  q('#vo').classList.toggle('editing', mode === 'edit');
  hitTesting();
  if (mode === 'play') frame().focus();
}
// The game marks decorative elements pointer-events:none, which hides them from elementsFromPoint. In Edit mode the
// overlay takes every click anyway, so the frame makes everything hit-testable.
function hitTesting() {
  const d = doc(); if (!d?.head) return;
  let s = d.getElementById('vis-hit');
  if (V.mode === 'edit' && !s) { s = d.createElement('style'); s.id = 'vis-hit'; s.textContent = '*{pointer-events:auto!important}'; d.head.append(s); }
  if (V.mode !== 'edit' && s) s.remove();
}

// ---- Edits ----
const findEdit = (selector, layout = layoutKey()) => V.data.edits.find(e => e.selector === selector && e.layout === layout);
function editFor(selector, el) {
  let e = findEdit(selector);
  if (!e) {
    const other = V.data.edits.find(x => x.selector === selector);
    const cs = el ? doc().defaultView.getComputedStyle(el) : null;
    e = { layout: layoutKey(), selector, base: other?.base ?? (cs && cs.translate !== 'none' ? cs.translate : '') };
    if (cs && cs.position === 'static') e.pos = 'relative';
    V.data.edits.push(e);
  }
  return e;
}
function prune() { V.data.edits = V.data.edits.filter(e => PROPS.some(k => e[k] !== undefined && e[k] !== '' && e[k] !== 0) || e.hidden || e.image || e.imageAsset); }
function snapshot() { V.undo.push(JSON.stringify(V.data)); if (V.undo.length > 100) V.undo.shift(); V.redo = []; }
function undo() { if (!V.undo.length) return; V.redo.push(JSON.stringify(V.data)); V.data = JSON.parse(V.undo.pop()); save(); inspect(); }
function redo() { if (!V.redo.length) return; V.undo.push(JSON.stringify(V.data)); V.data = JSON.parse(V.redo.pop()); save(); inspect(); }
function save() {
  prune(); refreshStyles(true);
  V.setStatus('Unsaved visual changes…', 'dirty');
  clearTimeout(V.timer);
  V.timer = setTimeout(async () => {
    try {
      const r = await fetch('/api/visual', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(V.data) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      V.setStatus('Visual layer saved ' + j.saved); refreshStyles();
    } catch (e) { V.setStatus('Save failed: ' + e.message, 'error'); }
  }, 250);
}
// The frame reloads visual-theme.css after each save. Until the save lands, inline styles keep the change visible.
function refreshStyles(pending = false) {
  const d = doc(); if (!d) return;
  if (pending) { previewAll(); return; }
  const old = [...d.querySelectorAll('link[href^="visual-theme.css"]')];
  const link = d.createElement('link'); link.rel = 'stylesheet'; link.href = 'visual-theme.css?v=' + Date.now();
  link.onload = () => { old.forEach(l => l.remove()); clearPreview(); };
  (old.at(-1) || d.head.lastChild).after(link);
}
// Live preview: the edits written as inline !important styles (they win over the stylesheet), cleared on reload.
function inlineFor(e) {
  const s = {};
  if (e.x || e.y) { const b = (e.base || '0px 0px').split(' '); s.translate = `calc(${b[0] || '0px'} + ${e.x || 0}px) calc(${b[1] || '0px'} + ${e.y || 0}px)`; }
  if (e.w) Object.assign(s, { width: e.w + 'px', 'min-width': '0', 'max-width': 'none', 'box-sizing': 'border-box' });
  if (e.h) Object.assign(s, { height: e.h + 'px', 'min-height': '0', 'max-height': 'none', 'box-sizing': 'border-box' });
  if (e.rotate) s.rotate = e.rotate + 'deg';
  if (e.z !== undefined && e.z !== '') { s['z-index'] = String(e.z); if (e.pos === 'relative') s.position = 'relative'; }
  if (e.opacity !== undefined && e.opacity !== '' && e.opacity !== 1) s.opacity = String(e.opacity);
  if (e.hidden) s.visibility = 'hidden';
  const url = e.image ? `visual-spots/${e.image}` : e.imageAsset ? e.imageAsset : '';
  if (url) {
    if (e.imageMode === 'content') { s.content = `url("${url}")`; if (e.fit) s['object-fit'] = { stretch: 'fill' }[e.fit] || e.fit; }
    else { s['background-image'] = `url("${url}")`; if (e.fit) Object.assign(s, { 'background-size': { stretch: '100% 100%' }[e.fit] || e.fit, 'background-position': 'center', 'background-repeat': 'no-repeat' }); }
  }
  return s;
}
const touched = new Set();
function previewAll() {
  const d = doc(); if (!d) return; clearPreview();
  const lk = layoutOf(V.preset);
  for (const layout of ['all', lk]) for (const e of V.data.edits.filter(x => x.layout === layout)) {
    let els = []; try { els = d.querySelectorAll(e.selector); } catch { }
    const s = inlineFor(e);
    for (const el of els) { for (const [k, v] of Object.entries(s)) el.style.setProperty(k, v, 'important'); el.dataset.visPreview = Object.keys(s).join(' '); touched.add(el); }
  }
}
function clearPreview() {
  for (const el of touched) { for (const k of (el.dataset.visPreview || '').split(' ')) if (k) el.style.removeProperty(k); delete el.dataset.visPreview; }
  touched.clear();
}

// ---- Selectors ----
function stepOf(el, { nth }) {
  let s = el.tagName.toLowerCase();
  const classes = [...el.classList].filter(c => !STATE_CLASS.test(c) && /^[A-Za-z_-][\w-]*$/.test(c));
  s += classes.map(c => '.' + CSS.escape(c)).join('');
  if (nth && el.parentElement) {
    const same = [...el.parentElement.children].filter(x => x.tagName === el.tagName);
    if (same.length > 1) s += `:nth-of-type(${same.indexOf(el) + 1})`;
  }
  return s;
}
const idSel = el => el.id && /^[A-Za-z][\w-]*$/.test(el.id) && el.ownerDocument.querySelectorAll('#' + CSS.escape(el.id)).length === 1 ? '#' + CSS.escape(el.id) : '';
function candidates(el) {
  const d = el.ownerDocument, out = [];
  const add = (sel, label) => { try { const n = d.querySelectorAll(sel).length; if (n && !out.some(o => o.sel === sel)) out.push({ sel, label, n }); } catch { } };
  const own = idSel(el);
  if (own) add(own, 'This element (id)');
  // Exact path from the nearest ancestor with an id (or the app root).
  const path = []; let cur = el, anchor = '';
  while (cur && cur !== d.body && cur !== d.documentElement) {
    const id = idSel(cur); if (id && cur !== el) { anchor = id; break; }
    path.unshift(stepOf(cur, { nth: true })); cur = cur.parentElement;
  }
  if (!own) add([anchor, path.join(' > ')].filter(Boolean).join(' > '), 'Only this one');
  const loose = stepOf(el, { nth: false });
  const parent = el.parentElement && el.parentElement !== d.body ? (idSel(el.parentElement) || stepOf(el.parentElement, { nth: false })) : '';
  if (parent) add(`${parent} > ${loose}`, 'All like this here');
  if (loose.includes('.')) add(loose, 'All like this everywhere');
  return out;
}
const describe = el => { const t = el.tagName.toLowerCase(), id = el.id ? '#' + el.id : '', c = [...el.classList].slice(0, 3).map(x => '.' + x).join(''); return t + id + c; };

// ---- Overlay: hover, select, move, resize, drop ----
function pick(x, y, deeper = 0) {
  const d = doc(); if (!d) return null;
  const stack = d.elementsFromPoint(x, y).filter(el => el !== d.documentElement && el !== d.body);
  return stack[Math.min(deeper, stack.length - 1)] || null;
}
function point(ev) { const r = q('#vw').getBoundingClientRect(), s = scale(); return { x: (ev.clientX - r.left) / s, y: (ev.clientY - r.top) / s }; }
function select(el, selector = null) {
  if (!el) { V.sel = null; inspect(); return; }
  const cands = candidates(el);
  const chosen = selector || V.data.edits.find(e => cands.some(c => c.sel === e.selector))?.selector || cands[0]?.sel;
  V.sel = { el, selector: chosen, cands, index: matches(chosen).indexOf(el) };
  inspect();
}
const matches = sel => { try { return [...doc().querySelectorAll(sel)]; } catch { return []; } };
function bindOverlay() {
  const ov = q('#vo');
  let depth = 0, lastPt = null;
  ov.addEventListener('mousemove', ev => {
    if (V.drag) return;
    const p = point(ev); V.hover = pick(p.x, p.y);
  });
  ov.addEventListener('mouseleave', () => { V.hover = null; });
  ov.addEventListener('mousedown', ev => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const p = point(ev), handle = ev.target.dataset.handle;
    if (V.sel && (handle || ev.target.classList.contains('vis-sel'))) return startDrag(ev, handle || 'move');
    // Alt+click on the same spot goes one element deeper each time.
    depth = ev.altKey && lastPt && Math.hypot(lastPt.x - p.x, lastPt.y - p.y) < 3 ? depth + 1 : 0; lastPt = p;
    select(pick(p.x, p.y, depth));
    if (V.sel && !ev.altKey) startDrag(ev, 'move', true);
  });
  ov.addEventListener('dragover', ev => { ev.preventDefault(); const p = point(ev); V.hover = pick(p.x, p.y); });
  ov.addEventListener('drop', async ev => {
    ev.preventDefault();
    const p = point(ev), el = pick(p.x, p.y);
    if (!el) return;
    if (!V.sel || V.sel.el !== el) select(el);
    const asset = ev.dataTransfer.getData('text/x-game-asset');
    if (asset) return setImage({ imageAsset: asset });
    const file = ev.dataTransfer.files[0];
    if (file) setImage({ image: await uploadSpot(file) });
  });
}
function startDrag(ev, kind, fromClick = false) {
  const el = V.sel.el, s = scale();
  const e = findEdit(V.sel.selector) || {};
  V.drag = { kind, sx: ev.clientX, sy: ev.clientY, x0: e.x || 0, y0: e.y || 0, w0: e.w || el.offsetWidth || el.getBoundingClientRect().width, h0: e.h || el.offsetHeight || el.getBoundingClientRect().height, moved: false, fromClick };
  const move = mv => {
    const dx = (mv.clientX - V.drag.sx) / s, dy = (mv.clientY - V.drag.sy) / s;
    if (!V.drag.moved && Math.hypot(dx, dy) < (fromClick ? 4 : 1)) return;
    if (!V.drag.moved) { snapshot(); V.drag.moved = true; V.drag.edit = editFor(V.sel.selector, el); }
    const g = mv.shiftKey ? 10 : 1, r = v => Math.round(v / g) * g, ed = V.drag.edit, k = V.drag.kind;
    if (k === 'move') { ed.x = r(V.drag.x0 + dx); ed.y = r(V.drag.y0 + dy); }
    else {
      if (k.includes('e')) ed.w = Math.max(4, r(V.drag.w0 + dx));
      if (k.includes('s')) ed.h = Math.max(4, r(V.drag.h0 + dy));
      if (k.includes('w')) { ed.w = Math.max(4, r(V.drag.w0 - dx)); ed.x = V.drag.x0 + (V.drag.w0 - ed.w); }
      if (k.includes('n')) { ed.h = Math.max(4, r(V.drag.h0 - dy)); ed.y = V.drag.y0 + (V.drag.h0 - ed.h); }
    }
    previewAll(); fields();
  };
  const up = mu => {
    window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up);
    const moved = V.drag.moved; V.drag = null;
    if (moved) { save(); inspect(); return; }
    // A click inside the selection (no drag) selects what is under the pointer, such as a child element.
    if (kind === 'move' && !fromClick) { const p = point(mu), el = pick(p.x, p.y); if (el && el !== V.sel.el) select(el); }
  };
  window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
}
function onKey(ev) {
  if (!V || V.stopped || !q('#vf')) return;
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName);
  if ((ev.ctrlKey || ev.metaKey) && !typing && ev.key.toLowerCase() === 'z') { ev.preventDefault(); return ev.shiftKey ? redo() : undo(); }
  if ((ev.ctrlKey || ev.metaKey) && !typing && ev.key.toLowerCase() === 'y') { ev.preventDefault(); return redo(); }
  if (typing || V.mode !== 'edit') return;
  if (ev.key === 'Escape') { select(null); return; }
  if (ev.key.toLowerCase() === 'p' && V.sel?.el.parentElement && V.sel.el.parentElement !== doc().body) { select(V.sel.el.parentElement); return; }
  const step = ev.shiftKey ? 10 : 1, dir = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
  if (dir && V.sel) {
    ev.preventDefault();
    if (!ev.repeat) snapshot();
    const e = editFor(V.sel.selector, V.sel.el); e.x = (e.x || 0) + dir[0]; e.y = (e.y || 0) + dir[1];
    save(); fields();
  }
}

// ---- Drawing the overlay every frame (the game redraws its screens, so elements come and go) ----
function loop() {
  if (!V || V.stopped) return;
  V.raf = requestAnimationFrame(loop);
  const ov = q('#vo'); if (!ov) return;
  const d = doc();
  if (V.sel && d && !V.sel.el.isConnected) { // redrawn by the game: find it again by its selector
    const m = matches(V.sel.selector); V.sel.el = m[Math.max(0, V.sel.index)] || m[0] || V.sel.el;
  }
  const boxes = [];
  if (V.mode === 'edit' && d) {
    const r = el => el.getBoundingClientRect();
    if (V.hover && V.hover !== V.sel?.el && V.hover.isConnected) { const b = r(V.hover); boxes.push(`<div class="vis-hover" style="${pos(b)}"><span>${esc(describe(V.hover))} · ${Math.round(b.width)}×${Math.round(b.height)}</span></div>`); }
    if (V.sel?.el.isConnected) {
      for (const other of matches(V.sel.selector)) if (other !== V.sel.el) boxes.push(`<div class="vis-twin" style="${pos(r(other))}"></div>`);
      const b = r(V.sel.el);
      boxes.push(`<div class="vis-sel" style="${pos(b)}">${['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(h => `<i data-handle="${h}" class="h-${h}"></i>`).join('')}<span>${esc(describe(V.sel.el))} · ${Math.round(b.width)}×${Math.round(b.height)}</span></div>`);
    }
  }
  const html = boxes.join('');
  if (ov.dataset.html !== html) { ov.innerHTML = html; ov.dataset.html = html; }
}
const pos = b => `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;

// ---- Inspector ----
function inspect() {
  const box = q('#vi'); if (!box) return;
  const lk = layoutKey();
  const list = V.data.edits.filter(e => e.layout === lk || (V.scope !== 'all' && e.layout === 'all'));
  const editsHtml = `<h3>Changes <span class="muted">(${esc(LAYOUT_NAMES[layoutOf(V.preset)])} + all layouts)</span></h3>
    ${list.length ? `<div class="vi-edits">${list.map(e => `<div class="vi-edit${V.sel?.selector === e.selector ? ' on' : ''}" data-sel="${esc(e.selector)}" data-layout="${e.layout}"><code>${esc(e.selector)}</code><span class="badge">${esc(LAYOUT_NAMES[e.layout])}</span><button class="small danger" data-del title="Remove this change">✕</button></div>`).join('')}</div>` : '<p class="muted">None yet.</p>'}`;
  if (!V.sel) {
    box.innerHTML = `<h3>Nothing selected</h3><p class="muted">In <b>Edit</b> mode, click an element in the game to select it, then drag it, drag its handles, or use the arrow keys (Shift: 10 px). Alt+click again on the same spot selects the element underneath, P selects the parent, Esc clears.</p>
      <p class="muted">Switch to <b>Play</b> to use the game and get to another screen. Your changes stay.</p>${editsHtml}`;
  } else {
    const s = V.sel, e = findEdit(s.selector) || {};
    box.innerHTML = `<h3>${esc(describe(s.el))}</h3>
      <div class="vi-cands">${s.cands.map(c => `<label><input type="radio" name="vi-sel" value="${esc(c.sel)}" ${c.sel === s.selector ? 'checked' : ''}> ${esc(c.label)} <span class="muted">(${c.n})</span></label>`).join('')}</div>
      <input id="vi-selector" value="${esc(s.selector)}" title="CSS selector: edit it to target other elements" spellcheck="false">
      <div class="muted vi-scope">Editing: <b>${esc(LAYOUT_NAMES[layoutKey()])}</b> · ${matches(s.selector).length} element(s)</div>
      <div class="vi-grid">
        ${[['x', 'X'], ['y', 'Y'], ['w', 'Width'], ['h', 'Height'], ['rotate', 'Rotate °'], ['z', 'Layer (z)'], ['opacity', 'Opacity']].map(([k, l]) => `<label>${l}<input type="number" data-k="${k}" step="${k === 'opacity' ? 0.05 : 1}" ${k === 'opacity' ? 'min="0" max="1"' : ''} placeholder="${k === 'opacity' ? '1' : k === 'w' || k === 'h' || k === 'z' ? 'auto' : '0'}"></label>`).join('')}
        <label class="vi-check"><input type="checkbox" data-k="hidden"> Hidden</label>
      </div>
      <h3>Image</h3>
      <div class="vi-drop" id="vi-drop">${e.image || e.imageAsset ? `<img src="${e.image ? '/game/visual-spots/' + esc(e.image) : '/game/' + esc(e.imageAsset)}">` : '<span class="muted">Drop an image here, onto the element, or drag one from Assets</span>'}</div>
      <div class="row"><label>Fit <select id="vi-fit"><option value="">As the game sets it</option><option value="cover">Cover</option><option value="contain">Contain</option><option value="stretch">Stretch</option></select></label>
        ${e.image || e.imageAsset ? '<button class="small" id="vi-noimg">Remove image</button>' : ''}<button class="small" id="vi-pickimg">Choose file…</button></div>
      <div class="row" style="margin-top:10px"><button id="vi-parent" title="P">Select parent</button><button class="danger" id="vi-reset">Reset this element</button></div>
      ${editsHtml}`;
    fields();
    box.querySelectorAll('input[name=vi-sel]').forEach(r => r.addEventListener('change', () => { select(s.el, r.value); }));
    box.querySelector('#vi-selector').addEventListener('change', ev => { const sel = ev.target.value.trim(); if (matches(sel).length) select(matches(sel).includes(s.el) ? s.el : matches(sel)[0], sel); else V.toast('That selector matches nothing on this screen'); });
    box.querySelectorAll('.vi-grid input').forEach(inp => inp.addEventListener('change', () => {
      snapshot(); const ed = editFor(s.selector, s.el), k = inp.dataset.k;
      if (k === 'hidden') ed.hidden = inp.checked || undefined; else if (inp.value === '') delete ed[k]; else ed[k] = Number(inp.value);
      save();
    }));
    box.querySelector('#vi-fit').value = e.fit || '';
    box.querySelector('#vi-fit').addEventListener('change', ev => { snapshot(); editFor(s.selector, s.el).fit = ev.target.value || undefined; save(); });
    box.querySelector('#vi-noimg')?.addEventListener('click', () => { snapshot(); const ed = editFor(s.selector, s.el); delete ed.image; delete ed.imageAsset; delete ed.imageMode; save(); inspect(); });
    box.querySelector('#vi-pickimg').addEventListener('click', () => chooseFile(async f => setImage({ image: await uploadSpot(f) })));
    const drop = box.querySelector('#vi-drop');
    drop.addEventListener('dragover', ev => { ev.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', async ev => { ev.preventDefault(); drop.classList.remove('over'); const a = ev.dataTransfer.getData('text/x-game-asset'); if (a) return setImage({ imageAsset: a }); const f = ev.dataTransfer.files[0]; if (f) setImage({ image: await uploadSpot(f) }); });
    box.querySelector('#vi-parent').addEventListener('click', () => { const p = s.el.parentElement; if (p && p !== doc().body) select(p); });
    box.querySelector('#vi-reset').addEventListener('click', () => { snapshot(); V.data.edits = V.data.edits.filter(x => !(x.selector === s.selector && x.layout === layoutKey())); save(); inspect(); });
  }
  box.querySelectorAll('.vi-edit').forEach(row => row.addEventListener('click', ev => {
    const sel = row.dataset.sel;
    if (ev.target.closest('[data-del]')) { snapshot(); V.data.edits = V.data.edits.filter(x => !(x.selector === sel && x.layout === row.dataset.layout)); save(); inspect(); return; }
    const m = matches(sel); if (m.length) select(m[0], sel); else V.toast('Not on this screen. Play to the screen where it appears.');
  }));
}
function fields() {
  const box = q('#vi'); if (!box || !V.sel) return;
  const e = findEdit(V.sel.selector) || {};
  box.querySelectorAll('.vi-grid input').forEach(inp => {
    if (document.activeElement === inp) return;
    const k = inp.dataset.k; if (k === 'hidden') inp.checked = !!e.hidden; else inp.value = e[k] ?? '';
  });
}
function setImage(img) {
  if (!V.sel || (!img.image && !img.imageAsset)) return;
  snapshot();
  const ed = editFor(V.sel.selector, V.sel.el);
  delete ed.image; delete ed.imageAsset; Object.assign(ed, img);
  ed.imageMode = V.sel.el.tagName === 'IMG' ? 'content' : 'background';
  if (ed.imageMode === 'background' && !ed.fit) ed.fit = 'cover';
  save(); inspect();
}
function chooseFile(then) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/png,image/jpeg,image/webp,image/gif'; i.onchange = () => i.files[0] && then(i.files[0]); i.click(); }
async function uploadSpot(file) {
  const buf = await file.arrayBuffer();
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-1', buf))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 20);
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[file.type];
  if (!ext) { V.toast('Use a PNG, JPEG, WebP or GIF image'); throw new Error('bad type'); }
  const name = `${hash}.${ext}`;
  const r = await fetch('/api/visual/spot?name=' + name, { method: 'PUT', body: buf });
  if (!r.ok) { const j = await r.json().catch(() => ({})); V.toast(j.error || 'Upload failed'); throw new Error('upload'); }
  return name;
}

// ---- Assets panel ----
const folderOf = p => p.split('/').slice(0, -1).join('/');
function renderFolders() {
  const folders = [...new Set(V.assets.files.map(([p]) => folderOf(p)))].sort();
  const count = f => V.assets.files.filter(([p]) => folderOf(p) === f).length;
  q('#va-folder').innerHTML = `<option value="">All folders</option>` + folders.map(f => `<option value="${esc(f)}">${esc(f.replace(/^assets\/?/, '') || 'assets')} (${count(f)})</option>`).join('');
  q('#va-folder').value = folders.includes(V.assetFolder) ? V.assetFolder : '';
}
function renderAssets() {
  const own = new Set(V.assets.overrides);
  let files = V.assets.files.filter(([p]) => (!V.assetFolder || folderOf(p) === V.assetFolder) && (!V.assetQuery || p.toLowerCase().includes(V.assetQuery)) && (!V.onlyReplaced || own.has(p)));
  q('#va-count').textContent = `${files.length} of ${V.assets.files.length}` + (own.size ? ` · ${own.size} replaced` : '');
  const cap = 400, more = files.length > cap; files = files.slice(0, cap);
  q('#va-list').innerHTML = files.map(([p, size]) => `<div class="va-item${own.has(p) ? ' own' : ''}" draggable="true" data-path="${esc(p)}" title="${esc(p)} · ${Math.round(size / 1024)} KB${own.has(p) ? ' · replaced' : ''}">
    <img loading="lazy" src="/game/${esc(p)}?v=${V.bust}" alt=""><span>${esc(p.split('/').pop())}</span>${own.has(p) ? '<button class="small" data-restore title="Go back to the game\'s image">↺</button>' : ''}</div>`).join('')
    + (more ? `<p class="muted">Showing ${cap}. Search or pick a folder to see the rest.</p>` : '');
}
function bindAssetList() {
  const list = q('#va-list');
  list.addEventListener('dragstart', ev => { const it = ev.target.closest('.va-item'); if (it) { ev.dataTransfer.setData('text/x-game-asset', it.dataset.path); ev.dataTransfer.effectAllowed = 'copy'; } });
  list.addEventListener('dragover', ev => { const it = ev.target.closest('.va-item'); if (it && ev.dataTransfer.types.includes('Files')) { ev.preventDefault(); list.querySelectorAll('.over').forEach(x => x.classList.remove('over')); it.classList.add('over'); } });
  list.addEventListener('dragleave', ev => ev.target.closest('.va-item')?.classList.remove('over'));
  list.addEventListener('drop', async ev => {
    const it = ev.target.closest('.va-item'); if (!it || !ev.dataTransfer.files[0]) return;
    ev.preventDefault(); it.classList.remove('over'); replaceAsset(it.dataset.path, ev.dataTransfer.files[0]);
  });
  list.addEventListener('click', async ev => {
    const it = ev.target.closest('.va-item'); if (!it) return;
    if (ev.target.closest('[data-restore]')) {
      await fetch('/api/visual/asset?path=' + encodeURIComponent(it.dataset.path), { method: 'DELETE' });
      V.assets.overrides = V.assets.overrides.filter(p => p !== it.dataset.path); assetChanged(it.dataset.path); V.toast('Back to the game\'s image');
      return;
    }
    chooseFile(f => replaceAsset(it.dataset.path, f));
  });
}
async function replaceAsset(path, file) {
  const r = await fetch('/api/visual/asset?path=' + encodeURIComponent(path), { method: 'PUT', body: await file.arrayBuffer() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return V.toast(j.error || 'Upload failed');
  if (!V.assets.overrides.includes(path)) V.assets.overrides.push(path);
  assetChanged(path); V.toast(`Replaced ${path}`);
}
// Show the new image in the frame: <img> sources and inline styles get a fresh URL; stylesheet images need a reload.
function assetChanged(path) {
  V.bust = Date.now(); renderAssets();
  const d = doc(); if (!d) return;
  let found = false;
  for (const img of d.images) if (img.getAttribute('src')?.split('?')[0].endsWith(path)) { img.src = path + '?v=' + V.bust; found = true; }
  for (const el of d.querySelectorAll('[style*="' + CSS.escape(path.split('/').pop()) + '"]')) { el.style.backgroundImage = el.style.backgroundImage.replace(/url\("?([^")]+)"?\)/, (m, u) => u.split('?')[0].endsWith(path.split('/').pop()) ? `url("${path}?v=${V.bust}")` : m); found = true; }
  if (!found) V.toast('Replaced. Reload the game if this screen does not show it yet.');
}
