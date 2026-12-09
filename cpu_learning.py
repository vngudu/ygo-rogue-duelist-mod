"""The CPU's own experience (user, 2026-12-06: "go in with steps 1-4"; android/web/cpu-learning.js).

Each finished duel sends the CPU seats' decisions about cards, each with its situation and reward ([code, kind index,
situation, yes 0/1, reward]). They are counted per card, kind (chain, act, pos) and situation level (f, m, c as in
human-priors.js) as [yes n, yes reward sum, no n, no reward sum] in saves/learning/cpu-learning.json.

The table the CPU reads (table()) adds the shipped base, data/cpu-learning-base.json, which only changes when the
offline trainer's candidate passed the strength test (tools/train_cpu_selfplay.mjs, tools/cpu_strength_test.mjs).
Settings > AI learning switches recording, use and exploration, and single cards; reset clears this device's own part.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
NAME = 'cpu-learning.json'
KINDS = ('chain', 'act', 'pos')
LEVELS = ('f:', 'm:', 'c:')
SHOW_MIN = 3  # both arms: levels with fewer tries are not sent to the CPU (it needs 6 anyway)
MAX_RECS = 6000
DEFAULT_SETTINGS = {'record': True, 'use': True, 'explore': False, 'routes': True}
_state = None
_base = None


def _path():
    import learning_log
    return learning_log._dir() / NAME


def _empty():
    return {'v': 1, 'duels': 0, 'decisions': 0, 'wins': 0, 'cards': {}, 'off': [], 'settings': dict(DEFAULT_SETTINGS)}


def state():
    global _state
    if _state is None:
        try:
            s = json.loads(_path().read_text(encoding='utf8'))
            _state = s if isinstance(s, dict) and s.get('v') == 1 else _empty()
        except (OSError, ValueError):
            _state = _empty()
        _state['settings'] = {**DEFAULT_SETTINGS, **(_state.get('settings') or {})}
    return _state


def _save():
    import os
    f = _path()
    tmp = f.with_name(f.name + '.tmp')
    tmp.write_text(json.dumps(state(), separators=(',', ':')), encoding='utf8')
    os.replace(tmp, f)


def base():
    global _base
    if _base is None:
        try:
            b = json.loads((HERE / 'data/cpu-learning-base.json').read_text(encoding='utf8'))
            _base = b.get('cards') if isinstance(b, dict) and isinstance(b.get('cards'), dict) else {}
        except (OSError, ValueError):
            _base = {}
    return _base


def _level_ok(k):
    return isinstance(k, str) and k[:2] in LEVELS


def add_records(cards, recs):
    """The same counting as cpu-learning.js addRecords."""
    n = 0
    for r in (recs or [])[:MAX_RECS]:
        if not (isinstance(r, list) and len(r) == 5):
            continue
        code, k, sit, yes, reward = r
        if not (isinstance(code, int) and code > 0 and k in (0, 1, 2) and isinstance(sit, str) and len(sit) == 6):
            continue
        try:
            reward = max(-1.0, min(1.0, float(reward)))
        except (TypeError, ValueError):
            continue
        row = cards.setdefault(str(code), {}).setdefault(KINDS[k], {})
        for lvl in (f'f:{sit}', f'm:{sit[:4]}', f'c:{sit[1:3]}'):
            a = row.setdefault(lvl, [0, 0, 0, 0])
            if yes:
                a[0] += 1
                a[1] = round(a[1] + reward, 2)
            else:
                a[2] += 1
                a[3] = round(a[3] + reward, 2)
        n += 1
    return n


def add(data):
    """One duel's CPU decisions. Never raises: learning must not break a game."""
    try:
        s = state()
        if not s['settings'].get('record', True) or not isinstance(data, dict):
            return None
        n = add_records(s['cards'], data.get('recs'))
        if n:
            s['duels'] += 1
            s['decisions'] += n
            _save()
        return n
    except Exception as e:  # noqa: BLE001
        print('cpu learning:', e)
        return None


def _merge(*tables):
    out = {}
    for t in tables:
        for code, row in (t or {}).items():
            for kind, levels in (row or {}).items():
                if kind not in KINDS or not isinstance(levels, dict):
                    continue
                dst = out.setdefault(str(code), {}).setdefault(kind, {})
                for k, a in levels.items():
                    if _level_ok(k) and isinstance(a, list) and len(a) == 4:
                        b = dst.setdefault(k, [0, 0, 0, 0])
                        for i in range(4):
                            b[i] = round(b[i] + a[i], 2)
    return out


def _trim(cards):
    out = {}
    for code, row in cards.items():
        r = {kind: {k: a for k, a in levels.items() if a[0] >= SHOW_MIN and a[2] >= SHOW_MIN} for kind, levels in row.items()}
        r = {kind: v for kind, v in r.items() if v}
        if r:
            out[code] = r
    return out


def table():
    """What the CPU reads (e.cpuLearned), or None when the player switched its use off."""
    s = state()
    if not s['settings'].get('use', True):
        return {'v': 1, 'cards': {}, 'settings': s['settings']}
    off = set(s.get('off', []))
    cards = {c: r for c, r in _trim(_merge(base(), s['cards'])).items() if c not in off}
    return {'v': 1, 'cards': cards, 'settings': s['settings']}


def learned():
    """Cards with experience the CPU uses, for Settings: switched off or not, own and base counts together."""
    off = set(state().get('off', []))
    rows = []
    for code, row in _trim(_merge(base(), state()['cards'])).items():
        n = sum(a[0] + a[2] for levels in row.values() for k, a in levels.items() if k.startswith('c:'))
        rows.append(dict(card=int(code), off=code in off, n=n, **row))
    rows.sort(key=lambda r: -r['n'])
    return rows[:300]


def summary():
    s = state()
    return {'duels': s['duels'], 'decisions': s['decisions'], 'cards': len(s['cards']), 'base': len(base()),
            'settings': s['settings']}


def set_card(card, on):
    s = state()
    off = set(s.get('off', []))
    (off.discard if on else off.add)(str(int(card)))
    s['off'] = sorted(off)
    _save()
    return learned()


def set_setting(key, on):
    if key not in DEFAULT_SETTINGS:
        raise ValueError('Unknown CPU learning setting.')
    state()['settings'][key] = bool(on)
    _save()
    return summary()


def reset():
    """Clears this device's own CPU experience (the shipped base and the switches stay)."""
    s = state()
    s.update(duels=0, decisions=0, wins=0, cards={})
    _save()
    return summary()


def dispatch(action, value):
    v = value if isinstance(value, dict) else {}
    if action == 'add':
        return dict(result=add(value))
    if action == 'table':
        return dict(result=table())
    if action == 'summary':
        return dict(result=summary())
    if action == 'learned':
        return dict(result=learned())
    if action == 'card-set':
        return dict(result=set_card(v.get('card'), bool(v.get('on'))))
    if action == 'setting':
        return dict(result=set_setting(v.get('key'), v.get('on')))
    if action == 'reset':
        return dict(result=reset())
    raise ValueError('Unknown CPU learning action.')
