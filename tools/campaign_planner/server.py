"""Campaign planner: a local editor for eras, tiers, card pools, banlists, packs and character decks.

It only reads the game's data and writes planner/campaign-plan.json; nothing in the game changes until a later step
pulls the plan into the real data files.

Usage: python -B tools/campaign_planner/server.py [--port 8010] [--no-browser]
"""
import argparse
import functools
import http.server
import json
import os
import re
import shutil
import sqlite3
import sys
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
PLAN = ROOT / 'planner' / 'campaign-plan.json'
# Images dropped into the planner (character portraits and backgrounds, pack art). The plan points at them; the game's
# own assets folder is never written.
PLAN_ASSETS = ROOT / 'planner' / 'assets'
ASSET_PATH = re.compile(r'^(characters/\d+/(portrait|background|variant-background|sleeve)|(packs|relics|sleeves)/[A-Za-z0-9_-][A-Za-z0-9_.-]*)\.(png|jpg|webp)$')
IMAGE_MAGIC = {'png': b'\x89PNG', 'jpg': b'\xff\xd8\xff', 'webp': b'RIFF'}
MAX_ASSET = 20 * 1024 * 1024
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(HERE))
import visual_layer  # noqa: E402  the Visual view's layer (planner/visual/), also applied by the builds
import modes_data  # noqa: E402  the Modes view: the extra modes' data and data/mode-overrides.json

# Type bits from EDOPro's card database.
TYPE_TOKEN = 0x4000

ERAS = [
    ('dm', 'Duel Monsters', 'GOAT', 1),
    ('gx', 'GX', 'Perfect Circle', 1),
    ('5ds', "5D's", 'Edison', 1),
    ('zexal', 'ZEXAL', 'HAT', 2),
    ('arcv', 'ARC-V', 'DUEA', 3),
    ('vrains', 'VRAINS', 'TOSS', 4),
]


def read_json(path, default=None):
    path = ROOT / path
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding='utf-8-sig'))


def ydk(name):
    """A game deck by its index name, as {main, extra, side}, or None when it is missing."""
    mapping = read_json('data/decks/index.json', {})
    path = ROOT / 'data/decks' / (mapping.get(name, name) + '.ydk')
    if not path.exists():
        return None
    deck, section = {'main': [], 'extra': [], 'side': []}, 'main'
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        line = line.strip()
        if line == '#main': section = 'main'
        elif line == '#extra': section = 'extra'
        elif line == '!side': section = 'side'
        elif line.isdecimal(): deck[section].append(int(line))
    return deck


