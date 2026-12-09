"""Card Quiz data (user, 2026-12-08: "add a quiz minigame. you get to choose a tcg era: DM - Vrains or all ... you show a
random card art. There are 3 choices to one specific parameter of the card").

Reads the offline YGOPRODeck database (dependencies/ygoprodeck/cardinfo.json, cardsets.json) and writes
assets/personal/quiz/cards.json for android/web/quiz-ui.js. Only cards with art in assets/cards and a TCG release are
kept (no Tokens, Skill Cards or Rush cards). A card's era is the date of its first TCG set:
  DM to Sep 2006 · GX to Jan 2009 · 5D's to Feb 2012 · ZEXAL to Jan 2015 · ARC-V to Jan 2018 · VRAINS to 2020 · Later
Per card (short keys, to keep the file small):
  i id · n name · e era · y TCG year · s first TCG set (index into sets) · r highest TCG rarity (index into RARITIES)
  t card type · k Spell/Trap kind · a Attribute · m Monster Type · l Level/Rank/Link · atk · def · sc Pendulum Scale
  ar archetype · x effect text (its own name replaced by "this card") · f flavor text (Normal Monsters) · b beta name
  p 1 for Pendulum frames (another art crop)

    python -B tools/build_quiz.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'dependencies/ygoprodeck'
OUT = ROOT / 'assets/personal/quiz/cards.json'
ERAS = [('DM', '0000', '2006-09-30'), ('GX', '2006-10-01', '2009-01-31'), ("5D's", '2009-02-01', '2012-02-29'),
        ('ZEXAL', '2012-03-01', '2015-01-31'), ('ARC-V', '2015-02-01', '2018-01-31'), ('VRAINS', '2018-02-01', '2020-12-31'),
        ('Later', '2021-01-01', '9999')]
# The rarity ladder for "highest rarity" (lowest first); printings map onto it.
RARITIES = ['Common', 'Rare', 'Super Rare', 'Ultra Rare', 'Secret Rare', 'Ultimate Rare', 'Ghost Rare', "Collector's Rare",
            'Quarter Century Secret Rare', 'Starlight Rare']
RARITY_OF = {
    'Rare': 1, 'Duel Terminal Rare Parallel Rare': 1, 'Normal Parallel Rare': 1, 'Duel Terminal Normal Rare Parallel Rare': 1,
    'Super Rare': 2, 'Super Parallel Rare': 2, 'Duel Terminal Super Parallel Rare': 2,
    'Ultra Rare': 3, 'Ultra Parallel Rare': 3, "Ultra Rare (Pharaoh's Rare)": 3, 'Duel Terminal Ultra Parallel Rare': 3,
    'Gold Rare': 3, 'Premium Gold Rare': 3, 'Platinum Rare': 3,
    'Secret Rare': 4, 'Prismatic Secret Rare': 4, 'Platinum Secret Rare': 4, 'PLatinum Secret Rare': 4, 'Gold Secret Rare': 4,
    'Extra Secret Rare': 4, 'Extra Secret': 4, 'Ultra Secret Rare': 4, '10000 Secret Rare': 4,
    'Ultimate Rare': 5, 'Ghost Rare': 6, 'Ghost/Gold Rare': 6, "Collector's Rare": 7, 'Quarter Century Secret Rare': 8,
    'Starlight Rare': 9}
TYPES = {'normal': 'Normal Monster', 'effect': 'Effect Monster', 'fusion': 'Fusion Monster', 'ritual': 'Ritual Monster',
         'synchro': 'Synchro Monster', 'xyz': 'Xyz Monster', 'link': 'Link Monster', 'spell': 'Spell Card', 'trap': 'Trap Card'}


def plain(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower())


def main():
    raw = json.loads((SRC / 'cardinfo.json').read_text(encoding='utf8'))
    cards = raw['data'] if isinstance(raw, dict) else raw
    set_dates = {s['set_name']: s.get('tcg_date') for s in json.loads((SRC / 'cardsets.json').read_text(encoding='utf8'))}
    art = {int(f.stem) for f in (ROOT / 'assets/cards').glob('*.jpg') if f.stem.isdigit()}
    sets, set_index, out = [], {}, []
    for c in sorted(cards, key=lambda c: c['id']):
        frame = c.get('frameType', '')
        if c['id'] not in art or frame in ('token', 'skill'):
            continue
        printed = [(set_dates.get(s['set_name']), s) for s in c.get('card_sets', []) if set_dates.get(s['set_name'])]
        if not printed:
            continue
        date, first = min(printed, key=lambda x: (x[0], x[1]['set_name']))
        if first['set_name'] not in set_index:
            set_index[first['set_name']] = len(sets)
            sets.append(dict(n=first['set_name'], d=date))
        era = next(i for i, (_, a, b) in enumerate(ERAS) if a <= date <= b)
        rarity = max((RARITY_OF.get(s['set_rarity'], 0) for _, s in printed), default=0)
        pend = frame.endswith('_pendulum')
        e = dict(i=c['id'], n=c['name'], e=era, y=int(date[:4]), s=set_index[first['set_name']], r=rarity,
                 t='Pendulum Monster' if pend else TYPES.get(frame, c['type']))
        if frame in ('spell', 'trap'):
            e['k'] = c['race']
        else:
            e['a'], e['m'] = c.get('attribute'), c['race']
            if frame == 'link':
                e['l'] = f"Link-{c.get('linkval', 0)}"
            else:
                e['l'] = f"{'Rank' if frame.startswith('xyz') else 'Level'} {c.get('level', 0)}"
                e['def'] = c.get('def')
            e['atk'] = c.get('atk')
            if pend:
                e['sc'], e['p'] = c.get('scale'), 1
        if c.get('archetype'):
            e['ar'] = c['archetype']
        text = c.get('desc') or ''
        if frame in ('normal', 'normal_pendulum'):
            e['f'] = (c.get('monster_desc') or text).strip()
        else:
            # The card's own name would give the answer away.
            name = re.escape(c['name'])
            text = re.sub(rf'"{name}"|{name}', 'this card', text)
            e['x'] = text if len(text) <= 700 else text[:690].rsplit(' ', 1)[0] + ' …'
        beta = ((c.get('misc_info') or [{}])[0]).get('beta_name')
        if beta and plain(beta) != plain(c['name']):
            e['b'] = beta.strip('"') if beta.count('"') == 2 and beta.startswith('"') and beta.endswith('"') else beta
        out.append(e)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(dict(_note='Generated by tools/build_quiz.py from the YGOPRODeck database (dependencies/ygoprodeck).',
                                   eras=[n for n, _, _ in ERAS], rarities=RARITIES, sets=sets, cards=out),
                              ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    counts = [sum(1 for c in out if c['e'] == i) for i in range(len(ERAS))]
    print(f'{len(out)} cards, {len(sets)} first sets, {OUT.stat().st_size // 1024} KB: ' +
          ', '.join(f'{n} {k}' for (n, _, _), k in zip(ERAS, counts)))


if __name__ == '__main__':
    main()
