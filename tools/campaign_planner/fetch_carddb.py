"""Download YGOPRODeck's card database and keep the cards the game's engine can run.

Raw downloads and the built database go to dependencies/ygoprodeck/ (gitignored):
  cardinfo.json        all cards with sets, release dates and banlist info (API v7, misc=yes)
  cardsets.json        every set with its code and release date
  planner-cards.json   engine-supported cards in the planner's format
  images/small/<id>.jpg  card images, only with --images

A card is engine-supported when its passcode is in android/web/engine-data.json and it has a Lua script in
android/web/scripts.json, or it is a Normal Monster (those need no script). Tokens are left out.

Usage:
  python -B tools/campaign_planner/fetch_carddb.py            download (if missing) and build
  python -B tools/campaign_planner/fetch_carddb.py --refresh  download again
  python -B tools/campaign_planner/fetch_carddb.py --images   also download small card images (slow, ~13k files)
"""
import argparse
import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'dependencies' / 'ygoprodeck'
API = 'https://db.ygoprodeck.com/api/v7'
HEADERS = {'User-Agent': 'campaign-planner/1.0 (local card database tool)'}

TYPE_NORMAL, TYPE_EFFECT, TYPE_FUSION, TYPE_RITUAL, TYPE_TOKEN = 0x10, 0x20, 0x40, 0x80, 0x4000


def fetch(url, path):
    print('Downloading', url, flush=True)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=300) as r:
        data = r.read()
    json.loads(data)  # refuse to save anything that is not JSON
    path.write_bytes(data)
    print(f'  saved {path.relative_to(ROOT)} ({len(data) / 1e6:.1f} MB)')


def supported_ids():
    engine = json.loads((ROOT / 'android/web/engine-data.json').read_text(encoding='utf8'))
    scripts = json.loads((ROOT / 'android/web/scripts.json').read_text(encoding='utf8'))
    ok = {}
    for key, c in engine.items():
        t = c['type']
        if t & TYPE_TOKEN: continue
        normal = t & TYPE_NORMAL and not t & (TYPE_EFFECT | TYPE_FUSION | TYPE_RITUAL)
        if f'c{key}.lua' in scripts or normal: ok[int(key)] = c
    return ok


def build():
    raw = json.loads((OUT / 'cardinfo.json').read_text(encoding='utf8'))['data']
    engine = supported_ids()
    game_local = {p.stem for p in (ROOT / 'assets/cards').glob('*.jpg')}
    game_thumbs = {p.stem for p in (ROOT / 'assets/cards-thumb').glob('*.jpg')}
    images = OUT / 'images' / 'small'
    downloaded = {p.stem for p in images.glob('*.jpg')} if images.exists() else set()
    cards, skipped = [], 0
    for c in raw:
        # YGOPRODeck sometimes lists a card under an alternate artwork's passcode (Dark Magician as 46986420), so match
        # every artwork's passcode and keep one the engine knows: a non-alias entry first (alias entries are alternate
        # artworks), then the listed passcode.
        ids = [c['id']] + [img['id'] for img in c.get('card_images') or [] if img.get('id') != c['id']]
        known = [i for i in ids if i in engine]
        cid = next((i for i in known if not engine[i].get('alias')), known[0] if known else c['id'])
        e = engine.get(cid)
        if not e:
            skipped += 1
            continue
        misc = (c.get('misc_info') or [{}])[0]
        sid = str(cid)
        img = 'thumb' if sid in game_thumbs else 'local' if sid in game_local else 'cached' if sid in downloaded else 'remote'
        level = e.get('level', 0)
        cards.append({
            'id': cid, 'name': c['name'], 'type': e['type'], 'atk': e.get('attack', 0), 'def': e.get('defense', 0),
            'level': level & 0xff, 'scale': e.get('lscale', 0), 'race': int(e.get('race') or 0), 'attribute': e.get('attribute', 0),
            'desc': c.get('desc', ''), 'archetype': c.get('archetype', ''), 'frame': c.get('frameType', ''),
            'tcgDate': misc.get('tcg_date', ''), 'ocgDate': misc.get('ocg_date', ''), 'formats': misc.get('formats', []),
            'banlist': c.get('banlist_info') or {},
            'sets': [[s.get('set_code', ''), s.get('set_name', ''), s.get('set_rarity_code') or s.get('set_rarity', '')] for s in c.get('card_sets') or []],
            'img': img,
        })
    cards.sort(key=lambda x: x['name'])
    sets = json.loads((OUT / 'cardsets.json').read_text(encoding='utf8')) if (OUT / 'cardsets.json').exists() else []
    out = {'source': 'YGOPRODeck API v7', 'downloaded': time.strftime('%Y-%m-%d', time.localtime((OUT / 'cardinfo.json').stat().st_mtime)),
           'engineSupported': len(engine), 'cards': cards, 'sets': sets}
    (OUT / 'planner-cards.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    missing = len(set(engine) - {c['id'] for c in cards})
    print(f'Built planner-cards.json: {len(cards)} engine-supported cards ({skipped} YGOPRODeck cards the engine cannot run, '
          f'{missing} engine IDs not on YGOPRODeck: custom, pre-errata or alternate versions), {len(sets)} sets')


def download_images(limit_per_second=15):
    raw = json.loads((OUT / 'planner-cards.json').read_text(encoding='utf8'))['cards']
    folder = OUT / 'images' / 'small'
    folder.mkdir(parents=True, exist_ok=True)
    todo = [c['id'] for c in raw if c['img'] == 'remote' and not (folder / f"{c['id']}.jpg").exists()]
    print(f'Downloading {len(todo)} images (YGOPRODeck allows 20 requests per second)', flush=True)
    for n, cid in enumerate(todo, 1):
        req = urllib.request.Request(f'https://images.ygoprodeck.com/images/cards_small/{cid}.jpg', headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if data[:3] == b'\xff\xd8\xff': (folder / f'{cid}.jpg').write_bytes(data)
        except Exception as e:
            print('  failed', cid, e)
        if n % 500 == 0: print(f'  {n}/{len(todo)}', flush=True)
        time.sleep(1 / limit_per_second)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--refresh', action='store_true', help='download the card data again')
    parser.add_argument('--images', action='store_true', help='also download small card images')
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if args.refresh or not (OUT / 'cardinfo.json').exists():
        fetch(f'{API}/cardinfo.php?misc=yes', OUT / 'cardinfo.json')
        time.sleep(1)
    if args.refresh or not (OUT / 'cardsets.json').exists():
        fetch(f'{API}/cardsets.php', OUT / 'cardsets.json')
    build()
    if args.images:
        download_images()
        build()  # mark the downloaded images


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
