"""Locals Gauntlet rules (gauntlet.py): starters, table order, fee and exchange, losses, banlists, and a whole run
played by always winning, which must reach the goal table with the pool size kept."""
import random, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G

D = G.data()
TOP, N = D['maxLevel'], len(D['tables'])
assert TOP >= 15 and N >= 84 and len(D['starters']) == 10
# The mod's starter changes (data/gauntlet-starter-mods.json): Exodia's Call holds all five pieces and Pot of Greed,
# and every starter got one LOB staple.
_ex = next(s for s in D['starters'] if s['id'] == 'exodia-call')
assert {33396948, 7902349, 8124921, 44519536, 70903634, 55144522} <= set(_ex['main'])
assert 12580477 in next(s for s in D['starters'] if s['id'] == 'dragon-assault')['main']
# No side products / No elite duels leave those tables out of the run (gauntlet.run_chain).
_chain = lambda **o: len(G.run_chain({'options': o}))
assert _chain() > _chain(no_elite=True) > _chain(no_side=True) > _chain(no_side=True, no_elite=True) > 0
assert sum(1 for t in D['tables'] if t.get('goal')) == 1 and next(t for t in D['tables'] if t.get('goal'))['level'] == TOP
# Every summoning mechanic of levels 1-75 works in the duel screen (Synchro, Xyz, Pendulum and Link: android/
# test_gauntlet_*.mjs). An opponent's Extra Deck holds only Extra Deck monsters.
for d in D['decks'].values():
    assert all(int(G._card(c)['data']['type']) & G.EXTRA_TYPES for c in d['extra']), d['name']
for t in D['tables']:
    assert t['opponents'] and all(o in D['decks'] for o in t['opponents']), t['id']
    assert t['banlist'] in D['banlists'], t['id']
    assert all(r in D['_tables'] for r in t['requires'] + t['next'])
    assert t.get('reward'), t['id']
for d in D['decks'].values():
    assert len(d['main']) >= 40 and all(G._card(c) for c in d['main'] + d['extra']), d['name']
# Banlist: May 2002 limits Pot of Greed and Raigeki to one, Swords of Revealing Light to two.
assert G.limit_of('May 01, 2002', 55144522) == 1 and G.limit_of('May 01, 2002', 12580477) == 1 and G.limit_of('May 01, 2002', 72302403) == 2


def start(seed_pick=0):
    s = G.load()
    G.new_run(s)
    run = s['run']
    assert run['status'] == 'starter' and len(run['offers']) == 3 and len(set(run['offers'])) == 3
    G.choose_starter(s, run['offers'][seed_pick])
    st = D['_starters'][run['starter']]
    # The start (2026-12-07): the starter's deck, no reserve, then four boosters of a chosen Legend of Blue Eyes focus.
    assert G.pool_size(run) == len(st['main']) + len(st['extra']) and run['status'] == 'starter' and len(run['start_offers']) == 4
    G.choose_start_focus(s, run['start_offers'][0])
    assert run['status'] == 'active' and len(run['opening']['cards']) == 32
    assert G.pool_size(run) == len(st['main']) + len(st['extra']) + 32, G.pool_size(run)
    assert all(G.pool_count(run, c) <= 3 for c in run['pool'])
    assert not G.deck_problems(run, run['deck'], G.current_banlist(run)), G.deck_problems(run, run['deck'], G.current_banlist(run))
    return s, run


s, run = start()
size = G.pool_size(run)
# Only Table 1-A is open at the start; the elite needs the three side tables.
assert [t['id'] for t in G.available_tables(run)] == ['lob-core']
for tid in ('lob-elite', 'mrd-core'):
    try:
        G.begin(s, tid); raise AssertionError('locked table started')
    except ValueError:
        pass
# Opponents stay hidden until drawn; the draw is stable and is the one the duel uses.
assert G.view(s)['run']['opponents'] == {}
drawn = G.draw(s, 'lob-core')
assert drawn in D['_tables']['lob-core']['opponents'] and G.draw(s, 'lob-core') == drawn
assert G.view(s)['run']['opponents'] == {'lob-core': drawn}
try:
    G.draw(s, 'lob-elite'); raise AssertionError('drew at a locked table')
