"""Product art for the Locals Gauntlet catalogue (user, 2026-12-06: "banner and real products art (maybe from
ygoprodeck)").

Looks up each table's product in YGOPRODeck's set list (https://db.ygoprodeck.com/api/v7/cardsets.php) by its set code
or its name, and saves the set's picture as assets/personal/products/<product slug>.jpg (the slug as in
gauntlet-catalog.js productSlug). The pictures are third-party art, so they are personal assets: the friends build and
the personal APK include them, --public leaves them out. Pictures already saved are kept; --force fetches them again.
Products without a match are listed at the end.

    python -B tools/fetch_product_art.py [--force] [--limit N]
"""
import json
import re
import sys
import time
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/personal/products'
API = 'https://db.ygoprodeck.com/api/v7/cardsets.php'
AGENT = {'User-Agent': 'rogue-duelist-mod/1.0'}
# Products YGOPRODeck lists under another name (checked by hand, 2026-12-06).
ALIASES = {'2018 Mega-Tins and promos': '2018 Mega-Tins'}


def slug(name):
    s = unicodedata.normalize('NFKD', str(name or '').lower())
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def norm(name):
    return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFKD', str(name or '').lower())).strip()


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=30) as r:
        return r.read()


def main():
    force = '--force' in sys.argv
    limit = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else None
    tables = json.loads((ROOT / 'data/gauntlet.json').read_text(encoding='utf8'))['tables']
    sets = json.loads(get(API))
    by_code, by_name = {}, {}
    for s in sets:
        if s.get('set_image'):
            by_code.setdefault(str(s.get('set_code', '')).upper(), s)
            by_name.setdefault(norm(s.get('set_name')), s)
            # "Yu-Gi-Oh! World Championship 2004 prize cards" is the table's "World Championship 2004 prize cards".
            by_name.setdefault(re.sub(r'^yu gi oh ', '', norm(s.get('set_name'))), s)
    OUT.mkdir(parents=True, exist_ok=True)
    done, missing, saved = set(), [], 0
    for t in tables:
        key = slug(t['product'])
        if key in done:
            continue
        done.add(key)
        dest = OUT / f'{key}.jpg'
        if dest.exists() and not force:
            continue
        # A combined product ("Duelist Pack / STON Special Edition") tries each of its parts.
        # The mod's own Custom Structure Decks have no real product. Names come first; a set code is trusted only for the
        # core boosters (side tables reuse a nearby set's code).
        if t['product'].startswith('Custom Structure Deck'):
            missing.append(t['product'])
            continue
        parts = [p.strip() for p in t['product'].split('/') if p.strip()]
        sd = [re.sub(r'\s*Structure Deck$', '', p) for p in parts if p.endswith('Structure Deck')]
        names = [ALIASES.get(t['product'], t['product'])] + parts + [f'{p} Structure Deck' for p in parts] + [f'Structure Deck: {p}' for p in sd]
        hit = next((by_name[norm(n)] for n in names if norm(n) in by_name), None)
        if not hit and t['type'] in ('coreBooster', 'elite'):
            hit = by_code.get(str(t.get('set') or '').upper())
        if not hit:
            missing.append(t['product'])
            continue
        try:
            dest.write_bytes(get(hit['set_image']))
            saved += 1
            print(f"{t['label']}: {t['product']} <- {hit['set_name']}")
        except OSError as e:
            missing.append(f"{t['product']} ({e})")
        time.sleep(0.12)  # YGOPRODeck asks for at most 20 requests a second
        if limit and saved >= limit:
            break
    print(f'{saved} pictures saved to {OUT.relative_to(ROOT)}; {len(missing)} products without a picture:')
    for m in missing:
        print('  ' + m)


if __name__ == '__main__':
    main()
