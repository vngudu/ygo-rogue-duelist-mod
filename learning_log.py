"""Learning logs: human decisions and duels, kept to teach the CPU (user, 2026-12-02: "log human decisions (picks,
retiring, draft decisions) in a card score database and duel behaviour (activations, chains and basically everything)
in duel logs to continuously feed the AI. but also make an importer, where the community can import to an evergrowing
log ... the importer knows, that the first 16 are already there, just 2 are new").

Every record is {src, seq, at, kind, ...}: src is this install's random source id (saves/learning/source.json), seq
counts that source's records from 1. A record keeps its src and seq wherever it travels, so a log can be exported,
merged into someone else's and exported again, and an importer only takes the (src, seq) pairs it has not seen yet
(index.json "seen", as ranges). Records live in chunk files under saves/learning: decisions-<n>.json (100 each) and
duels-<n>.json (20 each, a duel log is larger).

Kinds: starter, focus, pick (cards offered, cards taken), retire (pool, cards given up), deck (pool, cards put in the
deck), opponent (Free runs), duel (android/web/duel-log.js: decks, events and the human player's decisions).

The card score database (built from the records once per session, then kept up to date) counts, for every card, how often humans were offered it and took it,
put it into a deck, retired it, and what a random choice would have done (the "expected" counts): card_play.delta()
moves the card's power by how much more or less humans choose it than chance.
"""
import json
import re
import secrets
import time

FORMAT = 'rogue-learning-log'
VERSION = 1
FOLDER = 'learning'
KINDS = ('starter', 'focus', 'pick', 'retire', 'deck', 'opponent', 'duel')
CHUNK = {'duel': 20}
CHUNK_DEFAULT = 100
SRC = re.compile(r'^[0-9a-f]{16}$')
MAX_IMPORT = 200_000  # records in one file
_index = None
_chunks = {}  # chunk files changed since the last flush (one write per file, also for a large import)


def _storage():
    import storage
    return storage


def _dir():
    st = _storage()
    d = st.ROOT / FOLDER
    d.mkdir(parents=True, exist_ok=True)
    return d


def _read(name, default):
    """Plain JSON files: the logs are append-only and rebuildable, so they skip the save files' checksum and backup
    (storage.write), which made every logged decision cost three full writes."""
    f = _dir() / name
    try:
        return json.loads(f.read_text(encoding='utf8'))
    except FileNotFoundError:
        return default
    except (ValueError, OSError):
        return default


def _write(name, value):
    import os
    f = _dir() / name
    tmp = f.with_name(f.name + '.tmp')
    tmp.write_text(json.dumps(value, separators=(',', ':')), encoding='utf8')
    os.replace(tmp, f)


def source():
    """This install's source id (random, made once) and optional display name."""
    s = _read('source.json', None)
    if not isinstance(s, dict) or not SRC.match(str(s.get('id', ''))):
        s = {'id': secrets.token_hex(8), 'name': '', 'created': int(time.time())}
        _write('source.json', s)
    return s


def set_name(name):
    s = source()
    s['name'] = str(name or '').strip()[:32]
    _write('source.json', s)
    return s


def index():
    global _index
    if _index is None:
        i = _read('index.json', None)
        _index = i if isinstance(i, dict) and i.get('version') == VERSION else {
            'version': VERSION, 'seq': 0, 'chunks': {}, 'seen': {}, 'counts': {}, 'sources': {}}
        _index.pop('cards', None)
    return _index


_cards = None
_routes = {}  # turn routes from won duels, built with the card database (step 2, 2026-12-06)


def cards():
    """The card score database: derived from the stored records (never saved itself, so the index stays small)."""
    global _cards, _routes
    if _cards is None:
        _cards, _routes = {}, {}
        for r in records():
            _score(r)
    return _cards


def _save_index():
    for name, chunk in list(_chunks.items()):
        _write(name, chunk)
    _chunks.clear()
    _write('index.json', index())


# ---- (src, seq) bookkeeping: sorted, merged ranges per source ----
def _seen(src, seq):
    return any(lo <= seq <= hi for lo, hi in index()['seen'].get(src, ()))


def _mark(src, seq):
    rs = index()['seen'].setdefault(src, [])
    rs.append([seq, seq])
    rs.sort()
    out = []
    for lo, hi in rs:
        if out and lo <= out[-1][1] + 1:
            out[-1][1] = max(out[-1][1], hi)
        else:
            out.append([lo, hi])
    index()['seen'][src] = out


def _group(kind):
    return 'duels' if kind == 'duel' else 'decisions'


