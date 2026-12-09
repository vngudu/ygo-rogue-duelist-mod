"""The planner's Modes view (2026-11-29): the Locals Gauntlet, Table One and Draft Night as the game ships them, and the
planner's changes to them (data/mode-overrides.json, read by the game's mode_overrides.py).

Unlike the campaign plan, these changes are live: the game reads data/mode-overrides.json directly, and images go to
assets/modes/ (packaged with the builds like every other asset). The generated files (data/gauntlet.json,
data/table-one.json, data/draft-night.json, data/mode-relics.json, data/speed-decks.json) are never written here.
"""
import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OVERRIDES = ROOT / 'data/mode-overrides.json'
MODE_ASSETS = ROOT / 'assets/modes'
SECTIONS = ('relics', 'decks', 'speed', 'names', 'faces', 'menu', 'backgrounds', 'banners', 'starters')
MENU_DEFAULT = {'gauntlet': 6368038, 'tableone': 64788463, 'draftnight': 42664989, 'tcg-expansion': 40640057, 'tcg-achievements': 91595718}  # Kuriboh, Book of Secret Arts (user, 2026-12-06)
# Menu cards without a mode screen (2026-12-04): the main menu's TCG Expansion card and the submenu's TCG Achievements.
MENU_ONLY = {'tcg-expansion': 'TCG Expansion (main menu)', 'tcg-achievements': 'TCG Achievements'}
SCREENS = {'gauntlet': 'Locals Gauntlet', 'tableone': 'Table One', 'draftnight': 'Draft Night'}
IMAGE_NAME = re.compile(r'^[A-Za-z0-9_.-]{1,80}$')


def _read(rel, default=None):
    p = ROOT / rel
    return json.loads(p.read_text(encoding='utf8')) if p.exists() else default


def overrides():
    o = _read('data/mode-overrides.json', {}) or {}
    return {k: o.get(k) or {} for k in SECTIONS}


def save_overrides(data):
    """Keeps only the known sections and drops empty entries; the previous file is kept as .json.bak."""
    clean = {'_note': 'Written by the campaign planner (Modes). Read by mode_overrides.py; see its docstring.'}
    for k in SECTIONS:
        v = data.get(k) or {}
        if not isinstance(v, dict):
            continue
        if k in ('menu', 'backgrounds', 'banners'):
            v = {a: b for a, b in v.items() if b not in (None, '')}
        else:  # {mode: {key: value}}; a relic of "" (no relic) is a real choice and stays
            keep = (lambda b: b is not None) if k in ('relics', 'starters') else (lambda b: b not in (None, '', [], {}))
            v = {a: {x: y for x, y in b.items() if keep(y)} for a, b in v.items() if isinstance(b, dict)}
            v = {a: b for a, b in v.items() if b}
        if v:
            clean[k] = v
    if OVERRIDES.exists():
        shutil.copyfile(OVERRIDES, OVERRIDES.with_suffix('.json.bak'))
    tmp = OVERRIDES.with_suffix('.tmp')
    tmp.write_text(json.dumps(clean, indent=1, ensure_ascii=False) + '\n', encoding='utf8', newline='\n')
    os.replace(tmp, OVERRIDES)
    _clear_game_caches()


def _clear_game_caches():
    try:
        import mode_overrides
        mode_overrides._over = None
        import gauntlet
        gauntlet._data = None  # the starters are read with the overrides
    except Exception:
        pass