except ValueError:
    pass
# The opponent is stable: a retry faces the same deck.
setup = G.begin(s, 'lob-core')
assert setup['opponent'] == drawn
opp = setup['opponent']
assert G.finish(s, 1)['result'] == 'loss' and run['losses']['lob-core'] == 1 and run['status'] == 'active'
assert G.begin(s, 'lob-core')['opponent'] == opp
assert G.finish(s, 2)['result'] == 'draw' and run['losses']['lob-core'] == 1
# Win: fee of three, a focus of three offers, keep 3..9, retire kept-3.
G.begin(s, 'lob-core')
res = G.finish(s, 0)
assert res['result'] == 'win' and len(res['fee']) == 3 and G.pool_size(run) == size - 3
p = run['pending']
assert p['stage'] == 'focus' and len(p['offers']) == 3
G.choose_focus(s, p['offers'][0])
assert p['stage'] == 'keep' and len(p['cards']) == 32 and p['keep'] == 9, (len(p['cards']), p['keep'])
# The focus wheel (2026-11-29) shows every focus of the booster as a card of its sheet.
faces = G.static()['faces']
assert all(f"{p['choice']}:{f['id']}" in faces for f in D['boosters'][p['choice']]['focus'])
try:
    G.keep_cards(s, p['cards'][:2]); raise AssertionError('kept fewer than the fee')
except ValueError:
    pass
G.keep_cards(s, p['cards'][:9])
assert p['stage'] == 'retire' and p['retire'] == 6
G.retire_cards(s, G.pool_list(run)[:6])
assert run['pending'] is None and G.pool_size(run) == size
# Tables open one after another (2026-11-29): Table 1-A opens only Table 1-B.
assert [t['id'] for t in G.available_tables(run)] == [G.chain()[1]['id']] and G.chain()[1]['label'] == 'Table 1-B'
# Deck saves check ownership, not the minimum size.
try:
    G.save_deck(s, dict(main=run['deck']['main'] + [run['deck']['main'][0]] * 3, extra=[])); raise AssertionError('saved more copies than owned')
except ValueError:
    pass
# The deck never holds more copies than the pool after a fee or a retirement.
for c in set(run['deck']['main'] + run['deck']['extra']):
    assert run['deck']['main'].count(c) + run['deck']['extra'].count(c) <= G.pool_count(run, c)
G.save(s)
assert G.load()['run']['tables'] == {'lob-core': 'cleared'}

# Three losses at one table end the run.
s, run = start(1)
for i in range(3):
    G.begin(s, 'lob-core')
    G.finish(s, 1)
assert run['status'] == 'failed'
try:
    G.begin(s, 'lob-core'); raise AssertionError('failed run went on')
except ValueError:
    pass


# A whole run, always winning and always keeping the most, refilling the deck from the pool so it stays legal.
def refill(run, banlist):
    pool = G.pool_list(run)
    lim = lambda c: min(G.limit_of(banlist, c), G.pool_count(run, c))
    main = [c for c in run['deck']['main'] if run['deck']['main'].count(c) <= lim(c)]
    seen = {}
    main2 = []
    for c in main:
        seen[c] = seen.get(c, 0) + 1
        if seen[c] <= lim(c):
            main2.append(c)
    for c in pool:
        if len(main2) >= 40:
            break
        if not G.is_extra(c) and main2.count(c) < lim(c):
            main2.append(c)
    extra = []
    for c in pool:
        if G.is_extra(c) and extra.count(c) < lim(c) and len(extra) < 15:
            extra.append(c)
    run['deck'] = dict(main=main2, extra=extra)


