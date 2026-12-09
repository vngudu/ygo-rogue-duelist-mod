"""Table One rules (table_one.py, King of the Hill in the user's Master Duel mod): content, the three ways in, the
opponent order without repeats, streaks, draws, losses, records and the custom deck checks."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import table_one as T
import gauntlet as G


def fails(f, *a):
    try:
        f(*a)
    except ValueError as e:
        return str(e)
    raise AssertionError(f'{f.__name__} should have failed')


def portrait_file(p):
    """A Gauntlet portrait, or a Yu-Gi-Oh Studio one ("studio/<id>", the Rush characters)."""
    return G.HERE / (f"assets/personal/portraits/{p}.png" if str(p).startswith('studio/') else f"assets/gauntlet/portraits/{p}.jpg")


D = T.data()
assert [f['id'] for f in D['formats']] == ['goat', 'edison', 'hat', 'toss', 'rush']
for f in D['formats']:
    assert len(f['characters']) == len(f['_chars']) == (400 if not f.get('rush') else len(f['characters'])) >= 80, f['id']
    assert len(f['pool']) >= 1600, f['id']
    for c in f['characters']:
        assert 40 <= len(c['main']) <= 60 and len(c['extra']) <= 15, (f['id'], c['id'])
        assert all(T._card(x) for x in c['main'] + c['extra']), (f['id'], c['id'])
        assert all(T.is_extra(x) for x in c['extra']), (f['id'], c['id'])
        assert max(map((c['main'] + c['extra']).count, set(c['main'] + c['extra']))) <= 3, (f['id'], c['id'])
        assert portrait_file(c['portrait']).exists(), c['portrait']
    assert all(T._card(int(x)) for x in f['pool']), f['id']
# GOAT (April 2005) limits Pot of Greed and Graceful Charity to one copy.
goat = T.fmt('goat')['pool']
assert goat.get('55144522') == 1 and goat.get('79571449') == 1, (goat.get('55144522'), goat.get('79571449'))
# Formats grow: Edison has Synchro Monsters, HAT Xyz Monsters, TOSS Link Monsters; GOAT none of them.
has = lambda fid, bit: any(int(T._card(int(x))['data']['type']) & bit for x in T.fmt(fid)['pool'])
assert not has('goat', 0x2000) and has('edison', 0x2000) and has('hat', 0x800000) and has('toss', 0x4000000)
assert not has('hat', 0x1000000) and not has('hat', 0x4000000)

# ---- A character run: the opponents are the other 399, without repeats ----
s = T.load()
assert fails(T.begin, s).startswith('Start a Table One run')
assert fails(T.new_run, s, dict(format='goat', character='nobody')) == 'Unknown character.'
first = T.fmt('goat')['characters'][0]['id']
run = T.new_run(s, dict(format='goat', character=first))
assert T.view(s)['run']['left'] == 399 and not T.view(s)['run']['problems']
assert fails(T.save_deck, s, dict(main=[], extra=[])) == 'A character deck is read-only.'
seen = set()
setup = T.begin(s)
assert setup['opponent'] != first and setup['player']['main'] == T.fmt('goat')['_chars'][first]['main']
# A duel that was never reported keeps its opponent.
assert T.begin(s)['opponent'] == setup['opponent'] and run['duels'] == 1
assert fails(T.new_run, s, dict(format='goat', character='random')) == 'Finish your pending duel first.'
assert fails(T.save_deck, s, dict(main=[], extra=[])) == 'Finish your pending duel first.'
for n in range(399):
    if n:
        setup = T.begin(s)
    assert setup['opponent'] not in seen and setup['opponent'] != first
    seen.add(setup['opponent'])
    r = T.finish(s, 0)
    assert r['result'] == 'win' and r['streak'] == n + 1
assert len(seen) == 399 and run['remaining'] == []
# The roster refills: the 400th duel faces one of the 399 again.
assert T.begin(s)['opponent'] in seen
# A draw resets the streak but the run goes on; the opponent stays in the roster.
assert T.finish(s, -1) == dict(result='draw', streak=0, opponent=run['opponent']) and run['phase'] == 'ready'
assert run['opponent'] in run['remaining']
T.begin(s)
T.finish(s, 0)
T.begin(s)
assert T.finish(s, 1)['result'] == 'loss' and run['phase'] == 'lost'
assert fails(T.begin, s) == 'This run is over. Start a new one.'
st = s['stats']['goat']
assert st['wins'] == 400 and st['draws'] == 1 and st['losses'] == 1 and st['bestStreak'] == 399
assert st['characters'][first] == dict(wins=400, draws=1, losses=1, bestStreak=399)
T.save(s)
assert T.load()['stats']['goat']['bestStreak'] == 399

# ---- Random picks a character ----
run = T.new_run(s, dict(format='edison', character='random'))
assert run['selected'] in T.fmt('edison')['_chars']

# ---- Build your own: the whole pool with its limits, all 400 opponents ----
run = T.new_run(s, dict(format='goat', character='custom_full'))
v = T.view(s)['run']
assert v['custom'] and v['left'] == 400 and v['deck'] == dict(main=[], extra=[]) and v['problems'][0].startswith('Main Deck needs')
assert fails(T.begin, s).startswith('Main Deck needs')
# A roster deck copied into the custom deck is legal.
deck = T.fmt('goat')['_chars'][first]
T.save_deck(s, dict(main=deck['main'], extra=deck['extra']))
assert not T.view(s)['run']['problems']
# Limited cards: two Pot of Greed are refused; a card outside the format is refused; Main-only cards in the Extra too.
assert 'at most 1' in fails(T.save_deck, s, dict(main=[55144522, 55144522], extra=[]))
toss_only = next(int(x) for x in T.fmt('toss')['pool'] if x not in goat and not T.is_extra(int(x)))
assert 'not in this pool' in fails(T.save_deck, s, dict(main=[toss_only], extra=[]))
assert 'wrong deck section' in fails(T.save_deck, s, dict(main=[], extra=[deck['main'][0]]))
assert T.begin(s)['opponent'] in T.fmt('goat')['_chars']
T.finish(s, 0)
assert s['stats']['goat']['characters']['custom_full']['wins'] == 1

# ---- Instant draft: 200 different cards, three copies each, limits still apply ----
run = T.new_run(s, dict(format='hat', character='custom_instant'))
pool = run['pool']
assert len(pool) == 200 == len(set(pool)) and sum(not T.is_extra(c) for c in pool) >= 40
assert all(str(c) in T.fmt('hat')['pool'] for c in pool)
main = [c for c in pool if not T.is_extra(c)]
outside = next(int(x) for x in T.fmt('hat')['pool'] if int(x) not in pool and not T.is_extra(int(x)))
assert 'not in this pool' in fails(T.save_deck, s, dict(main=[outside], extra=[]))
assert T.owned(run, main[0]) == min(3, T.fmt('hat')['pool'][str(main[0])])
legal = [c for c in main for _ in range(T.owned(run, c))][:40]
T.save_deck(s, dict(main=legal, extra=[]))
assert not T.view(s)['run']['problems'] and len(T.begin(s)['player']['main']) == 40
T.finish(s, 1)

# ---- Abandon ends a ready run; dispatch and the client's static data ----
run = T.new_run(s, dict(format='toss', character='random'))
T.abandon(s)
assert s['run']['phase'] == 'lost'
st = T.static('toss')
assert len(st['formats']) == 5 and len(st['pool']) == len(T.fmt('toss')['pool'])
r = T.dispatch('state', None)
assert r['tableone']['run']['phase'] == 'lost' and r['tableone']['stats']['goat']['bestStreak'] == 399
# ---- Speed duel (2026-11-29): character and opponents play their prepared 20-card decks, only their own cards ----
import gauntlet as G
s2 = T.load()
ch = T.fmt('edison')['characters'][7]
run = T.new_run(s2, dict(format='edison', character=ch['id'], speed=True))
setup = T.begin(s2)
opp = T.fmt('edison')['_chars'][setup['opponent']]
for got, src in ((setup['player'], ch), (setup['deck'], opp)):
    assert len(got['main']) == min(20, len(src['main'])) and got['extra'] == src['extra']
    assert all(got['main'].count(c) <= src['main'].count(c) for c in set(got['main'])), 'speed decks stay inside the deck'
assert setup['lp'] == setup['enemyLP'] == 4000 and setup['speed']
assert setup['deck']['main'] == G.speed_main('table-one', f"edison:{opp['id']}", [])
T.finish(s2, 1)
assert any(x.startswith('Speed duel') for x in T.view(s2)['run']['ending']['settings'])
run = T.new_run(s2, dict(format='goat', character='custom_full', speed=True))
assert T.view(s2)['run']['min_main'] == 20
T.save_deck(s2, dict(main=T.fmt('goat')['characters'][0]['main'][:20], extra=[]))
assert not T.view(s2)['run']['problems']
sc = T.static()['scores']
assert len(sc['goat']) == 400 and all(isinstance(v, list) and len(v) == 2 for v in sc['goat'].values())

# ---- Rush (2026-11-30): the full Rush pool, competitive character decks, Rush rules ----
f = T.fmt('rush')
assert f['rush'] and all(v == (1 if G.rush_cards()[int(k)]['legend'] else 3) for k, v in f['pool'].items())
for c in f['characters']:
    assert len(c['main']) == 40 and not G.rush_problems(c['main'] + c['extra']), c['id']
    assert max(map(c['main'].count, set(c['main']))) == 3, 'competitive decks play copies'
assert len({c['deck'] for c in f['characters']}) > len(f['characters']) * 0.8, 'diverse decks'
s5 = T.load()
run = T.new_run(s5, dict(format='rush', character=f['characters'][0]['id'], speed=True))
assert not run['speed'] and not T.view(s5)['run']['problems']
setup = T.begin(s5)
assert setup['rush'] and not setup['speed'] and setup['lp'] == 8000 and setup['opponent'] in f['_chars']
T.finish(s5, 1)
assert 'Rush Duel rules' in T.view(s5)['run']['ending']['settings']
run = T.new_run(s5, dict(format='rush', character='custom_full'))
leg = next(k for k, v in f['pool'].items() if v == 1)
deck = dict(main=f['characters'][1]['main'][:39] + [int(leg)] * 2, extra=[])
assert any('Legend' in p for p in T.deck_problems(run, deck))
# Saved decks of the full-pool editor (2026-12-02): per format, replaced by name, deleted.
import table_one as T1
s9 = T1.load(); f0 = T1.data()['formats'][0]['id']; f1 = T1.data()['formats'][1]['id']
T1.save_saved_deck(s9, dict(format=f0, name='Goat A', main=[1, 2, 3], extra=[]))
T1.save_saved_deck(s9, dict(format=f0, name='goat a', main=[4], extra=[]))
rows = T1.saved_decks(s9, dict(format=f0))
assert len(rows) == 1 and rows[0]['main'] == [4], rows
assert T1.saved_decks(s9, dict(format=f1)) == []
assert T1.delete_saved_deck(s9, dict(format=f0, name='goat a')) == []
for bad in (dict(format=f0, name=''), dict(format='nope', name='x')):
    try:
        T1.save_saved_deck(s9, bad); raise AssertionError(bad)
    except ValueError:
        pass
# Opponent deck edits (deck_edits.py, 2026-12-03): the mode's card pool, save, Speed version from the edit, Speed edits,
# resets; every roster deck follows the rules.
import gauntlet as _G
import table_one as T1
for _ref, _row in [(dict(format=f['id'], char=f['characters'][0]['id']), None) for f in T1.data()['formats'][:2]]:
    _i = T1.deck_edit_info(_ref)
    assert _i['deck'] == _i['original'] and not _i['edited'] and not T1._check(_ref, _i['deck']), _ref
    _m = list(_i['deck']['main']); _c = next(x for x in _i['pool'] if x not in _m and not _G.is_extra(x) and str(x) not in _i['limits']); _m[-1] = _c
    _r = T1.save_deck_edit(dict(_ref, main=_m, extra=_i['deck']['extra']))
    assert _r['edited'] and _r['speed']['main'] == _G.reduce_deck(_m), 'the Speed version follows an edited deck'
    for _bad in (_m[:20], _m[:-1] + [999999999]):
        try:
            T1.save_deck_edit(dict(_ref, main=_bad, extra=_i['deck']['extra'])); raise AssertionError('accepted a broken deck')
        except ValueError:
            pass
    _s = list(_r['speed']['main']) + [_c]
    assert T1.save_speed_edit(dict(_ref, main=_s))['speed_edited']
    assert not T1.reset_speed_edit(_ref)['speed_edited'] and not T1.reset_deck_edit(_ref)['edited']
print('table one ok')
