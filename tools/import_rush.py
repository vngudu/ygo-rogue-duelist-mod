"""Rush Duel cards for the extra modes (user, 2026-11-30: "for draft night and table one, I want Rush as additional era.
they will need rush rules ... we'll use cards, that are already supported").

    python tools/import_rush.py            card data -> data/rush-cards.json
    python tools/import_rush.py --images   also fetches missing card art (YGOPRODeck, like every other card)

Source: runtime/expansions/cards-rush.cdb (EDOPro's Rush cards) and runtime/script/rush (their scripts). A card is
"supported" when it has a script there or is a Normal Monster (needs none), is no token, and is not listed in
data/rush-cards.json "broken" (cards whose script fails in the bundled engine; tools/probe_rush.mjs finds them).
The entries use the mode-card format (data/gauntlet.json "cards"): tools/build_android.py adds their engine data and
scripts to the web build.
"""
import json
import sqlite3
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CDB = ROOT / 'runtime/expansions/cards-rush.cdb'
SCRIPTS = ROOT / 'runtime/script/rush'
OUT = ROOT / 'data/rush-cards.json'
SMALL = ROOT / 'dependencies/ygoprodeck/images/small'
RACES = {0x1: 'Warrior', 0x2: 'Spellcaster', 0x4: 'Fairy', 0x8: 'Fiend', 0x10: 'Zombie', 0x20: 'Machine', 0x40: 'Aqua',
         0x80: 'Pyro', 0x100: 'Rock', 0x200: 'Winged Beast', 0x400: 'Plant', 0x800: 'Insect', 0x1000: 'Thunder',
         0x2000: 'Dragon', 0x4000: 'Beast', 0x8000: 'Beast-Warrior', 0x10000: 'Dinosaur', 0x20000: 'Fish',
         0x40000: 'Sea Serpent', 0x80000: 'Reptile', 0x100000: 'Psychic', 0x200000: 'Divine-Beast',
         0x400000: 'Creator God', 0x800000: 'Wyrm', 0x1000000: 'Cyberse', 0x2000000: 'Cyborg',
         0x4000000: 'Magical Knight', 0x8000000: 'High Dragon', 0x10000000: 'Omega Psychic', 0x20000000: 'Celestial Warrior',
         0x40000000: 'Galaxy'}
ATTRIBUTES = {1: 'EARTH', 2: 'WATER', 4: 'FIRE', 8: 'WIND', 16: 'LIGHT', 32: 'DARK', 64: 'DIVINE'}
LEGEND = 0x400  # ot: Rush Legend cards (one per deck)


def kind(typ):
    if typ & 1:
        if typ & 0x40:
            return 'Fusion Monster'
        if typ & 0x80:
            return 'Ritual Effect Monster' if typ & 0x20 else 'Ritual Monster'
        return 'Effect Monster' if typ & 0x20 else 'Normal Monster'
    if typ & 2:
        return 'Spell Card'
    return 'Trap Card'


def spell_race(typ):
    if typ & 2:
        return 'Field' if typ & 0x80000 else 'Equip' if typ & 0x40000 else 'Continuous' if typ & 0x20000 else \
            'Quick-Play' if typ & 0x10000 else 'Ritual' if typ & 0x80 else 'Normal'
    return 'Counter' if typ & 0x100000 else 'Continuous' if typ & 0x20000 else 'Normal'


def cards(broken=()):
    out = []
    with sqlite3.connect(CDB) as db:
        for row in db.execute('select d.*, t.* from datas d join texts t on t.id = d.id order by d.id'):
            cid, ot, alias, setcode, typ, atk, defense, level, race, attr, cat = row[:11]
            txt = row[11:]
            if typ & 0x4000 or cid in broken:  # tokens; scripts that fail
                continue
            scripted = (SCRIPTS / f'c{cid}.lua').exists()
            normal = typ & 1 and not typ & 0x20 and not typ & 0x40 and not typ & 0x80
            if not scripted and not normal:
                continue
            monster = typ & 1
            out.append(dict(id=cid, name=txt[1], desc=(txt[2] or '').replace('\r\n', '\n'), type=kind(typ),
                            race=RACES.get(race, 'Normal') if monster else spell_race(typ), attribute=ATTRIBUTES.get(attr, ''),
                            level=level & 255, atk=atk if monster else 0, defense=defense if monster else 0, date='', sets=[],
                            image=f'https://images.ygoprodeck.com/images/cards/{cid}.jpg', rush=True, legend=bool(ot & LEGEND),
                            data=dict(code=cid, alias=alias, setcodes=[(setcode >> n) & 65535 for n in (0, 16, 32, 48) if (setcode >> n) & 65535],
                                      type=typ, level=level & 255, attribute=attr, race=str(race), attack=atk if monster else 0,
                                      defense=defense if monster else 0, lscale=0, rscale=0, link_marker=0),
                            strings=[s or '' for s in txt[3:19]], script=scripted))
    return out


def fetch_images(entries):
    """Card art like the other mode cards: assets/cards/<id>.jpg at 288x420, the download kept in SMALL."""
    from PIL import Image
    SMALL.mkdir(parents=True, exist_ok=True)
    missing = [c for c in entries if not (ROOT / 'assets/cards' / f"{c['id']}.jpg").exists()]
    print(len(missing), 'images to fetch', flush=True)
    failed = []
    for i, c in enumerate(missing):
        src = SMALL / f"{c['id']}.jpg"
        if not src.exists():
            # YGOPRODeck first (the source of every other card's art); it lacks most Rush cards (2026-11-30: 1,980 of
            # 2,670 missing), so EDOPro's own picture server, which EDOPro downloads its card art from, fills in.
            error = None
            for url in (f"https://images.ygoprodeck.com/images/cards_small/{c['id']}.jpg", f"https://pics.projectignis.org:2096/pics/{c['id']}.jpg"):
                try:
                    req = urllib.request.Request(url, headers={'User-Agent': 'rogue-duelist-importer'})
                    src.write_bytes(urllib.request.urlopen(req, timeout=30).read())
                    error = None
                    break
                except Exception as e:
                    error = str(e)
                finally:
                    time.sleep(0.25)  # gentle on both servers
            if error:
                failed.append((c['id'], error))
                continue
        Image.open(src).convert('RGB').resize((288, 420), Image.LANCZOS).save(ROOT / 'assets/cards' / f"{c['id']}.jpg", quality=90)
        if i % 200 == 0:
            print(i, 'done', flush=True)
    print(len(missing) - len(failed), 'images saved,', len(failed), 'failed', failed[:5], flush=True)
    return failed


def main():
    old = json.loads(OUT.read_text(encoding='utf8')) if OUT.exists() else {}
    broken = set(old.get('broken', []))
    entries = cards(broken)
    no_art = []
    if '--images' in sys.argv:
        no_art = [cid for cid, _ in fetch_images(entries)]
        entries = [c for c in entries if c['id'] not in no_art]
    OUT.write_text(json.dumps(dict(note='Rush Duel cards (tools/import_rush.py). "broken": scripts that fail in the bundled engine.',
                                   broken=sorted(broken), cards=entries), ensure_ascii=False, indent=0), encoding='utf8')
    print(len(entries), 'Rush cards', f'({sum(c["script"] for c in entries)} with scripts, {sum(c["legend"] for c in entries)} Legends)')


if __name__ == '__main__':
    main()
