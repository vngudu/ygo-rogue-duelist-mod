"""AI learning steps 1-4 (user, 2026-12-06), the Python side: cpu_learning.py counts a duel's CPU decisions per card,
kind and situation level, merges the shipped base, honours the switches and the per-card off list, and resets only
this device's part; learning_log.py turns won human duels into turn routes (step 2)."""
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import cpu_learning as C
import learning_log as L

C._base = {'111': {'act': {'c:Sm': [10, 5.0, 10, -5.0]}}}
assert C.add({'recs': [[111, 1, 'HSm-e1', 1, 0.5], [111, 1, 'HSm-e1', 0, -0.5], [222, 0, 'LTo-b0', 1, 1.0],
                        [0, 1, 'HSm-e1', 1, 1], [333, 9, 'HSm-e1', 1, 1], [444, 2, 'bad', 1, 1]]}) == 3
s = C.state()
assert s['duels'] == 1 and s['decisions'] == 3
assert s['cards']['111']['act'] == {'f:HSm-e1': [1, 0.5, 1, -0.5], 'm:HSm-': [1, 0.5, 1, -0.5], 'c:Sm': [1, 0.5, 1, -0.5]}
# The table merges the base; levels with fewer than 3 tries on an arm are left out.
t = C.table()
assert t['cards']['111'] == {'act': {'c:Sm': [11, 5.5, 11, -5.5]}}, t['cards']['111']
assert '222' not in t['cards']
# Saved to disk and read back.
C._state = None
assert C.state()['decisions'] == 3
# Switches.
C.set_card(111, False)
assert '111' not in C.table()['cards'] and C.learned()[0]['off']
C.set_card(111, True)
C.set_setting('use', False)
assert C.table()['cards'] == {}
C.set_setting('use', True)
C.set_setting('record', False)
assert C.add({'recs': [[111, 1, 'HSm-e1', 1, 0.5]]}) is None and C.state()['decisions'] == 3
C.set_setting('record', True)
try:
    C.set_setting('nope', True)
except ValueError:
    pass
else:
    raise AssertionError('accepted an unknown setting')
# Reset keeps the base and the switches.
C.set_setting('explore', True)
r = C.reset()
assert r['decisions'] == 0 and r['settings']['explore'] and C.table()['cards']['111'] == {'act': {'c:Sm': [10, 5.0, 10, -5.0]}}
# Dispatch.
assert C.dispatch('summary', None)['result']['base'] == 1

# Step 2: routes from won human duels (two won duels with the same turn, one lost duel that does not count).
def duel(won, seq):
    d = lambda turn, action, code: {'turn': turn, 'prompt': {'t': 'SELECT_IDLECMD'}, 'action': action, 'codes': [code]}
    decisions = [d(1, 'summons', 10), d(1, 'activates', 20), d(1, 'special_summons', 30), d(3, 'activates', 40),
                 {'turn': 3, 'prompt': {'t': 'SELECT_CHAIN'}, 'codes': [50]}]
    return {'decisions': decisions, 'won': won, 'deck': [10, 20, 30, 40], 'activated': [20]}
for i, won in enumerate((True, True, False)):
    L.add('duel', duel(won, i))
routes = L.routes()
assert routes == [{'key': 's:10>a:20>p:30', 'steps': [['s', 10], ['a', 20], ['p', 30]], 'n': 2}], routes
assert L.priors()['routes'] == routes
L.set_prior(20, False)
assert L.routes() == []
print('PASS cpu learning dec06: counting per level, base merge, switches, reset, routes from won duels')