def build_game():
    """Everything the planner shows from the current game: characters, game decks, packs, banlist."""
    import campaign  # installs the full campaign content
    import content
    progression = read_json('data/character-progression.json', {})
    unlocks = progression.get('unlocks', {})
    artifacts = campaign.ARTIFACTS
    tier4 = read_json('data/tier4-decks.json', {})
    playable = set(content.PLAYABLE_IDS)

    characters = []
    for i, c in enumerate(content.CHARACTERS):
        decks = []  # game decks for this character: {label, tier, deck}
        for t, row in enumerate(content.FIXED_OPPONENTS.get(str(i), []) or []):
            d = ydk(row['deck'])
            if d: decks.append({'label': f'Tier {t + 1} (game)', 'tier': t + 1, 'deck': d})
        if i in content.TIER_EXCLUSIVE_OPPONENTS:
            row = content.TIER_EXCLUSIVE_OPPONENTS[i]
            for t, name in sorted((row.get('tier_decks') or {str(row['tier']): row['deck']}).items()):
                d = ydk(name)
                if d: decks.append({'label': f'Tier {t} (game)', 'tier': int(t), 'deck': d})
        if str(i) in tier4:
            d = ydk(tier4[str(i)]['deck'])
            if d: decks.append({'label': 'Loop deck (game Tier 4)', 'tier': None, 'deck': d})
        if i in content.UC_OPPONENTS:
            d = content.UC_OPPONENTS[i]['deck']
            decks.append({'label': 'Fallen Collector deck', 'tier': None,
                          'deck': {'main': list(d.get('main', [])), 'extra': list(d.get('extra', [])), 'side': []}})
        kind = 'collector' if i in content.UC_OPPONENTS else 'opponent' if c.get('opponent_only') or i not in playable else 'playable'
        relic = c.get('starting_relic')
        sprite = c.get('sprite') or ''
        avatar = c.get('avatar_character')
        # Fallen Collectors borrow their avatar character's background.
        background = c.get('background') or f'character-backgrounds/{avatar if isinstance(avatar, int) else i}.jpg'
        variant_bg = (c.get('alternate') or {}).get('background') or ''
        characters.append({
            'id': i, 'name': c['name'], 'kind': kind, 'theme': c.get('theme', ''),
            'sprite': sprite, 'spriteExists': bool(sprite) and (ROOT / 'assets' / sprite).exists(),
            'background': background, 'backgroundExists': (ROOT / 'assets' / background).exists(),
            'variantBackground': variant_bg, 'variantBackgroundExists': bool(variant_bg) and (ROOT / 'assets' / variant_bg).exists(),
            'color': c.get('color', ''),
            'pack': c.get('pack'), 'startingPacks': c.get('starting_packs') or [],
            'signatureCards': c.get('cards') or [],
            'startingRelic': relic, 'startingRelicName': artifacts[relic][0] if relic in artifacts else None,
            'unlock': (unlocks.get(str(i)) or {}).get('description') or ('Available immediately' if kind == 'playable' and str(i) not in unlocks else None),
            'variant': (c.get('alternate') or {}).get('name'),
            'gameDecks': decks,
        })

    packs = []
    for p in read_json('data/packs.json', []):
        cards = sorted({int(k) for k in (p.get('rarities') or {})} | set(p.get('common', [])) | set(p.get('rare', [])))
        packs.append({'id': p['id'], 'name': p['name'], 'date': p.get('date') or '', 'region': p.get('region', ''),
                      'draftOnly': bool(p.get('draft_only')), 'size': p.get('size'), 'cards': cards,
                      'rarities': p.get('rarities') or {}, 'image': p.get('image') or '',
                      'imageExists': (ROOT / 'assets' / 'packs' / f"{p['id']}.jpg").exists()})
    banlist = read_json('data/collector-banlist.json', {})
    era_cards = [c['id'] for c in read_json('data/era-cards.json', [])]
    return {'characters': characters, 'packs': packs, 'eraCards': era_cards, 'relics': build_relics(characters),
            'sleeves': build_sleeves(characters),
            'banlist': {'source': banlist.get('source'), 'effective': banlist.get('effective'),
                        'limits': {int(k): v for k, v in banlist.get('limits', {}).items()}}}


def relic_file(art):
    """assets/relics/ file for a relic's art: a custom picture (.png/.svg) or a card ID (<id>.jpg)."""
    art = str(art or '')
    return art if re.search(r'\.(png|svg)$', art, re.I) else f'{art}.jpg' if art.isdecimal() else ''


def build_relics(characters):
    """Every relic: name, shop price, text, tag and art. Art comes from the built content.json (custom art or the
    card whose name the relic uses), falling back to the custom-art list."""
    import content
    built = (read_json('android/web/content.json', {}) or {}).get('artifactInfo', {})
    custom_art = read_json('data/relic-custom-art.json', {})
    starters = {}
    for c in characters:
        if c['startingRelic']: starters.setdefault(c['startingRelic'], []).append(c['name'])
    relics = []
    for key, (name, price, text) in content.ARTIFACTS.items():
        info = content.ART_INFO.get(key, {})
        art = relic_file((built.get(key) or {}).get('art') or custom_art.get(key) or '')
        relics.append({'id': key, 'name': name, 'price': price, 'text': text, 'tag': info.get('tag', ''),
                       'effect': info.get('effect', ''), 'amount': info.get('amount', 0), 'filter': info.get('filter', ''),
                       'art': art, 'artExists': bool(art) and (ROOT / 'assets/relics' / art).exists(),
                       'retired': key in content.RETIRED_ARTIFACTS, 'parts': (built.get(key) or {}).get('parts') or [],
                       'startingFor': starters.get(key, [])})
    return sorted(relics, key=lambda r: r['name'])