for pick in range(3):
    s, run = start(pick)
    size = G.pool_size(run)
    guard = 0
    while run['status'] == 'active':
        guard += 1
        assert guard < N + 50
        t = G.available_tables(run)[0]
        refill(run, t['banlist'])
        assert not G.deck_problems(run, run['deck'], t['banlist']), (t['id'], G.deck_problems(run, run['deck'], t['banlist']))
        G.begin(s, t['id'])
        G.finish(s, 0)
        p = run['pending']
        if p and p['stage'] == 'focus':
            G.choose_focus(s, random.Random(guard).choice(p['offers']))
        if p and p['stage'] == 'keep':
            G.keep_cards(s, p['cards'][:p['keep']])
        if p and p['stage'] == 'retire':
            G.retire_cards(s, random.Random(guard).sample(G.pool_list(run), p['retire']))
        assert run['pending'] is None
        assert G.pool_size(run) == size or run['status'] == 'complete', (t['id'], G.pool_size(run), size)
    assert run['status'] == 'complete' and len(run['tables']) == N, (run['status'], len(run['tables']))
    assert G.progress(run) == [N, G.chain()[-1]['label']] and G.chain()[-1].get('goal')
assert s['archive']['wins'] >= 1 and s['archive']['best'] == [N, G.chain()[-1]['label']]
v = G.view(s)
assert v['run']['status'] == 'complete' and isinstance(v['run']['pool'], list)
# Start screen counts (2026-11-29): cards owned out of every obtainable card, duelists found out of all at the tables.
st = G.static()['totals']
assert st['duelists'] == 1043 and st['cards'] > 9000, st  # every portrait (each look of a character) since 2026-12-02
assert 0 < v['discovered'] <= st['cards'] and 0 < v['met'] <= st['duelists'], (v['discovered'], v['met'])
# Duelists are counted once (several decks belong to one duelist) and an older save is backfilled from its beaten decks.
s2 = G.load()
s2['archive'].pop('met')
s2['archive']['defeated'] = [d for d in D['decks'] if G.duelist(d) == 'Yami Yugi'][:3]
assert len(s2['archive']['defeated']) >= 2
G.save(s2)
assert G.load()['archive']['met'][:1] == ['Yami Yugi'] and G.load()['archive']['met'].count('Yami Yugi') == 1
# ---- Portrait, relic slots and run options (2026-11-29) ----
s3 = G.load()
ic = [i['id'] for i in G.icons(s3)]
# Only Vagabond and Vagabonda of the OC portraits are free; the rest are TCG achievements (2026-12-03).
assert len(G.oc_icons()) >= 150 and ic[:2] == ['v-vagabond', 'v-vagabonda'] and not any(i.startswith('oc-') for i in ic)
beaten = [i for i in G.icons(s3) if i['id'].startswith('p-')]
assert beaten and all(i.get('name') for i in beaten), 'beaten duelists unlock their portraits'
try:
    G.set_portrait(s3, 'p-1'); raise AssertionError('locked portrait chosen')
except ValueError:
    pass
G.set_portrait(s3, ic[0])
# Every OC portrait starts with its assigned relic (2026-11-29); emptying the slot sticks.
assert G.slot(s3, ic[0]) and G.slot(s3, ic[0]) == G.assigned_slot(ic[0]), 'assigned relic pre-selected'
G.set_slot(s3, dict(icon=ic[0], relic=None))
assert G.slot(s3, ic[0]) is None, 'an emptied slot stays empty'
try:
    G.new_run(s3, dict(relic=True)); raise AssertionError('relic run with an empty slot')
except ValueError as e:
    assert 'relic slot' in str(e)
try:
    G.set_slot(s3, dict(icon=ic[0], relic='no_such_relic')); raise AssertionError('unknown relic accepted')
except ValueError:
    pass
