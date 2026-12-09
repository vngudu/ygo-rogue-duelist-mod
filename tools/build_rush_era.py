"""The Rush era of Draft Night and Table One (user, 2026-11-30: "for draft night and table one, I want Rush as additional
era ... the rush cube will be every applicable card once ... build character relevant, but diverse decks for the
characters (rush cube for draft night, full rush pool and compettive for table one)").

    python tools/build_rush_era.py      -> data/rush-era.json

Input: data/rush-cards.json (tools/import_rush.py: every Rush card the bundled engine supports) and the Yu-Gi-Oh Studio
characters of SEVENS and GO RUSH!! (assets/personal/portraits/studio.json: their anime and manga cards).
Output, read by draft_night.py and table_one.py next to their own data:
  power   card power 0-100 of every Rush card (they have no CPU simulations yet): card data, Legend status and how many
          Studio characters play the card;
  cube    Draft Night's Rush cube: every card once, Main target 45, two Extra Deck (Fusion) rounds; one opponent per
          character, a 40-card deck of single copies from the cube;
  format  Table One's Rush format: the whole pool (3 copies, Legends 1), one character per Studio character, a
          competitive 40-card deck with copies and up to 15 Fusion Monsters.
A deck starts from the character's own cards (its ace, the Maximum pieces together, Fusion Monsters with the Fusion
spell and their named materials) and is filled with cards of the character's Attributes and Types by card power. Every
card already used by earlier decks counts against it, and a per-character random factor breaks ties, so the decks stay
diverse. Rush rules: at most one Legend Monster, one Legend Spell and one Legend Trap per deck, one copy each.
"""
import json
import random
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/rush-era.json'
STUDIO = ROOT / 'assets/personal/portraits/studio.json'
MAIN_SHARE = {'monster': 22, 'spell': 10, 'trap': 8}  # a 40-card Rush deck
HIGH_LIMIT = 7  # at most this many Level 5+ monsters (they need Tributes)


def kind(c):
    t = c['data']['type']
    return 'monster' if t & 1 else 'spell' if t & 2 else 'trap'


def is_extra(c):
    return bool(c['data']['type'] & 0x40)


def base_name(name):
    return re.sub(r'\s*\[[LR]\]$', '', name)


def power_of(c, plays):
    t = c['data']['type']
    desc = c['desc'] or ''
    if t & 1:
        lv, atk = c['level'], c['atk']
        if t & 0x40:
            p = 50 + (atk - 2500) / 50
        else:
            exp = 1500 if lv <= 4 else 2300 if lv <= 6 else 2800
            p = 38 + (atk - exp) / 45
        if t & 0x20:
            p += 14
        if 'MAXIMUM' in desc.upper() or re.search(r'\[[LR]\]$', c['name']):
            p += 6
    else:
        p = 42
        low = desc.lower()
        p += 12 * ('destroy' in low) + 10 * ('draw' in low) + 8 * ('add' in low and 'hand' in low) + \
             8 * ('special summon' in low) + 5 * ('fusion summon' in low) + 4 * ('negate' in low)
    if c.get('legend'):
        p += 20
    p += min(10, 2 * plays.get(c['id'], 0))
    return int(max(1, min(100, round(p))))


def materials(c, by_name):
    """The Fusion Monster's named materials in the pool (first line of its text: "A + B")."""
    first = (c['desc'] or '').split('\n')[0]
    out = []
    for part in first.split(' + '):
        part = part.strip().strip('"')
        if part in by_name:
            out.append(by_name[part])
    return out


