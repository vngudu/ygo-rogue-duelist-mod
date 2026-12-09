"""Gauntlet card rarities, phase 1 (gauntlet.py, user 2026-12-06): a booster copy keeps the rarity it was printed at in
that product, kept and retired by position so each copy keeps its own; untracked copies (starters, older saves) are
Common; the collection remembers the best rarity ever pulled."""
import sys, tempfile
from collections import Counter
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G

D = G.data()
s = G.load(); G.new_run(s); run = s['run']; G.choose_starter(s, run['offers'][0]); G.choose_start_focus(s, s['run']['start_offers'][0])
# Starter cards are Common; LOB reserve draws keep their printed rarity.
assert len(G.pool_rarities(run)) == G.pool_size(run)
lob = {c['id']: c['r'] for c in D['products']['LOB']}
for cid, kinds in (run.get('finish') or {}).items():
    assert all(r in G.RARITY_ORDER and r != 'common' for r in kinds), kinds
# Win Table 1-A and open the boosters: every offered copy has a rarity printed for it in the product.
G.begin(s, 'lob-core'); G.finish(s, 0); p = run['pending']
G.choose_focus(s, p['offers'][0])
assert len(p['rarities']) == len(p['cards']) and all(r in G.RARITY_ORDER for r in p['rarities'])
prod = D['products'][D['boosters'][p['choice']]['pack']]
printed = {}
for c in prod:
    printed.setdefault(c['id'], set()).add(c['r'])
assert all(r in printed[c] for c, r in zip(p['cards'], p['rarities'])), 'each copy keeps a rarity it was printed at'
# Every booster's last slot is a Rare or better.
assert sum(r in G.RARE for r in p['rarities']) >= p['boosters']
# Keep by position: the best copies of the offer.
order = sorted(range(len(p['cards'])), key=lambda i: G.RARITY_ORDER.index(p['rarities'][i]), reverse=True)[:p['keep']]
want = Counter((p['cards'][i], p['rarities'][i]) for i in order)
before = Counter(zip(G.pool_list(run), G.pool_rarities(run)))
G.keep_cards(s, {'indexes': order})
after = Counter(zip(G.pool_list(run), G.pool_rarities(run)))
assert after - before == want, (after - before, want)
assert sorted(p['kept_rarities']) == sorted(p['rarities'][i] for i in order)
best = max(want, key=lambda k: G.RARITY_ORDER.index(k[1]))
if best[1] != 'common':
    assert s['archive']['rarity'][str(best[0])] == best[1], 'the collection remembers the best pull'
    assert G.collection(s)['rarity'][str(best[0])] == best[1]
# Retire by position: exactly those copies go, rare ones too.
pool, kinds = G.pool_list(run), G.pool_rarities(run)
rare = [i for i, r in enumerate(kinds) if r != 'common'][:1]
picks = (rare + [i for i, r in enumerate(kinds) if r == 'common'])[:p['retire']]
gone = Counter((pool[i], kinds[i]) for i in picks)
before = Counter(zip(pool, kinds))
G.retire_cards(s, {'indexes': picks})
assert before - Counter(zip(G.pool_list(run), G.pool_rarities(run))) == gone
# Removing without a rarity takes the plainest copy; the view lists one rarity per pool copy.
v = G.view(s)['run']
assert len(v['pool_rarity']) == len(v['pool'])
cid = next(int(c) for c, k in (run.get('finish') or {}).items() if G.pool_count(run, int(c)) > sum(k.values())) if any(
    G.pool_count(run, int(c)) > sum(k.values()) for c, k in (run.get('finish') or {}).items()) else None
if cid:
    rare_before = dict(run['finish'][str(cid)])
    G.remove_card(run, cid)
    assert run['finish'][str(cid)] == rare_before, 'a Common copy goes first'
# An older run without "finish" reads as all Common.
old = {'pool': {'89631139': 2}}
assert G.finishes(old, 89631139) == ['common', 'common']
# A plain list of ids (older screens) keeps the best offered copy.
run['pending'] = dict(stage='keep', table='lob-core', label='Test', fee=[], keep=1, cards=[89631139, 89631139], rarities=['common', 'ultra'])
G.keep_cards(s, [89631139])
assert run['pending']['kept_rarities'] == ['ultra'] and 'ultra' in G.finishes(run, 89631139)
print('PASS gauntlet rarity dec06: printed rarities kept per copy, keep/retire by position, Common default, collection best')
