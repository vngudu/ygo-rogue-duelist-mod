"""Run statistics and the ending screen of the extra modes (user, 2026-11-29): Locals Gauntlet, Table One, Draft Night.

Each mode's run keeps run['stats'] (summed from the player's side of every duel: android/web/card-tracker.js, reported
with the duel's result) and run['power_seen'] (each card's power when it first went into a duel deck, so the end can
show which cards' scores rose or fell during the run). ending() builds what the ending screen shows; the modes add their
own result line, duelist, settings and beaten duelists.
"""

STAT_KEYS = ('attacks', 'battleDamage', 'effectDamage', 'damageTaken', 'summons', 'extraSummons')


def _card(cid):
    import draft_night
    return draft_night._card(cid)


def _power(cid):
    import gauntlet
    return gauntlet.power(cid)


def note_deck(run, ids):
    """Called when a duel starts: remembers the power of cards not seen in this run yet."""
    seen = run.setdefault('power_seen', {})
    for cid in set(ids):
        seen.setdefault(str(int(cid)), _power(cid))


def add_duel(run, played, won):
    """played: the player's side from card-tracker.js finish() ({stats, activated}) plus turns."""
    st = run.setdefault('stats', {'duels': 0, 'wins': 0, 'turns': 0, 'activated': {}})
    st['duels'] += 1
    st['wins'] += 1 if won else 0
    if not isinstance(played, dict):
        return
    st['turns'] += max(0, int(played.get('turns') or 0))
    for k in STAT_KEYS:
        st[k] = st.get(k, 0) + max(0, int((played.get('stats') or {}).get(k) or 0))
    act = st['activated']
    for cid in (played.get('activated') or [])[:400]:
        act[str(int(cid))] = act.get(str(int(cid)), 0) + 1


def _kind(c):
    import gauntlet
    t = int(c['data']['type']) if c else 1
    return 'Extra' if t & gauntlet.EXTRA_TYPES else 'Monster' if t & 1 else 'Spell' if t & 2 else 'Trap'


def ending(run, *, result, sub, identity, deck, settings, beaten, picked, mode='', won=False, lost_to=None, relic=None, progress=None):
    """The ending screen's content. picked: the cards the player chose in the run (rewards, picks, deck).
    mode, won, lost_to ({icon, name} of the duelist who ended it), relic (its key) and the run's start and end
    times feed the shareable summary image (android/web/mode-run-card.js, 2026-12-01)."""
    st = run.get('stats') or {}
    seen = run.get('power_seen') or {}
    moved = sorted(((int(k), _power(int(k)) - v) for k, v in seen.items()), key=lambda kv: kv[1])
    kinds, races = {'Monster': 0, 'Spell': 0, 'Trap': 0, 'Extra': 0}, {}
    for cid in picked:
        c = _card(cid)
        k = _kind(c)
        kinds[k] += 1
        if k in ('Monster', 'Extra') and c and c.get('race'):
            races[c['race']] = races.get(c['race'], 0) + 1
    duels = st.get('duels', 0)
    return dict(
        result=result, sub=sub, identity=identity, deck=deck, settings=settings, beaten=beaten,
        mode=mode, won=bool(won), lost_to=lost_to, relic=relic, progress=progress,
        started_at=run.get('started_at') or 0, ended_at=run.get('ended_at') or 0,
        activated=sorted(((int(k), n) for k, n in (st.get('activated') or {}).items()), key=lambda kv: -kv[1])[:6],
        up=[[c, d] for c, d in reversed(moved) if d > 0][:5],
        down=[[c, d] for c, d in moved if d < 0][:5],
        picked=dict(count=len(picked), kinds=kinds, races=dict(sorted(races.items(), key=lambda kv: -kv[1]))),
        stats=dict(duels=duels, wins=st.get('wins', 0), **{k: st.get(k, None if k == 'damageTaken' else 0) for k in STAT_KEYS},
                   avgTurns=round(st.get('turns', 0) / duels, 1) if duels else 0))
