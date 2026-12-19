"""Ending screens of the extra modes (run_stats.py, 2026-11-29): result line, duelist, deck, settings, beaten duelists,
most activated cards, score changes, picked card kinds and monster types, and the duel totals, for a Gauntlet run, a
Table One run and a Draft Night draft."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G, table_one as T, draft_night as N, card_play as C

POT = 55144522
played = dict(turns=9, activated=[POT, POT, 12580477], stats=dict(attacks=4, battleDamage=5200, effectDamage=800, summons=5, extraSummons=1))
KEYS = {'result', 'sub', 'identity', 'deck', 'settings', 'beaten', 'activated', 'up', 'down', 'picked', 'stats',
        'mode', 'progress', 'won', 'started_at', 'ended_at', 'relic', 'lost_to'}  # the summary image's fields (run-card.js, 2026-12-01)

# ---- Gauntlet: two tables cleared, then three losses ----
s = G.load()
G.set_name(s, 'Rei')
run = G.new_run(s, dict(carry=True))
G.choose_starter(s, run['offers'][0]); G.choose_start_focus(s, s['run']['start_offers'][0])
for _ in range(2):
    tid = G.available_tables(run)[0]['id']
    G.draw(s, tid)
    G.begin(s, tid)
    G.finish(s, 0, 5000, played)
    p = run['pending']
    if p and p['stage'] == 'focus':
        G.choose_focus(s, p['offers'][0])
    if p and p['stage'] == 'keep':
        G.keep_cards(s, p['cards'][:len(p['fee'])])
    if run['pending'] and run['pending']['stage'] == 'retire':
        G.retire_cards(s, G.pool_list(run)[:run['pending']['retire']])
    refill = [c for c in G.pool_list(run) if not G.is_extra(c)]
    run['deck'] = dict(main=[c for c in run['deck']['main'] if G.pool_count(run, c)], extra=[])
    for c in refill:
        if len(run['deck']['main']) >= 40:
            break
        if run['deck']['main'].count(c) < min(3, G.pool_count(run, c)):
            run['deck']['main'].append(c)
# Local play data moves a seen card's score: it shows as an increase.
C.record(dict(sides=[dict(deck=[POT], won=True, draws=[POT], dead=[], closers=[POT] * 3, hand=[], bricks=[])] * 2))
run['power_seen'] = {str(POT): G.power(POT) - 5, **run.get('power_seen', {})}
tid = G.available_tables(run)[0]['id']
G.draw(s, tid)
for _ in range(3):
    G.begin(s, tid)
    G.finish(s, 1, 0, played)
assert run['status'] == 'failed'
e = G.view(s)['run']['ending']
assert set(e) == KEYS, set(e)
assert e['result'] == f"{G.chain()[1]['label']} cleared" and e['sub'].startswith('2 of 432 tables'), e['result']
assert e['identity'] == dict(name='Rei', icon='v-vagabond')
assert e['settings'][:3] == ['No relic', 'LP carry over', '8000 LP, standard field'] and 'Preset: Custom' in e['settings']  # no shop switch: Classic has the shop on
assert len(e['beaten']) == 2 and all(b['icon'].startswith('p-') and b['name'] for b in e['beaten'])
assert e['activated'][0] == (POT, 10) or e['activated'][0] == [POT, 10], e['activated']
assert any(c == POT and d >= 5 for c, d in e['up']), e['up']
st = e['stats']
assert st['duels'] == 5 and st['wins'] == 2 and st['attacks'] == 20 and st['battleDamage'] == 26000 and st['effectDamage'] == 4000
assert st['summons'] == 25 and st['extraSummons'] == 5 and st['avgTurns'] == 9
k = e['picked']['kinds']
assert e['picked']['count'] == sum(k.values()) >= 40 and k['Monster'] > 0 and sum(e['picked']['races'].values()) >= k['Monster']

# ---- Table One: a character run with two wins, then a loss ----
G.save(s)  # the player's Gauntlet name and portrait, read by the other modes
ts = T.load()
first = T.fmt('goat')['characters'][0]
run = T.new_run(ts, dict(format='goat', character=first['id']))
assert run['identity'] == dict(name=first['name'], icon=f"p-{first['portrait']}")
for w in (0, 0, 1):
    T.begin(ts)
    T.finish(ts, w, played)
e = T.view(ts)['run']['ending']
assert e['result'] == '2 consecutive wins' and e['sub'] == 'GOAT · 2 wins in this run'
assert len(e['beaten']) == 2 and e['deck']['main'] == first['main'] and e['settings'][1] == 'Character deck'
assert e['stats']['duels'] == 3 and e['picked']['count'] == len(first['main']) + len(first['extra'])
# A custom run plays as the player's Gauntlet duelist.
run = T.new_run(ts, dict(format='goat', character='custom_full'))
assert run['identity'] == dict(name='Rei', icon='v-vagabond')

# ---- Draft Night: a draft that loses its first duel ----
ns = N.load()
run = N.new_draft(ns, 'duelist-kingdom')
while run['phase'] == 'draft':
    N.pick(ns, run['offer'][:3])
N.confirm(ns)
N.begin(ns)
N.finish(ns, 1, played)
e = N.view(ns)['run']['ending']
assert e['result'] == '0 consecutive wins' and e['identity']['name'] == 'Rei' and e['beaten'] == []
assert e['picked']['count'] == len(run['main']) + len(run['extra']) and e['stats']['duels'] == 1
print('run endings ok')