def build():
    """Everything the Modes view lists. The defaults only: overrides come from /api/modes/overrides."""
    import sys
    sys.path.insert(0, str(ROOT))
    g = _read('data/gauntlet.json', {})
    t1 = _read('data/table-one.json', {})
    dn = _read('data/draft-night.json', {})
    # The Rush era (tools/build_rush_era.py, 2026-11-30): its Table One format and Draft Night cube live in
    # data/rush-era.json; the game adds them to the other formats and cubes (table_one.py, draft_night.py).
    rush = _read('data/rush-era.json', {}) or {}
    if rush.get('format'):
        t1 = dict(t1, formats=list(t1.get('formats', [])) + [rush['format']])
    if rush.get('cube'):
        dn = dict(dn, cubes=list(dn.get('cubes', [])) + [rush['cube']])
    rush_cards = [dict(id=c['id'], name=c['name'], type=c['data']['type']) for c in (_read('data/rush-cards.json', {}) or {}).get('cards', [])]
    deck = lambda d, **extra: dict(main=d['main'], extra=d['extra'], **extra)
    # Each reward focus's cards (the wheel shows one of them) and the game's own pick (gauntlet.static faces).
    focus_cards = {}
    for bid, ch in (g.get('boosters') or {}).items():
        prod = (g.get('products') or {}).get(ch['pack'], [])
        for f in ch['focus']:
            sheet = [c['id'] for c in prod if f['sheet'] in c.get('s', [])] or [c['id'] for c in prod]
            focus_cards[f'{bid}:{f["id"]}'] = sheet
    faces = {}
    try:  # the game's pick (gauntlet.static): the focus's rarest card, then the strongest
        import gauntlet
        order = gauntlet.RARITY_ORDER
        rank = lambda c: order.index(c['r']) if c.get('r') in order else 0
        for bid, ch in (g.get('boosters') or {}).items():
            prod = (g.get('products') or {}).get(ch['pack'], [])
            for f in ch['focus']:
                sheet = [c for c in prod if f['sheet'] in c.get('s', [])] or prod
                if sheet:
                    faces[f'{bid}:{f["id"]}'] = max(sheet, key=lambda c: (rank(c), gauntlet.power(c['id'])))['id']
    except Exception as e:  # the view still works, without the game's default faces
        print('Gauntlet faces unavailable:', e, flush=True)
    relic_keys = []
    try:
        import sandbox
        relic_keys = [k for k in sandbox.relics() if not k.startswith('cursed_')]
    except Exception as e:
        print('Relic list unavailable:', e, flush=True)
    return dict(
        gauntlet=dict(
            decks={k: deck(d, character=d.get('character') or d.get('name'), name=d.get('name', ''), portrait=d.get('portrait'),
                           concept=d.get('concept', '')) for k, d in (g.get('decks') or {}).items()},
            tables=[dict(id=t['id'], label=t['label'], product=t.get('product', ''), art=bool(t.get('art')), opponents=t['opponents'])
                    for t in g.get('tables', [])],
            # The game's starters with the mod's changes (gauntlet.mod_starters), without the planner's own edits.
            starters=[deck(s, id=s['id'], label=s['label'], text=s.get('text', ''), reserve=int(s.get('reserve', 30)))
                      for s in _mod_starters(g.get('starters', []))],
            boosters=[dict(id=bid, pack=ch['pack'], focus=[dict(id=f['id'], label=f['label'], key=f'{bid}:{f["id"]}',
                                                              face=faces.get(f'{bid}:{f["id"]}'), cards=focus_cards.get(f'{bid}:{f["id"]}', []))
                                                         for f in ch['focus']]) for bid, ch in (g.get('boosters') or {}).items()]),
        tableOne=dict(formats=[dict(id=f['id'], name=f['name'], rush=bool(f.get('rush')), pool=sorted(int(k) for k in f.get('pool', {})),
                                    characters=[deck(c, id=c['id'], name=c['name'], deck=c.get('deck', ''), portrait=c.get('portrait'), era=c.get('era', ''))
                                                for c in f['characters']]) for f in t1.get('formats', [])]),
        draftNight=dict(cubes=[dict(id=c['id'], name=c['name'], rush=bool(c.get('rush')), pool=[x['id'] for x in c['cards']],
                                    opponents=[deck(o, id=o['id'], name=o['name'], deck=o.get('deck', ''), portrait=o.get('portrait'))
                                               for o in c['opponents']]) for c in dn.get('cubes', [])]),
        icons=(_read('data/gauntlet-icons.json', {}) or {}).get('icons', []),
        assigned=_read('data/mode-relics.json', {}) or {},
        speed=_read('data/speed-decks.json', {}) or {},
        relicKeys=relic_keys,
        rushCards=rush_cards,
        menuDefault=MENU_DEFAULT,
        menuOnly=MENU_ONLY,
        screens=SCREENS,
    )


def _mod_starters(starters):
    try:
        import gauntlet
        return gauntlet.mod_starters(starters)
    except Exception as e:
        print('Starter mods unavailable:', e, flush=True)
        return starters


def image_target(kind, key, ext):
    """assets/modes/<screen>-background.<ext> or assets/modes/banners/<table id>.<ext>; None when invalid."""
    if ext not in ('jpg', 'png', 'webp') or not IMAGE_NAME.match(key or ''):
        return None
    if kind == 'background' and key in SCREENS:
        return MODE_ASSETS / f'{key}-background.{ext}'
    if kind == 'banner':
        return MODE_ASSETS / 'banners' / f'{key}.{ext}'
    return None


