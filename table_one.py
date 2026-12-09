"""Table One: a streak mode next to the campaign (user, 2026-11-29), ported from the King of the Hill mode of the user's
Master Duel mod (YGOmaster-tcg-rogue, YgoMasterServer/KingOfTheHill.cs). Content: data/table-one.json
(tools/import_table_one.py).

A run: pick a format (GOAT, Edison, HAT, TOSS) and a way in:
  - a character's fixed deck (or Random); the opponents are the other 399 characters;
  - Build your own: the format's whole legal pool, with its copy limits; the opponents are all 400;
  - Instant draft: 200 different random cards of the pool, three copies each (the copy limits still apply).
Opponents come at random without repeats until the roster is used up, then it refills. A win adds to the streak, a draw
resets the streak but the run goes on, a loss (or surrender) ends the run. Custom decks: 40-60 Main, up to 15 Extra,
edited between duels. A duel that was started and never reported keeps its opponent.

Records per format, and per character (custom runs as custom_full / custom_instant): wins, losses, draws, best streak.
Nothing here touches the campaign or the Gauntlet: the run lives in saves/table-one.json.
"""
import json, random, time
from pathlib import Path

HERE = Path(__file__).parent
SAVE_NAME = 'table-one.json'
CUSTOM = ('custom_full', 'custom_instant')
_data = None


def data():
    global _data
    if _data is None:
        _data = json.loads((HERE / 'data/table-one.json').read_text(encoding='utf8'))
        import gauntlet  # the Rush format (tools/build_rush_era.py)
        if gauntlet.rush_era().get('format'):
            _data['formats'].append(gauntlet.rush_era()['format'])
        _data['_formats'] = {f['id']: f for f in _data['formats']}
        import mode_overrides  # planner changes to character decks and names (2026-11-29)
        import deck_edits  # the player's own deck edits (2026-12-03)
        for f in _data['formats']:
            mode_overrides.apply_decks('table-one', f['characters'], lambda i, c, fid=f['id']: f"{fid}:{c['id']}")
            deck_edits.apply('table-one', f['characters'], lambda c, fid=f['id']: f"{fid}:{c['id']}", f.setdefault('_original', {}))
            f['_chars'] = {c['id']: c for c in f['characters']}
    return _data


MODE_KEY = 'table-one'

# No banlist (user, 2026-12-09: "an additional setting to turnoff banlist"): a custom-deck run may then play every card of
# the format's pool 3 times, plus the cards the format's banlist forbids (the pools leave them out). Each format's list is
# the Gauntlet banlist whose Limited and Semi-Limited cards match the pool's copy limits.
FORMAT_BANLISTS = {'goat': 'April 01, 2005', 'edison': 'March 01, 2010', 'hat': 'April 01, 2014', 'toss': 'October 14, 2019'}


def open_pool(fid):
    """A format's pool without its banlist: every legal card and every forbidden one, 3 copies each."""
    f = fmt(fid)
    cache = f.get('_open')
    if cache is None:
        import gauntlet
        banned = [k for k, v in gauntlet.limits(FORMAT_BANLISTS.get(fid, '')).items() if v == 0 and _card(int(k))]
        cache = f['_open'] = {**{k: 3 for k in f['pool']}, **{k: 3 for k in banned}}
    return cache


def format_pool(run):
    """The copy limits a run's custom deck plays under: the format's, or the open pool with the banlist off."""
    return open_pool(run['format']) if run.get('no_banlist') else fmt(run['format'])['pool']


def _reset_deck_caches():
    d = data()
    for k in ('_scores', '_speed_decks'):
        d.pop(k, None)
    for f in d['formats']:
        f['_chars'] = {c['id']: c for c in f['characters']}

# ---- Opponent deck edits (deck_edits.py, user 2026-12-03: "the same options as for gauntlet deck editing") ----
def _edit_target(value):
    """value: {format, char}."""
    f = fmt((value or {}).get('format'))
    c = f['_chars'].get((value or {}).get('char'))
    if not c:
        raise ValueError('Unknown Table One duelist.')
    key = f"{f['id']}:{c['id']}"
    row = next(x for x in f['characters'] if x['id'] == c['id'])
    pool = [int(k) for k in f['pool']]
    return (key, row, f['_original'][key], pool, f['pool'], c['name'], c.get('deck', ''), f"{f['name']} format",
            f"cards in the {f['name']} card pool")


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