def slug(name):
    """The duelist sleeve file name (android/web/sleeves.js)."""
    import unicodedata
    s = unicodedata.normalize('NFKD', str(name or '').lower())
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s))


def build_sleeves(characters):
    """Duelist sleeves (one per playable character, unlocked on Challenge Level 6) and card-art sleeves with their rules."""
    duelist = []
    for c in characters:
        if c['kind'] != 'playable': continue
        file = f'sleeves/{slug(c["name"])}.jpg'
        duelist.append({'id': f'duelist-{c["id"]}', 'character': c['id'], 'name': c['name'], 'image': file,
                        'imageExists': (ROOT / 'assets' / file).exists(),
                        'text': f'Win a run on Challenge Level 6 with {c["name"]} to unlock this sleeve.'})
    data = read_json('data/card-sleeves.json', {'sleeves': []})
    cards = []
    for s in data['sleeves']:
        file = f'sleeves/cards/{s["id"]}.jpg'
        cards.append({**s, 'image': file, 'imageExists': (ROOT / 'assets' / file).exists()})
    return {'duelist': duelist, 'cards': cards, 'note': data.get('note', ''), 'unlockLevel': 6}


CARDDB = ROOT / 'dependencies' / 'ygoprodeck' / 'planner-cards.json'
CARD_FIELDS = ['id', 'name', 'type', 'atk', 'def', 'level', 'scale', 'race', 'attribute', 'date', 'img', 'desc',
               'archetype', 'tcgDate', 'ocgDate', 'sets']


def build_cards():
    """The engine-supported cards from the local YGOPRODeck download (tools/campaign_planner/fetch_carddb.py).
    Without the download, falls back to EDOPro's own card database."""
    if not CARDDB.exists():
        print('No local card database yet: run tools/campaign_planner/fetch_carddb.py. Using cards.cdb.', flush=True)
        return build_cards_cdb()
    data = json.loads(CARDDB.read_text(encoding='utf8'))
    rows = []
    for c in data['cards']:
        c['date'] = c.get('tcgDate') or c.get('ocgDate') or ''
        c['sets'] = [s[1] for s in c.get('sets', [])]  # set names; codes and rarities stay in the download
        rows.append([c.get(k, '') for k in CARD_FIELDS])
    return {'fields': CARD_FIELDS, 'cards': rows, 'source': data.get('source'), 'downloaded': data.get('downloaded'),
            'sets': [{'name': s.get('set_name'), 'code': s.get('set_code'), 'date': s.get('tcg_date', ''),
                      'count': s.get('num_of_cards', 0)} for s in data.get('sets', [])]}


# Product types as ygoprodeck.com/packs groups them. The API has no type, so it is guessed from the name (first match).
PRODUCT_TYPES = [
    ('Speed Duel', r'speed duel'),
    ('Structure Deck', r'structure deck'),
    ('Starter Deck', r'starter (deck|kit|set)|2-player|beginner'),
    ('Tin', r'\btins?\b'),
    ('Duelist Pack', r'duelist pack'),
    ('Special Edition', r'special edition|\bse\b|deluxe edition'),
    ('Promo & Tournament', r'promo|prize|participation|sneak peek|championship|tournament|judge|premiere|\bot\b|\bwcq\b|\bycs\b|dragon duel|astral pack|turbo pack|champion pack'),
    ('Video Game & Media', r'video game|game guide|manga|magazine|book|\bjump\b|movie|shonen|v jump|\bgba\b|\bds\b|playstation|wii|nintendo|duel links|master duel|forbidden memories|eternal duelist|world championship 20'),
    ('Reprint & Collection', r'legendary|gold|premium|collection|battle pack|mega pack|mega-pack|retro|rarity|collector|hidden arsenal|duel terminal|dragons of legend|maximum gold|legendary duelists|ghosts from the past|anniversary|box set|lost art|duel devastator|duel power|king of games|history'),
    ('Deck', r'\bdeck\b'),
]


def product_type(name):
    n = name.lower()
    return next((t for t, pattern in PRODUCT_TYPES if re.search(pattern, n)), 'Booster Pack')