# ---- Profile images (user, 2026-11-30: "update the planner, so I can replace the profile images later") ----
# Three sets: the OC portraits (assets/gauntlet/icons), the duelists' portraits (assets/gauntlet/portraits) and the
# Yu-Gi-Oh Studio portraits (assets/personal/portraits/studio, a personal import). A replacement is cropped to a
# square at the original's size and written in its place; the first original is kept in temp/portrait-originals so
# "Restore" can put it back.
PORTRAIT_SETS = {'icon': ('assets/gauntlet/icons', '.jpg', 130), 'duelist': ('assets/gauntlet/portraits', '.jpg', 130),
                 'studio': ('assets/personal/portraits/studio', '.png', 256)}
PORTRAIT_ORIGINALS = ROOT / 'temp/portrait-originals'
PORTRAIT_ID = re.compile(r'^[A-Za-z0-9_-]{1,80}$')


def portrait_target(kind, key):
    if kind not in PORTRAIT_SETS or not PORTRAIT_ID.match(key or ''):
        return None
    folder, ext, _ = PORTRAIT_SETS[kind]
    return ROOT / folder / f'{key}{ext}'


def portraits():
    """The duelists' portraits with the names that use them and their Gauntlet tables, the Studio portraits (with the
    Rush characters that use them), and which ones are replaced."""
    g = _read('data/gauntlet.json', {}) or {}
    names, tables = {}, {}
    table_of = {}
    for t in g.get('tables', []):
        for o in t.get('opponents', []):
            table_of.setdefault(o, []).append(t['id'])
    for k, d in (g.get('decks') or {}).items():
        if d.get('portrait'):
            names.setdefault(str(d['portrait']), set()).add(d.get('character') or d.get('name') or '')
            tables.setdefault(str(d['portrait']), set()).update(table_of.get(k, []))
    rush = _read('data/rush-era.json', {}) or {}
    rush_used = {c['portrait'].split('/', 1)[1] for c in (rush.get('format') or {}).get('characters', []) if str(c.get('portrait', '')).startswith('studio/')}
    duelists = sorted(p.stem for p in (ROOT / PORTRAIT_SETS['duelist'][0]).glob('*.jpg'))
    studio = (_read('assets/personal/portraits/studio.json', {}) or {}).get('characters', [])
    replaced = {k: sorted(p.stem for p in (PORTRAIT_ORIGINALS / k).glob('*')) if (PORTRAIT_ORIGINALS / k).exists() else [] for k in PORTRAIT_SETS}
    return dict(duelists=[dict(id=i, names=sorted(n for n in names.get(i, ()) if n), tables=sorted(tables.get(i, ()))) for i in duelists],
                studio=[dict(id=c['id'], name=c['name'], series=c.get('series', ''), rush=c['id'] in rush_used) for c in studio],
                tables=[dict(id=t['id'], label=t['label']) for t in g.get('tables', [])],
                replaced=replaced)


def replace_portrait(kind, key, data):
    """Crops the upload to a square, sizes it like the original and writes it in its place. Raises ValueError."""
    import io
    from PIL import Image
    target = portrait_target(kind, key)
    if not target or not target.exists():
        raise ValueError('Unknown portrait')
    try:
        im = Image.open(io.BytesIO(data))
        im.load()
    except Exception:
        raise ValueError('Not an image the planner can read')
    size = Image.open(target).size[0] or PORTRAIT_SETS[kind][2]
    s = min(im.size)
    x, y = (im.width - s) // 2, (im.height - s) // 4 if im.height > im.width else 0
    im = im.convert('RGBA' if target.suffix == '.png' else 'RGB').crop((x, y, x + s, y + s)).resize((size, size), Image.LANCZOS)
    backup = PORTRAIT_ORIGINALS / kind / target.name
    if not backup.exists():
        backup.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(target, backup)
    buf = io.BytesIO()
    im.save(buf, 'PNG' if target.suffix == '.png' else 'JPEG', **({} if target.suffix == '.png' else {'quality': 90}))
    target.write_bytes(buf.getvalue())


def restore_portrait(kind, key):
    target = portrait_target(kind, key)
    backup = target and PORTRAIT_ORIGINALS / kind / target.name
    if not backup or not backup.exists():
        raise ValueError('Nothing to restore')
    shutil.copyfile(backup, target)
    backup.unlink()