class Builder:
    def __init__(self, cards, power, studio):
        self.cards = cards
        self.by_id = {c['id']: c for c in cards}
        self.by_name = {}
        for c in cards:
            self.by_name.setdefault(c['name'], c['id'])
        self.groups = {}  # Maximum pieces: base name -> ids
        for c in cards:
            if re.search(r'\[[LR]\]$', c['name']):
                self.groups.setdefault(base_name(c['name']), set()).add(c['id'])
        for b, ids in self.groups.items():
            if b in self.by_name:
                ids.add(self.by_name[b])
        self.power = power
        self.studio = studio
        self.fusion_spell = self.by_name.get('Fusion')

    def group(self, cid):
        return sorted(self.groups.get(base_name(self.by_id[cid]['name']), {cid}))

    def build(self, ch, singleton, used, rng):
        own = [x for v in (ch.get('cards') or {}).values() for x in v if x in self.by_id]
        own = list(dict.fromkeys(own))
        mons = [self.by_id[c] for c in own if kind(self.by_id[c]) == 'monster' and not is_extra(self.by_id[c])]
        attrs = Counter(c['data']['attribute'] for c in mons)
        races = Counter(c['data']['race'] for c in mons)
        sets = Counter(s for c in mons for s in c['data']['setcodes'])
        max_copies = 1 if singleton else 3
        counts = Counter()
        legends = set()

        def room(cid):
            c = self.by_id[cid]
            if c.get('legend'):
                return 0 if (kind(c) in legends or counts[cid]) else 1
            return max_copies - counts[cid]

        def add(cid, n):
            c = self.by_id[cid]
            n = min(n, room(cid))
            if n <= 0:
                return 0
            counts[cid] += n
            if c.get('legend'):
                legends.add(kind(c))
            return n

        def total(k):
            return sum(n for cid, n in counts.items() if kind(self.by_id[cid]) == k and not is_extra(self.by_id[cid]))

        def high():
            return sum(n for cid, n in counts.items() if self.by_id[cid]['level'] >= 5 and kind(self.by_id[cid]) == 'monster'
                       and not is_extra(self.by_id[cid]))

        # The character's own cards, strongest first; the ace (highest Level, then ATK) always.
        def own_key(cid):
            c = self.by_id[cid]
            return -(self.power[cid] + 2 * own.count(cid))
        ordered = sorted((c for c in own if not is_extra(self.by_id[c])), key=own_key)
        extra = Counter()
        for cid in own:
            c = self.by_id[cid]
            if is_extra(c) and extra[cid] < (1 if singleton else 2) and sum(extra.values()) < (5 if singleton else 15):
                extra[cid] += 1 if singleton else min(2, 15 - sum(extra.values()))
                for m in materials(c, self.by_name):  # its named materials
                    if not is_extra(self.by_id[m]):
                        ordered.insert(0, m)
        if extra and self.fusion_spell:
            ordered.insert(0, self.fusion_spell)
        for cid in list(dict.fromkeys(ordered)):
            c = self.by_id[cid]
            k = kind(c)
            if total(k) >= MAIN_SHARE[k] + 4:
                continue
            ids = self.group(cid) if cid in {i for g in self.groups.values() for i in g} else [cid]
            if k == 'monster' and c['level'] >= 5 and high() + len(ids) > HIGH_LIMIT + 2:
                continue
            n = 1 if singleton else (3 if self.power[cid] >= 55 or cid == self.fusion_spell else 2)
            for i in ids:
                add(i, n)
            if sum(counts.values()) >= 30:
                break
        # Fill each kind up to its share with on-theme cards by power; cards used by earlier decks count against them.
        jitter = {c['id']: rng.random() * 12 for c in self.cards}

        def score(c):
            s = self.power[c['id']] + jitter[c['id']] - 4 * used[c['id']]
            if kind(c) == 'monster':
                s += 14 * (c['data']['attribute'] in attrs) + 16 * (c['data']['race'] in races)
                s += 20 * any(x in sets for x in c['data']['setcodes'])
                if c['data']['type'] & 0x20 == 0:
                    s -= 6
            return s
        pool = sorted((c for c in self.cards if not is_extra(c) and not re.search(r'\[[LR]\]$', c['name'])), key=score, reverse=True)
        for k, share in MAIN_SHARE.items():
            for c in pool:
                if total(k) >= share or sum(counts.values()) >= 40:
                    break
                if kind(c) != k or room(c['id']) <= 0:
                    continue
                if k == 'monster' and c['level'] >= 5 and high() >= HIGH_LIMIT:
                    continue
                if not extra and 'fusion summon' in (c['desc'] or '').lower():
                    continue
                if k == 'monster' and c['data']['type'] & 0x20 == 0 and c['data']['attribute'] not in attrs and c['data']['race'] not in races:
                    continue
                add(c['id'], 1 if singleton else (3 if self.power[c['id']] >= 50 else 2))
        while sum(counts.values()) > 40:  # trim the weakest non-own copies
            cid = min(counts, key=lambda x: (x in own, self.power[x]))
            counts[cid] -= 1
            if not counts[cid]:
                del counts[cid]
        for c in pool:  # top up to 40 (a narrow theme)
            if sum(counts.values()) >= 40:
                break
            if room(c['id']) > 0 and not (kind(c) == 'monster' and c['level'] >= 5 and high() >= HIGH_LIMIT):
                add(c['id'], 1)
        for cid, n in counts.items():
            used[cid] += n
        main = [cid for cid in sorted(counts, key=lambda x: (kind(self.by_id[x]) != 'monster', kind(self.by_id[x]) == 'trap', -self.by_id[x]['level'], x))
                for _ in range(counts[cid])]
        ex = [cid for cid in sorted(extra) for _ in range(extra[cid])]
        signature = [c for c in dict.fromkeys(own) if c in counts or c in extra]
        aces = sorted((c for c in signature if kind(self.by_id[c]) == 'monster'),
                      key=lambda c: (-(self.by_id[c]['level'] >= 5) - is_extra(self.by_id[c]), -self.by_id[c]['atk']))
        ace = base_name(self.by_id[aces[0]]['name']) if aces else self.by_id[main[0]]['name']
        return main, ex, signature, ace