# Each format's date (2026-12-07): the newest card of its pool, which picks the duel rules (gauntlet.rules_for).
FORMAT_DATES = dict(goat='2005-08-30', edison='2010-04-16', hat='2014-07-01', toss='2019-11-22')


def fmt(fid):
    f = data()['_formats'].get(fid)
    if not f:
        raise ValueError('Unknown Table One format.')
    return f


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


# ---- Cards ----
def _card(cid):
    import gauntlet
    c = gauntlet._card(cid)
    if c is None:
        d = data()
        if '_cards' not in d:
            d['_cards'] = {x['id']: x for x in d.get('cards', [])}
        c = d['_cards'].get(int(cid))
    return c


def is_extra(cid):
    import gauntlet
    c = _card(cid)
    return bool(c and int(c['data']['type']) & gauntlet.EXTRA_TYPES)


def card_name(cid):
    c = _card(cid)
    return c['name'] if c else str(cid)


# ---- Runs ----
def _run(s, phase=None):
    run = s.get('run')
    if not run:
        raise ValueError('Start a Table One run first.')
    if phase and run['phase'] not in phase:
        raise ValueError({'lost': 'This run is over. Start a new one.', 'duel': 'Finish your pending duel first.'}.get(run['phase'], 'Not now.'))
    return run


def _rng(run, key):
    return random.Random(f"{run['seed']}:{key}")


def new_run(s, value):
    value = value or {}
    if s.get('run') and s['run']['phase'] == 'duel':
        raise ValueError('Finish your pending duel first.')
    f = fmt(value.get('format'))
    chosen = value.get('character')
    seed = random.SystemRandom().randrange(1, 2 ** 31)
    if chosen == 'random':
        chosen = random.Random(seed).choice(f['characters'])['id']
    if chosen not in CUSTOM and chosen not in f['_chars']:
        raise ValueError('Unknown character.')
    # Speed duel (2026-11-29): 4000 LP, three zones, 20-card decks; character decks and opponents play their speed
    # decks (data/speed-decks.json: only their own cards), custom decks may go down to 20 Main Deck cards.
    speed = bool(value.get('speed')) and not f.get('rush')  # Rush has its own three-zone field
    run = dict(format=f['id'], selected=chosen, phase='ready', streak=0, wins=0, draws=0, remaining=[], opponent=None, speed=speed,
               seed=seed, duels=0, started_at=int(time.time()), beaten=[], best=0)
    # Relics (2026-11-29): value.relic is the run's relic (the character's assigned one is pre-selected on the screen),
    # 'random', or nothing for a run without relics. With relics, every opponent plays their own assigned relic too.
    import gauntlet
    relic = value.get('relic')
    if relic == 'assigned':
        import mode_overrides
        relic = mode_overrides.relic('table-one', f"{f['id']}:{chosen}") if chosen not in CUSTOM else 'random'
    if value.get('relics') and not relic:
        relic = None
    if relic == 'random':
        relic = random.SystemRandom().choice(sorted(gauntlet.allowed_relics()))
    if relic and relic not in gauntlet.allowed_relics():
        raise ValueError('That relic cannot be used here.')
    run['relics'] = bool(value.get('relics') or relic)
    run['relic'] = relic or None
    run['carry'] = bool(value.get('carry'))
    run['no_banlist'] = bool(value.get('no_banlist'))
    run['lp'] = full_lp(run)
    # The duelist on the ending screen and in custom-deck duels: the character, or the player's Gauntlet name and portrait.
    import gauntlet
    if chosen in CUSTOM:
        run['identity'] = gauntlet.identity()
    else:
        ch = f['_chars'][chosen]
        run['identity'] = dict(name=ch['name'], icon=f"p-{ch['portrait']}")
    if chosen in CUSTOM:
        cards = sorted(int(k) for k in format_pool(run))
        if chosen == 'custom_instant':
            n = data()['rules']['instant']
            r = random.Random(f'{seed}:instant')
            for _ in range(100):
                pick = r.sample(cards, n)
                if sum(not is_extra(c) for c in pick) >= 40:
                    break
            else:
                raise ValueError('The format pool cannot give 40 Main Deck cards. Start a new draft.')
            run['pool'] = sorted(pick)
        run['deck'] = dict(main=[], extra=[])
    s['run'] = run
    return run


