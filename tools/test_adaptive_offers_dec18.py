"""Adaptive offers (adaptive_cards.py; user, 2026-12-18: "Build an adaptive Shop and add a setting, also use similar in
draft night"). Gauntlet: a run's setting (old runs off), booster slots, staple wheel spins and side rewards lean toward
cards that fit the deck; off leaves every pull exactly as before; the shop marks fitting cards. Draft Night: the same
setting on its offers, old drafts off, off leaves offers as before; a fifth level, Very strong (max), and no
archetype bonus any more (2026-12-19)."""
import random, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import adaptive_cards as A, gauntlet as G, draft_night as N

# Scores: a Blue-Eyes deck.
deck = [89631139] * 3 + [5318639, 44095762, 55144522]
p = A.Profile(deck, G._card)
assert p.score(38517737) >= 4  # Blue-Eyes Alternative White Dragon: the archetype
assert A.Profile([38517737], G._card).score(89631139) == 5  # Alternative names Blue-Eyes White Dragon
assert p.score(23995346) >= 4  # Blue-Eyes Ultimate Dragon: the archetype
assert p.score(5318639) == 2   # owned
assert p.score(46986414) == 0  # Dark Magician
assert A.swap(p, 46986414, [46986414, 38517737], 1.0, 'k') == 38517737
assert A.swap(p, 46986414, [46986414, 38517737], 0, 'k') == 46986414
assert A.swap(p, 5318639, [38517737], 1.0, 'k') == 5318639  # a fitting pick stays

# ---- Gauntlet ----
assert G.clean_options({})['adaptive'] == 'off'  # a run from before the setting
assert G.clean_options({'adaptive': 'strong'})['adaptive'] == 'strong'
assert G.clean_options({'adaptive': 'x'})['adaptive'] == 'off'
assert G.clean_options({'adaptive': 'strong', 'shop': True})['preset'] == 'classic'  # not part of the presets

s = G.load()
G.new_run(s, dict(adaptive='strong'))
run = s['run']
assert G.options(run)['adaptive'] == 'strong'
G.choose_starter(s, run['offers'][0])
D = G.data()
t = G.table(G.first_table())
ch = D['boosters'][t['reward']['choice']]
focus = ch['focus'][0]


def pulls(level, n=40):
    run['options']['adaptive'] = level
    return [G._booster(run, ch, focus, f'test:{i}', []) for i in range(n)]


prof = A.Profile(G.pool_list(run), G._card)
off, strong = pulls('off'), pulls('strong')
run['options'].pop('adaptive')
assert pulls('off') == off  # off is the old draw exactly (a run without the option)
share = lambda packs: sum(prof.score(c) > 0 for pack in packs for c, _ in pack) / sum(len(pack) for pack in packs)
assert share(strong) > share(off) + .2, (share(off), share(strong))
assert pulls('strong') == strong  # the same after a reload
# The shop marks cards that fit the deck.
run['options']['adaptive'] = 'balanced'
run['pending'] = dict(stage='shop', table=t['id'], key=t['id'], bought=[], spun=[], protected=[])
offers = G.shop_offers(run)
assert any(x['fit'] > 0 for x in offers['product']) and all('fit' in x for x in offers['product'])
run['options']['adaptive'] = 'off'
assert all(x['fit'] == 0 for x in G.shop_offers(run)['product'])

# ---- Draft Night ----
cb = N.cube('duelist-kingdom')
assert N.defaults(cb)['adaptive'] == 'balanced'
assert N.settings({'cube': cb['id'], 'settings': {'copies': 'multi'}})['adaptive'] == 'off'  # an older draft
assert N.clean_settings(cb, {'adaptive': 'strong'})['adaptive'] == 'strong'
# Draft Night has a fifth level, and no archetype bonus any more (user, 2026-12-19).
assert N.clean_settings(cb, {'adaptive': 'max'})['adaptive'] == 'max'
assert G.clean_options({'adaptive': 'max'})['adaptive'] == 'off'  # the Gauntlet keeps four levels
assert 'archetype' not in N.defaults(cb) and 'archetype' not in N.clean_settings(cb, {'archetype': 300})
ds = N.load()
picks = [c['id'] for c in cb['cards'] if not c.get('extra')][:12]


def offers(level, n=60):
    out = []
    for seed in range(n):
        r = N.new_draft(ds, dict(cube=cb['id'], settings=dict(adaptive=level)))
        r.update(seed=seed, main=list(picks), extra=[])
        N.make_offer(r)
        out.append(r['offer'])
        ds['run'] = None
    return out


dprof = A.Profile(picks, N._card)
d_off, d_strong, d_max = offers('off'), offers('strong'), offers('max')
fit = lambda os: sum(dprof.score(c) > 0 for o in os for c in o) / sum(len(o) for o in os)
assert fit(d_max) > fit(d_strong) > fit(d_off), (fit(d_off), fit(d_strong), fit(d_max))
assert all(len(o) == len(set(o)) == 5 for o in d_max)
# A saved draft with the old archetype bonus plays as if it had none.
r = N.new_draft(ds, dict(cube=cb['id'], settings=dict(adaptive='off')))
r.update(seed=3, main=list(picks), extra=[]); N.make_offer(r); plain = r['offer']
r['settings']['archetype'] = 300; N.make_offer(r); assert r['offer'] == plain
ds['run'] = None
assert all(len(o) == len(set(o)) == 5 for o in d_strong)
assert offers('off') == d_off
print('ok', round(share(off), 2), round(share(strong), 2), round(fit(d_off), 2), round(fit(d_strong), 2), round(fit(d_max), 2))
