"""The visual overhaul layer made in the planner's Visual view (planner/visual/), shared by the planner and the builds.

planner/visual/layout.json   {"version": 1, "applyToBuilds": true, "edits": [edit, ...]}
planner/visual/assets/<rel>  replacement for android/web/assets/<rel> (same name; any PNG/JPEG/WebP/GIF bytes)
planner/visual/spots/<name>  an image dropped onto one element (referenced by an edit's "image")

An edit is {"layout": "all" | key of LAYOUTS, "selector": CSS selector, "base": the element's own translate,
"x", "y" (px moved), "w", "h" (px size), "rotate" (deg), "z", "opacity" (0-1), "hidden", "pos" ("relative" when the
element had no position, so z-index works), "image" (spot file name) or "imageAsset" (one of the game's images,
"assets/…"), "imageMode" ("content" for <img>, else
"background"), "fit" ("cover", "contain", "stretch" or "")}. Every key but layout and selector is optional.

The game itself is never changed: the builds add visual-theme.css after mobile.css, swap the replaced asset files
and add the spot images (tools/package_assets.py packaged_files).
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VISUAL = ROOT / 'planner' / 'visual'
LAYOUT = VISUAL / 'layout.json'
ASSETS = VISUAL / 'assets'
SPOTS = VISUAL / 'spots'
WEB = ROOT / 'android' / 'web'

# Mutually exclusive, matching the game's own breakpoints in mobile.css (portrait, and short landscape at 500px).
LAYOUTS = {
    'portrait': '(orientation:portrait)',
    'phone-landscape': '(orientation:landscape) and (max-height:500px)',
    'landscape': '(orientation:landscape) and (min-height:501px)',
}
IMAGE_MAGIC = (b'\x89PNG', b'\xff\xd8\xff', b'RIFF', b'GIF8')
SPOT_NAME = re.compile(r'^[a-f0-9]{8,40}\.(png|jpg|webp|gif)$')
ASSET_TYPES = ('.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg')
STYLESHEET = 'visual-theme.css'
SPOT_URL = 'visual-spots/'


def empty():
    return {'version': 1, 'applyToBuilds': True, 'edits': []}


def load():
    if not LAYOUT.is_file():
        return empty()
    data = json.loads(LAYOUT.read_text(encoding='utf8'))
    return data if isinstance(data, dict) and data.get('version') == 1 else empty()


def valid_asset(rel):
    """True for an image path the game ships under android/web/assets/."""
    if not rel.startswith('assets/') or '..' in rel or '\\' in rel or not rel.lower().endswith(ASSET_TYPES):
        return False
    return (WEB / rel).is_file()


def own_file(rel):
    """Where the replacement for the game image rel ("assets/…") is kept."""
    return ASSETS / rel[len('assets/'):]


def replaced_assets():
    """The game images replaced so far, as "assets/…" paths."""
    return sorted('assets/' + p.relative_to(ASSETS).as_posix() for p in ASSETS.rglob('*') if p.is_file()) if ASSETS.is_dir() else []


def is_image(data):
    return data.startswith(IMAGE_MAGIC)


def _num(v, lo=-100000, hi=100000):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return round(min(max(f, lo), hi), 2)


def _selector(s):
    s = str(s or '').strip()
    return s if s and not re.search(r'[{}<;@\\]|/\*', s) and len(s) < 600 else None


def _translate(base, x, y):
    parts = (base or '').split()
    if not parts or parts[0] == 'none':
        parts = ['0px', '0px']
    bx, by = parts[0], parts[1] if len(parts) > 1 else '0px'
    if not all(re.fullmatch(r'-?[\d.]+(px|%)', p) for p in (bx, by)):
        bx, by = '0px', '0px'
    return f'calc({bx} + {x or 0}px) calc({by} + {y or 0}px)'


def declarations(e):
    d = []
    x, y = _num(e.get('x')), _num(e.get('y'))
    if x or y:
        d.append(f'translate:{_translate(e.get("base"), x, y)}')
    w, h = _num(e.get('w'), 0), _num(e.get('h'), 0)
    if w:
        d += [f'width:{w}px', 'min-width:0', 'max-width:none']
    if h:
        d += [f'height:{h}px', 'min-height:0', 'max-height:none']
    if w or h:
        d.append('box-sizing:border-box')
    r = _num(e.get('rotate'), -360, 360)
    if r:
        d.append(f'rotate:{r}deg')
    z = _num(e.get('z'), -9999, 9999)
    if z is not None and e.get('z') not in (None, ''):
        d.append(f'z-index:{int(z)}')
        if e.get('pos') == 'relative':
            d.append('position:relative')
    o = _num(e.get('opacity'), 0, 1)
    if o is not None and e.get('opacity') not in (None, '') and o != 1:
        d.append(f'opacity:{o}')
    if e.get('hidden'):
        d.append('visibility:hidden')
    img, asset = e.get('image'), e.get('imageAsset')
    url = (f'url("{SPOT_URL}{img}")' if img and SPOT_NAME.match(img)
           else f'url("{asset}")' if asset and valid_asset(asset) and '"' not in asset else '')
    if url:
        if e.get('imageMode') == 'content':
            d.append(f'content:{url}')
            fit = {'cover': 'cover', 'contain': 'contain', 'stretch': 'fill'}.get(e.get('fit'))
            if fit:
                d.append(f'object-fit:{fit}')
        else:
            d.append(f'background-image:{url}')
            size = {'cover': 'cover', 'contain': 'contain', 'stretch': '100% 100%'}.get(e.get('fit'))
            if size:
                d += [f'background-size:{size}', 'background-position:center', 'background-repeat:no-repeat']
    return [x + ' !important' for x in d]


def compile_css(data=None):
    data = data or load()
    blocks = {k: [] for k in ['all', *LAYOUTS]}
    for e in data.get('edits', []):
        sel, decl = _selector(e.get('selector')), declarations(e)
        if sel and decl and e.get('layout', 'all') in blocks:
            blocks[e.get('layout', 'all')].append(f'{sel}{{{";".join(decl)}}}')
    out = ['/* Visual overhaul from the campaign planner (planner/visual/layout.json). Generated: do not edit. */']
    out += blocks['all']
    for key, query in LAYOUTS.items():
        if blocks[key]:
            out.append(f'@media{query}{{\n' + '\n'.join(blocks[key]) + '\n}')
    return '\n'.join(out) + '\n'


def spots_in_use(data):
    return {e['image'] for e in data.get('edits', []) if e.get('image')}


def inject(html, version=''):
    """index.html with the layer's stylesheet linked after mobile.css."""
    link = f'<link rel="stylesheet" href="{STYLESHEET}{"?v=" + version if version else ""}">'
    return html.replace('</head>', link + '</head>', 1)


def active():
    """True when the builds should apply the layer."""
    data = load()
    has = data.get('edits') or (ASSETS.is_dir() and any(p.is_file() for p in ASSETS.rglob('*')))
    return bool(has) and data.get('applyToBuilds', True)


def apply_to_package(files, replaced):
    """For tools/package_assets.py: files is [(source, relative)], replaced {relative posix: bytes}.
    Swaps replaced asset files in place, adds the stylesheet and spot images, links the stylesheet in index.html."""
    if not active():
        return files
    data = load()
    out = []
    for source, relative in files:
        own = own_file(relative.as_posix()) if relative.parts[0] == 'assets' else None
        out.append((own if own and own.is_file() else source, relative))
    for name in sorted(spots_in_use(data)):
        if SPOT_NAME.match(name) and (SPOTS / name).is_file():
            out.append((SPOTS / name, Path(SPOT_URL + name)))
    out.append((WEB / 'index.html', Path(STYLESHEET)))
    replaced[STYLESHEET] = compile_css(data).encode('utf8')
    index = next((s for s, r in files if r.as_posix() == 'index.html'), None)
    if index:
        replaced['index.html'] = inject(Path(index).read_text(encoding='utf8')).encode('utf8')
    return out
