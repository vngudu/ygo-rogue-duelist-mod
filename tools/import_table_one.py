"""Imports Table One (called King of the Hill in the user's Master Duel mod, YGOmaster-tcg-rogue) as a separate game mode
(user, 2026-11-29: "now build the additional mode: Table One (named King of the Hill in the master duel mod)").

Reads YgoMaster/Data/KingOfTheHill in that repository (the server code is YgoMasterServer/KingOfTheHill.cs) and writes
data/table-one.json:
  formats  GOAT, Edison, HAT and TOSS, each with its 400 characters (fixed decks, deck names from DeckNames*.json) and
           its legal card pool with the format's copy limits ({passcode: copies})
  cards    cards neither the campaign nor the Locals Gauntlet has (data and English text from runtime/expansions/cards.cdb,
           art from the local YGOPRODeck copy; tools/import_gauntlet.py gauntlet_cards). tools/build_android.py bundles them.

Card ids are converted from Master Duel ids to passcodes through YgoMaster/Data/YdkIds.txt (passcode -> Master Duel id),
preferring the passcode the game already uses (alternate artworks have passcodes of their own). Portraits are the
Gauntlet's (assets/gauntlet/portraits/<icon id>.jpg); missing ones are copied from the Gauntlet's RoguePortraits.

Usage: python -B tools/import_table_one.py [path to YGOmaster-tcg-rogue]
"""
import argparse, json, runpy, sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = Path(r'C:\Users\vietn\Documents\Codex\YGOmaster-tcg-rogue')
FORMATS = ('goat', 'edison', 'hat', 'toss')


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def card_mapper(data_dir, mode_files=('gauntlet.json',)):
    """Master Duel card id -> passcode (YdkIds.txt, the Gauntlet's CardManifest.json), preferring a passcode the game
    already has: the campaign's (data/era-cards.json) or an extra mode's (data/<mode_files>). Also returns those known
    passcodes and every card's type. Draft Night (tools/import_draft_night.py) uses it too."""
    candidates = {}
    for line in (data_dir / 'YdkIds.txt').read_text(encoding='utf8').split('\n'):
        p = line.split()
        if len(p) == 2:
            candidates.setdefault(int(p[1]), []).append(int(p[0]))
    manifest = load(data_dir / 'Rogue/DuelMaster/CardManifest.json')
    for c in manifest['cards']:
        if c.get('ygoMasterCardId') and c.get('passcode'):
            candidates.setdefault(c['ygoMasterCardId'], []).insert(0, c['passcode'])

    era_cards = json.loads((ROOT / 'data/era-cards.json').read_text(encoding='utf8'))
    era_ids, era_by_name = {c['id'] for c in era_cards}, {}
    for c in era_cards:
        era_by_name.setdefault(c['name'], c['id'])
    mode_cards = [c for f in mode_files if (ROOT / 'data' / f).exists() for c in json.loads((ROOT / 'data' / f).read_text(encoding='utf8'))['cards']]
    known = era_ids | {c['id'] for c in mode_cards}
    with sqlite3.connect(ROOT / 'runtime/expansions/cards.cdb') as db:
        alias = dict(db.execute('SELECT id, alias FROM datas WHERE alias != 0'))
        cdb_name = dict(db.execute('SELECT id, name FROM texts'))
        types = dict(db.execute('SELECT id, type FROM datas'))
    types.update({c['id']: c['data']['type'] for c in era_cards + mode_cards})

    def pc(ym):
        cands = candidates.get(ym)
        if not cands:
            raise SystemExit(f'Master Duel card id {ym} has no passcode in YdkIds.txt or CardManifest.json')
        for code in cands:
            for x in (code, alias.get(code)):
                if x in known:
                    return x
            if cdb_name.get(code) in era_by_name:
                return era_by_name[cdb_name[code]]
        for code in cands:
            if code in cdb_name:
                return alias.get(code) if alias.get(code) in cdb_name else code
        raise SystemExit(f'Master Duel card id {ym} (passcodes {cands}) is not in cards.cdb')

    return pc, known, types


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('source', nargs='?', default=str(DEFAULT_SOURCE))
    args = ap.parse_args()
    data_dir = Path(args.source) / 'YgoMaster/Data'
    hill = data_dir / 'KingOfTheHill'
    gi = runpy.run_path(str(ROOT / 'tools/import_gauntlet.py'), run_name='table_one')

    pc, known, types = card_mapper(data_dir)

    content = json.loads((ROOT / 'android/web/content.json').read_text(encoding='utf8'))
    game_chars = {}
    chars = content['characters']
    for cid, ch in (chars.items() if isinstance(chars, dict) else enumerate(chars)):
        game_chars.setdefault(ch['name'].lower(), int(cid))

    formats, used, portraits = [], set(), set()
    for fid in FORMATS:
        f = load(hill / f'Formats/{fid}.json')
        names_file = hill / ('DeckNames.json' if fid == 'goat' else f'DeckNames.{fid}.json')
        names = load(names_file) if names_file.exists() else {}
        roster = []
        for c in f['characters']:
            main, extra = [pc(i) for i in c['main']], [pc(i) for i in c['extra']]
            # Main Deck monsters a source list put in the Extra Deck go back to the Main Deck (as in the Gauntlet).
            main += [x for x in extra if not types.get(x, 0) & gi['EXTRA_TYPES']]
            extra = [x for x in extra if types.get(x, 0) & gi['EXTRA_TYPES']]
            e = dict(id=c['id'], name=c['name'], era=c.get('era', ''), portrait=c['iconId'],
                     deck=names.get(c['id'], c.get('deckName', '')), text=c.get('description', ''), main=main, extra=extra)
            if c['name'].lower() in game_chars:
                e['char'] = game_chars[c['name'].lower()]
            roster.append(e)
            used.update(main, extra)
            portraits.add(c['iconId'])
        if len({c['id'] for c in roster}) != len(roster):
            raise SystemExit(f'{fid}: character ids are not distinct')
        pool = {}
        for c in load(hill / f'Pools/{fid}.json')['cards']:
            code = pc(c['id'])
            pool[str(code)] = min(pool.get(str(code), 3), int(c.get('limit', 3)))
        used.update(int(k) for k in pool)
        formats.append(dict(id=fid, name=f['name'], revision=f.get('revision', ''), characters=roster, pool=pool))

    absent = sorted(used - known)
    cards = gi['gauntlet_cards'](absent)
    out = dict(_note='Generated by tools/import_table_one.py from the King of the Hill data; edit the source, not this file.',
               version=1, rules=dict(minMain=40, maxMain=60, maxExtra=15, instant=200, instantCopies=3), formats=formats, cards=cards)
    (ROOT / 'data/table-one.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')

    from PIL import Image
    src = data_dir / 'Rogue/DuelMaster/ClientData/RoguePortraits'
    dst = ROOT / 'assets/gauntlet/portraits'
    lost = []
    for i in sorted(portraits):
        target = dst / f'{i}.jpg'
        if target.exists():
            continue
        f = src / f'{i}.png'
        if not f.exists():
            lost.append(i)
            continue
        im = Image.open(f).convert('RGBA')
        bg = Image.new('RGB', im.size, (20, 18, 16))
        bg.paste(im, mask=im.split()[3])
        bg.save(target, quality=90)
    for f in formats:
        print(f"{f['name']}: {len(f['characters'])} characters, {len(f['pool'])} pool cards")
    print(f'{len(cards)} Table One-only cards (not in the campaign or the Gauntlet)')
    if lost:
        print('portraits not found:', lost)


if __name__ == '__main__':
    main()