def build_products():
    """Every real product (YGOPRODeck set list) with the engine-supported cards printed in it, their set numbers and
    rarities. Cards the engine cannot run are only counted (the product's own card count)."""
    if not CARDDB.exists(): return {'products': [], 'types': [t for t, _ in PRODUCT_TYPES] + ['Booster Pack']}
    data = json.loads(CARDDB.read_text(encoding='utf8'))
    # Different cards per product across all of YGOPRODeck (num_of_cards counts printings, which double with editions).
    every = {}
    raw = CARDDB.parent / 'cardinfo.json'
    if raw.exists():
        for c in json.loads(raw.read_text(encoding='utf8'))['data']:
            for s in c.get('card_sets') or []: every.setdefault(s.get('set_name'), set()).add(c['name'])
    cards = {}
    for c in data['cards']:
        for code, name, rarity in c.get('sets', []):
            cards.setdefault(name, []).append([c['id'], code, rarity])
    products = []
    for s in data.get('sets', []):
        name = s.get('set_name') or ''
        rows = sorted(cards.get(name, []), key=lambda r: r[1])
        products.append({'name': name, 'code': s.get('set_code', ''), 'date': s.get('tcg_date') or '', 'printings': s.get('num_of_cards', 0),
                         'count': len(every.get(name, ())) or len({r[0] for r in rows}),
                         'image': s.get('set_image') or '', 'type': product_type(name), 'cards': rows})
    products.sort(key=lambda p: (p['date'] or '9999', p['name']))
    return {'products': products, 'types': ['Booster Pack'] + [t for t, _ in PRODUCT_TYPES]}


STUDIO = ROOT / 'dependencies' / 'ygostudio' / 'duelists.json'
STUDIO_SOURCES = ['anime', 'manga', 'legacy', 'tag_force', 'duel_links_voice', 'custom']


# Characters whose Studio duelist is spelled differently (others match by name; any can be linked by hand in the planner).
STUDIO_ALIASES = {'Ryou Bakura': 'bakura_ryou_dm', 'Shimon Muran / Simon': 'shimon_muran',
                  'Siegfried von Schroeder': 'zigfried_von_schroeder', 'Crump': 'adrian_randolph_crump_iii'}