def owned(run, cid):
    """Copies a custom run may play: the format's limit, capped at 3 copies of an instant-draft card it owns."""
    lim = format_pool(run).get(str(cid))
    if lim is None:
        return 0
    if run['selected'] == 'custom_instant' and int(cid) not in run['pool']:
        return 0
    return min(int(lim), data()['rules']['instantCopies'])


def deck_problems(run, deck):
    r = data()['rules']
    out = []
    low = 20 if run.get('speed') else r['minMain']
    if not low <= len(deck['main']) <= r['maxMain']:
        out.append(f"Main Deck needs {low}–{r['maxMain']} cards ({len(deck['main'])} now).")
    if len(deck['extra']) > r['maxExtra']:
        out.append(f"Extra Deck may hold up to {r['maxExtra']} cards.")
    if any(is_extra(c) for c in deck['main']) or any(not is_extra(c) for c in deck['extra']):
        out.append('A card is in the wrong deck section.')
    counts = {}
    for c in deck['main'] + deck['extra']:
        counts[c] = counts.get(c, 0) + 1
    for c, n in sorted(counts.items()):
        k = owned(run, c)
        if n > k:
            out.append(f'{card_name(c)}: not in this pool.' if not k else f'{card_name(c)}: at most {k} in {fmt(run["format"])["name"]}.')
    if fmt(run['format']).get('rush'):
        import gauntlet
        out += gauntlet.rush_problems(deck['main'] + deck['extra'])
    return out


def player_deck(run):
    if run['selected'] in CUSTOM:
        return run['deck']
    c = fmt(run['format'])['_chars'][run['selected']]
    return dict(main=char_main(run['format'], c, run.get('speed')), extra=list(c['extra']))


def char_main(fid, c, speed):
    """A character's Main Deck: its speed deck in a speed duel run."""
    if not speed:
        return list(c['main'])
    import gauntlet
    return gauntlet.speed_main('table-one', f"{fid}:{c['id']}", c['main'])


def save_deck(s, deck):
    run = _run(s, ('ready',))
    if run['selected'] not in CUSTOM:
        raise ValueError('A character deck is read-only.')
    deck = dict(main=[int(c) for c in deck.get('main', [])], extra=[int(c) for c in deck.get('extra', [])])
    problems = [p for p in deck_problems(run, deck) if not p.startswith('Main Deck needs')]
    if problems:
        raise ValueError(problems[0])
    if run['selected'] == 'custom_instant' and deck != run.get('deck'):
        try:  # the learning logs (learning_log.py, 2026-12-02): a deck built from an instant-draft pool
            import learning_log
            learning_log.add('deck', dict(mode='tableone', format=run['format'], pool=sorted(int(c) for c in run['pool']), deck=sorted(deck['main'] + deck['extra'])))
        except Exception as e:  # noqa: BLE001
            print('learning log:', e)
    run['deck'] = deck
    return run


def begin(s):
    """Draws the next opponent (or keeps the one of a duel that was never reported) and returns the duel setup."""
    run = _run(s, ('ready', 'duel'))
    f = fmt(run['format'])
    deck = player_deck(run)
    problems = deck_problems(run, deck)
    if problems:
        raise ValueError(problems[0])
    if run['phase'] != 'duel':
        if not run['remaining']:
            run['remaining'] = [c['id'] for c in f['characters'] if c['id'] != run['selected']]
        run['opponent'] = _rng(run, f"opponent:{run['duels']}").choice(sorted(run['remaining']))
        run['phase'] = 'duel'
        run['duels'] += 1
    opp = f['_chars'][run['opponent']]
    import run_stats
    run_stats.note_deck(run, deck['main'] + deck['extra'])
    import gauntlet
    lp = full_lp(run)
    return dict(opponent=opp['id'], deck=dict(main=char_main(run['format'], opp, run.get('speed')), extra=list(opp['extra'])),
                player=dict(main=list(deck['main']), extra=list(deck['extra'])), lp=run.get('lp', lp) if run.get('carry') else lp, enemyLP=lp, speed=bool(run.get('speed')),
                rush=bool(f.get('rush')), relics=[run['relic']] if run.get('relic') else [], enemyRelics=opp_relics(run, opp['id']),
                rules=gauntlet.rules_for(FORMAT_DATES.get(f['id'])))


def opp_relics(run, cid):
    if not run.get('relics'):
        return []
    import gauntlet
    r = gauntlet.opponent_relic('table-one', f"{run['format']}:{cid}")
    return [r] if r else []


