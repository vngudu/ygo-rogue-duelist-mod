"""TCG achievements (tcg_achievements.py, data/tcg-achievements.json, 2026-12-03): one achievement per cosmetic, every item
placed once; nothing but Vagabond, Vagabonda and the TCG Expansion theme on a new save; progress read from the modes'
saves (retroactive); locked portraits cannot be chosen. Songs (2026-12-06): every personal duel song is one achievement's
reward, unlocked by Gauntlet duelists beaten, Table One wins or Draft Night wins."""
import sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G, table_one as T1, draft_night as DN, tcg_achievements as A
from collections import Counter
cat = A.data()['achievements']
assert len(cat) == len({a['id'] for a in cat}) == len({(a['item']['kind'], a['item']['id']) for a in cat}), 'one per item'
import json
songs = json.loads((ROOT / 'assets/personal/music/index.json').read_text(encoding='utf8'))['tracks'] if (ROOT / 'assets/personal/music/index.json').exists() else []
assert Counter(a['item']['kind'] for a in cat) == {'field': 106, 'sleeve': 302, 'coin': 28, 'icon': 156, 'theme': 5, **({'music': len(songs)} if songs else {})}
assert {a['item']['id'] for a in cat if a['item']['kind'] == 'music'} == {t['id'] for t in songs}, 'every personal song is one reward'
assert all(a['cond']['table'] in {t['id'] for t in G.data()['tables']} for a in cat if a['cond']['type'] == 'table')
# The Classic Playmat is free from the start (user, 2026-12-08), so its table (75-I) rewards nothing; every other table one item.
assert 'md-classic-playmat' in A.data()['free']['field'] and 'md-classic-playmat' in A.unlocked('field')
assert not any(a['item']['id'] == 'md-classic-playmat' for a in cat) and not any(a['id'] == 'table:etco-elite' for a in cat)
assert len([a for a in cat if a['cond']['type'] == 'table']) == len(G.data()['tables']) - 1, 'every other Gauntlet table rewards one item'
s = A.state()
assert s['done'] == 0 and s['unlocked'] == {'icon': ['v-vagabond', 'v-vagabonda'], 'theme': ['tcg'], 'field': ['md-classic-playmat']}, s['unlocked']
assert [i['id'] for i in G.icons(G.load())] == ['v-vagabond', 'v-vagabonda']
for locked in ('oc-001', 'oc-100'):
    try:
        G.set_portrait(G.load(), locked); raise AssertionError('locked portrait accepted')
    except ValueError:
        pass
# Progress from the saves: a beaten table-1 duelist, cards, duelists, a won Speed run, Table One and Draft Night records.
g = G.load(); a0 = g['archive']
a0['defeated'] = [G.data()['tables'][0]['opponents'][0]]; a0['discovered'] = list(range(1, 1001)); a0['met_icons'] = list(range(40))
a0['feats'] = {'win': 1, 'speed': 1}; G.save(g)
t = T1.load(); t['stats'] = {'goat': {'wins': 6, 'bestStreak': 4}}; T1.save(t)
d = DN.load(); d['stats'] = {'goat': {'clears': 1, 'bestStreak': 5, 'duelists': {'x': {'wins': 5}}}}; DN.save(d)
done = {r['id'] for r in A.state()['progress'] if r['done']}
for want in (f"table:{G.data()['tables'][0]['id']}", 'cards:500', 'cards:1000', 'gauntlet:win', 'gauntlet:speed', 't1:goat:wins:1',
             't1:goat:wins:5', 't1:goat:streak:3', 'dn:goat:win', 'dn:goat:streak', 'dn:goat:clear', 'theme:original', 'theme:millennium'):
    assert want in done, want
if songs:
    # One beaten duelist, 6 Table One wins and 5 Draft Night wins: the first milestones (2 beaten, 2 wins) are not all reached.
    assert 'song:t1:2' in done and 'song:t1:4' in done and 'song:t1:9' not in done
    assert 'song:dn:2' in done and 'song:dn:3' in done and 'song:dn:6' not in done
    assert not any(i.startswith('song:gauntlet:') for i in done), 'one beaten duelist is below the first Gauntlet milestone'
    assert len(A.unlocked('music')) == len([i for i in done if i.startswith('song:')])
for nope in ('cards:1500', 't1:goat:wins:15', 'gauntlet:flawless', 'theme:kaiba', 'theme:custom'):
    assert nope not in done, nope
icon = next(a['item']['id'] for a in cat if a['id'] == 't1:goat:wins:1')
assert G.set_portrait(G.load(), icon) == icon, 'an earned portrait can be chosen'
print('tcg achievements ok')
