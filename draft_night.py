"""Draft Night: a cube draft mode next to the campaign (user, 2026-11-29), ported from the Quick Draft mode of the user's
Master Duel mod (YGOmaster-tcg-rogue, YgoMasterServer/QuickDraft.cs). Content: data/draft-night.json
(tools/import_draft_night.py).

A draft: choose a cube. Every round offers five different cards of the cube and you keep three. The Main Deck rounds
run until the cube's Main target (45 cards, 15 rounds); then come its Extra Deck rounds (2 or 5), which may be skipped.
A Main Deck offer holds 2 Monsters, 2 Spells and 1 Trap of neighbouring card power (similar strength together,
2026-11-29); an Extra Deck offer comes from eight cards of neighbouring power. Cards with more copies left are likelier. A card can be
drafted up to its copies in the cube, at most three times. The deck: 40 to the Main target from the drafted Main cards,
any drafted Extra cards.

Settings (user, 2026-12-09: "restructure draft night, make it customizable"): the cubes are singleton lists with their
format's banlist. A draft chooses Singleton (each card once) or Multi (up to three), whether offered cards may reappear,
whether the banlist limits the copies, cards offered and kept per round, the Main Deck rounds (their range follows the
other settings) and a bonus for cards of an archetype already picked. Offers still group cards of similar power. The
defaults are the draft as it was (5 offered, 3 kept, 15 rounds, the cube's old copy rule) with the banlist on (user,
2026-12-09: "Banlist should be active by default").

Duels: a random duelist of the cube not yet beaten by this draft. A win adds them to the beaten list (the streak); a
draw changes nothing; a loss ends the draft. Beating every duelist of the cube clears it.
Records per cube: drafts, best streak, clears, and your wins, losses and draws against each duelist.
Nothing here touches the campaign or the other modes: the draft lives in saves/draft-night.json.
"""
import json, math, random, time
from pathlib import Path

HERE = Path(__file__).parent
SAVE_NAME = 'draft-night.json'
OFFER_WINDOW = 8  # an offer's five cards come from eight cards of neighbouring power
_data = None


def data():
    global _data
    if _data is None:
        _data = json.loads((HERE / 'data/draft-night.json').read_text(encoding='utf8'))
        import gauntlet  # the Rush cube (tools/build_rush_era.py)
        if gauntlet.rush_era().get('cube'):
            rush = dict(gauntlet.rush_era()['cube'])  # singleton like the others; it had several copies of most cards
            rush.setdefault('defaultCopies', 'multi' if any(x.get('copies', 1) > 1 for x in rush['cards']) else 'single')
            rush['cards'] = [dict(x, copies=1) for x in rush['cards']]
            _data['cubes'].append(rush)
        _data['_cubes'] = {c['id']: c for c in _data['cubes']}
        import mode_overrides  # planner changes to opponent decks and names (2026-11-29)
        for c in _data['cubes']:
            mode_overrides.apply_decks('draft-night', c['opponents'], lambda i, o, cid=c['id']: f"{cid}:{o['id']}")
            import deck_edits  # the player's own deck edits (2026-12-03)
            deck_edits.apply('draft-night', c['opponents'], lambda o, cid=c['id']: f"{cid}:{o['id']}", c.setdefault('_original', {}))
            c['_cards'] = {x['id']: x for x in c['cards']}
            c['_opponents'] = {o['id']: o for o in c['opponents']}
    return _data


MODE_KEY = 'draft-night'


def _reset_deck_caches():
    for c in data()['cubes']:
        c['_opponents'] = {o['id']: o for o in c['opponents']}

# ---- Opponent deck edits (deck_edits.py, user 2026-12-03: "the same options as for gauntlet deck editing") ----
def _edit_target(value):
    """value: {cube, duelist}."""
    cb = cube((value or {}).get('cube'))
    o = cb['_opponents'].get((value or {}).get('duelist'))
    if not o:
        raise ValueError('Unknown Draft Night duelist.')
    key = f"{cb['id']}:{o['id']}"
    row = next(x for x in cb['opponents'] if x['id'] == o['id'])
    return (key, row, cb['_original'][key], [c['id'] for c in cb['cards']], {}, o['name'], o.get('deck', ''),
            f"{cb['name']} cube", f"cards in the {cb['name']} cube")