def _record(s, run, key):
    st = s['stats'].setdefault(run['format'], {})
    ch = st.setdefault('characters', {}).setdefault(run['selected'], {})
    for d in (st, ch):
        d[key] = d.get(key, 0) + 1
        d['bestStreak'] = max(d.get('bestStreak', 0), run['streak'])
    return st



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
    if winner == 0:
        run.setdefault('beaten', []).append(run['opponent'])
        run['best'] = max(run.get('best', 0), run['streak'] + 1)
        run['streak'] += 1
        run['wins'] += 1
        run['remaining'].remove(run['opponent'])
        run['phase'] = 'ready'
        _record(s, run, 'wins')
        result = 'win'
    elif winner == 1:
        run['phase'] = 'lost'
        run['ended_at'] = int(time.time())
        run['lost_to'] = run['opponent']  # who ended the run (the summary image)
        _record(s, run, 'losses')
        result = 'loss'
    else:
        run['streak'] = 0
        run['draws'] += 1
        run['phase'] = 'ready'
        _record(s, run, 'draws')
        result = 'draw'
    return dict(result=result, streak=run['streak'], opponent=run['opponent'])


def abandon(s):
    run = _run(s, ('ready', 'lost'))
    if run['phase'] == 'ready':
        run['phase'] = 'lost'
        run['ended_at'] = int(time.time())
    return run


# ---- Client view ----
def view(s):
    out = dict(stats=s['stats'], run=None)
    run = s.get('run')
    if run:
        v = {k: run[k] for k in ('format', 'selected', 'phase', 'streak', 'wins', 'draws', 'opponent', 'duels', 'started_at') if k in run}
        v['left'] = len(run['remaining']) if run['remaining'] else len(fmt(run['format'])['characters']) - (run['selected'] not in CUSTOM)
        v['custom'] = run['selected'] in CUSTOM
        v['speed'] = bool(run.get('speed'))
        v['carry'] = bool(run.get('carry'))
        v['no_banlist'] = bool(run.get('no_banlist'))
        v['lp'] = run.get('lp', full_lp(run))
        v['full_lp'] = full_lp(run)
        v['relic'] = run.get('relic')
        v['relics'] = bool(run.get('relics'))
        v['play_deck'] = player_deck(run)  # what the player duels with (a character's speed deck in a speed run)
        v['min_main'] = 20 if run.get('speed') else data()['rules']['minMain']
        if v['custom']:
            v['deck'] = run['deck']
            v['pool'] = run.get('pool')
        v['problems'] = deck_problems(run, player_deck(run))
        v['identity'] = run.get('identity')
        if run['phase'] == 'lost':
            v['ending'] = ending(run)
        out['run'] = v
    return out


def ending(run):
    """The ending screen of a finished run (run_stats.py)."""
    import run_stats, gauntlet
    f = fmt(run['format'])
    best = run.get('best', run['streak'])
    deck = player_deck(run)
    way = {'custom_full': 'Build your own', 'custom_instant': 'Instant draft'}.get(run['selected'], 'Character deck')
    return run_stats.ending(
        run, result=f"{best} consecutive win{'s' if best != 1 else ''}", sub=f"{f['name']} · {run['wins']} wins in this run",
        identity=run.get('identity') or gauntlet.identity(), deck=deck,
        settings=[f"{f['name']} format", way] + (['No banlist'] if run.get('no_banlist') else []) + ['LP carry over' if run.get('carry') else 'Full LP every duel', 'Speed duel: 4000 LP, 20+ card decks, 3 zones' if run.get('speed') else 'Rush Duel rules' if f.get('rush') else '8000 LP, standard field',
                  relic_text(run.get('relic'))],
        beaten=[dict(icon=f"p-{f['_chars'][o]['portrait']}", name=f['_chars'][o]['name']) for o in run.get('beaten', []) if o in f['_chars']],
        picked=deck['main'] + deck['extra'], mode='Table One', won=False, progress=[best, 0], relic=run.get('relic') or None,
        lost_to=(lambda c: c and dict(icon=f"p-{c['portrait']}", name=c['name']))(f['_chars'].get(run.get('lost_to'))))


