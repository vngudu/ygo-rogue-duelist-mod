"""TCG achievements (data/tcg-achievements.json, tools/build_tcg_achievements.py): one per cosmetic of this mod, earned
in Locals Gauntlet, Table One and Draft Night. Nothing is stored here: progress is read from the modes' own saves every
time, so it is retroactive (a table cleared before achievements existed counts) and can never drift.

Gauntlet: tables ever cleared (archive "tables_cleared", plus the tables of every duelist ever beaten, since each deck
sits at one table; Free runs count), cards owned, duelists found, run feats (archive "feats": won runs of each kind,
Free runs excluded), duelists beaten. Table One: wins and best streak per format. Draft Night: duels won, best streak and clears per cube.
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
_data = None


def data():
    global _data
    if _data is None:
        f = HERE / 'data/tcg-achievements.json'
        _data = json.loads(f.read_text(encoding='utf8')) if f.exists() else {'free': {}, 'achievements': []}
    return _data


def _facts():
    import gauntlet as G
    import table_one as T1
    import draft_night as DN
    g = G.load()['archive']
    tables = set(g.get('tables_cleared', []))
    for deck in g.get('defeated', []):
        t = G.deck_table(deck)
        if t:
            tables.add(t['id'])
    t1 = T1.load().get('stats', {})
    dn = DN.load().get('stats', {})
    return dict(tables=tables, cards=len(set(g.get('discovered', []))), duelists=len(g.get('met_icons', [])), beaten=len(set(g.get('defeated', []))),
                feats=g.get('feats', {}), t1=t1, dn=dn, t1_formats=[f['id'] for f in T1.data()['formats']])


def _dn_wins(st):
    return sum(int(r.get('wins', 0)) for r in (st.get('duelists') or {}).values())


def check(cond, f):
    """(value, target) for one condition."""
    t = cond.get('type')
    if t == 'table':
        return int(cond['table'] in f['tables']), 1
    if t == 'cards':
        return min(f['cards'], cond['n']), cond['n']
    if t == 'duelists':
        return min(f['duelists'], cond['n']), cond['n']
    if t == 'beaten':
        return min(f['beaten'], cond['n']), cond['n']
    if t == 'dn_any_wins':
        return min(sum(_dn_wins(s) for s in f['dn'].values()), cond['n']), cond['n']
    if t == 'gauntlet_feat':
        return min(1, int(f['feats'].get(cond['feat'], 0))), 1
    if t == 't1_wins':
        return min(int(f['t1'].get(cond['format'], {}).get('wins', 0)), cond['n']), cond['n']
    if t == 't1_streak':
        return min(int(f['t1'].get(cond['format'], {}).get('bestStreak', 0)), cond['n']), cond['n']
    if t == 't1_any_wins':
        return min(sum(int(s.get('wins', 0)) for s in f['t1'].values()), cond['n']), cond['n']
    if t == 't1_any_streak':
        return min(max([int(s.get('bestStreak', 0)) for s in f['t1'].values()] or [0]), cond['n']), cond['n']
    if t == 't1_all_formats':
        done = sum(1 for fid in f['t1_formats'] if int(f['t1'].get(fid, {}).get('wins', 0)) > 0)
        return done, len(f['t1_formats'])
    if t == 'dn_wins':
        return min(_dn_wins(f['dn'].get(cond['cube'], {})), cond['n']), cond['n']
    if t == 'dn_streak':
        return min(int(f['dn'].get(cond['cube'], {}).get('bestStreak', 0)), cond['n']), cond['n']
    if t == 'dn_clear':
        return min(1, int(f['dn'].get(cond['cube'], {}).get('clears', 0))), 1
    if t == 'dn_clears':
        return min(sum(1 for s in f['dn'].values() if int(s.get('clears', 0)) > 0), cond['n']), cond['n']
    if t == 'all_modes':
        parts = [int(f['feats'].get('win', 0)) > 0, any(int(s.get('clears', 0)) > 0 for s in f['dn'].values()),
                 max([int(s.get('bestStreak', 0)) for s in f['t1'].values()] or [0]) >= 5]
        return sum(parts), 3
    return 0, 1


def state():
    """Every achievement with its progress, and the unlocked items by kind (free ones included)."""
    f = _facts()
    rows, unlocked = [], {k: list(v) for k, v in (data().get('free') or {}).items()}
    for a in data()['achievements']:
        v, n = check(a['cond'], f)
        done = v >= n
        rows.append(dict(id=a['id'], value=v, target=n, done=done))
        if done:
            unlocked.setdefault(a['item']['kind'], []).append(a['item']['id'])
    return dict(progress=rows, unlocked=unlocked, done=sum(r['done'] for r in rows), total=len(rows))


def unlocked(kind):
    """The unlocked item ids of one kind (icon, sleeve, coin, field, theme, music), free ones included."""
    return set(state()['unlocked'].get(kind, []))


def locked_kind(kind):
    """Items of this kind that some achievement unlocks (the rest of the kind is not ours to lock)."""
    return {a['item']['id'] for a in data()['achievements'] if a['item']['kind'] == kind}


def dispatch(action, value):
    if action == 'catalog':
        return dict(result=data())
    if action == 'state':
        return dict(result=state())
    if action == 'music':
        # The TCG duels' default songs (data/tcg-music.json, tools/build_tcg_music.py).
        f = HERE / 'data/tcg-music.json'
        return dict(result=json.loads(f.read_text(encoding='utf8')) if f.exists() else {'base': [], 'songs': [], 'defaults': {}})
    raise ValueError('Unknown TCG achievements action.')