def _speed_default(key, main):
    import gauntlet
    return gauntlet.speed_main(MODE_KEY, key, main, mine=False)


def deck_edit_info(value):
    import deck_edits, gauntlet
    key, row, original, pool, limits, title, subtitle, context, pool_note = _edit_target(value)
    return deck_edits.info(MODE_KEY, key, row, original, _speed_default(key, row['main']), pool, limits, title, subtitle,
                           context, pool_note, gauntlet.deck_score)


def _check(value, deck, sizes=(40, 60)):
    import deck_edits, gauntlet
    key, row, original, pool, limits, title, subtitle, context, pool_note = _edit_target(value)
    return deck_edits.problems(deck, set(pool) | set(original['main']) | set(original['extra']), limits, gauntlet.is_extra,
                               gauntlet.card_name, sizes, pool_note.replace('cards in ', '', 1).strip() or 'this card pool')


def save_deck_edit(value):
    import deck_edits
    key, row, original, pool, limits, title, subtitle, context, pool_note = _edit_target(value)
    deck = dict(main=[int(c) for c in value.get('main', [])], extra=[int(c) for c in value.get('extra', [])])
    p = _check(value, deck)
    if p:
        raise ValueError(p[0])
    deck_edits.save(MODE_KEY, key, deck, original)
    row['main'], row['extra'] = list(deck['main']), list(deck['extra'])
    _reset_deck_caches()
    return deck_edit_info(value)


def reset_deck_edit(value):
    key, row, original, pool, limits, title, subtitle, context, pool_note = _edit_target(value)
    return save_deck_edit({**value, 'main': original['main'], 'extra': original['extra']})


def save_speed_edit(value):
    import deck_edits
    key, row, original, pool, limits, title, subtitle, context, pool_note = _edit_target(value)
    main = [int(c) for c in value.get('main', [])]
    p = [x for x in _check(value, dict(main=main, extra=row['extra']), deck_edits.SPEED_MAIN)]
    if p:
        raise ValueError(p[0])
    deck_edits.save_speed(MODE_KEY, key, main, _speed_default(key, row['main']))
    _reset_deck_caches()
    return deck_edit_info(value)


def reset_speed_edit(value):
    import deck_edits
    key, row, original, pool, limits, title, subtitle, context, pool_note = _edit_target(value)
    deck_edits.reset_speed(MODE_KEY, key)
    _reset_deck_caches()
    return deck_edit_info(value)


# Each cube's date (2026-12-07): the format it drafts (its newest original card; the cube lists later reprint dates),
# which picks the duel rules (gauntlet.rules_for). Duelist Alliance is the set's release.
CUBE_DATES = {'duelist-kingdom': '2002-10-20', 'goat': '2005-08-30', 'perfect-circle': '2008-04-02', 'edison': '2010-04-16',
              'hat': '2014-07-01', 'duelist-alliance': '2014-08-15', 'toss': '2019-11-22'}


def cube(cid):
    c = data()['_cubes'].get(cid)
    if not c:
        raise ValueError('Unknown Draft Night cube.')
    return c


def _card(cid):
    """A card of the campaign, the Gauntlet, Table One or Draft Night's own list."""
    import table_one
    c = table_one._card(cid)
    if c is None:
        d = data()
        if '_card_list' not in d:
            d['_card_list'] = {x['id']: x for x in d.get('cards', [])}
        c = d['_card_list'].get(int(cid))
    return c


# ---- Save ----
def _storage():
    import storage
    return storage


def load():
    st = _storage()
    s = st.read(st.ROOT / SAVE_NAME, None)
    if not isinstance(s, dict):
        s = {}
    s.setdefault('version', 1)
    s.setdefault('run', None)
    s.setdefault('stats', {})
    return s


def save(s):
    st = _storage()
    st.write(st.ROOT / SAVE_NAME, s)


def _run(s, phase=None):
    run = s.get('run')
    if not run:
        raise ValueError('Start a draft first.')
    if phase and run['phase'] not in phase:
        raise ValueError({'draft': 'Finish drafting first.', 'duel': 'Finish your pending duel first.',
                          'lost': 'This draft is over. Start a new one.', 'cleared': 'You beat every duelist of this cube. Start a new draft.'}
                         .get(run['phase'], 'Not now.'))
    return run