def _append(rec):
    """Stores one record in its chunk series and counts it."""
    i = index()
    g = _group(rec['kind'])
    size = CHUNK.get(rec['kind'], CHUNK_DEFAULT)
    n = i['chunks'].get(g, 0)
    name = f'{g}-{n}.json'
    chunk = _chunks.get(name)
    if chunk is None:
        chunk = _read(name, [])
    if len(chunk) >= size:
        n += 1
        name, chunk = f'{g}-{n}.json', []
    chunk.append(rec)
    _chunks[name] = chunk
    i['chunks'][g] = n
    i['counts'][rec['kind']] = i['counts'].get(rec['kind'], 0) + 1
    i['sources'][rec['src']] = i['sources'].get(rec['src'], 0) + 1
    _mark(rec['src'], rec['seq'])
    if _cards is not None:  # else built from all records when first needed
        _score(rec)


# ---- The card score database ----
def _card(cid):
    return cards().setdefault(str(int(cid)), {})


def _bump(cid, key, n=1.0):
    c = _card(cid)
    c[key] = round(c.get(key, 0) + n, 4)


def _score(rec):
    """Counts a decision in the card score database. For each choice, what chance would give is counted too: a card
    offered among n with k taken is expected to be taken k/n times."""
    k = rec['kind']
    if k == 'pick':
        offered, taken = [int(c) for c in rec.get('offered', [])], [int(c) for c in rec.get('taken', [])]
        if offered:
            share = len(taken) / len(offered)
            for c in offered:
                _bump(c, 'offered')
                _bump(c, 'pick_expected', share)
            for c in taken:
                _bump(c, 'picked')
    elif k == 'retire':
        pool, gone = [int(c) for c in rec.get('pool', [])], [int(c) for c in rec.get('retired', [])]
        if pool:
            share = len(gone) / len(pool)
            for c in pool:
                _bump(c, 'retire_seen')
                _bump(c, 'retire_expected', share)
            for c in gone:
                _bump(c, 'retired')
    elif k == 'deck':
        pool, deck = [int(c) for c in rec.get('pool', [])], [int(c) for c in rec.get('deck', [])]
        if pool:
            share = min(1.0, len(deck) / len(pool))
            for c in pool:
                _bump(c, 'deck_seen')
                _bump(c, 'deck_expected', share)
            for c in deck:
                _bump(c, 'decked')
    elif k == 'duel':
        # Cards the human player activated (effects and Spells/Traps), from the duel's own decisions.
        for c in rec.get('activated', [])[:300]:
            _bump(c, 'activated')
        for c in rec.get('deck', [])[:120]:
            _bump(c, 'duels')
            if rec.get('won'):
                _bump(c, 'duel_wins')
        _duel_priors(rec)
        if rec.get('won'):
            _duel_routes(rec)


# ---- Human priors for the CPU (duel-log decisions, 2026-12-02: "start on that") ----
# Per card: chain = [times offered as a response or an optional effect, times taken]; act = [own turns it could be
# activated, turns it was]; pos = [summons choosing a position, in Attack Position]. smart_policy.js asks them only
# where its own rules have no opinion (human-priors.js).
ATTACK_POSITIONS = (1, 2)  # POS_FACEUP_ATTACK, POS_FACEDOWN_ATTACK


def _codes(options):
    return {o.get('c') for o in options or [] if isinstance(o, dict) and isinstance(o.get('c'), int) and o.get('c') > 0}


SIT_RE = re.compile(r'^[HML][TS][mo][B-][bea][012]$')


def _levels(sit):
    """The three situation levels of one decision (human-priors.js levels()): f the whole key, m LP, threat, turn
    and battle, c threat and turn. Logs from before 2026-12-04 have no situation and count only per card."""
    return [f'f:{sit}', f'm:{sit[:4]}', f'c:{sit[1:3]}'] if isinstance(sit, str) and SIT_RE.match(sit) else []


def _prior(cid, key, taken, sit=None):
    c = _card(cid)
    n, y = c.get(key, [0, 0])
    c[key] = [n + 1, y + (1 if taken else 0)]
    # Per situation (user, 2026-12-04: the CPU should learn from "everything that is currently happening").
    if _levels(sit):
        s = c.setdefault(key + '_sit', {})
        for k in _levels(sit):
            n, y = s.get(k, [0, 0])
            s[k] = [n + 1, y + (1 if taken else 0)]


