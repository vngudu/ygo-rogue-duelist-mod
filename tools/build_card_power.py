"""Card power for the deck score (user, 2026-11-29: "deck score should be a mechanic in our balancing system, we can look
at what the game is already providing").

The campaign has no card strength rating, so this combines what the extra modes already carry, per card (0-100):
  usage       45%  in how many of Table One's 1,600 tournament decks (GOAT, Edison, HAT, TOSS) it is played (log scale)
  draft picks 20%  Draft Night pick counts, relative to the cube's most picked card (best cube counts)
  restriction 20%  the tightest limit any Gauntlet banlist or Table One format put on it (Forbidden 1, Limited .8,
                   Semi-Limited .5): the lists restrict what was too strong
  rarity      15%  the best rarity a Gauntlet product prints it in (Common 0 ... Secret Rare 1)
Cards with none of these signals (about a quarter of the Gauntlet's cards, many early Commons) get a baseline from the
card itself instead (2026-11-29: they had no score at all): rarity 15% plus stats 30%, where stats is a monster's ATK
for its Level (Level 1-4 against 1900, 5-6 against 2600, 7+ against 3000; Link Monsters against 2500) at 60% and 20%
more for an effect, and a flat 40% for Spells and Traps. So every card has a score, these at most about 30.

Play (2026-11-29): data/card-play-stats.json (tools/simulate_card_play.mjs, CPU duels with the modes' decks) adds how
cards do in duels (card_play.play_score): the share of duels its deck won, how often it closed a win (on the winner's
field or played in the winner's last two turns) or sat in a winning hand, minus dead draws (3+ turns in hand unplayed)
and bricks (drawn by the loser in their last two turns). The more duels a card played, the more this counts, up to
20 points either way: power = data + c x (play - 0.5) x 0.4, c = duels / (duels + 20). An adjustment, not a blend: the
CPU plays strong cards less well than people, so the data ranking stays the base.
On a device, card_play.py moves this by the player's own duels and Gauntlet choices (retired cards lose points).

Writes data/card-power.json. gauntlet.py reads it for the deck score (the mean power of a Main Deck) and for the speed
decks (opponents' 20-card Main Decks keep their strongest cards). Run it after the three mode importers.

Usage: python -B tools/build_card_power.py
"""
import json, math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RARITY = ('common', 'shortPrint', 'superShortPrint', 'rare', 'super', 'ultra', 'secret')
WEIGHTS = dict(usage=.45, picks=.20, restriction=.20, rarity=.15)


def load(name):
    return json.loads((ROOT / 'data' / name).read_text(encoding='utf8'))


def main():
    g, t1, dn = load('gauntlet.json'), load('table-one.json'), load('draft-night.json')
    usage, picks, limit, rarity = {}, {}, {}, {}
    for f in t1['formats']:
        for c in f['characters']:
            for cid in set(c['main'] + c['extra']):
                usage[cid] = usage.get(cid, 0) + 1
        for cid, n in f['pool'].items():
            limit[int(cid)] = min(limit.get(int(cid), 3), int(n))
    top = max(usage.values())
    for cube in dn['cubes']:
        best = max((c['pick'] or 0) for c in cube['cards']) or 1
        for c in cube['cards']:
            if c['pick']:
                picks[c['id']] = max(picks.get(c['id'], 0), c['pick'] / best)
    for lst in g['banlists'].values():
        for cid, n in lst.items():
            limit[int(cid)] = min(limit.get(int(cid), 3), int(n))
    for prod in g['products'].values():
        for c in prod:
            if c.get('r') in RARITY:
                rarity[c['id']] = max(rarity.get(c['id'], 0), RARITY.index(c['r']) / (len(RARITY) - 1))
    restriction = {0: 1.0, 1: .8, 2: .5}
    import sys
    sys.path.insert(0, str(ROOT))
    from card_play import play_score
    f = ROOT / 'data/card-play-stats.json'
    play = json.loads(f.read_text(encoding='utf8'))['cards'] if f.exists() else {}
    cards = {}
    for name in ('era-cards.json',):
        for c in load(name):
            cards[c['id']] = c
    for name in ('gauntlet.json', 'table-one.json', 'draft-night.json'):
        for c in load(name).get('cards', []):
            cards.setdefault(c['id'], c)
    def stats(cid):
        c = cards.get(cid)
        if not c:
            return 0
        d = c.get('data') or {}
        typ = int(d.get('type', 0))
        if not typ & 1:
            return 0.4
        lv, atk = int(d.get('level', c.get('level', 0)) or 0), max(0, int(d.get('attack', c.get('atk', 0)) or 0))
        par = 2500 if typ & 0x4000000 else 1900 if lv <= 4 else 2600 if lv <= 6 else 3000
        return min(1.0, 0.6 * min(1.0, atk / par) + (0.2 if typ & 0x20 else 0))
    ids = set(usage) | set(picks) | set(limit) | set(rarity) | {int(k) for k in play} | set(cards)
    power = {}
    for cid in ids:
        v = (WEIGHTS['usage'] * (math.log1p(usage.get(cid, 0)) / math.log1p(top)) + WEIGHTS['picks'] * picks.get(cid, 0)
             + WEIGHTS['restriction'] * restriction.get(limit.get(cid, 3), 0) + WEIGHTS['rarity'] * rarity.get(cid, 0))
        if not (usage.get(cid) or picks.get(cid) or limit.get(cid, 3) < 3):
            v = WEIGHTS['rarity'] * rarity.get(cid, 0) + 0.30 * stats(cid)  # no signal: the card's own baseline
        p = play.get(str(cid))
        if p and p.get('apps'):
            c = p['apps'] / (p['apps'] + 20)
            v = v + c * (play_score(p) - 0.5) * 0.4
        power[str(cid)] = max(1, round(100 * v))
    (ROOT / 'data/card-power.json').write_text(json.dumps(dict(
        _note='Generated by tools/build_card_power.py: card power 0-100 for the Gauntlet deck score and speed decks.',
        weights=WEIGHTS, simulated=len(play), power=dict(sorted(power.items(), key=lambda kv: int(kv[0])))), separators=(',', ':')) + '\n', encoding='utf8')
    ranked = sorted(power.items(), key=lambda kv: -kv[1])
    print(f'{len(power)} cards rated; top: ' + ', '.join(f'{k}={v}' for k, v in ranked[:8]))


if __name__ == '__main__':
    main()