def _rng(run, key):
    return random.Random(f"{run['seed']}:{key}")


# ---- Drafting ----
def _taken(run):
    out = {}
    for c in run['main'] + run['extra']:
        out[c] = out.get(c, 0) + 1
    return out


SPEED_MAIN = 24  # a speed duel draft's Main Deck picks (user, 2026-11-29: "I suggest 24 main deck cards"): 8 rounds
RELIC_OFFER = 3  # the relic round: three relics, keep one


def main_target(run):
    """The run's Main Deck picks, set when it starts (rounds x cards kept). A run from before the 24-card speed draft
    (2026-11-29) has none and keeps the cube's full size it was drafted to, so it can still duel."""
    return run.get('main_max') or cube(run['cube'])['mainTarget']


def deck_max(run):
    """The largest Main Deck: every Main pick, at most 60 (a speed duel deck: every pick)."""
    return main_target(run) if run.get('speed') else min(60, main_target(run))


# ---- Draft settings (user, 2026-12-09: "make it customizable"). The defaults are the draft as it was. ----
OFFER_MIX = {2: (1, 1, 0), 3: (1, 1, 1), 4: (2, 1, 1), 5: (2, 2, 1), 6: (3, 2, 1), 7: (3, 2, 2), 8: (3, 3, 2), 9: (4, 3, 2), 10: (4, 4, 2)}