def _duel_priors(rec):
    turn_offer, turn_used, turn_sit = set(), set(), {}
    for d in (rec.get('decisions') or [])[:1500]:
        if not isinstance(d, dict):
            continue
        pt, r = d.get('prompt') or {}, d.get('response') or {}
        t, chosen = pt.get('t'), {c for c in d.get('codes') or [] if isinstance(c, int)}
        sit = d.get('sit')
        if t == 'SELECT_CHAIN':
            for c in _codes(pt.get('selects')):
                _prior(c, 'chain', c in chosen, sit)
        elif t == 'SELECT_EFFECTYN' and isinstance(pt.get('code'), int):
            _prior(pt['code'], 'chain', bool(r.get('yes')), sit)
        elif t == 'SELECT_IDLECMD':
            turn = d.get('turn', 0)
            for c in _codes(pt.get('activates')):
                turn_offer.add((turn, c))
                # The situation when it was used, else when it was first offered that turn.
                if d.get('action') == 'activates' and c in chosen or (turn, c) not in turn_sit:
                    turn_sit[(turn, c)] = sit
            if d.get('action') == 'activates':
                for c in chosen:
                    turn_used.add((turn, c))
        elif t == 'SELECT_POSITION' and isinstance(pt.get('code'), int) and isinstance(r.get('position'), int):
            _prior(pt['code'], 'pos', r['position'] in ATTACK_POSITIONS, sit)
    for turn, c in turn_offer:
        _prior(c, 'act', (turn, c) in turn_used, turn_sit.get((turn, c)))


# ---- Turn routes for the CPU (user, 2026-12-06, AI learning step 2: combos learned from human duels) ----
# A route is what the human did on one of their turns in a duel they won: 2 to 6 Normal Summons (s), Special Summons (p)
# and activations (a) in a row, in order. cpu-learning.js learnedRoute() follows routes seen in at least ROUTE_MIN won
# duels when their first step is open and a later step's card is in hand, on the field or in the Graveyard.
ROUTE_KIND = {'summons': 's', 'special_summons': 'p', 'activates': 'a'}
ROUTE_MIN = 2
ROUTE_MAX_STEPS = 6


def _duel_routes(rec):
    turns = {}
    for d in (rec.get('decisions') or [])[:1500]:
        if not isinstance(d, dict) or (d.get('prompt') or {}).get('t') != 'SELECT_IDLECMD':
            continue
        kind = ROUTE_KIND.get(d.get('action'))
        codes = [c for c in d.get('codes') or [] if isinstance(c, int) and c > 0]
        if kind and codes:
            turns.setdefault(d.get('turn', 0), []).append((kind, codes[0]))
    seen = set()
    for steps in turns.values():
        steps = steps[:ROUTE_MAX_STEPS]
        if len(steps) < 2:
            continue
        key = '>'.join(f'{k}:{c}' for k, c in steps)
        if key in seen:  # one count per duel
            continue
        seen.add(key)
        r = _routes.setdefault(key, {'steps': [list(x) for x in steps], 'n': 0})
        r['n'] += 1


def routes():
    """Routes seen in enough won duels, most seen first, without cards the player switched off."""
    cards()
    off = set(index().get('disabled', []))
    out = [dict(key=k, steps=r['steps'], n=r['n']) for k, r in _routes.items()
           if r['n'] >= ROUTE_MIN and not any(str(c) in off for _, c in r['steps'])]
    out.sort(key=lambda r: (-r['n'], -len(r['steps'])))
    return out[:200]


PRIOR_MIN = 4


def priors():
    """The human priors the CPU reads: cards with enough observations in a bucket."""
    out, off = {}, set(index().get('disabled', []))
    for cid, c in cards().items():
        row = _sit_row(c)
        if row and cid not in off:  # switched off by the player (Settings > AI learning, 2026-12-04)
            out[cid] = row
    # v2: per situation only (2026-12-04). The per-card counts stay in the card scores but no longer steer the CPU.
    return {'v': 2, 'min': PRIOR_MIN, 'cards': out, 'routes': routes()}


def _sit_row(c):
    """chain/act/pos: {level key: [n, yes]} for the situations with enough observations."""
    row = {}
    for k in ('chain', 'act', 'pos'):
        b = {s: v for s, v in (c.get(k + '_sit') or {}).items() if isinstance(v, list) and v[0] >= PRIOR_MIN}
        if b:
            row[k] = b
    return row


def learned():
    """Every card with enough human data for the CPU, switched off or not, for the Settings list."""
    off = set(index().get('disabled', []))
    rows = []
    for cid, c in cards().items():
        row = _sit_row(c)
        if row:
            rows.append(dict(card=int(cid), off=cid in off, **row))
    rows.sort(key=lambda r: -sum(v[0] for k in ('chain', 'act', 'pos') for s, v in r.get(k, {}).items() if s.startswith('c:')))
    return rows


def set_prior(card, on):
    """Switches the human data of one card on or off for the CPU."""
    i = index()
    off = set(i.get('disabled', []))
    (off.discard if on else off.add)(str(int(card)))
    i['disabled'] = sorted(off)
    _save_index()
    return learned()