G.set_slot(s3, dict(icon=ic[0], relic='eye'))
G.set_slot(s3, dict(icon=ic[1], relic='dragon'))
assert s3['archive']['slots'] == {ic[0]: 'eye', ic[1]: 'dragon'}
# A run with all three options: speed (4000 LP, Main Decks from 20), carry-over, the portrait's relic.
run = G.new_run(s3, dict(relic=True, carry=True, speed=True))
assert run['relic'] == 'eye' and run['portrait'] == ic[0] and run['lp'] == 4000 and G.min_main(run) == 20
G.choose_starter(s3, run['offers'][0]); G.choose_start_focus(s3, s3['run']['start_offers'][0])
run['deck']['main'] = run['deck']['main'][:20]
assert not G.deck_problems(run, run['deck'], G.current_banlist(run)), G.deck_problems(run, run['deck'], G.current_banlist(run))
tid = G.available_tables(run)[0]['id']
G.draw(s3, tid)
setup = G.begin(s3, tid)
assert setup['lp'] == 4000 and setup['enemyLP'] == 4000 and setup['speed'] and setup['relics'] == ['eye']
G.finish(s3, 0, 1234)
assert run['lp'] == 1234, run['lp']
G.keep_cards(s3, run['pending']['cards'][:run['pending']['keep']]) if run['pending'] and run['pending']['stage'] == 'keep' else None
if run['pending'] and run['pending']['stage'] == 'focus':
    G.choose_focus(s3, run['pending']['offers'][0])
    G.keep_cards(s3, run['pending']['cards'][:run['pending']['fee'].__len__()])
if run['pending'] and run['pending']['stage'] == 'retire':
    G.retire_cards(s3, G.pool_list(run)[:run['pending']['retire']])
run['deck']['main'] = [c for c in run['deck']['main'] if G.pool_count(run, c)][:20]
while len(run['deck']['main']) < 20:
    run['deck']['main'].append(next(c for c in G.pool_list(run) if not G.is_extra(c) and run['deck']['main'].count(c) < min(G.pool_count(run, c), 3)))
tid = G.available_tables(run)[0]['id']
G.draw(s3, tid)
assert G.begin(s3, tid)['lp'] == 1234, 'the LP left after a win start the next duel'
G.finish(s3, 1)
assert run['lp'] == 4000, 'a loss starts the next duel at full LP'
# Without options nothing changes: 8000 LP, 40-card minimum, no relic, LP never carried.
run = G.new_run(s3)
assert run['options'] == dict(relic=False, carry=False, speed=False, free=False, no_side=False, no_elite=False, no_banlist=False, length='full', fee=3, pool='fixed', losses=3, shop=False, adaptive='off', preset='custom', start='lob-core', start_deck='') and run['lp'] == 8000 and run['relic'] is None and G.min_main(run) == 40
# ---- Progressive tables (2026-11-29): one table after another, in level order ----
s4 = G.load()
run = G.new_run(s4)
G.choose_starter(s4, run['offers'][0]); G.choose_start_focus(s4, s4['run']['start_offers'][0])
order = [t['id'] for t in G.chain()]
assert [t['level'] for t in G.chain()] == sorted(t['level'] for t in G.chain())
assert [t['id'] for t in G.available_tables(run)] == [order[0]]
run['tables'][order[0]] = 'cleared'
assert [t['id'] for t in G.available_tables(run)] == [order[1]], 'Table 1-A opens only Table 1-B'
assert G.progress(run) == [1, G.chain()[0]['label']]
# An older run that cleared out of order continues with its first table not cleared.
run['tables'] = {order[0]: 'cleared', order[2]: 'cleared'}
assert [t['id'] for t in G.available_tables(run)] == [order[1]]
run['tables'][order[1]] = 'cleared'
assert [t['id'] for t in G.available_tables(run)] == [order[3]]
# An old record [level, %] becomes [tables cleared, label].
s4['archive']['best'] = [2, 50.0]
G.save(s4)
b = G.load()['archive']['best']
lv1 = sum(1 for t in G.chain() if t['level'] == 1)
assert b[0] > lv1 and isinstance(b[1], str) and b[1].startswith('Table 2-'), b