def defaults(cb, speed=False):
    keep = data()['rules']['keep']
    return dict(copies=cb.get('defaultCopies', 'multi'), repeat=True, banlist=bool(cb.get('banlist')), offer=data()['rules']['offer'], keep=keep,
                rounds=-(-(SPEED_MAIN if speed and not cb.get('rush') else cb['mainTarget']) // keep), archetype=0,
                adaptive='balanced')


def settings(run):
    """A run's settings; a run from before them plays by the defaults."""
    if not run.get('settings'):  # a draft from before the settings played without the banlist
        return {**defaults(cube(run['cube']), run.get('speed')), 'banlist': False, 'adaptive': 'off'}
    return {**defaults(cube(run['cube']), run.get('speed')), 'adaptive': 'off', **run['settings']}  # older drafts: adaptive off


def limit(cb, st, cid):
    """How often a card may be drafted: once (Singleton) or three times (Multi); the cube's banlist lowers it when on."""
    n = 1 if st['copies'] == 'single' else 3
    if st['banlist']:
        n = min(n, int((cb.get('banlist') or {}).get('limits', {}).get(str(cid), 3)))
    return n


MAX_PICKS = 90  # a deck holds at most 60 Main Deck cards; 90 picks leave a wide choice


def rounds_range(cb, st, speed=False):
    """(min, max) Main Deck rounds: enough picks for the smallest deck (40, a speed duel 20), and no more than the cube
    can fill: with reappearing cards every round uses the cards kept, without it every card offered."""
    main = [c for c in cb['cards'] if not c.get('extra') and limit(cb, st, c['id']) > 0]
    if speed:
        import gauntlet
        main = [c for c in main if c['id'] not in gauntlet.SPEED_UNPLAYABLE]
    low = -(-(20 if speed else data()['rules']['minMain']) // st['keep'])
    high = sum(limit(cb, st, c['id']) for c in main) // st['keep'] if st['repeat'] else len(main) // st['offer']
    high = min(high - 1, -(-MAX_PICKS // st['keep']))  # one round's room left so the last offer is still full
    return low, max(0, high)


def clean_settings(cb, value, speed=False):
    """The settings a new draft asked for, checked and clamped."""
    st = defaults(cb, speed)
    v = value if isinstance(value, dict) else {}
    if v.get('copies') in ('single', 'multi'):
        st['copies'] = v['copies']
    for k in ('repeat', 'banlist'):
        if k in v:
            st[k] = bool(v[k])
    num = lambda k, lo, hi: max(lo, min(hi, int(v[k]))) if isinstance(v.get(k), (int, float)) else st[k]
    st['offer'] = num('offer', 2, 10)
    st['keep'] = num('keep', 1, st['offer'])
    st['archetype'] = num('archetype', 0, 300)
    if 'adaptive' in v:
        import adaptive_cards
        st['adaptive'] = adaptive_cards.level(v['adaptive'])
    if 'rounds' not in v:  # the default rounds keep the default deck size when cards kept change
        st['rounds'] = -(-(SPEED_MAIN if speed and not cb.get('rush') else cb['mainTarget']) // st['keep'])
    else:
        st['rounds'] = num('rounds', 1, 99)
    low, high = rounds_range(cb, st, speed)
    if high < low:
        raise ValueError(f"{cb['name']} has too few cards for these settings: allow more copies, reappearing cards or fewer cards offered.")
    st['rounds'] = max(low, min(high, st['rounds']))
    return st


def _archetypes(cid):
    """A card's archetypes (the low 12 bits of its set codes, so sub-archetypes count as their family)."""
    return {int(x) & 0xfff for x in ((_card(cid) or {}).get('data') or {}).get('setcodes') or [] if int(x)}


def relic_offer(run):
    """The relic round of a draft with relics (2026-11-29: "the first round will be a relic draft"): three relics a single
    duel can use, keep one."""
    import gauntlet
    keys = sorted(k for k in gauntlet.allowed_relics() if not k.startswith('cursed_'))
    run.update(phase='relic', relic_offer=_rng(run, 'relics').sample(keys, RELIC_OFFER))


def pick_relic(s, key):
    run = _run(s, ('relic',))
    if key not in run['relic_offer']:
        raise ValueError('Choose one of the offered relics.')
    run['relic'] = key
    run['relic_offer'] = []
    make_offer(run)
    return run


def make_offer(run):
    """The next five-card offer, or the review once the draft is complete."""
    cb = cube(run['cube'])
    extra = len(run['main']) >= main_target(run)
    if extra and len(run['extra']) >= cb['extraRounds'] * settings(run)['keep']:
        run.update(phase='review', offer=[], offer_extra=False)
        return
    taken, st = _taken(run), settings(run)
    seen = set(run.get('seen') or [])
    left = lambda c: limit(cb, st, c['id']) - taken.get(c['id'], 0)
    # Reappearing off: a card once offered, picked or not, is never offered again.
    eligible = [c for c in cb['cards'] if bool(c.get('extra')) == extra and left(c) > 0 and (st['repeat'] or c['id'] not in seen)]
    if run.get('speed'):  # never a card that cannot work on the three-zone field (gauntlet.SPEED_UNPLAYABLE: Scapegoat)
        import gauntlet
        eligible = [c for c in eligible if c['id'] not in gauntlet.SPEED_UNPLAYABLE]
    if cb.get('rush'):  # one Legend card of each kind per deck: no second Legend Monster, Spell or Trap is offered
        import gauntlet
        have = {_kind(c) for c in run['main'] + run['extra'] if gauntlet.rush_cards().get(c, {}).get('legend')}
        eligible = [c for c in eligible if not (gauntlet.rush_cards().get(c['id'], {}).get('legend') and _kind(c['id']) in have)]
    size = st['offer']
    if len(eligible) < size:
        if extra:  # too few Extra Deck cards left for a full offer: the draft is done
            run.update(phase='review', offer=[], offer_extra=False)
            return
        raise ValueError(f'This cube has too few unused cards for a {size}-card offer.')
    r = _rng(run, f"offer:{len(run['main'])}:{len(run['extra'])}")
    # Offers of similar strength (user, 2026-11-29: "bundle draft offers, so similar strength cards get offered"): the
    # cards left are ranked by card power (gauntlet.power: card data, CPU simulations and this device's duels; ties in a
    # random order) and the offer comes from a window of eight neighbours around a random card. The cube's pick-count
    # bands of the Master Duel version are part of card power now.
    import gauntlet
    pw = lambda c: (gauntlet.power(c['id']), r.random())
    # Weighted sample without replacement: more copies left, likelier offered.
    # Archetype bonus (user, 2026-12-09): a card sharing an archetype with a picked card is that many percent likelier.
    mine = set().union(*[_archetypes(c) for c in set(run['main'] + run['extra'])]) if st['archetype'] else set()
    bonus = lambda c: 1 + st['archetype'] / 100 if mine and _archetypes(c['id']) & mine else 1
    weighted = lambda cs: sorted(cs, key=lambda c: -math.log(max(1e-300, r.random())) / (max(1, left(c)) * bonus(c)))
    window = max(OFFER_WINDOW, size + 3)
    if extra:
        ranked = sorted(eligible, key=pw)
        width = min(len(ranked), window)
        start = r.randrange(len(ranked) - width + 1)
        offer = weighted(ranked[start:start + width])[:size]
        offer = _adapt(run, st, offer, ranked, lambda x, c: abs(gauntlet.power(x['id']) - gauntlet.power(c['id'])))
        _offer(run, [c['id'] for c in _one_legend(cb, offer, ranked)], extra)
        return
    # Main Deck rounds offer 2 Monsters, 2 Spells and 1 Trap (user, 2026-11-29: "the draft tend to have only monsters").
    # One target strength per offer (the power of a random card left), and each kind's cards nearest to it (2026-11-30:
    # the same rank in each kind's own list gave a Trap far stronger than the Monsters when the kinds' strengths differ).
    # A kind with too few cards left is filled up with the others nearest the same strength.
    target = gauntlet.power(r.choice(eligible)['id'])
    near = lambda cs: sorted(cs, key=lambda c: (abs(gauntlet.power(c['id']) - target), r.random()))
    offer = []
    for kind, n in zip(('Monster', 'Spell', 'Trap'), OFFER_MIX[size]):
        close = near(c for c in eligible if _kind(c['id']) == kind)
        offer += weighted(close[:max(n * 2, window // 2)])[:n]
    if len(offer) < size:
        close = near(c for c in eligible if c not in offer)
        offer += weighted(close[:window])[:size - len(offer)]
    offer = _adapt(run, st, offer, eligible, lambda x, c: abs(gauntlet.power(x['id']) - target))
    _offer(run, [c['id'] for c in _one_legend(cb, offer, near(eligible))], extra)


def _adapt(run, st, offer, eligible, distance):
    """Adaptive offers (adaptive_cards.py, user 2026-12-18: "also use similar in draft night"): each offered card that
    does not fit the cards picked so far may give way to one that does, of the same kind (Monster, Spell, Trap) and the
    nearest strength (`distance`). Rolled on its own stream, so a draft with it off is offered exactly what it was."""
    import adaptive_cards
    rate = adaptive_cards.DRAFT_RATES.get(st.get('adaptive', 'off'), 0)
    picked = run['main'] + run['extra']
    if not rate or not picked:
        return offer
    prof = adaptive_cards.Profile(picked, _card)
    out = list(offer)
    for i, c in enumerate(out):
        taken = {x['id'] for x in out}
        same = sorted((x for x in eligible if x['id'] not in taken and _kind(x['id']) == _kind(c['id'])), key=lambda x: distance(x, c))[:OFFER_WINDOW]
        out[i] = adaptive_cards.swap(prof, c, same, rate, (run['seed'], 'adapt', len(run['main']), len(run['extra']), i), cid=lambda x: x['id'])
    return out


def _offer(run, ids, extra):
    run.update(phase='draft', offer=ids, offer_extra=extra)
    run['seen'] = sorted(set(run.get('seen') or []) | set(ids))


def _one_legend(cb, offer, fill):
    """Rush: one Legend card of each kind per deck, so an offer holds at most one of each (the three picks of a round
    could otherwise take two); a second one gives way to the next card of `fill` (nearest strength first)."""
    if not cb.get('rush'):
        return offer
    import gauntlet
    legend = lambda c: gauntlet.rush_cards().get(c['id'], {}).get('legend')
    out, kinds = [], set()
    for c in offer:
        if legend(c):
            if _kind(c['id']) in kinds:
                continue
            kinds.add(_kind(c['id']))
        out.append(c)
    for c in fill:
        if len(out) >= len(offer):
            break
        if c not in out and not legend(c):
            out.append(c)
    return out


OFFER_KINDS = (('Monster', 2), ('Spell', 2), ('Trap', 1))


def _kind(cid):
    t = ((_card(cid) or {}).get('data') or {}).get('type', 0)
    return 'Spell' if t & 2 else 'Trap' if t & 4 else 'Monster'


def new_draft(s, value):
    """value: the cube id, or {cube, speed}. Speed duel (2026-11-29): 4000 LP, three zones, decks from 20 cards, and
    the duelists play their speed decks (data/speed-decks.json: only their own cards)."""
    if s.get('run') and s['run']['phase'] == 'duel':
        raise ValueError('Finish your pending duel first.')
    cid, speed = (value.get('cube'), bool(value.get('speed'))) if isinstance(value, dict) else (value, False)
    relics = bool(value.get('relics')) if isinstance(value, dict) else False
    cb = cube(cid)
    speed = speed and not cb.get('rush')  # Rush has its own three-zone field
    run = dict(cube=cb['id'], seed=random.SystemRandom().randrange(1, 2 ** 31), main=[], extra=[], offer=[], offer_extra=False,
               phase='draft', deck=None, beaten=[], opponent=None, duels=0, started_at=int(time.time()), speed=speed,
               relics=relics, relic=None, carry=bool(value.get('carry')) if isinstance(value, dict) else False)
    run['settings'] = clean_settings(cb, value.get('settings') if isinstance(value, dict) else None, speed)
    run['main_max'] = run['settings']['rounds'] * run['settings']['keep']
    run['lp'] = full_lp(run)
    import gauntlet
    run['identity'] = gauntlet.identity()  # the player's Gauntlet name and portrait
    if relics:
        relic_offer(run)
    else:
        make_offer(run)
    s['run'] = run
    st = s['stats'].setdefault(cb['id'], {})
    st['drafts'] = st.get('drafts', 0) + 1
    return run


def pick(s, cards):
    run = _run(s, ('draft',))
    cards = [int(c) for c in cards or []]
    keep = min(settings(run)['keep'], len(run['offer']))
    if len(cards) != keep or len(set(cards)) != keep or any(c not in run['offer'] for c in cards):
        raise ValueError(f"Choose exactly {keep} different offered card{'s' if keep != 1 else ''}.")
    try:  # the learning logs (learning_log.py, 2026-12-02)
        import learning_log
        learning_log.add('pick', dict(mode='draftnight', cube=run.get('cube'), extra=bool(run['offer_extra']), offered=list(run['offer']), taken=list(cards)))
    except Exception as e:  # noqa: BLE001
        print('learning log:', e)
    run['extra' if run['offer_extra'] else 'main'].extend(cards)
    make_offer(run)
    return run


def skip_extra(s):
    run = _run(s, ('draft',))
    if not run['offer_extra']:
        raise ValueError('Finish the Main Deck first.')
    run.update(phase='review', offer=[], offer_extra=False)
    return run


def confirm(s):
    run = _run(s, ('review',))
    run['deck'] = dict(main=list(run['main']), extra=list(run['extra']))
    run['phase'] = 'ready'
    return run


def deck_problems(run, deck):
    cb = cube(run['cube'])
    out = []
    low = 20 if run.get('speed') else data()['rules']['minMain']
    if not low <= len(deck['main']) <= deck_max(run):
        out.append(f"Main Deck needs {low}–{deck_max(run)} cards ({len(deck['main'])} now).")
    for part in ('main', 'extra'):
        for c in set(deck[part]):
            if deck[part].count(c) > min(3, run[part].count(c)):
                out.append('Use only drafted copies, at most three of one card.')
                break
    if settings(run)['banlist']:
        lim = (cb.get('banlist') or {}).get('limits', {})
        for c in set(deck['main'] + deck['extra']):
            if (deck['main'] + deck['extra']).count(c) > int(lim.get(str(c), 3)):
                out.append(f"{(_card(c) or {}).get('name', c)} is limited to {lim[str(c)]} on the {cb['banlist']['name']} list.")
    if cb.get('rush'):
        import gauntlet
        out += gauntlet.rush_problems(deck['main'] + deck['extra'])
    return out


def save_deck(s, deck):
    run = _run(s, ('ready',))
    deck = dict(main=[int(c) for c in deck.get('main', [])], extra=[int(c) for c in deck.get('extra', [])])
    problems = [p for p in deck_problems(run, deck) if not p.startswith('Main Deck needs')]
    if problems:
        raise ValueError(problems[0])
    run['deck'] = deck
    return run


# ---- Duels ----
def begin(s):
    run = _run(s, ('ready', 'duel'))
    cb = cube(run['cube'])
    problems = deck_problems(run, run['deck'])
    if problems:
        raise ValueError(problems[0])
    if run['phase'] != 'duel':
        left = sorted(o['id'] for o in cb['opponents'] if o['id'] not in run['beaten'])
        run['opponent'] = _rng(run, f"opponent:{run['duels']}").choice(left)
        run['phase'] = 'duel'
        run['duels'] += 1
    o = cb['_opponents'][run['opponent']]
    import run_stats
    run_stats.note_deck(run, run['deck']['main'] + run['deck']['extra'])
    import gauntlet
    main = gauntlet.speed_main('draft-night', f"{cb['id']}:{o['id']}", o['main']) if run.get('speed') else list(o['main'])
    lp = full_lp(run)
    return dict(opponent=o['id'], deck=dict(main=main, extra=list(o['extra'])),
                player=dict(main=list(run['deck']['main']), extra=list(run['deck']['extra'])), lp=run.get('lp', lp) if run.get('carry') else lp, enemyLP=lp,
                speed=bool(run.get('speed')), rush=bool(cb.get('rush')), relics=[run['relic']] if run.get('relic') else [],
                enemyRelics=[r for r in [gauntlet.opponent_relic('draft-night', f"{cb['id']}:{o['id']}")] if r] if run.get('relics') else [],
                rules=gauntlet.rules_for(CUBE_DATES.get(cb['id'])))



def full_lp(run):
    return 4000 if run.get('speed') else 8000


def carry_lp(run, winner, lp):
    """LP carry over (user, 2026-11-29): after a win the LP left start the next duel; a loss or a draw, full LP."""
    if run.get('carry'):
        run['lp'] = max(1, min(int(lp), 99999)) if winner == 0 and lp is not None else full_lp(run)

def finish(s, winner, played=None, lp=None):
    """winner: 0 player, 1 opponent, anything else a draw. lp: the player's LP at the end (LP carry over)."""
    run = _run(s, ('duel',))
    carry_lp(run, winner, lp)
    import run_stats
    run_stats.add_duel(run, played, winner == 0)
    cb = cube(run['cube'])
    st = s['stats'].setdefault(cb['id'], {})
    rec = st.setdefault('duelists', {}).setdefault(run['opponent'], {})
    if winner == 0:
        run['beaten'].append(run['opponent'])
        rec['wins'] = rec.get('wins', 0) + 1  # your record against this duelist
        st['bestStreak'] = max(st.get('bestStreak', 0), len(run['beaten']))
        if len(run['beaten']) >= len(cb['opponents']):
            run['phase'] = 'cleared'
            run['ended_at'] = int(time.time())
            st['clears'] = st.get('clears', 0) + 1
            result = 'cleared'
        else:
            run['phase'] = 'ready'
            result = 'win'
    elif winner == 1:
        rec['losses'] = rec.get('losses', 0) + 1
        run['phase'] = 'lost'
        run['lost_to'] = run['opponent']  # who ended the run (the summary image)
        run['ended_at'] = int(time.time())
        result = 'loss'
    else:
        rec['draws'] = rec.get('draws', 0) + 1
        run['phase'] = 'ready'
        result = 'draw'
    return dict(result=result, streak=len(run['beaten']), opponent=run['opponent'])


def abandon(s):
    run = _run(s, ('draft', 'review', 'ready'))
    run['phase'] = 'lost'
    run['ended_at'] = int(time.time())
    return run


# ---- Client view ----
def view(s):
    out = dict(stats=s['stats'], run=None)
    run = s.get('run')
    if run:
        v = {k: run[k] for k in ('cube', 'phase', 'main', 'extra', 'offer', 'offer_extra', 'deck', 'beaten', 'opponent', 'duels', 'started_at')}
        cb = cube(run['cube'])
        st = settings(run)
        v['settings'] = st
        v['keep'] = st['keep']
        v['round'] = (len(run['main']) + len(run['extra'])) // st['keep'] + 1
        # Every round of the draft (user, 2026-12-09: "Round 8 / 15"): the Main Deck rounds, then the Extra Deck rounds.
        v['rounds'] = -(-main_target(run) // st['keep']) + cb['extraRounds']
        v['deck_max'] = deck_max(run)
        v['speed'] = bool(run.get('speed'))
        v['carry'] = bool(run.get('carry'))
        v['lp'] = run.get('lp', full_lp(run))
        v['full_lp'] = full_lp(run)
        v['main_target'] = main_target(run)
        v['relics'] = bool(run.get('relics'))
        v['relic'] = run.get('relic')
        v['relic_offer'] = run.get('relic_offer') or []
        v['min_main'] = 20 if run.get('speed') else data()['rules']['minMain']
        v['left'] = len(cb['opponents']) - len(run['beaten'])
        if run['deck']:
            v['problems'] = deck_problems(run, run['deck'])
        v['identity'] = run.get('identity')
        if run['phase'] in ('lost', 'cleared'):
            v['ending'] = ending(run)
        out['run'] = v
    return out


def table_relic(key):
    import content
    return f"Relic: {content.ARTIFACTS[key][0]}" if key in content.ARTIFACTS else 'No relics'


def ending(run):
    """The ending screen of a finished draft (run_stats.py)."""
    import run_stats, gauntlet
    cb = cube(run['cube'])
    n = len(run['beaten'])
    return run_stats.ending(
        run, result='Cube cleared!' if run['phase'] == 'cleared' else f"{n} consecutive win{'s' if n != 1 else ''}",
        sub=f"{cb['name']} · {n} of {len(cb['opponents'])} duelists",
        identity=run.get('identity') or gauntlet.identity(), deck=run['deck'] or dict(main=run['main'], extra=run['extra']),
        settings=[f"{cb['name']} cube", f"{len(run['main'])} Main + {len(run['extra'])} Extra picks", 'LP carry over' if run.get('carry') else 'Full LP every duel', 'Speed duel: 4000 LP, 20–24 card decks, 3 zones' if run.get('speed') else 'Rush Duel rules' if cb.get('rush') else '8000 LP, standard field',
                  table_relic(run.get('relic'))],
        beaten=[dict(icon=f"p-{cb['_opponents'][o]['portrait']}", name=cb['_opponents'][o]['name']) for o in run['beaten']],
        picked=run['main'] + run['extra'], mode='Draft Night', won=run['phase'] == 'cleared', progress=[n, len(cb['opponents'])],
        relic=run.get('relic') or None,
        lost_to=(lambda o: o and dict(icon=f"p-{o['portrait']}", name=o['name']))(cb['_opponents'].get(run.get('lost_to'))))


def static():
    d = data()
    import mode_overrides
    cubes = [{k: c.get(k) for k in ('id', 'name', 'mainTarget', 'extraRounds', 'cards', 'opponents', 'rush', 'banlist', 'defaultCopies')} for c in d['cubes']]
    for c in cubes:  # the opponents' assigned relics, shown when a draft plays with relics
        c['relics'] = {o['id']: mode_overrides.relic('draft-night', f"{c['id']}:{o['id']}") for o in c['opponents']}
    import gauntlet
    return dict(rules=d['rules'], speedMain=SPEED_MAIN, cubes=cubes, speedUnplayable=sorted(gauntlet.SPEED_UNPLAYABLE), offerMix=OFFER_MIX)


ACTIONS = {
    'state': lambda s, v: None,
    'deck-edit': lambda s, v: deck_edit_info(v),
    'deck-edit-save': lambda s, v: save_deck_edit(v),
    'deck-edit-reset': lambda s, v: reset_deck_edit(v),
    'deck-speed-save': lambda s, v: save_speed_edit(v),
    'deck-speed-reset': lambda s, v: reset_speed_edit(v),
    'new': lambda s, v: new_draft(s, v),
    'pick': lambda s, v: pick(s, v),
    'relic': lambda s, v: pick_relic(s, v),
    'skip': lambda s, v: skip_extra(s),
    'confirm': lambda s, v: confirm(s),
    'deck': lambda s, v: save_deck(s, v),
    'begin': lambda s, v: begin(s),
    'finish': lambda s, v: finish(s, int(v.get('winner', -1)), v.get('played'), v.get('lp')) if isinstance(v, dict) else finish(s, int(v)),
    'abandon': lambda s, v: abandon(s),
}


def dispatch(action, value):
    """draftnight-<action> from the client. Returns {draftnight: view, result}; 'static' returns the content instead."""
    if action == 'static':
        return dict(result=static())
    if action not in ACTIONS:
        raise ValueError('Unknown Draft Night action.')
    s = load()
    result = ACTIONS[action](s, value)
    if action != 'state':
        save(s)
    return dict(draftnight=view(s), result=result if action in ('begin', 'finish', 'deck-edit', 'deck-edit-save', 'deck-edit-reset', 'deck-speed-save', 'deck-speed-reset') else None)
