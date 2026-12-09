"""Card play data from the player's own duels (user, 2026-11-29: winning decks, winning hands and fields, cards used
right before a win; fewer points for cards often retired, held for many turns without being played, or drawn right
before a loss).

The base comes from CPU simulations (tools/simulate_card_play.mjs -> data/card-play-stats.json, folded into
data/card-power.json by tools/build_card_power.py). This module keeps the same counts for the duels played on this
device in Locals Gauntlet, Table One and Draft Night (android/web/card-tracker.js reports both sides of each duel), plus
the Gauntlet's retired and kept cards, in saves/card-play.json. gauntlet.power() adds delta(): the more local duels a
card has, the more they move its power, at most 15 points either way.
"""
from pathlib import Path

SAVE_NAME = 'card-play.json'
KEYS = ('apps', 'wins', 'draws', 'dead', 'closers', 'hand', 'bricks', 'retired', 'kept')
MAX_DELTA = 15
_cache = None


def _storage():
    import storage
    return storage


def load():
    global _cache
    if _cache is None:
        st = _storage()
        s = st.read(st.ROOT / SAVE_NAME, None)
        _cache = s if isinstance(s, dict) and isinstance(s.get('cards'), dict) else {'version': 1, 'duels': 0, 'cards': {}}
    return _cache


def save():
    st = _storage()
    st.write(st.ROOT / SAVE_NAME, load())
    import gauntlet
    gauntlet.reset_power()


def _bump(cid, key, n=1):
    c = load()['cards'].setdefault(str(int(cid)), {})
    c[key] = c.get(key, 0) + n


# Typical values per card in the 2026-11-29 CPU simulation (1,500 duels, cards with 30+ duels): the medians the play
# score measures against, and roughly the middle half's width, so a card counts as better or worse than usual.
BASE = dict(win=(.43, .10), closers=(.16, .15), hand=(.04, .09), dead=(.15, .30), bricks=(0, .05))
# How much each signal moves the score at one width from the median (dead draws and bricks count against).
WEIGHT = dict(win=.12, closers=.12, hand=.04, dead=-.12, bricks=-.05)


def play_score(c):
    """0-1 from play counts, 0.5 for a usual card: its deck's win share, closers and winning hands up; dead draws and
    late bricks down. Counts are smoothed towards the usual values, so a few duels say little."""
    n, dr = c.get('apps', 0), c.get('draws', 0)
    v = 0.5
    for key, (mid, width) in BASE.items():
        x = (c.get('wins', 0) + 5 * mid) / (n + 5) if key == 'win' else (c.get(key, 0) + 5 * mid) / (dr + 5)
        v += WEIGHT[key] * (x - mid) / width
    return max(0.0, min(1.0, v))


def record(summary):
    """summary: card-tracker.js finish() result for a mode duel: {sides: [{deck, won, draws, dead, closers, hand, bricks}]}."""
    sides = (summary or {}).get('sides') or []
    if not any(s.get('deck') for s in sides[:2]):
        return load().get('duels', 0)  # nothing to count
    for s in sides[:2]:
        for cid in s.get('deck', [])[:120]:
            _bump(cid, 'apps')
            if s.get('won'):
                _bump(cid, 'wins')
        for key in ('draws', 'dead', 'closers', 'hand', 'bricks'):
            for cid in s.get(key, [])[:200]:
                _bump(cid, key)
    load()['duels'] = load().get('duels', 0) + 1
    save()
    return load()['duels']


def note(key, cards):
    """The Gauntlet's choices: 'retired' (given up from the pool) or 'kept' (rewards taken into it)."""
    for cid in cards:
        _bump(cid, key)
    save()


def delta(cid):
    """How far this device's duels and choices move a card's power, in points (-15..15), plus the learning logs: how
    much more or less humans pick, deck and keep the card than chance (learning_log.preference, own and imported
    decisions, at most 10 points either way; 2026-12-02)."""
    try:
        import learning_log
        learned = 10 * learning_log.preference(cid)
    except Exception:  # noqa: BLE001 - power must never fail on a log
        learned = 0
    c = load()['cards'].get(str(int(cid)))
    if not c:
        return max(-MAX_DELTA, min(MAX_DELTA, round(learned)))
    n = c.get('apps', 0)
    conf = n / (n + 30)
    d = 50 * conf * (play_score(c) - 0.5) if n else 0
    choices = c.get('retired', 0) + c.get('kept', 0)
    if choices:
        d -= 20 * c.get('retired', 0) / (choices + 3)
    return max(-MAX_DELTA, min(MAX_DELTA, round(d + learned)))


def powers():
    """Every rated card's power as the modes show it on their cards (base plus this device's delta)."""
    import gauntlet
    gauntlet.power(0)  # loads the base
    import learning_log
    ids = set(gauntlet._power) | {int(k) for k in load()['cards']} | {int(k) for k in learning_log.cards()}
    return {str(cid): v for cid in ids if (v := gauntlet.power(cid))}


def dispatch(action, value):
    if action == 'record':
        return dict(result=record(value))
    if action == 'powers':
        return dict(result=powers())
    raise ValueError('Unknown card play action.')