def main():
    rush = json.loads((ROOT / 'data/rush-cards.json').read_text(encoding='utf8'))['cards']
    studio = json.loads(STUDIO.read_text(encoding='utf8'))['characters']
    # Reprints with their own id (same name) are one card: the cube holds it once, a deck counts its copies together.
    first = {}
    for c in rush:
        first.setdefault(c['name'], c['id'])
    same = {c['id']: first[c['name']] for c in rush}
    rush = [c for c in rush if same[c['id']] == c['id']]
    for ch in studio:
        ch['cards'] = {k: [same.get(x, x) for x in v] for k, v in (ch.get('cards') or {}).items()}
    ids = {c['id'] for c in rush}
    plays = Counter(x for ch in studio for x in {y for v in (ch.get('cards') or {}).values() for y in v} if x in ids)
    power = {c['id']: power_of(c, plays) for c in rush}
    b = Builder(rush, power, studio)
    chars = [ch for ch in studio if any(x in ids for v in (ch.get('cards') or {}).values() for x in v)]
    chars.sort(key=lambda ch: (ch['series'] != 'SEVENS', ch['name']))
    used_dn, used_t1 = Counter(), Counter()
    opponents, characters = [], []
    for ch in chars:
        main_dn, ex_dn, sig_dn, ace = b.build(ch, True, used_dn, random.Random(f"dn:{ch['id']}"))
        main_t1, ex_t1, sig_t1, ace1 = b.build(ch, False, used_t1, random.Random(f"t1:{ch['id']}"))
        portrait = f"studio/{ch['id']}"
        opponents.append(dict(id=ch['id'], name=ch['name'], portrait=portrait, idea=f"{ch['series']}: the character's own cards from the Rush cube",
                              main=main_dn, extra=ex_dn, signature=sig_dn[:4], char=0, deck=ace))
        names = [b.by_id[c]['name'] for c in sig_t1[:4]]
        characters.append(dict(id=ch['id'], name=ch['name'], era=ch['series'], portrait=portrait, deck=ace1,
                               text='Signature cards: ' + ', '.join(names), main=main_t1, extra=ex_t1))
    cube = dict(id='rush', name='Rush', revision=1, mainTarget=45, extraRounds=2, rush=True,
                cards=[dict(id=c['id'], copies=1, band='unranked', pick=None, **({'extra': 1} if is_extra(c) else {})) for c in rush],
                opponents=opponents)
    pool = {str(c['id']): 1 if c.get('legend') else 3 for c in rush}
    fmt = dict(id='rush', name='Rush', revision=1, rush=True, pool=pool, characters=characters)
    OUT.write_text(json.dumps(dict(_note='Rush era of Draft Night and Table One (tools/build_rush_era.py).', power=power, cube=cube,
                                   format=fmt), ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    sizes = Counter(len(o['main']) for o in opponents) + Counter()
    print(len(rush), 'cards in the cube,', len(characters), 'characters; Main sizes', dict(Counter(len(c['main']) for c in characters)),
          dict(sizes), 'distinct cards used', len({x for c in characters for x in c['main']}))


if __name__ == '__main__':
    main()
