"""Gauntlet run settings (user, 2026-12-07): the new start (starter deck plus four boosters of a chosen focus), the
starting point (any core booster, a chosen opponent), run length, table fee, pool size, losses per table, the staple
wheel and the presets."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G

D = G.data()
ids = lambda run: [t['id'] for t in G.run_chain(run)]

# Presets: the options say which preset they match, anything else is 'custom'.
assert G.clean_options({})['preset'] == 'classic'
assert G.clean_options(dict(length='year', fee=1))['preset'] == 'quick'
assert G.clean_options(dict(fee=0, pool='growing', wheel=True))['preset'] == 'relaxed'
assert G.clean_options(dict(fee=5, losses=1))['preset'] == 'hardcore'
assert G.clean_options(dict(fee=1))['preset'] == 'custom'
# Bad values fall back to Classic; the start must be a core booster.
o = G.clean_options(dict(length='x', fee=2, pool='huge', losses=9, start='lob-elite'))
assert (o['length'], o['fee'], o['pool'], o['losses'], o['start']) == ('full', 3, 'fixed', 3, 'lob-core')

# Run length. Full: every table. One per year: the start, the first core booster of each later year, the final table.
full = ids({'options': {}})
assert full[0] == 'lob-core' and full[-1] == 'etco-elite' and len(full) == len(D['tables'])
year = ids({'options': dict(length='year')})
assert year[0] == 'lob-core' and year[-1] == 'etco-elite' and len(year) == 20, len(year)
assert len({G.table(t)['date'][:4] for t in year}) == 19
# Era: from the start to the end of its era (Pendulum: levels 52-63).
era = ids({'options': dict(length='era', start='duea-core')})
assert era[0] == 'duea-core' and all(52 <= G.table(t)['level'] <= 63 for t in era) and G.table(era[-1])['level'] == 63
assert G.era_of(52) == 'Pendulum' and G.era_of(27) == 'Classic' and G.era_of(75) == 'Link'
# A later start leaves out the earlier tables, also with the other settings.
late = ids({'options': dict(start='genf-core', no_side=True)})
assert late[0] == 'genf-core' and all(G.table(t)['level'] >= 40 for t in late)

# The new start at a later core booster with the usual starter offers.
s = G.load()
run = G.new_run(s, dict(start='duea-core'))
assert run['options']['start_deck'] == '' and len(run['offers']) == D['starterOffers'] and run['opponents'] == {}
G.choose_starter(s, run['offers'][0])
st = D['_starters'][run['starter']]
assert G.pool_size(run) == len(st['main']) + len(st['extra'])  # no reserve
focus_ids = [f['id'] for f in D['boosters'][G.table('duea-core')['reward']['choice']]['focus']]
assert run['start_offers'] == focus_ids
try:
    G.choose_start_focus(s, 'nope'); raise AssertionError('unknown focus accepted')
except ValueError:
    pass
G.choose_start_focus(s, focus_ids[-1])
pack = {c['id'] for c in D['products'][D['boosters'][G.table('duea-core')['reward']['choice']]['pack']]}
assert run['status'] == 'active' and len(run['opening']['cards']) == 32 and set(run['opening']['cards']) <= pack
assert G.pool_size(run) == len(st['main']) + len(st['extra']) + 32
assert [t['id'] for t in G.available_tables(run)] == ['duea-core'] and G.current_banlist(run) == G.table('duea-core')['banlist']
G.opening_seen(s)
assert 'opening' not in run
assert G.view(s)['run']['chain'][0] == 'duea-core'


def fresh(**o):
    s = G.load()
    run = G.new_run(s, o)
    G.choose_starter(s, run['offers'][0])
    G.choose_start_focus(s, run['start_offers'][0])
    run['deck'] = dict(main=G.pool_list(run)[:40], extra=[])
    run['deck']['main'] = [c for c in run['deck']['main'] if not G.is_extra(c)]
    return s, run


def win(s, run):
    tid = G.available_tables(run)[0]['id']
    run['active'] = tid
    G.finish(s, 0)
    return tid


# Table fee: 0, 1, 5 cards.
for fee in (0, 1, 5):
    s, run = fresh(fee=fee)
    win(s, run)
    assert len(run['pending']['fee']) == fee, (fee, run['pending']['fee'])
# Growing pool: keeping more than the fee retires nothing.
s, run = fresh(fee=1, pool='growing')
win(s, run)
G.choose_focus(s, run['pending']['offers'][0])
before = G.pool_size(run)
G.keep_cards(s, dict(indexes=list(range(run['pending']['keep']))))
assert run['pending'] is None and G.pool_size(run) == before + 9
# Fixed pool: keeping 9 with a fee of 1 means retiring 8.
s, run = fresh(fee=1)
win(s, run)
G.choose_focus(s, run['pending']['offers'][0])
G.keep_cards(s, dict(indexes=list(range(run['pending']['keep']))))
assert run['pending']['stage'] == 'retire' and run['pending']['retire'] == 8
# Losses per table: one loss ends a Hardcore run.
s, run = fresh(fee=5, losses=1)
run['active'] = 'lob-core'
G.finish(s, 1)
assert run['status'] == 'failed' and run['ended'].startswith('A loss')
s, run = fresh()
for n in (1, 2):
    run['active'] = 'lob-core'; G.finish(s, 1)
assert run['status'] == 'active'
run['active'] = 'lob-core'; G.finish(s, 1)
assert run['status'] == 'failed' and run['ended'].startswith('Three losses')

# Staple wheel: after the last duel of a level (One per year: every table) and after elite duels.
s, run = fresh(length='year', fee=0, pool='growing', wheel=True)
tid = win(s, run)
G.choose_focus(s, run['pending']['offers'][0])
G.keep_cards(s, dict(indexes=[0]))
p = run['pending']
assert p and p['stage'] == 'wheel' and len(p['wheel']) == 3, p
ban = G.table(tid)['banlist']
assert all(G.limit_of(ban, c) > 0 for c in p['wheel'])
pick = p['wheel'][2]
n = G.pool_count(run, pick)
G.choose_staple(s, 2)
assert run['pending'] is None and G.pool_count(run, pick) == n + 1 and run['last_reward']['staple'] == pick
# Full length: no wheel after a core booster that is not the last table of its level; the elite duel turns it.
s, run = fresh(fee=0, pool='growing', wheel=True)
assert not G.wheel_after(run, 'lob-core') and G.wheel_after(run, 'lob-elite')
# The wheel's staples are the strongest cards the Gauntlet has given up to that table.
assert len(G.staples('lob-elite')) == 40 and G.power(G.staples('lob-elite')[0]) >= G.power(G.staples('lob-elite')[-1])
# Without the wheel nothing extra is offered.
s, run = fresh(length='year', fee=0)
win(s, run)
assert 'wheel' not in run['pending']
print('PASS gauntlet settings dec07: new start, starting point, run length, fee, pool size, losses, staple wheel, presets')

# Starter deck (user, 2026-12-07: "offer 1 of the opponent decks for the player as starter deck. not as a chooser of an
# opponent to duel against"): a chosen duelist's deck at the starting table is the pool, the focus comes next, and that
# duelist never sits at the first table. 'random' draws one of them; an id from another table falls back to the usual offers.
ops = G.table('duea-core')['opponents']
pick = ops[1]
s = G.load()
run = G.new_run(s, dict(start='duea-core', start_deck=pick))
d = D['decks'][pick]
assert run['options']['start_deck'] == pick and run['starter'] == 'deck:' + pick and run['starter_deck'] == pick and run['offers'] == []
assert run['status'] == 'starter' and sorted(run['deck']['main']) == sorted(d['main']) and sorted(run['deck']['extra']) == sorted(d['extra'])
assert G.pool_size(run) == len(d['main']) + len(d['extra']) and d['character'] in run['starter_label']
try:
    G.choose_starter(s, 'anything'); raise AssertionError('a second starter was accepted')
except ValueError:
    pass
G.choose_start_focus(s, run['start_offers'][0])
assert run['status'] == 'active' and G.pool_size(run) == len(d['main']) + len(d['extra']) + 32
assert G.opponent_for(run, 'duea-core') != pick
seen = set()
for _ in range(25):
    r = G.new_run(G.load(), dict(start='duea-core', start_deck='random'))
    assert r['starter_deck'] in ops and r['options']['start_deck'] == 'random'
    assert G.opponent_for(r, 'duea-core') != r['starter_deck']
    seen.add(r['starter_deck'])
assert len(seen) > 1
other = next(x for x in G.table('lob-core')['opponents'] if x not in ops)
assert G.clean_options(dict(start='duea-core', start_deck=other))['start_deck'] == ''
print("PASS gauntlet starter deck: a starting-table duelist's deck (chosen or random) is the starter, never the first opponent")
