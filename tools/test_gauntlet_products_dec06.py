"""Gauntlet product catalogue edits (gauntlet.py, user 2026-12-06): a product's page, its saved edit (cards, rarities,
focus pools, pack layout with rarity chances) used by the next boosters, a no-change save stores nothing, and reset
brings back the original."""
import sys, tempfile
from collections import Counter
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G

info = G.product_info({'pack': 'LOB'})
assert info['kind'] == 'booster' and info['tables'] == ['lob-core', 'lob-elite'] and len(info['layout']) == 8
assert set(info['odds'][7]) <= set(G.RARE), 'card 8 is a Rare or better'
assert abs(sum(info['odds'][0].values()) - 100) < 0.5
# Saving the original unchanged stores no edit.
G.save_product(dict(info))
assert G._product_edits()['boosters'] == {}
# An edit: a 5-card pack whose last card is Ultra or Secret by 3:1, one new focus pool holding Blue-Eyes, a card added.
x = {k: info[k] for k in ('pack', 'cards', 'focus', 'boosters', 'keep', 'offers')}
x['cards'] = [dict(c) for c in info['cards']] + [dict(id=89631139, r='secret', s=[], shared=1)]
x['focus'] = info['focus'] + [dict(id='lob-pool-5', label='Blue-Eyes Shrine', sheet='lob-pool-5')]
for c in x['cards']:
    if c['id'] == 89631139:
        c['s'] = list(c.get('s', [])) + ['lob-pool-5']
x['layout'] = [dict(src='set', min='common')] * 4 + [dict(src='focus', min='ultra', odds={'ultra': 3, 'secret': 1})]
x['boosters'], x['keep'] = 2, 6
out = G.save_product(x)
assert out['edited'] and len(out['layout']) == 5 and out['odds'][4] == {'ultra': 75.0, 'secret': 25.0}, out['odds'][4]
assert any(f['label'] == 'Blue-Eyes Shrine' for f in G.data()['boosters']['lob-core-choice']['focus'])
# A run's boosters follow the edit.
s = G.load(); G.new_run(s); run = s['run']; G.choose_starter(s, run['offers'][0]); G.choose_start_focus(s, s['run']['start_offers'][0])
G.begin(s, 'lob-core'); G.finish(s, 0); p = run['pending']
assert p['boosters'] == 2 and p['keep'] == 6
G.choose_focus(s, p['offers'][0])
assert len(p['cards']) == 10, len(p['cards'])
last = [p['rarities'][i] for i in range(4, 10, 5)]
assert all(r in ('ultra', 'secret') for r in last), last
# Rarity chances over many packs come close to 3:1.
ch, focus = G.data()['boosters']['lob-core-choice'], G.data()['boosters']['lob-core-choice']['focus'][0]
tally = Counter(G._booster({'pool': {}, 'seed': 7}, ch, focus, f'k{i}', [])[4][1] for i in range(800))
assert 0.65 < tally['ultra'] / 800 < 0.85, tally
# Bad input is refused.
for bad in (dict(x, layout=[]), dict(x, focus=[]), dict(x, keep=999), dict(x, layout=[dict(src='x', min='common')])):
    try:
        G.save_product(bad)
    except ValueError:
        pass
    else:
        raise AssertionError('accepted a bad edit')
# Side products: the card pool and counts.
side = G.product_info({'side': 'sdy-tactics-cache'})
y = dict(side, grant=10, keep=4, cards=side['cards'][:12], fixed=[side['cards'][12]['id']])
z = G.save_product(y)
assert z['edited'] and z['grant'] == 10 and z['fixed'] == [side['cards'][12]['id']] and len(z['cards']) == 12
# Reset.
assert not G.reset_product({'pack': 'LOB'})['edited'] and len(G.data()['boosters']['lob-core-choice']['focus']) == len(info['focus'])
assert not G.reset_product({'side': 'sdy-tactics-cache'})['edited']
assert G._product_edits() == {'boosters': {}, 'sides': {}}
print('PASS gauntlet products dec06: catalogue page, edits used by boosters, rarity chances, no-change save, reset')
