"""Imports Draft Night (called Quick Draft in the user's Master Duel mod, YGOmaster-tcg-rogue) as a separate game mode
(user, 2026-11-29: "ok, now implement draft night as additional mode").

Reads YgoMaster/Data/QuickDraft/Cubes in that repository (the server code is YgoMasterServer/QuickDraft.cs) and writes
data/draft-night.json:
  cubes  Duelist Kingdom, Goat, Perfect Circle, Edison, HAT, Duelist Alliance and TOSS: each with its cards (passcode,
         copies in the cube, Extra Deck or not, pick-count band for the offers), its draft size (Main target, Extra
         rounds) and its opponents (portrait, deck built from cube cards, deck idea)
  cards  cards neither the campaign, the Gauntlet nor Table One has (tools/import_gauntlet.py gauntlet_cards)

Cube cards carry their passcodes; opponent decks are Master Duel ids, converted through the cube's own cards and else
through tools/import_table_one.py card_mapper. Portraits are the Gauntlet's (assets/gauntlet/portraits/<icon id>.jpg).

Usage: python -B tools/import_draft_night.py [path to YGOmaster-tcg-rogue]
"""
import argparse, json, runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = Path(r'C:\Users\vietn\Documents\Codex\YGOmaster-tcg-rogue')
ORDER = ('duelist-kingdom', 'goat', 'perfect-circle', 'edison', 'hat', 'duelist-alliance', 'toss')


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def add_deck_names(cubes, cards):
    """Each opponent's deck name (tools/deck_names.py; user, 2026-11-29): a title from its signature card or its theme,
    since the source only notes how the deck was adapted. cards: Draft Night's own card records, for cards the other modes don't have."""
    import sys
    sys.path.insert(0, str(ROOT))
    sys.path.insert(0, str(ROOT / 'tools'))
    import table_one
    from deck_names import deck_theme, creative_name
    own = {c['id']: c for c in cards}
    card = lambda cid: table_one._card(cid) or own.get(int(cid))
    for cb in cubes:
        taken = set()
        for o in cb['opponents']:
            anchor = (card(o['signature'][0]) or {}).get('name', '') if o.get('signature') else ''
            o['deck'] = creative_name(deck_theme(o['main'] + o['extra'], card), anchor, f"{cb['id']}:{o['id']}", taken)
            taken.add(o['deck'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('source', nargs='?', default=str(DEFAULT_SOURCE))
    args = ap.parse_args()
    data_dir = Path(args.source) / 'YgoMaster/Data'
    gi = runpy.run_path(str(ROOT / 'tools/import_gauntlet.py'), run_name='draft_night')
    t1 = runpy.run_path(str(ROOT / 'tools/import_table_one.py'), run_name='draft_night')
    pc, known, types = t1['card_mapper'](data_dir, ('gauntlet.json', 'table-one.json'))
    content = json.loads((ROOT / 'android/web/content.json').read_text(encoding='utf8'))
    game_chars = {}
    chars = content['characters']
    for cid, ch in (chars.items() if isinstance(chars, dict) else enumerate(chars)):
        game_chars.setdefault(ch['name'].lower(), int(cid))

    cubes, used, portraits = [], set(), set()
    for cid in ORDER:
        src = load(data_dir / f'QuickDraft/Cubes/{cid}.json')
        by_md = {}
        cards = {}
        for c in src['cards']:
            code = c.get('passcode') or pc(c['id'])
            # Alternate artworks: the passcode the game already uses.
            if code not in known:
                try:
                    alt = pc(c['id'])
                    code = alt if alt in known else code
                except SystemExit:
                    pass
            by_md[c['id']] = code
            e = cards.get(code)
            if e:  # two Master Duel entries of one card: their copies add up (still at most three in a draft)
                e['copies'] += int(c.get('copies', 1))
                continue
            cards[code] = dict(id=code, copies=int(c.get('copies', 1)), band=str(c.get('band') or 'unranked'), pick=c.get('pickCount'))
            if types.get(code, 0) & gi['EXTRA_TYPES']:
                cards[code]['extra'] = 1
        opponents = []
        for o in src['opponents']:
            main = [by_md.get(i) or pc(i) for i in o['main']]
            extra = [by_md.get(i) or pc(i) for i in o['extra']]
            main += [x for x in extra if not types.get(x, 0) & gi['EXTRA_TYPES']]
            extra = [x for x in extra if types.get(x, 0) & gi['EXTRA_TYPES']]
            e = dict(id=o['id'], name=o['name'], portrait=o['iconId'], idea=o.get('deckBasis', ''), main=main, extra=extra,
                     signature=[by_md.get(i) or pc(i) for i in o.get('signatureCards', [])][:4])
            if o['name'].lower() in game_chars:
                e['char'] = game_chars[o['name'].lower()]
            opponents.append(e)
            used.update(main, extra)
            portraits.add(o['iconId'])
        used.update(cards)
        cubes.append(dict(id=cid, name=src['name'], revision=src.get('revision', ''), mainTarget=int(src.get('mainTarget', 42)),
                          extraRounds=int(src.get('extraRounds', 0)), cards=sorted(cards.values(), key=lambda c: c['id']), opponents=opponents))

    absent = sorted(used - known)
    new_cards = gi['gauntlet_cards'](absent)
    add_deck_names(cubes, new_cards)
    out = dict(_note='Generated by tools/import_draft_night.py from the Quick Draft cubes; edit the source, not this file.',
               version=1, rules=dict(offer=5, keep=3, minMain=40), cubes=cubes, cards=new_cards)
    (ROOT / 'data/draft-night.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')

    from PIL import Image
    src_dir = data_dir / 'Rogue/DuelMaster/ClientData/RoguePortraits'
    dst = ROOT / 'assets/gauntlet/portraits'
    lost = []
    for i in sorted(portraits):
        target = dst / f'{i}.jpg'
        if target.exists():
            continue
        f = src_dir / f'{i}.png'
        if not f.exists():
            lost.append(i)
            continue
        im = Image.open(f).convert('RGBA')
        bg = Image.new('RGB', im.size, (20, 18, 16))
        bg.paste(im, mask=im.split()[3])
        bg.save(target, quality=90)
    for c in cubes:
        print(f"{c['name']}: {len(c['cards'])} cards ({sum(1 for x in c['cards'] if x.get('extra'))} Extra), {len(c['opponents'])} opponents, "
              f"{c['mainTarget']} Main picks, {c['extraRounds']} Extra rounds")
    print(f'{len(new_cards)} Draft Night-only cards (not in the campaign, the Gauntlet or Table One)')
    if lost:
        print('portraits not found:', lost)


if __name__ == '__main__':
    main()
