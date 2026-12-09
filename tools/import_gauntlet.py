"""Imports Locals Gauntlet (the user's Master Duel mod, YGOmaster-tcg-rogue) as a separate game mode (user, 2026-11-28:
"instead of changing the existing mode, we can just add modes ... first thing to do would be locals gauntlet").

Reads the Gauntlet's own data (Data/Rogue/DuelMaster in that repository) and writes:
  data/gauntlet.json                 tables, opponent decks, rewards, starters and banlists, with EDOPro passcodes
  assets/gauntlet/portraits/<id>.jpg opponent portraits (Master Duel icons, keyed by icon id)

Only levels 1..MAX_LEVEL are imported (user: "Levels 1-15 first", then 16-26 before Synchro). Card ids are converted from Master Duel ids to
passcodes through the Gauntlet's CardManifest.json. The rules that use this data are in gauntlet.py.

Cards the campaign does not have (for levels 1-15, the 46 cards of The Lost Millennium, June 2005) become
Gauntlet-only cards: their entries go into gauntlet.json "cards" (data and English text from runtime/expansions/cards.cdb,
like tools/add_nov23_toon_cards.py) and their art into assets/cards from the local YGOPRODeck copy. They are not added
to data/era-cards.json: that list feeds the campaign's relic themes and catalogs (tried 2026-11-28; it changed
data/relic-theme-cards.json), so the campaign never sees these cards. tools/build_android.py bundles their engine
data and scripts.

Usage: python -B tools/import_gauntlet.py [path to YGOmaster-tcg-rogue] [--max-level 75]
"""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = Path(r'C:\Users\vietn\Documents\Codex\YGOmaster-tcg-rogue')


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def fix_text(s):
    # Some Gauntlet labels were saved through a wrong code page ("â€”" for an em dash).
    if not isinstance(s, str):
        return s
    try:
        if 'â' in s or 'Ã' in s:
            return s.encode('cp1252').decode('utf8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        pass
    return s


def placeholder(target, name):
    """A plain dark card with the name, for a card whose art is not in the local YGOPRODeck copy."""
    from PIL import Image, ImageDraw
    import textwrap
    im = Image.new('RGB', (288, 420), (32, 28, 40))
    d = ImageDraw.Draw(im)
    d.rectangle((10, 10, 277, 409), outline=(190, 150, 90), width=3)
    d.rectangle((30, 70, 257, 297), fill=(52, 46, 64))
    for n, line in enumerate(textwrap.wrap(name, 22)):
        d.text((144, 330 + n * 16), line, fill=(240, 220, 180), anchor='mm')
    im.save(target, quality=90)


# Fusion, Synchro, Xyz and Link Monsters: the Extra Deck (gauntlet.py EXTRA_TYPES).
EXTRA_TYPES = 0x40 | 0x2000 | 0x800000 | 0x4000000


def gauntlet_cards(ids):
    """Card entries in the game's format (data/era-cards.json) for cards only the Gauntlet uses, with their art."""
    import runpy, sqlite3
    from PIL import Image
    toon = runpy.run_path(str(ROOT / 'tools/add_nov23_toon_cards.py'), run_name='gauntlet')
    spell_race, ATTRIBUTES = toon['spell_race'], toon['ATTRIBUTES']
    # The Toon tool's table stops at Reptile; later eras add these.
    RACES = {**toon['RACES'], 0x100000: 'Psychic', 0x200000: 'Divine-Beast', 0x400000: 'Creator God', 0x800000: 'Wyrm', 0x1000000: 'Cyberse'}

    def kind(typ):
        # The game's names (data/era-cards.json); Synchro, Tuner, Pendulum and Link as YGOPRODeck writes them.
        if typ & 0x4000000:
            return 'Link Monster'
        if typ & 0x1000000:
            base = 'Pendulum Normal Monster' if typ & 0x10 else 'Pendulum Tuner Effect Monster' if typ & 0x1000 else 'Pendulum Effect Monster'
            if typ & 0x40:
                return 'Pendulum Effect Fusion Monster'
            if typ & 0x2000:
                return 'Synchro Pendulum Effect Monster'
            if typ & 0x800000:
                return 'XYZ Pendulum Effect Monster'
            return base
        if typ & 0x800000:
            return 'XYZ Monster'
        if typ & 0x2000:
            return 'Synchro Tuner Monster' if typ & 0x1000 else 'Synchro Monster'
        if typ & 0x1000:
            return 'Normal Tuner Monster' if typ & 0x10 else 'Tuner Monster'
        return toon['kind'](typ)
    info = json.loads((ROOT / 'dependencies/ygoprodeck/cardinfo.json').read_text(encoding='utf8'))
    info = {c['id']: c for c in info.get('data', info)}
    set_dates = {s['set_name']: s.get('tcg_date', '') for s in json.loads((ROOT / 'dependencies/ygoprodeck/cardsets.json').read_text(encoding='utf8'))}
    out = []
    with sqlite3.connect(ROOT / 'runtime/expansions/cards.cdb') as db:
        for cid in ids:
            row = db.execute('select * from datas where id=?', (cid,)).fetchone()
            if not row:
                raise SystemExit(f'{cid} is not in cards.cdb')
            _, ot, alias, setcode, typ, atk, defense, level, race, attr, cat = row
            txt = db.execute('select * from texts where id=?', (cid,)).fetchone()
            monster = typ & 1
            link = typ & 0x4000000
            markers, defense = (defense, 0) if link else (0, defense)
            dates = sorted(d for d in (set_dates.get(s['set_name']) for s in info.get(cid, {}).get('card_sets', [])) if d)
            out.append(dict(id=cid, name=txt[1], desc=txt[2].replace('\r\n', '\n'), type=kind(typ),
                            race=RACES.get(race, 'Normal') if monster else spell_race(typ), attribute=ATTRIBUTES.get(attr, ''),
                            level=level & 255, atk=atk if monster else 0, defense=defense if monster else 0, date=dates[0] if dates else '', sets=[],
                            image=f'https://images.ygoprodeck.com/images/cards/{cid}.jpg',
                            data=dict(code=cid, alias=alias, setcodes=[(setcode >> n) & 65535 for n in (0, 16, 32, 48) if (setcode >> n) & 65535],
                                      type=typ, level=level & 255, attribute=attr, race=str(race), attack=atk if monster else 0,
                                      defense=defense if monster else 0, lscale=(level >> 24) & 255, rscale=(level >> 16) & 255, link_marker=markers),
                            strings=[s or '' for s in txt[3:19]]))
            target = ROOT / 'assets/cards' / f'{cid}.jpg'
            if not target.exists():
                art = ROOT / 'dependencies/ygoprodeck/images/small' / f'{cid}.jpg'
                if art.exists():
                    Image.open(art).convert('RGB').resize((288, 420), Image.LANCZOS).save(target, quality=90)
                else:
                    placeholder(target, txt[1])
                    print(f'No art for {cid} {txt[1]}: placeholder drawn. Put {cid}.jpg in dependencies/ygoprodeck/images/small, '
                          f'delete assets/cards/{cid}.jpg and import again.')
    return out


def order_tables(tables):
    """Within each level the elite table comes last and the labels follow that order (user, 2026-11-29: "the elite table
    is always last ... Magicians force elite will become 8-G"): Table 8-A, 8-B, ... with the elite as the level's last letter."""
    out = []
    for lv in sorted({t['level'] for t in tables}):
        row = [t for t in tables if t['level'] == lv]
        row = [t for t in row if t['type'] != 'elite'] + [t for t in row if t['type'] == 'elite']
        for i, t in enumerate(row):
            t['label'] = f"Table {lv}-{chr(65 + i)}"
        out += row
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('source', nargs='?', default=str(DEFAULT_SOURCE))
    # 75: the last level of the Master Duel mod. Synchro, Xyz, Pendulum and Link work (2026-11-29:
    # android/test_gauntlet_synchro.mjs, test_gauntlet_xyz.mjs, test_gauntlet_pendulum.mjs, test_gauntlet_link.mjs).
    ap.add_argument('--max-level', type=int, default=75)
    args = ap.parse_args()
    data_dir = Path(args.source) / 'YgoMaster/Data'
    gate_dir = data_dir / 'Rogue/DuelMaster'
    max_level = args.max_level

    manifest = load(gate_dir / 'CardManifest.json')
    gate = load(gate_dir / 'Gate.json')
    pools = {p['id']: p for p in load(gate_dir / 'OpponentPools.json')['pools']}
    choices = {c['id']: c for c in load(gate_dir / 'RewardChoices.json')['choices']}
    side_pools = {p['id']: p for p in load(gate_dir / 'SideRewardPools.json')['pools']}
    starters = load(gate_dir / 'StarterPools.json')['pools']
    rules = load(gate_dir / 'EditorRules.json')

    ym2pc, name2pc, cards_by_product = {}, {}, {}
    for c in manifest['cards']:
        if not c.get('ygoMasterCardId') or not c.get('passcode'):
            continue
        ym2pc.setdefault(c['ygoMasterCardId'], c['passcode'])
        name2pc.setdefault(c['name'], c['passcode'])
        cards_by_product.setdefault(c['productId'], []).append(c)

    # Alternate artworks have passcodes of their own (Blue-Eyes 89631140 next to 89631139): use the game's card.
    import sqlite3
    era_cards = json.loads((ROOT / 'data/era-cards.json').read_text(encoding='utf8'))
    era_ids, era_by_name = {c['id'] for c in era_cards}, {}
    for c in era_cards:
        era_by_name.setdefault(c['name'], c['id'])
    with sqlite3.connect(ROOT / 'runtime/expansions/cards.cdb') as db:
        alias = dict(db.execute('SELECT id, alias FROM datas WHERE alias != 0'))
        cdb_name = dict(db.execute('SELECT id, name FROM texts'))
    pc_name = {c['passcode']: c['name'] for c in manifest['cards'] if c.get('passcode')}

    def canonical(code):
        if code in era_ids:
            return code
        if alias.get(code) in era_ids:
            return alias[code]
        for nm in (cdb_name.get(code), pc_name.get(code)):
            if nm in era_by_name:
                return era_by_name[nm]
        return alias.get(code) or code

    for c in manifest['cards']:
        if c.get('passcode'):
            c['passcode'] = canonical(c['passcode'])
    ym2pc = {k: canonical(v) for k, v in ym2pc.items()}
    name2pc = {k: canonical(v) for k, v in name2pc.items()}

    def pc(ym):
        if ym not in ym2pc:
            raise SystemExit(f'Master Duel card id {ym} has no passcode in CardManifest.json')
        return ym2pc[ym]

    nodes = [n for n in gate['nodes'] if n.get('progressionLevel', 99) <= max_level]
    keep_ids = {n['id'] for n in nodes}

    # ---- Products used by rewards: booster sheets and side pools ----
    def product_card(c):
        out = dict(id=c['passcode'], r=c.get('printRarity') or 'common')
        if c.get('featuredSheets'):
            out['s'] = c['featuredSheets']
        if c.get('sharedPoolEligible'):
            out['shared'] = 1
        if c.get('maxCopiesPerRun', 2) != 2:
            out['max'] = c['maxCopiesPerRun']
        if c.get('specialHandling'):
            out['special'] = c['specialHandling']
        return out

    def product_cards(pid):
        seen, out = set(), []
        for c in cards_by_product.get(pid, []):
            if c['passcode'] in seen:
                continue
            seen.add(c['passcode'])
            out.append(product_card(c))
        return out

    products, boosters, sides = {}, {}, {}
    for n in nodes:
        if 'rewardChoiceId' in n:
            ch = choices[n['rewardChoiceId']]
            boosters[ch['id']] = dict(pack=ch['packId'], offers=ch.get('offerCount', 3), boosters=ch.get('boosterCount', 1),
                                      keep=rules.get('entryKeep', ch.get('keepCount', 4)),
                                      focus=[dict(id=s['id'], label=fix_text(s['label']), sheet=s['cardPoolId']) for s in ch['subSets']],
                                      jackpots=[dict(id=j['id'], chance=j['chance'], slots=j['replaceSlots'],
                                                     cards=[pc(i) for i in j['fixedCardIds']], text=j.get('description', ''))
                                                for j in ch.get('jackpots', [])])
            products[ch['packId']] = product_cards(ch['packId'])
        if 'sideRewardPoolId' in n:
            p = side_pools[n['sideRewardPoolId']]
            fixed = [name2pc[x] for x in p.get('fixedCards', []) if x in name2pc]
            pids = [p['sourceProductId']] if p.get('sourceProductId') else []
            pids += p.get('fallbackProductIds', [])
            if p.get('fixedCards') and p.get('fallbackProductIds') and p.get('sourceProductId') in pids:
                pids.remove(p['sourceProductId'])
            allowed = set(p['allowedCardNames']) if 'allowedCardNames' in p else None
            preferred = set(p.get('strategyCandidates', [])) | set(p.get('signatureCandidates', [])) | set(p.get('fallbackCandidates', []))
            seen, pool = set(), []
            for pid in pids:
                for c in cards_by_product.get(pid, []):
                    if c['passcode'] in seen or (allowed is not None and c['name'] not in allowed):
                        continue
                    seen.add(c['passcode'])
                    e = dict(id=c['passcode'])
                    if c.get('maxCopiesPerRun', 2) != 2:
                        e['max'] = c['maxCopiesPerRun']
                    if c['name'] in preferred:
                        e['pref'] = 1
                    pool.append(e)
            if not pool and not fixed:
                raise SystemExit(f'side pool {p["id"]} has no cards')
            sides[p['id']] = dict(label=fix_text(p.get('label', p['id'])), grant=p['grantCount'], keep=rules.get('sideKeep', p.get('keepCount', 4)),
                                  fixed=fixed, cards=pool, text=fix_text(p.get('drawRule', '')))
    for n in nodes:
        r = n.get('reward')
        if r and r.get('kind') == 'rogueShopAllowance':
            for pid in r['allowedPackIds']:
                ch = next(c for c in choices.values() if c['packId'] == pid)
                if ch['id'] not in boosters:
                    raise SystemExit(f'elite pack {pid} has no booster choice in levels 1-{max_level}')
    products.setdefault('LOB', product_cards('LOB'))

    # ---- Opponent decks ----
    dialog_dir = gate_dir / 'ClientData/LinkEvolution/dialog'

    def dialog_text(name):
        f = dialog_dir / name
        if not name or not f.exists():
            return ''
        lines = [fix_text(s.get('text', '')) for s in load(f).get('script', []) if s.get('pos') in ('LEFT', 'RIGHT', 'CENTER') and s.get('text')]
        return ' '.join(lines)

    def deck_lists(file):
        d = load(gate_dir / file)
        return [pc(i) for i in d.get('m', {}).get('ids', [])], [pc(i) for i in d.get('e', {}).get('ids', [])]

    game_chars = {}
    content = json.loads((ROOT / 'android/web/content.json').read_text(encoding='utf8'))
    content_chars, content_cards = content['characters'], content['cards']
    for cid, ch in (content_chars.items() if isinstance(content_chars, dict) else enumerate(content_chars)):
        game_chars.setdefault(ch['name'].lower(), int(cid))

    decks, portraits = {}, set()
    for n in nodes:
        pool = pools.get(n['opponentPoolId'])
        if not pool:
            raise SystemExit(f'table {n["id"]} has no opponent pool {n["opponentPoolId"]}')
        for d in pool['decks']:
            if d['id'] in decks:
                continue
            main, extra = deck_lists(d['deckFile'])
            e = dict(name=fix_text(d.get('name', d['id'])), character=fix_text(d.get('character', '')), concept=fix_text(d.get('deckConcept', '')),
                     tier=d.get('powerTier', ''), portrait=d.get('iconId'), intro=dialog_text(d.get('dialogIntro')),
                     retry=[t for t in (dialog_text(x) for x in d.get('dialogRematches', [])) if t], main=main, extra=extra)
            if e['character'].lower() in game_chars:
                e['char'] = game_chars[e['character'].lower()]
            decks[d['id']] = e
            if d.get('iconId'):
                portraits.add(d['iconId'])

    # ---- Tables ----
    tables = []
    for n in nodes:
        t = dict(id=n['id'], label=n.get('tableLabel') or n['name'], level=n['progressionLevel'], type=n['type'],
                 product=fix_text(n.get('productName', '')), set=n.get('setCode'), date=n.get('releaseDate'),
                 history=fix_text(n.get('history', '')), banlist=n['regulationName'],
                 requires=[x for x in n.get('requires', []) if x in keep_ids], next=[x for x in n.get('next', []) if x in keep_ids],
                 opponents=[d['id'] for d in pools[n['opponentPoolId']]['decks']])
        if 'rewardChoiceId' in n:
            t['reward'] = dict(kind='booster', choice=n['rewardChoiceId'])
        elif 'sideRewardPoolId' in n:
            t['reward'] = dict(kind='side', pool=n['sideRewardPoolId'])
        elif n.get('reward', {}).get('kind') == 'rogueShopAllowance':
            r = n['reward']
            ch = next(c for c in choices.values() if c['packId'] == r['allowedPackIds'][0])
            t['reward'] = dict(kind='elite', choice=ch['id'], boosters=r['boosterEquivalent'], keep=rules.get('eliteKeep', r.get('keepCount', 10)))
        if n['progressionLevel'] == max_level and n['type'] == 'elite':
            t['goal'] = True
        # Product art (2026-11-29): the node banner of the Master Duel mod, copied below as assets/gauntlet/banners/<id>.jpg.
        if (gate_dir / f"ClientData/SoloNodeBanners/{n.get('soloChapterId')}.png").exists():
            t['art'] = True
        tables.append(t)
    if not any(t.get('goal') for t in tables):
        raise SystemExit(f'no elite table at level {max_level}')
    tables = order_tables(tables)

    # ---- Banlists: name -> {passcode: copies}; cards not listed may be played three times ----
    banlists = {}
    wanted = {t['banlist'] for t in tables} | {gate['start']['regulationName']}
    for f in sorted((data_dir / 'Regulation.d').glob('RogueTcg*.json')):
        reg = load(f)
        if reg.get('name') not in wanted:
            continue
        limits = {}
        for tier, ids in reg.get('banlist', {}).items():
            n_copies = int(tier[1:])
            if n_copies >= 3:
                continue
            for i in ids:
                limits[str(pc(i))] = n_copies
        banlists[reg['name']] = limits
    missing = wanted - set(banlists)
    if missing:
        raise SystemExit(f'banlists not found: {sorted(missing)}')

    # ---- Starters ----
    out_starters = []
    for s in starters:
        if s.get('mode') != 'fixed':
            continue
        main, extra = deck_lists(s['deckFile'])
        out_starters.append(dict(id=s['id'], label=fix_text(s['label']), text=fix_text(s.get('description', '')), main=main, extra=extra,
                                 reserve=s.get('reserveCount', 30), slots=[dict(count=x['count'], rarities=x['rarities']) for x in s.get('reserveSlots', [])],
                                 exclude=[name2pc[x] for x in s.get('reserveExcludedCards', []) if x in name2pc],
                                 prefer=[name2pc[x] for x in s.get('reservePreferredCards', []) if x in name2pc]))

    # ---- Cards the game does not have yet ----
    era = era_ids
    used = set()
    for d in decks.values():
        used.update(d['main'], d['extra'])
    for s in out_starters:
        used.update(s['main'], s['extra'])
    for p in products.values():
        used.update(c['id'] for c in p)
    for s in sides.values():
        used.update(s['fixed'], (c['id'] for c in s['cards']))
    absent = sorted(used - era)
    extra_cards = gauntlet_cards(absent)
    # A few source decks list a Main Deck monster in the Extra Deck (Neo-Spacian Aqua Dolphin, Gemini Elf): it goes to
    # the Main Deck. (Four list a Fusion Monster in the Main Deck; the duel engine already deals those to the Extra Deck.)
    types = {c['id']: c['data']['type'] for c in content_cards + extra_cards}
    for d in list(decks.values()) + out_starters:
        d['main'] = d['main'] + [c for c in d['extra'] if not types.get(c, 0) & EXTRA_TYPES]
        d['extra'] = [c for c in d['extra'] if types.get(c, 0) & EXTRA_TYPES]

    out = dict(_note='Generated by tools/import_gauntlet.py from the Locals Gauntlet data; edit the source, not this file.',
               version=1, maxLevel=max_level, name=gate.get('name', 'Locals Gauntlet'),
               rules=dict(tableFee=rules.get('tableFee', 3), losses=3, minMain=40, maxMain=60, maxExtra=15),
               startBanlist=gate['start']['regulationName'], starterOffers=gate['start'].get('starterOfferCount', 3),
               tables=tables, decks=decks, boosters=boosters, sides=sides, products=products, starters=out_starters,
               banlists=banlists, cards=extra_cards)
    import gauntlet_text_fixes  # readable deck names, duelist-name typos (2026-12-07)
    gauntlet_text_fixes.fix(decks)
    (ROOT / 'data/gauntlet.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')

    # ---- Portraits ----
    from PIL import Image
    src = gate_dir / 'ClientData/RoguePortraits'
    dst = ROOT / 'assets/gauntlet/portraits'
    dst.mkdir(parents=True, exist_ok=True)
    lost = []
    for i in sorted(portraits):
        f = src / f'{i}.png'
        target = dst / f'{i}.jpg'
        if not f.exists():
            lost.append(i)
            continue
        if target.exists():
            continue
        im = Image.open(f).convert('RGBA')
        bg = Image.new('RGB', im.size, (20, 18, 16))
        bg.paste(im, mask=im.split()[3])
        bg.save(target, quality=90)
    # ---- Product banners (1056x400 PNGs in the source; 640 px JPEGs here) ----
    bdst = ROOT / 'assets/gauntlet/banners'
    bdst.mkdir(parents=True, exist_ok=True)
    for n in nodes:
        f = gate_dir / f"ClientData/SoloNodeBanners/{n.get('soloChapterId')}.png"
        target = bdst / f"{n['id']}.jpg"
        if f.exists() and not target.exists():
            im = Image.open(f).convert('RGB')
            im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS).save(target, quality=82)
    print(f"{sum(1 for t in tables if t.get('art'))} product banners")
    print(f'levels 1-{max_level}: {len(tables)} tables, {len(decks)} opponent decks, {len(out_starters)} starters, '
          f'{len(banlists)} banlists, {len(portraits) - len(lost)} portraits')
    print(f'{len(extra_cards)} Gauntlet-only cards (not in the campaign)')
    if lost:
        print('portraits not found:', lost)


if __name__ == '__main__':
    main()