def static(fid=None):
    """Formats and their rosters; with a format id, also its card pool (the deck editor needs it)."""
    d = data()
    out = dict(rules=d['rules'], formats=[{k: f.get(k) for k in ('id', 'name', 'characters', 'rush')} for f in d['formats']])
    if fid:
        fid, _, mode = str(fid).partition(':')  # 'goat:open': the pool without the banlist
        out['pool'] = open_pool(fid) if mode == 'open' else fmt(fid)['pool']
        out['format'] = fid
    out['scores'] = scores()
    out['relics'] = relics()
    # The speed decks, for the roster's deck preview with Speed duel on (2026-11-29).
    d = data()
    if '_speed_decks' not in d:
        d['_speed_decks'] = {f['id']: {c['id']: char_main(f['id'], c, True) for c in f['characters']} for f in d['formats']}
    out['speedDecks'] = d['_speed_decks']
    return out


def relic_text(key):
    import content
    return f"Relic: {content.ARTIFACTS[key][0]}" if key in content.ARTIFACTS else 'No relics'


def relics():
    """Every character's assigned relic (data/mode-relics.json, planner changes first): {format: {character: relic}}."""
    import mode_overrides
    return {f['id']: {c['id']: mode_overrides.relic('table-one', f"{f['id']}:{c['id']}") for c in f['characters']} for f in data()['formats']}


def scores():
    """Every character's deck score (gauntlet.deck_score), normal and speed: {format: {character: [normal, speed]}}."""
    d = data()
    if '_scores' not in d:
        import gauntlet
        d['_scores'] = {f['id']: {c['id']: [gauntlet.deck_score(c), gauntlet.deck_score(dict(main=char_main(f['id'], c, True)))]
                                  for c in f['characters']} for f in d['formats']}
    return d['_scores']


ACTIONS = {
    'state': lambda s, v: None,
    'decks': lambda s, v: saved_decks(s, v),
    'deck-edit': lambda s, v: deck_edit_info(v),
    'deck-edit-save': lambda s, v: save_deck_edit(v),
    'deck-edit-reset': lambda s, v: reset_deck_edit(v),
    'deck-speed-save': lambda s, v: save_speed_edit(v),
    'deck-speed-reset': lambda s, v: reset_speed_edit(v),
    'deck-store': lambda s, v: save_saved_deck(s, v),
    'deck-delete': lambda s, v: delete_saved_deck(s, v),
    'new': lambda s, v: new_run(s, v),
    'deck': lambda s, v: save_deck(s, v),
    'begin': lambda s, v: begin(s),
    'finish': lambda s, v: finish(s, int(v.get('winner', -1)), v.get('played'), v.get('lp')) if isinstance(v, dict) else finish(s, int(v)),
    'abandon': lambda s, v: abandon(s),
}


# ---- Saved decks of the full-pool editor (user, 2026-12-02: "save under, load from saved decks, delete, import, export
# ydk"): per format, in the Table One save. ----
MAX_SAVED = 40


def saved_decks(s, value=None):
    fid = (value or {}).get('format') if isinstance(value, dict) else value
    return list((s.get('saved_decks') or {}).get(str(fid), []))


def save_saved_deck(s, value):
    fid, name = str(value.get('format') or ''), str(value.get('name') or '').strip()[:40]
    if not fid or fid not in {f['id'] for f in data()['formats']}:
        raise ValueError('Unknown format.')
    if not name:
        raise ValueError('Name the deck first.')
    deck = dict(main=[int(c) for c in value.get('main', [])][:60], extra=[int(c) for c in value.get('extra', [])][:15])
    rows = s.setdefault('saved_decks', {}).setdefault(fid, [])
    rows[:] = [r for r in rows if r['name'].lower() != name.lower()]
    rows.insert(0, dict(name=name, at=int(__import__('time').time()), **deck))
    del rows[MAX_SAVED:]
    return list(rows)


def delete_saved_deck(s, value):
    fid, name = str(value.get('format') or ''), str(value.get('name') or '')
    rows = (s.get('saved_decks') or {}).get(fid, [])
    rows[:] = [r for r in rows if r['name'] != name]
    return list(rows)


def dispatch(action, value):
    """tableone-<action> from the client. Returns {tableone: view, result}; 'static' returns the content instead."""
    if action == 'static':
        return dict(result=static(value or None))
    if action not in ACTIONS:
        raise ValueError('Unknown Table One action.')
    s = load()
    result = ACTIONS[action](s, value)
    if action != 'state':
        save(s)
    return dict(tableone=view(s), result=result if action in ('begin', 'finish', 'decks', 'deck-store', 'deck-delete', 'deck-edit', 'deck-edit-save', 'deck-edit-reset', 'deck-speed-save', 'deck-speed-reset') else None)
