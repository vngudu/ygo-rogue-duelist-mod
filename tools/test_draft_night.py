"""Draft Night rules (draft_night.py, Quick Draft in the user's Master Duel mod): content, offers (five different
cards, one band, copies respected), a whole draft in every cube, deck checks, the duel order, a clear and a loss."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import draft_night as N
import gauntlet as G


def fails(f, *a):
    try:
        f(*a)
    except ValueError as e:
        return str(e)
    raise AssertionError(f'{f.__name__} should have failed')


card = N._card


def portrait_file(p):
    """A Gauntlet portrait, or a Yu-Gi-Oh Studio one ("studio/<id>", the Rush characters)."""
    return G.HERE / (f"assets/personal/portraits/{p}.png" if str(p).startswith('studio/') else f"assets/gauntlet/portraits/{p}.jpg")


D = N.data()
assert [c['id'] for c in D['cubes']] == ['duelist-kingdom', 'goat', 'perfect-circle', 'edison', 'hat', 'duelist-alliance', 'toss', 'rush']
for cb in D['cubes']:
    assert cb['mainTarget'] == 45 and cb['extraRounds'] in (2, 5), cb['id']
    for c in cb['cards']:
        assert card(c['id']), (cb['id'], c['id'])
        assert bool(c.get('extra')) == bool(int(card(c['id'])['data']['type']) & G.EXTRA_TYPES), (cb['id'], c['id'])
    for o in cb['opponents']:
        assert len(o['main']) == 40 and all(card(x) for x in o['main'] + o['extra']), (cb['id'], o['id'])
        assert portrait_file(o['portrait']).exists(), o['portrait']

s = N.load()
assert fails(N.begin, s) == 'Start a draft first.'
assert fails(N.new_draft, s, 'nope') == 'Unknown Draft Night cube.'

# ---- A whole draft in every cube: offers are five different cards of one section; picks respect the copies ----
for cb in D['cubes']:
    run = N.new_draft(s, cb['id'])
    rounds = 0
    while run['phase'] == 'draft':
        offer = run['offer']
        assert len(offer) == 5 == len(set(offer)), offer
        cards = [cb['_cards'][c] for c in offer]
        assert all(bool(c.get('extra')) == run['offer_extra'] for c in cards)
        taken = N._taken(run)
        assert all(taken.get(c['id'], 0) < N.limit(cb, N.settings(run), c['id']) for c in cards)  # Singleton/Multi setting, not the cube list
        if rounds == 0:
            assert 'exactly 3' in fails(N.pick, s, offer[:2])
            assert 'exactly 3' in fails(N.pick, s, [offer[0]] * 3)
            assert fails(N.skip_extra, s) == 'Finish the Main Deck first.'
        N.pick(s, offer[:3])
        rounds += 1
    assert run['phase'] == 'review' and len(run['main']) == 45 and len(run['extra']) <= cb['extraRounds'] * 3, (cb['id'], len(run['extra']))
    taken = N._taken(run)
    assert all(n <= N.limit(cb, N.settings(run), c) for c, n in taken.items()), cb['id']
    N.confirm(s)
    assert not N.view(s)['run']['problems'], (cb['id'], N.view(s)['run']['problems'])
    print(cb['name'], rounds, 'rounds,', len(run['extra']), 'Extra picks')

# Offers bundle cards of similar strength (2026-11-29): an offer's card power spread is far below that of five random
# cards of the cube.
import random, gauntlet
run = N.new_draft(s, 'duelist-kingdom')
cb = N.cube('duelist-kingdom')
spread = lambda ids: max(map(gauntlet.power, ids)) - min(map(gauntlet.power, ids))
main_ids = [c['id'] for c in cb['cards'] if not c.get('extra')]
rr = random.Random(5)
offered, randomly = [], []
for _ in range(8):
    offered.append(spread(run['offer']))
    randomly.append(spread(rr.sample(main_ids, 5)))
    N.pick(s, run['offer'][:3])
assert sum(offered) / len(offered) < 0.5 * sum(randomly) / len(randomly), (offered, randomly)
# Skipping the Extra rounds once the Main Deck is done.
while not run['offer_extra']:
    N.pick(s, run['offer'][:3])
N.skip_extra(s)
assert run['phase'] == 'review' and run['extra'] == []
N.confirm(s)

# ---- Deck checks: 40-45 drafted Main cards, only drafted copies ----
main = run['main']
N.save_deck(s, dict(main=main[:40], extra=[]))
assert 'drafted copies' in fails(N.save_deck, s, dict(main=main[:39] + [next(c['id'] for c in cb['cards'] if c['id'] not in main and not c.get('extra'))], extra=[]))
assert N.view(s)['run']['problems'] == []
N.save_deck(s, dict(main=main[:30], extra=[]))
assert N.view(s)['run']['problems'][0].startswith('Main Deck needs') and fails(N.begin, s).startswith('Main Deck needs')
N.save_deck(s, dict(main=main, extra=[]))

# ---- Duels: no duelist twice; a pending duel keeps its opponent; draws change nothing; beating all clears ----
first = N.begin(s)
assert N.begin(s)['opponent'] == first['opponent'] and len(first['player']['main']) == 45
assert fails(N.new_draft, s, 'goat') == 'Finish your pending duel first.'
assert N.finish(s, -1)['result'] == 'draw' and run['beaten'] == [] and run['phase'] == 'ready'
seen = []
for n in range(len(cb['opponents'])):
    o = N.begin(s)['opponent']
    assert o not in seen
    seen.append(o)
    r = N.finish(s, 0)
    assert r['streak'] == n + 1
assert r['result'] == 'cleared' and run['phase'] == 'cleared' and fails(N.begin, s).startswith('You beat every duelist')
st = s['stats']['duelist-kingdom']
assert st['bestStreak'] == len(cb['opponents']) == 37 and st['clears'] == 1 and st['drafts'] == 2
assert st['duelists'][first['opponent']] == dict(draws=1, wins=1)

# ---- A loss ends the draft ----
run = N.new_draft(s, 'toss')
while run['phase'] == 'draft':
    N.pick(s, run['offer'][:3])
N.confirm(s)
o = N.begin(s)['opponent']
assert N.finish(s, 1)['result'] == 'loss' and run['phase'] == 'lost'
assert s['stats']['toss']['duelists'][o] == dict(losses=1) and fails(N.begin, s) == 'This draft is over. Start a new one.'

# ---- Abandon, save and dispatch ----
N.new_draft(s, 'hat')
N.abandon(s)
assert s['run']['phase'] == 'lost'
N.save(s)
r = N.dispatch('state', None)
assert r['draftnight']['stats']['duelist-kingdom']['clears'] == 1
assert len(N.static()['cubes']) == 8
# ---- Speed duel (2026-11-29) ----
s3 = N.load()
run = N.new_draft(s3, dict(cube='goat', speed=True))
while run['phase'] == 'draft':
    N.pick(s3, run['offer'][:3])
N.confirm(s3)
N.save_deck(s3, dict(main=run['main'][:20], extra=[]))
assert N.view(s3)['run']['min_main'] == 20 and not N.view(s3)['run']['problems']
setup = N.begin(s3)
o = N.cube('goat')['_opponents'][setup['opponent']]
assert len(setup['deck']['main']) == 20 and all(setup['deck']['main'].count(c) <= o['main'].count(c) for c in setup['deck']['main'])
assert setup['lp'] == 4000 and setup['speed'] and not setup['rush']

# ---- Rush (2026-11-30): every Rush card once, Rush rules, one Legend of each kind ----
rush = N.cube('rush')
ids = [c['id'] for c in rush['cards']]
assert rush['rush'] and len(ids) == len(set(ids)) >= 2000 and all(c['copies'] == 1 for c in rush['cards'])
assert len({card(c)['name'] for c in ids}) == len(ids), 'reprints are one card'
for o in rush['opponents']:
    assert len(set(o['main'])) == len(o['main']) and not G.rush_problems(o['main'] + o['extra']), o['id']
s4 = N.load()
run = N.new_draft(s4, dict(cube='rush', speed=True))
assert not run['speed'] and run['main_max'] == 45
while run['phase'] == 'draft':
    N.pick(s4, run['offer'][:3])
legends = [c for c in run['main'] + run['extra'] if G.rush_cards()[c]['legend']]
assert len(legends) == len({N._kind(c) for c in legends}) <= 3, 'one Legend of each kind'
N.confirm(s4)
assert not N.view(s4)['run']['problems']
setup = N.begin(s4)
assert setup['rush'] and not setup['speed'] and setup['lp'] == 8000
assert setup['opponent'] in rush['_opponents']
# The Legend rule in the deck check.
leg = [c['id'] for c in rush['cards'] if G.rush_cards()[c['id']]['legend'] and N._kind(c['id']) == 'Monster'][:2]
assert any(p.startswith('One Legend Monster') for p in G.rush_problems(leg))
# Opponent deck edits (deck_edits.py, 2026-12-03): the mode's card pool, save, Speed version from the edit, Speed edits,
# resets; every roster deck follows the rules.
import gauntlet as _G
import draft_night as DN
for _ref, _row in [(dict(cube=c['id'], duelist=c['opponents'][0]['id']), None) for c in DN.data()['cubes'][:2]]:
    _i = DN.deck_edit_info(_ref)
    assert _i['deck'] == _i['original'] and not _i['edited'] and not DN._check(_ref, _i['deck']), _ref
    _m = list(_i['deck']['main']); _c = next(x for x in _i['pool'] if x not in _m and not _G.is_extra(x) and str(x) not in _i['limits']); _m[-1] = _c
    _r = DN.save_deck_edit(dict(_ref, main=_m, extra=_i['deck']['extra']))
    assert _r['edited'] and _r['speed']['main'] == _G.reduce_deck(_m), 'the Speed version follows an edited deck'
    for _bad in (_m[:20], _m[:-1] + [999999999]):
        try:
            DN.save_deck_edit(dict(_ref, main=_bad, extra=_i['deck']['extra'])); raise AssertionError('accepted a broken deck')
        except ValueError:
            pass
    _s = list(_r['speed']['main']) + [_c]
    assert DN.save_speed_edit(dict(_ref, main=_s))['speed_edited']
    assert not DN.reset_speed_edit(_ref)['speed_edited'] and not DN.reset_deck_edit(_ref)['edited']
print('draft night ok')