# ---- Name, Vagabond, random relic (2026-11-29) ----
s5 = G.load()
assert s5['archive']['portrait'] == 'v-vagabond' and s5['archive']['name']
assert [i['id'] for i in G.icons(s5)][:2] == ['v-vagabond', 'v-vagabonda']
G.set_portrait(s5, 'v-vagabonda')
assert s5['archive']['name'] == 'Vagabonda', 'a named portrait fills in the name'
duelist_icon = next(i for i in G.icons(s5) if i['id'].startswith('p-'))
G.set_portrait(s5, duelist_icon['id'])
assert s5['archive']['name'] == duelist_icon['name']
G.set_name(s5, '  Seto   K  ')
assert s5['archive']['name'] == 'Seto K'
# OC portraits are TCG achievements (2026-12-03): a locked one is refused; one earned by a Table One win can be chosen.
import table_one as T1, tcg_achievements as TA
try:
    G.set_portrait(s5, G.oc_icons()[100]); raise AssertionError('locked OC portrait chosen')
except ValueError:
    pass
_t = T1.load(); _f = T1.data()['formats'][0]['id']; _t['stats'] = {_f: {'wins': 1}}; T1.save(_t)
oc = next(x['item']['id'] for x in TA.data()['achievements'] if x['id'] == f't1:{_f}:wins:1')
G.set_portrait(s5, oc)
assert s5['archive']['name'] == 'Seto K', 'an OC portrait keeps the name'
try:
    G.set_name(s5, '   '); raise AssertionError('empty name')
except ValueError:
    pass
G.set_slot(s5, dict(icon=oc, relic='random'))
run = G.new_run(s5, dict(relic=True, name='Kaiba'))
assert run['relic'] in G.allowed_relics() and run['relic'] != 'random' and run['name'] == 'Kaiba'

# ---- Deck score and speed decks (2026-11-29) ----
assert G.power(55144522) > 50 and G.power(5053103) < 20  # Pot of Greed, Battle Ox
for deck_id in list(D['decks'])[::40]:
    d, sd = D['decks'][deck_id], G.speed_deck(deck_id)
    assert len(sd['main']) == min(20, len(d['main'])) and sd['extra'] == d['extra'], deck_id
    for c in set(sd['main']):
        assert sd['main'].count(c) <= d['main'].count(c), deck_id
    kinds = lambda m: [sum(1 for c in m if G._kind(c) == k) for k in ('monster', 'spell', 'trap')]
    assert all(abs(a * 20 / len(d['main']) - b) <= 1 for a, b in zip(kinds(d['main']), kinds(sd['main']))), (deck_id, kinds(d['main']), kinds(sd['main']))
    assert G.deck_score(sd) >= G.deck_score(d) - 1, 'the speed deck keeps the strongest cards'
run = G.new_run(s5, dict(speed=True))
G.choose_starter(s5, run['offers'][0]); G.choose_start_focus(s5, s5['run']['start_offers'][0])
tid = G.available_tables(run)[0]['id']
G.draw(s5, tid)
setup = G.begin(s5, tid)
assert len(setup['deck']['main']) == 20 and setup['deck'] == G.speed_deck(run['opponents'][tid])
v = G.view(s5)['run']
assert v['deck_score'] == G.deck_score(run['deck']) and set(v['power']) == {str(c) for c in run['pool']}
assert all(str(k) in G.static()['scores'] for k in list(D['decks'])[:5])
# Free run (user, 2026-12-02): no fee or retiring, cleared tables stay open with new rewards, no loss limit, chosen
# opponents, no records.
s6 = dict(s5); s6['archive'] = dict(s5['archive'], best=[0, 0]); s6['run'] = None
run = G.new_run(s6, dict(free=True)); G.choose_starter(s6, run['offers'][0]); G.choose_start_focus(s6, s6['run']['start_offers'][0])
tid = G.available_tables(run)[0]['id']; ops = G.table(tid)['opponents']
try:
    G.begin(s6, tid); raise AssertionError('Free run duel without a chosen opponent')
except ValueError:
    pass
G.draw(s6, dict(table=tid, opponent=ops[-1])); assert run['opponents'][tid] == ops[-1]
for _ in range(D['rules']['losses'] + 2):
    G.begin(s6, tid); G.finish(s6, 1)
