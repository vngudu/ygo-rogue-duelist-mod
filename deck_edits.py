"""The player's own edits of opponent decks in Table One and Draft Night (user, 2026-12-03: "in table one add an edit deck
as option in character selection. In that offer the same options as for gauntlet deck editing ... also for draft night
clicking on a character shows view/edit deck"). The Gauntlet keeps its own (gauntlet.py deck_edit_*); this is the same
for the other modes.

saves/deck-edits-<mode>.json: {"decks": {key: {main, extra}}, "speed": {key: [main]}}, key as the planner's
("format:character", "cube:duelist"). The modes apply the deck edits when they load their data (after the planner's
overrides), and gauntlet.speed_main asks speed_edit() first, so an edited deck plays everywhere, Speed duels included.
"""
MODES = ('table-one', 'draft-night')
SPEED_MAIN = (20, 30)


def _storage():
    import storage
    return storage


def _file(mode):
    if mode not in MODES:
        raise ValueError('Unknown mode.')
    st = _storage()
    return st.ROOT / f'deck-edits-{mode}.json'


def load(mode):
    st = _storage()
    e = st.read(_file(mode), None)
    e = e if isinstance(e, dict) else {}
    e.setdefault('decks', {})
    e.setdefault('speed', {})
    return e


def _write(mode, e):
    _storage().write(_file(mode), e)


def apply(mode, rows, key_of, original):
    """rows: the mode's opponent decks (a list); their edits replace main/extra in place. original: {key: {main, extra}}
    filled with each deck as it was before (the planner's version), for "Original deck"."""
    edits = load(mode)['decks']
    for i, r in enumerate(rows):
        key = key_of(r)
        original[key] = dict(main=list(r['main']), extra=list(r['extra']))
        if key in edits:
            rows[i] = {**r, 'main': list(edits[key]['main']), 'extra': list(edits[key]['extra'])}


def speed_edit(mode, key):
    return (load(mode)['speed'] or {}).get(str(key)) if mode in MODES else None


def deck_edited(mode, key):
    return mode in MODES and str(key) in load(mode)['decks']


def problems(deck, pool, limits, is_extra, card_name, sizes=(40, 60), label='this card pool'):
    main, extra = list(deck.get('main', [])), list(deck.get('extra', []))
    pool = set(pool)
    out = []
    lo, hi = sizes
    if not lo <= len(main) <= hi:
        out.append(f'{"A Speed " if sizes != (40, 60) else ""}Main Deck needs {lo}–{hi} cards ({len(main)} now).')
    if len(extra) > 15:
        out.append(f'Extra Deck holds up to 15 cards ({len(extra)} now).')
    for c in sorted(set(main + extra)):
        n, lim = (main + extra).count(c), int(limits.get(str(c), 3))
        if c not in pool:
            out.append(f'{card_name(c)} is not in {label}.')
        elif n > lim:
            out.append(f'{card_name(c)}: at most {lim}.' if lim else f'{card_name(c)} is Forbidden here.')
    if any(is_extra(c) for c in main):
        out.append('An Extra Deck monster is in the Main Deck.')
    if any(not is_extra(c) for c in extra):
        out.append('A Main Deck card is in the Extra Deck.')
    return out


def info(mode, key, deck, original, speed_default, pool, limits, title, subtitle, context, pool_note, score):
    """The editor's view of one deck, in the shape of gauntlet.deck_edit_info."""
    e = load(mode)
    own = e['speed'].get(str(key))
    sp = list(own) if own else list(speed_default)
    return dict(deck=dict(main=list(deck['main']), extra=list(deck['extra'])), original=original, edited=str(key) in e['decks'],
                pool=sorted(set(pool) | set(original['main']) | set(original['extra'])), limits={str(c): v for c, v in limits.items() if int(v) < 3},
                speed=dict(main=sp, extra=list(deck['extra'])), speed_original=list(speed_default), speed_edited=bool(own),
                speed_main=list(SPEED_MAIN), scores=dict(deck=score(deck), speed=score(dict(main=sp))),
                title=title, subtitle=subtitle, context=context, pool_note=pool_note)


def save(mode, key, deck, original):
    e = load(mode)
    if deck == original:
        e['decks'].pop(str(key), None)
    else:
        e['decks'][str(key)] = dict(main=list(deck['main']), extra=list(deck['extra']))
    _write(mode, e)


def save_speed(mode, key, main, default):
    e = load(mode)
    if list(main) == list(default):
        e['speed'].pop(str(key), None)
    else:
        e['speed'][str(key)] = list(main)
    _write(mode, e)


def reset_speed(mode, key):
    e = load(mode)
    e['speed'].pop(str(key), None)
    _write(mode, e)