def preference(cid):
    """-1..1: how much more (+) or less (-) humans choose this card than chance, with confidence: picks and deck slots
    count for it, retiring against it. 0 without data."""
    c = cards().get(str(int(cid)))
    if not c:
        return 0.0
    num = (c.get('picked', 0) - c.get('pick_expected', 0)) + (c.get('decked', 0) - c.get('deck_expected', 0)) \
        - (c.get('retired', 0) - c.get('retire_expected', 0))
    seen = c.get('offered', 0) + c.get('deck_seen', 0) + c.get('retire_seen', 0)
    if not seen:
        return 0.0
    return max(-1.0, min(1.0, num / (seen + 8)))


# ---- Recording ----
def add(kind, data):
    """Records one of this player's decisions (or a duel). Never raises: logging must not break a game."""
    try:
        if kind not in KINDS or not isinstance(data, dict):
            return None
        src = source()['id']
        i = index()
        # Never reuse a number this source already has (a restored device that imported its own old log).
        i['seq'] = max([i.get('seq', 0)] + [hi for lo, hi in i['seen'].get(src, ())]) + 1
        rec = {**{k: v for k, v in data.items() if k not in ('src', 'seq', 'at', 'kind')}, 'src': src, 'seq': i['seq'],
               'at': int(time.time()), 'kind': kind}
        _append(rec)
        _save_index()  # card powers pick this up at their next refresh (card_play.save after a duel or exchange)
        return rec['seq']
    except Exception as e:  # noqa: BLE001 - a failing log must never stop the game
        print('learning log:', e)
        return None


def _refresh_powers():
    try:
        import gauntlet
        gauntlet.reset_power()
    except Exception:
        pass


# ---- Export and import ----
def records():
    i = index()
    for g in ('decisions', 'duels'):
        for n in range(i['chunks'].get(g, -1) + 1):
            yield from _chunks.get(f'{g}-{n}.json') or _read(f'{g}-{n}.json', [])


def export():
    """Every record this device holds, its own and imported ones, as a log file another player can import."""
    s = source()
    recs = list(records())
    return {'format': FORMAT, 'version': VERSION, 'exported_by': s['id'], 'name': s.get('name', ''),
            'exported_at': int(time.time()), 'counts': dict(index()['counts']), 'records': recs}


def _valid(r):
    return (isinstance(r, dict) and SRC.match(str(r.get('src', ''))) and isinstance(r.get('seq'), int) and r['seq'] > 0
            and r.get('kind') in KINDS and isinstance(r.get('at', 0), int))


def import_log(payload):
    """Adds the records of a log file that this device does not have yet: (src, seq) already seen are skipped, so a
    file imported again, or a longer one from the same player, only adds what is new."""
    data = json.loads(payload) if isinstance(payload, (str, bytes)) else payload
    if not isinstance(data, dict) or data.get('format') != FORMAT:
        raise ValueError('This is not a Rogue Duelist learning log.')
    if int(data.get('version', 0)) > VERSION:
        raise ValueError('This learning log comes from a newer version of the game.')
    recs = data.get('records')
    if not isinstance(recs, list):
        raise ValueError('The learning log has no records.')
    if len(recs) > MAX_IMPORT:
        raise ValueError('The learning log is too large.')
    added, known, bad, per_src = 0, 0, 0, {}
    for r in recs:
        if not _valid(r):
            bad += 1
            continue
        if _seen(r['src'], r['seq']):
            known += 1
            continue
        rec = {k: v for k, v in r.items()}
        _append(rec)
        added += 1
        per_src[r['src']] = per_src.get(r['src'], 0) + 1
    if added:
        _save_index()
        _refresh_powers()
    return {'added': added, 'already': known, 'invalid': bad, 'sources': per_src, 'total': summary()['records']}


def summary():
    i = index()
    s = source()
    db = cards()
    top = sorted(((preference(int(k)), int(k)) for k in db), reverse=True)
    return {'source': s['id'], 'name': s.get('name', ''), 'records': sum(i['counts'].values()), 'counts': dict(i['counts']),
            'own': i.get('seq', 0), 'sources': len(i['sources']), 'cards': len(db), 'priors': len(priors()['cards']),
            'liked': [c for v, c in top[:12] if v > 0], 'avoided': [c for v, c in top[::-1][:12] if v < 0]}


def dispatch(action, value):
    if action == 'add':
        v = value or {}
        return dict(result=add(v.get('kind'), v.get('data')))
    if action == 'export':
        return dict(result=json.dumps(export(), separators=(',', ':')))
    if action == 'import':
        return dict(result=import_log(value))
    if action == 'summary':
        return dict(result=summary())
    if action == 'priors':
        return dict(result=priors())
    if action == 'learned':
        return dict(result=learned())
    if action == 'routes':
        return dict(result=routes())
    if action == 'prior-set':
        v = value or {}
        return dict(result=set_prior(v.get('card'), bool(v.get('on'))))
    if action == 'name':
        return dict(result=set_name(value))
    raise ValueError('Unknown learning log action.')