assert run['status'] == 'active', 'Free runs have no loss limit'
size = G.pool_size(run); G.begin(s6, tid); assert G.finish(s6, 0)['fee'] == []
p = run['pending']
if p['stage'] == 'focus':
    G.choose_focus(s6, p['offers'][0]); p = run['pending']
first = list(p['cards']); G.keep_cards(s6, p['cards'][:p['keep']])
assert run['pending'] is None and G.pool_size(run) == size + p['keep'], 'Free runs keep cards without retiring'
assert tid in [t['id'] for t in G.available_tables(run)], 'cleared tables stay open'
G.draw(s6, dict(table=tid, opponent=ops[0])); G.begin(s6, tid); G.finish(s6, 0); p = run['pending']
if p['stage'] == 'focus':
    G.choose_focus(s6, p['offers'][0]); p = run['pending']
assert p['key'] == tid + '#2' and p['cards'] != first, 'a replayed table draws new rewards'
assert s6['archive']['best'] == [0, 0], 'Free runs set no records'
# Opponent deck edits (2026-12-02): the table's card pool and banlist, saved edits used everywhere, reset restores.
k = D['tables'][5]['opponents'][0]
info = G.deck_edit_info(k)
assert info['deck'] == info['original'] and not info['edited'] and set(info['deck']['main']) <= set(info['pool'])
later = [c for c in G.deck_pool(D['tables'][-1]['opponents'][0]) if c not in set(info['pool'])]
assert later, 'a later table has cards an early one does not'
m = list(info['deck']['main'])
for bad, why in ((m[:30], 'size'), (m[:-1] + [later[0]], 'pool')):
    try:
        G.save_deck_edit(dict(deck=k, main=bad, extra=info['deck']['extra'])); raise AssertionError(why)
    except ValueError:
        pass
swap = next(c for c in info['pool'] if c not in m and not G.is_extra(c) and str(c) not in info['limits'])
m[-1] = swap
assert G.save_deck_edit(dict(deck=k, main=m, extra=info['deck']['extra']))['edited']
assert G.data()['decks'][k]['main'] == m and G.speed_deck(k)['main'] == G.reduce_deck(m)
assert G.reset_deck_edit(k)['edited'] is False and G.data()['decks'][k]['main'] == info['original']['main']
# Every opponent deck follows the deck rules of its table (2026-12-02: the nine that did not were fixed by
# tools/fix_gauntlet_deck_rules.py as planner overrides); a new import that breaks one shows here.
broken = {k: G.deck_edit_problems(k, G.data()['decks'][k]) for t in D['tables'] for k in t['opponents']}
broken = {k: p for k, p in broken.items() if p}
assert not broken, list(broken.items())[:3]
for fixed in ('mrd-clown-school', 'sdj-red-eyes', 'nech-row-1001'):
    assert not any(G.is_extra(c) for c in G.speed_deck(fixed)['main']), fixed
# Speed versions (2026-12-02): their own edits, 20-30 Main from the table's pool, scores for both, reset to default.
info = G.deck_edit_info(k)
assert info['speed']['main'] == info['speed_original'] and not info['speed_edited']
assert info['scores'] == dict(deck=G.deck_score(G.data()['decks'][k]), speed=G.deck_score(G.speed_deck(k)))
sm = list(info['speed']['main']) + [swap]
assert G.save_speed_edit(dict(deck=k, main=sm))['speed_edited'] and G.speed_deck(k)['main'] == sm
for bad in (sm[:10], sm[:-1] + [later[0]]):
    try:
        G.save_speed_edit(dict(deck=k, main=bad)); raise AssertionError('accepted a broken Speed deck')
    except ValueError:
        pass
assert not G.reset_speed_edit(k)['speed_edited'] and G.speed_deck(k)['main'] == info['speed_original']
assert not G.save_speed_edit(dict(deck=k, main=info['speed_original']))['speed_edited'], 'the default is not stored as an edit'
print('gauntlet ok')