def norm(name):
    import unicodedata
    s = unicodedata.normalize('NFKD', str(name or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '', s)


def build_library():
    """Yu-Gi-Oh! Studio's duelist library (tools/campaign_planner/import_studio.py), with its cards matched to the
    planner's engine-supported cards (by passcode, then by name) and its duelists matched to the game's characters
    by name. Empty when it has not been imported."""
    if not STUDIO.exists() or not CARDDB.exists():
        return {'duelists': [], 'match': {}, 'sources': STUDIO_SOURCES}
    data = json.loads(STUDIO.read_text(encoding='utf8'))
    cards = json.loads(CARDDB.read_text(encoding='utf8'))['cards']
    ids = {c['id'] for c in cards}
    by_name = {norm(c['name']): c['id'] for c in cards}
    duelists = []
    for d in data['duelists']:
        sources = {}
        for key, rows in d['sources'].items():
            found = []
            for cid, name in rows:
                cid = int(cid) if cid.isdecimal() else 0
                cid = cid if cid in ids else by_name.get(norm(name), 0)
                if cid and cid not in found: found.append(cid)
            if found: sources[key] = found
        duelists.append({'id': d['id'], 'name': d['name'], 'series': d['series'], 'sources': sources,
                         'portrait': d.get('portrait', ''), 'description': d.get('description', '')})
    by_duelist_name = {}
    for d in duelists: by_duelist_name.setdefault(norm(d['name']), d['id'])
    match = {}
    for c in build_game()['characters']:
        sid = STUDIO_ALIASES.get(c['name']) or by_duelist_name.get(norm(c['name']))
        if sid: match[c['id']] = sid
    return {'duelists': duelists, 'match': match, 'sources': STUDIO_SOURCES, 'note': data.get('note', ''), 'generated': data.get('generated', '')}


def build_cards_cdb():
    """Every card in EDOPro's main database, for when the YGOPRODeck download is missing."""
    db = sqlite3.connect(ROOT / 'runtime/expansions/cards.cdb')
    rows = db.execute('select d.id,d.ot,d.alias,d.type,d.atk,d.def,d.level,d.race,d.attribute,t.name,t.desc '
                      'from datas d join texts t on t.id=d.id').fetchall()
    dates = {c['id']: c.get('date') or '' for c in read_json('data/era-cards.json', [])}
    local = {p.stem for p in (ROOT / 'assets/cards').glob('*.jpg')}
    thumbs = {p.stem for p in (ROOT / 'assets/cards-thumb').glob('*.jpg')}
    names = {r[0]: r[9] for r in rows}
    cards = []
    for cid, ot, alias, typ, atk, df, level, race, attr, name, desc in rows:
        if typ & TYPE_TOKEN: continue
        # Alternate artworks share their original's name; the planner lists each card once.
        if alias and names.get(alias) == name: continue
        img = 'thumb' if str(cid) in thumbs else 'local' if str(cid) in local else 'remote'
        cards.append([cid, name, typ, atk, df, level & 0xff, (level >> 24) & 0xff, race, attr, dates.get(cid, ''), img, desc, '', '', '', []])
    return {'fields': CARD_FIELDS, 'cards': cards, 'source': 'EDOPro cards.cdb', 'sets': []}


def default_plan(game):
    """A first plan: six eras of three tiers, Era 1 seeded from the current game."""
    eras = []
    for n, (key, name, fmt, rule) in enumerate(ERAS):
        eras.append({'id': key, 'name': name, 'format': fmt, 'tiers': [n * 3 + 1, n * 3 + 2, n * 3 + 3],
                     'rules': {'masterRule': rule, 'startingLP': 8000, 'handSize': 5, 'drawPerTurn': 1,
                               'firstPlayerDraws': key == 'dm', 'mainMin': 40 if key != 'dm' else 20,
                               'mainMax': 60, 'extraMax': 15, 'sideMax': 15, 'notes': ''},
                     'banlist': {}, 'banlistSource': '', 'notes': ''})
    eras[0]['banlist'] = {str(k): v for k, v in game['banlist']['limits'].items()}
    eras[0]['banlistSource'] = f"Game banlist: {game['banlist'].get('source', '')} ({game['banlist'].get('effective', '')})"

    def tier_for(date):
        if not date or date < '2003-01-01': return 1
        return 2 if date < '2004-01-01' else 3
    packs = {p['id']: {'source': 'game', 'fromTier': tier_for(p['date']), 'enabled': True}
             for p in game['packs']}
    # A tier's card pool is the cards of the packs opened by then; tiers only keep notes.
    tiers = {str(t): {'notes': ''} for t in range(1, 19)}
    characters = {}
    for c in game['characters']:
        decks = {str(d['tier']): d['deck'] for d in c['gameDecks'] if d['tier'] in (1, 2, 3)}
        characters[str(c['id'])] = {'enabled': bool(decks), 'roles': {}, 'decks': decks, 'notes': ''}
    return {'version': 1, 'created': time.strftime('%Y-%m-%d'), 'eras': eras, 'tiers': tiers,
            'packs': packs, 'customPacks': [], 'characters': characters}


def visual_assets():
    """Every image the game ships under android/web/assets/, for the Visual view's assets panel."""
    web = visual_layer.WEB
    files = []
    for p in sorted((web / 'assets').rglob('*')):
        if p.is_file() and p.suffix.lower() in visual_layer.ASSET_TYPES:
            files.append([p.relative_to(web).as_posix(), p.stat().st_size])
    return {'files': files}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
                      '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp',
                      '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json'}
    cache = {}

    def log_message(self, *args):
        pass

    def send_json(self, data, status=200):
        body = json.dumps(data, separators=(',', ':')).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def data(self, key, build):
        if key not in self.cache: self.cache[key] = build()
        return self.cache[key]

    def do_GET(self):
        from urllib.parse import unquote
        path = unquote(self.path.split('?')[0])  # relic art has spaces and apostrophes in its file names
        if path == '/api/game': return self.send_json(self.data('game', build_game))
        if path == '/api/cards': return self.send_json(self.data('cards', build_cards))
        if path == '/api/products': return self.send_json(self.data('products', build_products))
        if path == '/api/library': return self.send_json(self.data('library', build_library))
        if path == '/api/plan':
            if not PLAN.exists():
                PLAN.parent.mkdir(parents=True, exist_ok=True)
                PLAN.write_text(json.dumps(default_plan(self.data('game', build_game)), indent=1, ensure_ascii=False) + '\n',
                                encoding='utf8', newline='\n')
            return self.send_json(json.loads(PLAN.read_text(encoding='utf8')))
        if path.startswith('/carddb-images/'):
            target = (ROOT / 'dependencies/ygoprodeck/images/small' / Path(path).name).resolve()
            if target.is_file() and target.suffix == '.jpg':
                self.send_response(200)
                self.send_header('Content-Type', 'image/jpeg')
                self.send_header('Cache-Control', 'max-age=86400')
                self.end_headers()
                with open(target, 'rb') as f: shutil.copyfileobj(f, self.wfile)
                return
            return self.send_error(404)
        if path.startswith('/assets/'):
            target = (ROOT / path.lstrip('/')).resolve()
            if (ROOT / 'assets') in target.parents and target.is_file():
                self.send_response(200)
                self.send_header('Content-Type', self.guess_type(str(target)))
                self.send_header('Cache-Control', 'max-age=86400')
                self.end_headers()
                with open(target, 'rb') as f: shutil.copyfileobj(f, self.wfile)
                return
            return self.send_error(404)
        if path.startswith('/studio-portraits/'):
            target = (STUDIO.parent / 'portraits' / Path(path).name).resolve()
            if target.is_file() and target.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
                self.send_response(200)
                self.send_header('Content-Type', self.guess_type(str(target)))
                self.send_header('Cache-Control', 'max-age=86400')
                self.end_headers()
                with open(target, 'rb') as f: shutil.copyfileobj(f, self.wfile)
                return
            return self.send_error(404)
        if path.startswith('/planner-assets/'):
            rel = path[len('/planner-assets/'):]
            target = PLAN_ASSETS / rel
            if ASSET_PATH.match(rel) and target.is_file():
                self.no_cache = True
                self.send_response(200)
                self.send_header('Content-Type', self.guess_type(str(target)))
                self.end_headers()
                with open(target, 'rb') as f: shutil.copyfileobj(f, self.wfile)
                return
            return self.send_error(404)
        if path == '/api/modes': return self.send_json(self.data('modes', modes_data.build))
        if path == '/api/modes/overrides': return self.send_json(modes_data.overrides())
        if path == '/api/portraits': return self.send_json(modes_data.portraits())
        if path == '/api/visual': return self.send_json(visual_layer.load())
        if path == '/api/visual/assets':
            return self.send_json(self.data('visual-assets', visual_assets) | {'overrides': visual_layer.replaced_assets()})
        if path == '/game': return self.redirect('/game/')
        if path.startswith('/game/'): return self.serve_game(path[len('/game/'):] or 'index.html')
        self.no_cache = True  # the planner's own files: always check for edits
        return super().do_GET()

    def redirect(self, to):
        self.send_response(302)
        self.send_header('Location', to)
        self.end_headers()

    def send_bytes(self, data, ctype, cache=False):
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'max-age=3600' if cache else 'no-cache')
        self.end_headers()
        self.wfile.write(data)

    def serve_game(self, rel):
        """The game from android/web, as the Visual view shows it: with the visual layer and replaced images."""
        if '..' in rel.split('/') or '\\' in rel: return self.send_error(404)
        if rel == 'index.html':
            html = (visual_layer.WEB / 'index.html').read_text(encoding='utf8')
            return self.send_bytes(visual_layer.inject(html, str(time.time())).encode('utf8'), 'text/html; charset=utf-8')
        if rel == visual_layer.STYLESHEET:
            return self.send_bytes(visual_layer.compile_css().encode('utf8'), 'text/css; charset=utf-8')
        if rel.startswith(visual_layer.SPOT_URL):
            name = rel[len(visual_layer.SPOT_URL):]
            target = visual_layer.SPOTS / name
            if visual_layer.SPOT_NAME.match(name) and target.is_file():
                return self.send_bytes(target.read_bytes(), self.guess_type(name), cache=True)
            return self.send_error(404)
        own = visual_layer.own_file(rel) if rel.startswith('assets/') else None
        if own and own.is_file():
            return self.send_bytes(own.read_bytes(), self.guess_type(rel))
        target = (visual_layer.WEB / rel).resolve()
        if visual_layer.WEB.resolve() not in target.parents or not target.is_file(): return self.send_error(404)
        # Images can be replaced in the Visual view, so the browser always checks; unchanged files answer 304.
        stamp = self.date_time_string(int(target.stat().st_mtime))
        if self.headers.get('If-Modified-Since') == stamp:
            self.send_response(304)
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            return
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(str(target)))
        self.send_header('Content-Length', str(target.stat().st_size))
        self.send_header('Last-Modified', stamp)
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        with open(target, 'rb') as f: shutil.copyfileobj(f, self.wfile)

    def end_headers(self):
        if getattr(self, 'no_cache', False): self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def asset_target(self):
        """The planner asset named by ?path=, or None when the path is not one the planner manages."""
        from urllib.parse import urlparse, parse_qs
        rel = (parse_qs(urlparse(self.path).query).get('path') or [''])[0]
        return (rel, PLAN_ASSETS / rel) if ASSET_PATH.match(rel) else (rel, None)

    def query(self, key):
        from urllib.parse import urlparse, parse_qs
        return (parse_qs(urlparse(self.path).query).get(key) or [''])[0]

    def visual_put(self):
        """PUT /api/visual (layout), /api/visual/asset?path=assets/… (replace a game image), /api/visual/spot?name=…"""
        size = int(self.headers.get('Content-Length', 0))
        if self.path == '/api/visual':
            try:
                data = json.loads(self.rfile.read(size))
                assert isinstance(data, dict) and data.get('version') == 1 and isinstance(data.get('edits'), list)
            except Exception:
                return self.send_json({'error': 'Invalid layout'}, 400)
            visual_layer.VISUAL.mkdir(parents=True, exist_ok=True)
            if visual_layer.LAYOUT.exists(): shutil.copyfile(visual_layer.LAYOUT, visual_layer.LAYOUT.with_suffix('.json.bak'))
            tmp = visual_layer.LAYOUT.with_suffix('.tmp')
            tmp.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n', encoding='utf8', newline='\n')
            os.replace(tmp, visual_layer.LAYOUT)
            used = visual_layer.spots_in_use(data)  # spot images no edit points at any more
            if visual_layer.SPOTS.is_dir():
                for p in visual_layer.SPOTS.iterdir():
                    if p.name not in used: p.unlink()
            return self.send_json({'ok': True, 'saved': time.strftime('%H:%M:%S')})
        if not 0 < size <= MAX_ASSET: return self.send_json({'error': 'Images must be under 20 MB'}, 400)
        data = self.rfile.read(size)  # read before any refusal, or the browser sees a reset connection
        if self.path.startswith('/api/visual/asset?'):
            rel = self.query('path')
            if not visual_layer.valid_asset(rel): return self.send_json({'error': 'Not one of the game\'s images'}, 400)
            target = visual_layer.own_file(rel)
        elif self.path.startswith('/api/visual/spot?'):
            name = self.query('name')
            if not visual_layer.SPOT_NAME.match(name): return self.send_json({'error': 'Invalid name'}, 400)
            target = visual_layer.SPOTS / name
        else:
            return self.send_error(404)
        if not visual_layer.is_image(data) and not (target.suffix == '.svg' and b'<svg' in data[:2000]):
            return self.send_json({'error': 'Not a PNG, JPEG, WebP or GIF image'}, 400)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return self.send_json({'ok': True, 'bytes': size})

    def mode_image(self):
        """/api/mode-image?kind=background|banner&key=…&ext=jpg: the image's file under assets/modes/, or None."""
        return modes_data.image_target(self.query('kind'), self.query('key'), self.query('ext') or 'jpg')

    def do_DELETE(self):
        if self.path.startswith('/api/portrait?'):  # Restore: the original back in place
            try: modes_data.restore_portrait(self.query('set'), self.query('id'))
            except ValueError as e: return self.send_json({'error': str(e)}, 400)
            return self.send_json({'ok': True})
        if self.path.startswith('/api/mode-image?'):
            target = self.mode_image()
            if not target: return self.send_json({'error': 'Invalid image'}, 400)
            for old in target.parent.glob(target.stem + '.*'): old.unlink()
            return self.send_json({'ok': True})
        if self.path.startswith('/api/visual/asset?'):
            rel = self.query('path')
            if not visual_layer.valid_asset(rel): return self.send_json({'error': 'Invalid path'}, 400)
            target = visual_layer.own_file(rel)
            if target.exists(): target.unlink()
            return self.send_json({'ok': True})
        if not self.path.startswith('/api/asset?'): return self.send_error(404)
        rel, target = self.asset_target()
        if not target: return self.send_json({'error': 'Invalid asset path'}, 400)
        if target.exists(): target.unlink()
        return self.send_json({'ok': True})

    def do_PUT(self):
        if self.path.startswith('/api/visual'): return self.visual_put()
        if self.path == '/api/modes/overrides':
            try:
                data = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
                assert isinstance(data, dict)
            except Exception:
                return self.send_json({'error': 'Invalid changes'}, 400)
            modes_data.save_overrides(data)
            return self.send_json({'ok': True, 'saved': time.strftime('%H:%M:%S')})
        if self.path.startswith('/api/portrait?'):  # Replace: the upload, cropped square, in the original's place
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size <= MAX_ASSET: return self.send_json({'error': 'Images must be under 20 MB'}, 400)
            try: modes_data.replace_portrait(self.query('set'), self.query('id'), self.rfile.read(size))
            except ValueError as e: return self.send_json({'error': str(e)}, 400)
            return self.send_json({'ok': True})
        if self.path.startswith('/api/mode-image?'):
            target = self.mode_image()
            size = int(self.headers.get('Content-Length', 0))
            data = self.rfile.read(size) if 0 < size <= MAX_ASSET else b''
            if not target: return self.send_json({'error': 'Invalid image'}, 400)
            if not data or not data.startswith(IMAGE_MAGIC[target.suffix[1:]]):
                return self.send_json({'error': 'Not a PNG, JPEG or WebP image under 20 MB'}, 400)
            target.parent.mkdir(parents=True, exist_ok=True)
            for old in target.parent.glob(target.stem + '.*'): old.unlink()
            target.write_bytes(data)
            return self.send_json({'ok': True, 'path': target.relative_to(ROOT).as_posix()})
        if self.path.startswith('/api/asset?'):
            rel, target = self.asset_target()
            if not target: return self.send_json({'error': 'Invalid asset path'}, 400)
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size <= MAX_ASSET: return self.send_json({'error': 'Images must be under 20 MB'}, 400)
            data = self.rfile.read(size)
            if not data.startswith(IMAGE_MAGIC[target.suffix[1:]]):
                return self.send_json({'error': 'Not a PNG, JPEG or WebP image'}, 400)
            target.parent.mkdir(parents=True, exist_ok=True)
            for old in target.parent.glob(target.stem + '.*'): old.unlink()  # one file per slot, whatever its format
            target.write_bytes(data)
            return self.send_json({'ok': True, 'path': rel, 'bytes': size})
        if self.path != '/api/plan': return self.send_error(404)
        raw = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        try:
            plan = json.loads(raw)
            assert isinstance(plan, dict) and plan.get('version') == 1
        except Exception:
            return self.send_json({'error': 'Invalid plan'}, 400)
        PLAN.parent.mkdir(parents=True, exist_ok=True)
        if PLAN.exists(): shutil.copyfile(PLAN, PLAN.with_suffix('.json.bak'))
        tmp = PLAN.with_suffix('.tmp')
        tmp.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + '\n', encoding='utf8', newline='\n')
        os.replace(tmp, PLAN)
        return self.send_json({'ok': True, 'saved': time.strftime('%H:%M:%S')})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8010)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    handler = functools.partial(Handler, directory=str(HERE / 'static'))
    with http.server.ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        url = f'http://localhost:{args.port}'
        print(f'Campaign planner at {url}  (plan file: {PLAN.relative_to(ROOT)})', flush=True)
        if not args.no_browser: webbrowser.open(url)
        server.serve_forever()


if __name__ == '__main__':
    main()
