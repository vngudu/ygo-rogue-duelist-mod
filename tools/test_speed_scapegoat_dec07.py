"""Scapegoat in Speed Duels (user, 2026-12-07: "scapegoat is not working ... There are not enough zones. Can you replace
scapegoat in speed duel decks"): it Special Summons four Sheep Tokens and the Speed Duel field has three Monster Zones,
so the core only lets it be Set. No opponent's Speed deck holds it (each one gets another card of its normal deck), and
a Speed draft never offers it."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G, table_one as T, draft_night as D

GOAT = 73915051
assert GOAT in G.SPEED_UNPLAYABLE
# reduce_deck leaves it out and still fills 20 from the deck's own cards.
deck = [GOAT] * 3 + [c for t in G.data()['decks'].values() for c in t['main']][:57]
out = G.reduce_deck(deck)
assert GOAT not in out and len(out) == 20 and all(out.count(c) <= deck.count(c) for c in out)
# speed_fix swaps it for a card of the normal deck that is not used up, a Spell first.
normal = G.data()['decks']['sdj-red-eyes']['main']
fixed = G.speed_fix([GOAT] + normal[:19], normal)
assert GOAT not in fixed and len(fixed) == 20 and all(fixed.count(c) <= normal.count(c) for c in fixed)
# Every opponent's Speed deck in every mode, the planner's hand-made ones (data/mode-overrides.json) included.
seen = 0
for did, d in G.data()['decks'].items():
    s = G.speed_deck(did, mine=False)['main']
    assert GOAT not in s, did
    seen += GOAT in d['main']
for f in T.data()['formats']:
    for c in f['characters']:
        assert GOAT not in G.speed_main('table-one', f"{f['id']}:{c['id']}", c['main'], mine=False), (f['id'], c['id'])
        seen += GOAT in c['main']
for cb in D.data()['cubes']:
    for o in cb['opponents']:
        assert GOAT not in G.speed_main('draft-night', f"{cb['id']}:{o['id']}", o['main'], mine=False), (cb['id'], o['id'])
assert seen > 0  # the normal decks still play it
# A Speed draft of a cube with Scapegoat never offers it; the normal draft still can.
cube = next(cb for cb in D.data()['cubes'] if any(c['id'] == GOAT for c in cb['cards']) and not cb.get('rush'))
for speed in (True, False):
    offered = set()
    for seed in range(40):
        run = dict(cube=cube['id'], main=[], extra=[], speed=speed, main_max=24 if speed else cube['mainTarget'], seed=seed)
        for _ in range(8):
            D.make_offer(run)
            if run['phase'] != 'draft' or run.get('offer_extra'):
                break
            offered.update(run['offer'])
            run['main'].append(run['offer'][0])
    assert (GOAT in offered) is (not speed), (speed, GOAT in offered)
print('PASS speed scapegoat dec07: no Speed deck holds Scapegoat (prepared, hand-made, built), Speed drafts never offer it')
