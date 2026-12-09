"""Learning logs (learning_log.py, 2026-12-02): records keep their source and number, and the importer only adds what it
has not seen: "the person has 16 pick decisions ... wants to do it again after 18 picks. the importer knows, that the
first 16 are already there, just 2 are new". Also through a third player, the card score database, and card power."""
import importlib
import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import storage  # noqa: E402


def device():
    """A fresh install: its own saves folder and a fresh learning_log module state."""
    storage.ROOT = Path(tempfile.mkdtemp())
    import learning_log
    importlib.reload(learning_log)
    return learning_log


# Player A: 16 picks; the card 111 is always taken, 999 never.
A = device()
for i in range(16):
    A.add('pick', dict(mode='gauntlet', offered=[111, 999, 500 + i], taken=[111]))
file16 = json.dumps(A.export())
src_a = A.source()['id']
assert len(json.loads(file16)['records']) == 16

# Player B imports A's 16 picks, then A's log after 18 picks: only 2 are new.
B = device()
assert B.source()['id'] != src_a
r = B.import_log(file16)
assert (r['added'], r['already']) == (16, 0), r
# Back on A's device: two more picks.
A_dir = Path(tempfile.mkdtemp())
storage.ROOT = A_dir
A = importlib.reload(A)
A.import_log(file16)  # (A's own records come back as already known on a restored device)
assert A.summary()['records'] == 16
# A's real device keeps its source id: emulate by writing the source file and continuing the numbering.
(A_dir / 'learning' / 'source.json').write_text(json.dumps({'id': src_a, 'name': 'A', 'created': 0}))
A = importlib.reload(A)
# (numbering continues after the 16 already seen from this source)
for i in range(2):
    A.add('pick', dict(mode='gauntlet', offered=[111, 999, 700 + i], taken=[111]))
file18 = json.dumps(A.export())
assert len(json.loads(file18)['records']) == 18

B_dir = Path(tempfile.mkdtemp())
storage.ROOT = B_dir
B = importlib.reload(B)
assert B.import_log(file16)['added'] == 16
r = B.import_log(file18)
assert (r['added'], r['already']) == (2, 16), r
assert B.import_log(file18)['added'] == 0, 'the same file again adds nothing'

# B adds own decisions and passes everything to C; C then gets A's file directly: nothing doubles.
B.add('retire', dict(mode='gauntlet', pool=[111, 999, 300, 301], deck=[111], retired=[999]))
fileB = json.dumps(B.export())
C_dir = Path(tempfile.mkdtemp())
storage.ROOT = C_dir
C = importlib.reload(B)
r = C.import_log(fileB)
assert r['added'] == 19 and len(r['sources']) == 2, r
assert C.import_log(file18)['added'] == 0, 'A\'s records already came through B'

# The card score database: 111 is chosen far more than chance, 999 avoided (never picked, retired).
assert C.preference(111) > 0.3 and C.preference(999) < -0.2, (C.preference(111), C.preference(999))
s = C.summary()
assert 111 in s['liked'] and 999 in s['avoided'] and s['sources'] == 2 and s['counts'] == {'pick': 18, 'retire': 1}, s

# Card power uses it (card_play.delta), and a broken file is refused.
import card_play  # noqa: E402
importlib.reload(card_play)
assert card_play.delta(111) > 0 > card_play.delta(999), (card_play.delta(111), card_play.delta(999))
for bad in ('{}', json.dumps({'format': 'rogue-learning-log', 'version': 99, 'records': []})):
    try:
        C.import_log(bad)
        raise AssertionError('accepted a broken log')
    except ValueError:
        pass
r = C.import_log(json.dumps({'format': 'rogue-learning-log', 'version': 1, 'records': [{'src': 'xyz', 'seq': 1, 'kind': 'pick'}]}))
assert r['invalid'] == 1 and r['added'] == 0

# Survives a restart: the index and chunk files are read back.
C = importlib.reload(C)
assert C.summary()['records'] == 19 and C.import_log(fileB)['added'] == 0
# Human priors for the CPU (2026-12-02): chain windows per prompt, own-turn activations once per turn, positions,
# counted per situation (2026-12-04, human-priors.js situation()): the CPU learns nothing from a per-card average.
P = device()
pl = lambda *codes: [{'c': c, 'l': 2, 's': 0, 'p': 0} for c in codes]
dec = []
for turn in range(1, 9):
    threat = turn <= 4
    # Card 777 could be activated in three idle prompts each turn and was activated once: 8 of 8 turns, not 8 of 24.
    dec += [{'turn': turn, 'sit': 'MSm-a1', 'prompt': {'t': 'SELECT_IDLECMD', 'activates': pl(777)}, 'response': {}, 'action': None, 'codes': []}] * 2
    dec.append({'turn': turn, 'sit': 'MSm-a1', 'prompt': {'t': 'SELECT_IDLECMD', 'activates': pl(777)}, 'response': {'index': 0}, 'action': 'activates', 'codes': [777]})
    # Card 888 was chained every time an attacker threatened, never otherwise; card 666 never.
    sit = 'HTo-e1' if threat else 'HSo-e1'
    dec.append({'turn': turn, 'sit': sit, 'prompt': {'t': 'SELECT_CHAIN', 'selects': pl(888, 666)}, 'response': {'index': 0} if threat else {}, 'action': None, 'codes': [888] if threat else []})
    dec.append({'turn': turn, 'sit': 'HSm-e2', 'prompt': {'t': 'SELECT_POSITION', 'code': 555}, 'response': {'position': 1 if turn != 3 else 4}, 'action': None, 'codes': []})
# A decision from an old log (no situation) or with a broken one counts per card only.
dec.append({'turn': 9, 'prompt': {'t': 'SELECT_POSITION', 'code': 555}, 'response': {'position': 4}, 'action': None, 'codes': []})
dec.append({'turn': 9, 'sit': 'junk', 'prompt': {'t': 'SELECT_POSITION', 'code': 555}, 'response': {'position': 4}, 'action': None, 'codes': []})
P.add('duel', dict(mode='gauntlet', decisions=dec, deck=[777, 888, 666, 555], won=True, events=[]))
out = P.priors()
pr = out['cards']
assert out['v'] == 2
assert pr['777']['act'] == {'f:MSm-a1': [8, 8], 'm:MSm-': [8, 8], 'c:Sm': [8, 8]}, pr['777']
assert pr['888']['chain'] == {'f:HTo-e1': [4, 4], 'm:HTo-': [4, 4], 'c:To': [4, 4], 'f:HSo-e1': [4, 0], 'm:HSo-': [4, 0], 'c:So': [4, 0]}, pr['888']
assert pr['666']['chain']['c:To'] == [4, 0] and pr['666']['chain']['c:So'] == [4, 0]
assert pr['555']['pos']['c:Sm'] == [8, 7] and P.cards()['555']['pos'] == [10, 7], (pr['555'], P.cards()['555'])
assert {r['card'] for r in P.learned()} == {777, 888, 666, 555}
# Rebuilt the same from disk after a restart.
P = importlib.reload(P)
assert P.priors()['cards']['777']['act']['c:Sm'] == [8, 8]
print('learning log ok')
