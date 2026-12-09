"""Master Duel's duel coins as coins for the game (user, 2026-11-30: "build the coin option and convert from master
duel"). A personal import: the output goes to assets/personal/coins, which release builds leave out
(tools/build_android.py).

    python tools/convert_md_coins.py

Master Duel keeps one heads picture per coin accessory (duel/timeline/duel/universal/duelcointoss/icon/large/
cointossicon<id>.png) and one tails picture all coins share (icon/medium/cointossicon_tails.png). Each coin becomes
assets/personal/coins/md-<id>/heads.png and tails.png (256 px squares), listed in assets/personal/coins/index.json,
which android/web/duel-coins.js reads for Cosmetics > Coin.

The bundles are found by asset path in Master Duel's LocalData (scanned once into temp/md-coins.json). Needs UnityPy.
"""
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MD = Path(r'C:\Program Files (x86)\Steam\steamapps\common\Yu-Gi-Oh!  Master Duel\LocalData')
SCAN = ROOT / 'temp/md-coins.json'
OUT = ROOT / 'assets/personal/coins'
SIDE = 256
ICONS = 'duel/timeline/duel/universal/duelcointoss/icon/large/'


def scan_one(path):
    import UnityPy
    try:
        env = UnityPy.load(str(path))
        return str(path), [k for k in env.container.keys() if 'coin' in k.lower()]
    except Exception:
        return str(path), []


def bundles():
    if not SCAN.exists():
        files = [p for p in MD.rglob('*') if p.is_file()]
        print('scanning', len(files), 'Master Duel files once ...', flush=True)
        found = {}
        with ProcessPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) - 1)) as ex:
            for path, hits in ex.map(scan_one, files, chunksize=64):
                if hits:
                    found[path] = hits
        SCAN.parent.mkdir(exist_ok=True)
        SCAN.write_text(json.dumps(found, indent=1), encoding='utf8')
    return json.loads(SCAN.read_text(encoding='utf8'))


def image(path, key):
    import UnityPy
    env = UnityPy.load(path)
    for k, obj in env.container.items():
        if k == key:
            return obj.read().image
    return None


def square(im):
    from PIL import Image
    im = im.convert('RGBA')
    bbox = im.getchannel('A').getbbox() or (0, 0, im.width, im.height)  # trim the transparent margin
    im = im.crop(bbox)
    s = max(im.size)
    sq = Image.new('RGBA', (s, s))
    sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    return sq.resize((SIDE, SIDE), Image.LANCZOS)


def main():
    found = bundles()
    by_key = {k: p for p, keys in found.items() for k in keys}
    # The tails icon (medium, 128 px): the large cointex_tails.png is a crop of a texture sheet with a heads coin in it.
    tails_key = next((k for k in by_key if k.endswith(ICONS.replace('/large/', '/medium/') + 'cointossicon_tails.png')), None)
    if not tails_key:
        sys.exit('Master Duel\'s tails picture was not found.')
    tails = square(image(by_key[tails_key], tails_key))
    coins = []
    for key in sorted(by_key):
        m = re.search(re.escape(ICONS) + r'cointossicon(\d+)\.png$', key)
        if not m:
            continue
        im = image(by_key[key], key)
        if im is None:
            continue
        cid = f'md-{m.group(1)}'
        folder = OUT / cid
        folder.mkdir(parents=True, exist_ok=True)
        square(im).save(folder / 'heads.png', optimize=True)
        tails.save(folder / 'tails.png', optimize=True)
        coins.append(dict(id=cid, name=f'Master Duel coin {int(m.group(1)) - 1180000}'))
    (OUT / 'index.json').write_text(json.dumps(dict(
        note='Personal import: Master Duel duel coins (tools/convert_md_coins.py). Not in release builds.', coins=coins),
        indent=1), encoding='utf8')
    print(len(coins), 'coins ->', OUT)


if __name__ == '__main__':
    main()
