"""Locals Gauntlet: a separate game mode next to the campaign (user, 2026-11-28), ported from the user's Master Duel mod
(YGOmaster-tcg-rogue, YgoMasterServer/Rogue.cs). The content comes from data/gauntlet.json (tools/import_gauntlet.py).

A run: pick one of three starter themes; the starter deck plus a 30-card reserve is the whole closed card pool. Every
table is a duel against an opponent drawn from its pool (stable for the run, so a retry faces the same deck). Winning a
table clears it and unlocks the next ones; the judge then takes a table fee of three random pool copies, and the reward
cards are offered: keep some, then retire as many pool cards as you kept beyond the fee, so the pool keeps its size.
Three losses at one table end the run. Clearing the last elite table (the goal) wins it.

Nothing here touches the campaign: the run lives in saves/gauntlet.json and uses no relics, gold or profile fields.
"""
import json, random, time
from pathlib import Path

HERE = Path(__file__).parent
SAVE_NAME = 'gauntlet.json'
_data = None


def mod_starters(starters):
    """The starters with the mod's changes (data/gauntlet-starter-mods.json, 2026-12-04): one LOB staple more in each,
    and extra starters (Exodia's Call). Copies; the planner shows these as the game's starters."""
    out = [dict(st, main=list(st['main']), extra=list(st.get('extra', []))) for st in starters]
    sm = HERE / 'data/gauntlet-starter-mods.json'
    if sm.exists():
        mods = json.loads(sm.read_text(encoding='utf8'))
        for st in out:
            st['main'] += [int(c) for c in mods.get('add', {}).get(st['id'], []) if int(c) not in st['main']]
        have = {st['id'] for st in out}
        out += [dict(st, main=list(st['main']), extra=list(st.get('extra', []))) for st in mods.get('starters', []) if st['id'] not in have]
    return out


def data():
    global _data
    if _data is None:
        _data = json.loads((HERE / 'data/gauntlet.json').read_text(encoding='utf8'))
        import mode_overrides  # planner changes to opponent decks and names (2026-11-29)
        mode_overrides.apply_decks('gauntlet', _data['decks'], lambda k, d: k)
        # The mod's starter changes (data/gauntlet-starter-mods.json, 2026-12-04): one LOB staple more in each starter, and
        # extra starters (Exodia's Call).
        _data['starters'] = mod_starters(_data['starters'])
        # The planner's starter edits and new starters (Modes > Starter pools, 2026-12-04).
        _data['starters'] = mode_overrides.apply_starters(_data['starters'])
        _data['_original'] = {k: dict(main=list(d['main']), extra=list(d['extra'])) for k, d in _data['decks'].items()}
        for k, d in _deck_edits().items():  # the player's own deck edits (Collection, 2026-12-02)
            if k in _data['decks']:
                _data['decks'][k] = {**_data['decks'][k], 'main': list(d['main']), 'extra': list(d['extra'])}
        apply_product_edits(_data)  # the player's product edits (catalogue, 2026-12-06)
        _data['_tables'] = {t['id']: t for t in _data['tables']}
        _data['_starters'] = {s['id']: s for s in _data['starters']}
    return _data


# ---- Product edits (user, 2026-12-06: "when you tap on best table it will open the catalogue of tables products ...
# an edit button to edit the contents' cards, their rarities, focus pools, pull chances by rarity or distribution, e.g.
# card 8 is rare or higher. And to reset to original") ----
# saves/gauntlet-product-edits.json: {"boosters": {pack: {cards, focus, layout, boosters, keep, offers}},
#                                     "sides": {pool: {cards, fixed, grant, keep}}}
# A booster's layout is its pack, slot by slot: {src: set|focus, min: lowest rarity, odds: {rarity: weight} or none}.
# Without odds a slot picks any eligible card alike (each card as likely as any other, as before); with odds it first
# picks a rarity by its weight among the rarities it can give, then a card of that rarity.
PRODUCT_EDITS_NAME = 'gauntlet-product-edits.json'
DEFAULT_LAYOUT = [dict(src='set', min='common')] * 4 + [dict(src='focus', min='common')] * 3 + [dict(src='focus', min='rare')]
CARD_KEYS = ('id', 'r', 's', 'shared', 'max', 'special')


def _product_edits():
    st = _storage()
    e = st.read(st.ROOT / PRODUCT_EDITS_NAME, None)
    e = e if isinstance(e, dict) else {}
    for k in ('boosters', 'sides'):
        if not isinstance(e.get(k), dict):
            e[k] = {}
    return e


def pack_choice(d, pack):
    return next((k for k, b in d['boosters'].items() if b['pack'] == pack), None)


def apply_product_edits(d):
    import copy
    d['_orig_products'] = copy.deepcopy(d['products'])
    d['_orig_boosters'] = copy.deepcopy(d['boosters'])
    d['_orig_sides'] = copy.deepcopy(d['sides'])
    e = _product_edits()
    for pack, x in e['boosters'].items():
        choice = pack_choice(d, pack)
        if pack not in d['products'] or not choice:
            continue
        try:
            d['products'][pack] = [dict(c) for c in x['cards']]
            d['boosters'][choice] = {**d['boosters'][choice], **{k: x[k] for k in ('focus', 'layout', 'boosters', 'keep', 'offers') if k in x}}
        except (KeyError, TypeError):
            continue
    for pool, x in e['sides'].items():
        if pool in d['sides'] and isinstance(x, dict):
            d['sides'][pool] = {**d['sides'][pool], **{k: x[k] for k in ('cards', 'fixed', 'grant', 'keep') if k in x}}


def _rank(r):
    return RARITY_ORDER.index(r) if r in RARITY_ORDER else 0


def slot_odds(pack):
    """The chance of each rarity in each slot of a booster of the pack, in percent, averaged over its focuses
    (an empty collection: the copy limits are left out)."""
    d = data()
    ch = d['boosters'][pack_choice(d, pack)]
    shared = [c for c in d['products'][pack] if c.get('shared')]
    out = []
    for spec in ch.get('layout') or DEFAULT_LAYOUT:
        tot = {}
        focuses = ch['focus'] if spec.get('src') == 'focus' else [None]
        for f in focuses:
            ok = lambda c: _rank(c.get('r', 'common')) >= _rank(spec.get('min', 'common'))
            src = shared if f is None else [c for c in shared if f['sheet'] in c.get('s', [])]
            pool, fb = [c for c in src if ok(c)], [c for c in shared if ok(c)]
            odds = spec.get('odds')
            if odds:
                present = {c.get('r', 'common') for c in pool + fb}
                w = {k: float(odds.get(k, 0)) for k in present if float(odds.get(k, 0)) > 0}
                dist = {k: v / sum(w.values()) for k, v in w.items()} if w else None
            else:
                dist = None
            if dist is None:
                elig = pool or fb
                dist = {}
                for c in elig:
                    dist[c.get('r', 'common')] = dist.get(c.get('r', 'common'), 0) + 1 / len(elig)
            for k, v in dist.items():
                tot[k] = tot.get(k, 0) + v / len(focuses)
        out.append({k: round(v * 100, 1) for k, v in sorted(tot.items(), key=lambda kv: _rank(kv[0]))})
    return out


def product_info(value):
    """The catalogue's page of one product: a booster set ({pack}) or a side product's reward pool ({side})."""
    d, e = data(), _product_edits()
    value = value or {}
    if value.get('pack'):
        pack = value['pack']
        choice = pack_choice(d, pack)
        if pack not in d['products'] or not choice:
            raise ValueError('Unknown product.')
        ch = d['boosters'][choice]
        return dict(kind='booster', pack=pack, choice=choice, cards=d['products'][pack], focus=ch['focus'],
                    layout=ch.get('layout') or DEFAULT_LAYOUT, boosters=ch['boosters'], keep=ch['keep'], offers=ch['offers'],
                    jackpots=ch.get('jackpots', []), odds=slot_odds(pack), edited=pack in e['boosters'],
                    tables=[t['id'] for t in d['tables'] if t['reward'].get('choice') == choice])
    pool = value.get('side')
    if pool not in d['sides']:
        raise ValueError('Unknown product.')
    sd = d['sides'][pool]
    return dict(kind='side', side=pool, label=sd['label'], cards=sd['cards'], fixed=sd['fixed'], grant=sd['grant'],
                keep=sd['keep'], edited=pool in e['sides'], tables=[t['id'] for t in d['tables'] if t['reward'].get('pool') == pool])


def _int(v, lo, hi, what):
    try:
        v = int(v)
    except (TypeError, ValueError):
        raise ValueError(f'{what} must be a number.')
    if not lo <= v <= hi:
        raise ValueError(f'{what} must be {lo}–{hi}.')
    return v


def _clean_booster(value):
    focus = []
    for f in value.get('focus') or []:
        fid, label = str(f.get('id', '')), str(f.get('label', '')).strip()[:40]
        if not fid or not all(ch.isalnum() or ch == '-' for ch in fid) or not label:
            raise ValueError('Each focus pool needs a name.')
        focus.append(dict(id=fid, label=label, sheet=str(f.get('sheet') or fid)))
    if not 1 <= len(focus) <= 12 or len({f['id'] for f in focus}) != len(focus):
        raise ValueError('A booster needs 1–12 focus pools with different names.')
    sheets = {f['sheet'] for f in focus}
    cards, seen = [], set()
    for c in value.get('cards') or []:
        cid = _int(c.get('id'), 1, 10 ** 10, 'A card id')
        r = c.get('r', 'common')
        if r not in RARITY_ORDER:
            raise ValueError('Unknown rarity.')
        if (cid, r) in seen:
            continue
        seen.add((cid, r))
        row = dict(id=cid, r=r, s=[x for x in c.get('s') or [] if x in sheets])
        if c.get('shared'):
            row['shared'] = 1
        if c.get('max') is not None:
            row['max'] = _int(c['max'], 1, 3, 'Copies per run')
        if c.get('special'):
            row['special'] = str(c['special'])
        cards.append(row)
    if not any(c.get('shared') for c in cards):
        raise ValueError('The set needs at least one card that can be pulled.')
    layout = []
    for spec in value.get('layout') or []:
        src, mn = spec.get('src'), spec.get('min', 'common')
        if src not in ('set', 'focus') or mn not in RARITY_ORDER:
            raise ValueError('Unknown slot setting.')
        row = dict(src=src, min=mn)
        odds = spec.get('odds')
        if odds:
            w = {k: float(v) for k, v in odds.items() if k in RARITY_ORDER and float(v) > 0}
            if any(v > 1000 for v in w.values()):
                raise ValueError('A rarity chance must be at most 1000.')
            if w:
                row['odds'] = {k: (int(v) if v == int(v) else round(v, 3)) for k, v in w.items()}
        layout.append(row)
    if not 1 <= len(layout) <= 15:
        raise ValueError('A booster has 1–15 cards.')
    boosters = _int(value.get('boosters'), 1, 12, 'Boosters')
    return dict(cards=cards, focus=focus, layout=layout, boosters=boosters,
                keep=_int(value.get('keep'), 1, boosters * len(layout), 'Cards kept'),
                offers=_int(value.get('offers'), 1, len(focus), 'Focus pools offered'))


def _clean_side(value):
    cards, seen = [], set()
    for c in value.get('cards') or []:
        cid = _int(c.get('id'), 1, 10 ** 10, 'A card id')
        if cid in seen:
            continue
        seen.add(cid)
        row = dict(id=cid)
        if c.get('pref'):
            row['pref'] = 1
        if c.get('max') is not None:
            row['max'] = _int(c['max'], 1, 3, 'Copies per run')
        cards.append(row)
    fixed = [_int(c, 1, 10 ** 10, 'A card id') for c in value.get('fixed') or []]
    if not cards and not fixed:
        raise ValueError('The product needs at least one card.')
    grant = _int(value.get('grant'), 1, 40, 'Cards offered')
    return dict(cards=cards, fixed=fixed, grant=grant, keep=_int(value.get('keep'), 1, grant, 'Cards kept'))


def save_product(value):
    global _data
    d, e, value = data(), _product_edits(), value or {}
    if value.get('pack'):
        pack = value['pack']
        choice = pack_choice(d, pack)
        if pack not in d['products'] or not choice:
            raise ValueError('Unknown product.')
        x = _clean_booster(value)
        o = d['_orig_boosters'][choice]
        orig = dict(cards=d['_orig_products'][pack], focus=o['focus'], layout=o.get('layout') or DEFAULT_LAYOUT,
                    boosters=o['boosters'], keep=o['keep'], offers=o['offers'])
        if _clean_booster({**orig}) == x:
            e['boosters'].pop(pack, None)
        else:
            e['boosters'][pack] = x
        key = dict(pack=pack)
    else:
        pool = value.get('side')
        if pool not in d['sides']:
            raise ValueError('Unknown product.')
        x = _clean_side(value)
        o = d['_orig_sides'][pool]
        if _clean_side(o) == x:
            e['sides'].pop(pool, None)
        else:
            e['sides'][pool] = x
        key = dict(side=pool)
    st = _storage()
    st.write(st.ROOT / PRODUCT_EDITS_NAME, e)
    _data = None
    return product_info(key)


def reset_product(value):
    global _data
    e, value = _product_edits(), value or {}
    if value.get('pack'):
        e['boosters'].pop(value['pack'], None)
    else:
        e['sides'].pop(value.get('side'), None)
    st = _storage()
    st.write(st.ROOT / PRODUCT_EDITS_NAME, e)
    _data = None
    return product_info(value)


# ---- Opponent deck edits (user, 2026-12-02: "edit the gauntlet duelists decks in the catalogue. with each correct card
# pool, banlist and save, import, export ydk") ----
EDITS_NAME = 'gauntlet-deck-edits.json'


def _deck_edits():
    st = _storage()
    e = st.read(st.ROOT / EDITS_NAME, None)
    return e if isinstance(e, dict) else {}


SPEED_EDITS_NAME = 'gauntlet-speed-edits.json'
SPEED_MAIN = (20, 30)  # a Speed run opponent's Main Deck (the prepared ones have 20)


def _speed_edits():
    st = _storage()
    e = st.read(st.ROOT / SPEED_EDITS_NAME, None)
    return e if isinstance(e, dict) else {}


def deck_table(deck_id):
    return next((t for t in data()['tables'] if deck_id in t['opponents']), None)


_pools = {}


def deck_pool(deck_id):
    """The cards this duelist may play: everything the Gauntlet has by their table's date (starter decks, the booster
    products and side reward pools of every table up to that date) and the cards of their original deck."""
    d = data()
    t = deck_table(deck_id)
    if not t:
        raise ValueError('Unknown Gauntlet deck.')
    date = t.get('date') or ''
    if date not in _pools:
        cards = {c for st in d['starters'] for c in st['main'] + st['extra']}
        for x in d['tables']:
            if (x.get('date') or '') > date:
                continue
            r = x.get('reward') or {}
            if r.get('kind') in ('booster', 'elite') and r.get('choice') in d['boosters']:
                cards |= {c['id'] for c in d['products'].get(d['boosters'][r['choice']]['pack'], [])}
            elif r.get('kind') == 'side' and r.get('pool') in d['sides']:
                side = d['sides'][r['pool']]
                cards |= set(side['fixed']) | {c['id'] for c in side['cards']}
        _pools[date] = cards
    o = d['_original'][deck_id]
    return sorted(_pools[date] | set(o['main']) | set(o['extra']))


def deck_edit_info(deck_id):
    deck_id = deck_id.get('deck') if isinstance(deck_id, dict) else deck_id
    d = data()
    if deck_id not in d['decks']:
        raise ValueError('Unknown Gauntlet deck.')
    t = deck_table(deck_id)
    pool = deck_pool(deck_id)
    bl = d['banlists'].get(t.get('banlist'), {})
    sp, base = speed_deck(deck_id), speed_deck(deck_id, mine=False)  # base: without the player's own Speed edit
    return dict(deck=dict(main=list(d['decks'][deck_id]['main']), extra=list(d['decks'][deck_id]['extra'])),
                original=d['_original'][deck_id], edited=deck_id in _deck_edits(), table=t['id'], banlist=t.get('banlist'),
                pool=pool, limits={str(c): bl[str(c)] for c in pool if str(c) in bl},
                speed=dict(main=list(sp['main']), extra=list(sp['extra'])), speed_original=list(base['main']),
                speed_edited=deck_id in _speed_edits(), speed_main=list(SPEED_MAIN),
                scores=dict(deck=deck_score(d['decks'][deck_id]), speed=deck_score(sp)),
                title=d['decks'][deck_id].get('character') or d['decks'][deck_id]['name'], subtitle=d['decks'][deck_id]['name'],
                context=f"{t['label']} {t.get('product', '')} · Banlist: {t.get('banlist') or 'none'}", pool_note=f"cards by {t.get('date', '')}")


def deck_edit_problems(deck_id, deck):
    t = deck_table(deck_id)
    pool = set(deck_pool(deck_id))
    bl = data()['banlists'].get(t.get('banlist'), {})
    main, extra = deck.get('main', []), deck.get('extra', [])
    out = []
    if not 40 <= len(main) <= 60:
        out.append(f'Main Deck needs 40–60 cards ({len(main)} now).')
    if len(extra) > 15:
        out.append(f'Extra Deck holds up to 15 cards ({len(extra)} now).')
    for c in set(main + extra):
        n, lim = (main + extra).count(c), bl.get(str(c), 3)
        if c not in pool:
            out.append(f'{card_name(c)} is not in this table\'s card pool.')
        elif n > lim:
            out.append(f'{card_name(c)}: {["Forbidden", "Limited to 1", "Semi-Limited to 2"][lim] if lim < 3 else "at most 3"} on the {t.get("banlist")} list.')
    for c in main:
        if is_extra(c):
            out.append(f'{card_name(c)} belongs in the Extra Deck.')
            break
    for c in extra:
        if not is_extra(c):
            out.append(f'{card_name(c)} belongs in the Main Deck.')
            break
    return out


def speed_edit_problems(deck_id, main):
    lo, hi = SPEED_MAIN
    out = [] if lo <= len(main) <= hi else [f'A Speed Main Deck needs {lo}–{hi} cards ({len(main)} now).']
    extra = data()['decks'][deck_id]['extra']
    # The card pool, the banlist and the parts as for the normal deck; the Extra Deck is the normal deck's.
    for p in deck_edit_problems(deck_id, dict(main=list(main), extra=extra)):
        if not p.startswith('Main Deck needs'):
            out.append(p)
    return out


def save_speed_edit(value):
    deck_id = (value or {}).get('deck')
    if deck_id not in data()['decks']:
        raise ValueError('Unknown Gauntlet deck.')
    main = [int(c) for c in value.get('main', [])]
    problems = speed_edit_problems(deck_id, main)
    if problems:
        raise ValueError(problems[0])
    st = _storage()
    edits = _speed_edits()
    if main == speed_deck(deck_id, mine=False)['main']:  # the default Speed version: nothing of the player's to keep
        edits.pop(deck_id, None)
    else:
        edits[deck_id] = main
    st.write(st.ROOT / SPEED_EDITS_NAME, edits)
    _reset_deck_caches()
    return deck_edit_info(deck_id)


def reset_speed_edit(deck_id):
    deck_id = deck_id.get('deck') if isinstance(deck_id, dict) else deck_id
    if deck_id not in data()['decks']:
        raise ValueError('Unknown Gauntlet deck.')
    st = _storage()
    edits = _speed_edits()
    edits.pop(deck_id, None)
    st.write(st.ROOT / SPEED_EDITS_NAME, edits)
    _reset_deck_caches()
    return deck_edit_info(deck_id)


def _reset_deck_caches():
    d = data()
    for k in ('_scores', '_speed_scores'):
        d.pop(k, None)


def save_deck_edit(value):
    deck_id = (value or {}).get('deck')
    if deck_id not in data()['decks']:
        raise ValueError('Unknown Gauntlet deck.')
    deck = dict(main=[int(c) for c in value.get('main', [])], extra=[int(c) for c in value.get('extra', [])])
    problems = deck_edit_problems(deck_id, deck)
    if problems:
        raise ValueError(problems[0])
    st = _storage()
    edits = _deck_edits()
    if deck == data()['_original'][deck_id]:
        edits.pop(deck_id, None)
    else:
        edits[deck_id] = deck
    st.write(st.ROOT / EDITS_NAME, edits)
    data()['decks'][deck_id] = {**data()['decks'][deck_id], **deck}
    _reset_deck_caches()
    return deck_edit_info(deck_id)


def reset_deck_edit(deck_id):
    deck_id = deck_id.get('deck') if isinstance(deck_id, dict) else deck_id
    if deck_id not in data()['decks']:
        raise ValueError('Unknown Gauntlet deck.')
    st = _storage()
    edits = _deck_edits()
    edits.pop(deck_id, None)
    st.write(st.ROOT / EDITS_NAME, edits)
    o = data()['_original'][deck_id]
    data()['decks'][deck_id] = {**data()['decks'][deck_id], 'main': list(o['main']), 'extra': list(o['extra'])}
    _reset_deck_caches()
    return deck_edit_info(deck_id)


def table(tid):
    t = data()['_tables'].get(tid)
    if not t:
        raise ValueError('Unknown Gauntlet table.')
    return t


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
    a = s.setdefault('archive', {})
    for k, v in (('runs', 0), ('wins', 0), ('duels_won', 0), ('best', [0, 0]), ('discovered', []), ('defeated', [])):
        a.setdefault(k, v)
    a.setdefault('portrait', DEFAULT_PORTRAIT)  # the player's portrait (an icons() id), 2026-11-29
    if not a['portrait']:
        a['portrait'] = DEFAULT_PORTRAIT
    a.setdefault('name', 'Vagabond')  # the name shown in duels
    # The record was [level, % of that level cleared]; with one table after another it is [tables cleared, label].
    b = a.get('best') or [0, 0]
    if b and b[0] and not isinstance(b[1], str):
        lv = [x for x in chain() if x['level'] == b[0]]
        n = sum(1 for x in chain() if x['level'] < b[0]) + max(1, round(b[1] * len(lv) / 100))
        a['best'] = [n, chain()[n - 1]['label']]
    a.setdefault('slots', {})  # icon id -> relic key: every portrait has one relic slot
    if 'met' not in a:
        # Duelists found (2026-11-29): saves from before then count the duelists already beaten or drawn this run.
        a['met'] = []
        for d in a['defeated'] + list(((s.get('run') or {}).get('opponents') or {}).values()):
            meet(s, d)
    if 'met_icons' not in a:
        # Portraits found (2026-12-02: every portrait variant is its own catalogue entry): saves from before then count
        # the portraits of the duelists already beaten or drawn this run.
        a['met_icons'] = []
        for d in a['defeated'] + list(((s.get('run') or {}).get('opponents') or {}).values()):
            meet(s, d)
    return s


def duelist(deck_id):
    """The duelist a deck belongs to (several decks share one, e.g. Yami Yugi's), for the duelists-found count."""
    d = data()['decks'].get(deck_id)
    return (d.get('character') or d.get('name')) if d else None


def meet(s, deck_id):
    a = s['archive']
    who = duelist(deck_id)
    if who and who not in a['met']:
        a['met'].append(who)
    icon = (data()['decks'].get(deck_id) or {}).get('portrait')
    if icon and 'met_icons' in a and icon not in a['met_icons']:
        a['met_icons'].append(icon)


_variants = None


def variants():
    """{icon id: the portrait's variant label} (data/gauntlet-variants.json, tools/import_gauntlet_variants.py); a
    character's base look has none."""
    global _variants
    if _variants is None:
        f = HERE / 'data/gauntlet-variants.json'
        _variants = json.loads(f.read_text(encoding='utf8')).get('variants', {}) if f.exists() else {}
    return _variants


def portrait_name(d):
    """A deck's duelist with its portrait's look: 'Téa Gardner (Date)'."""
    name = d.get('character') or d.get('name') or ''
    v = variants().get(str(d.get('portrait')), '')
    return f'{name} ({v})' if v else name


def save(s):
    st = _storage()
    st.write(st.ROOT / SAVE_NAME, s)


# ---- Player portrait, relic slots and run options (user, 2026-11-29) ----
_icons = None


DEFAULT_PORTRAIT = 'v-vagabond'
_named = {}


def oc_icons():
    """The chooser's own portraits (data/gauntlet-icons.json, tools/import_profile_icons.py): Vagabond and Vagabonda,
    then the OC icons."""
    global _icons
    if _icons is None:
        f = HERE / 'data/gauntlet-icons.json'
        rows = json.loads(f.read_text(encoding='utf8'))['icons'] if f.exists() else []
        _icons = [i['id'] for i in rows]
        _named.update({i['id']: i['name'] for i in rows if i.get('name')})
    return _icons


def icons(s):
    """Portraits the player may choose: every OC icon, and the portrait of every duelist beaten in the Gauntlet
    ('p-<icon id>', named after the duelist)."""
    try:  # TCG achievements (2026-12-03): the OC portraits are earned; Vagabond and Vagabonda are free
        import tcg_achievements
        open_icons, ours = tcg_achievements.unlocked('icon'), tcg_achievements.locked_kind('icon')
    except Exception:  # noqa: BLE001
        open_icons, ours = set(), set()
    out = [dict(id=i, **({'name': _named[i]} if i in _named else {})) for i in oc_icons() if i not in ours or i in open_icons]
    seen = set()
    for deck_id in s['archive']['defeated']:
        d = data()['decks'].get(deck_id)
        if d and d.get('portrait') and d['portrait'] not in seen:
            seen.add(d['portrait'])
            out.append(dict(id=f"p-{d['portrait']}", name=portrait_name(d)))
    return out


def set_portrait(s, iid):
    """A named portrait (Vagabond, Vagabonda, a beaten duelist) also fills in the name; the player may change it."""
    found = next((i for i in icons(s) if i['id'] == iid), None)
    if not found:
        raise ValueError('That portrait is not unlocked.')
    s['archive']['portrait'] = iid
    if found.get('name'):
        s['archive']['name'] = found['name']
    return iid


def set_name(s, name):
    name = ' '.join(str(name or '').split())[:24]
    if not name:
        raise ValueError('Enter a name.')
    s['archive']['name'] = name
    return name


_allowed_relics = None


def allowed_relics():
    """Cached: sandbox.relics() builds a duel script per fused relic, and static() asks once per opponent deck."""
    global _allowed_relics
    if _allowed_relics is None:
        import sandbox
        _allowed_relics = frozenset(sandbox.relics())
    return _allowed_relics


def assigned_slot(iid):
    """A portrait's own relic (2026-11-29: "assign relics to each gauntlet opponent and OC duelist. Those are
    pre-selected"): an OC portrait's from data/mode-relics.json, a duelist's portrait the relic of their first deck."""
    import mode_overrides
    if str(iid).startswith('p-'):
        port = str(iid)[2:]
        did = next((k for k, d in data()['decks'].items() if str(d.get('portrait')) == port), None)
        return mode_overrides.relic('gauntlet', did) if did else None
    return mode_overrides.relic('portraits', iid)


def slot(s, iid):
    """The portrait's relic slot: the player's choice ('' when they emptied it), else the assigned relic."""
    slots = s['archive']['slots']
    return (slots[iid] or None) if iid in slots else assigned_slot(iid)


def opponent_relic(mode, key):
    """An opponent's relic when the run plays with relics (2026-11-29: "if you activate relics, the opponent will have one,
    too"), if a single duel can use it."""
    import mode_overrides
    r = mode_overrides.relic(mode, key)
    return r if r and r in allowed_relics() else None


def set_slot(s, value):
    """value: {icon, relic}; relic None empties the slot (kept as '', so the assigned relic does not come back)."""
    iid, key = value.get('icon'), value.get('relic')
    if iid not in {i['id'] for i in icons(s)}:
        raise ValueError('That portrait is not unlocked.')
    if key is None:
        s['archive']['slots'][iid] = ''
        return None
    if key != 'random' and key not in allowed_relics():
        raise ValueError('That relic cannot be used here.')
    s['archive']['slots'][iid] = key
    return key


_power = None


def power(cid):
    """Card power 0-100: the base (data/card-power.json, tools/build_card_power.py: card data and CPU simulations),
    moved by this device's own duels and Gauntlet choices (card_play.py, at most 15 points)."""
    global _power
    if _power is None:
        f = HERE / 'data/card-power.json'
        _power = {int(k): v for k, v in json.loads(f.read_text(encoding='utf8'))['power'].items()} if f.exists() else {}
        for k, v in rush_era().get('power', {}).items():  # Rush cards (tools/build_rush_era.py)
            _power.setdefault(int(k), v)
    base = _power.get(int(cid), 0)
    try:
        import card_play
        return max(0, min(100, base + card_play.delta(cid)))
    except Exception:
        return base


def reset_power():
    """New local play data: the deck scores shown per opponent are worked out again."""
    for k in ('_scores', '_speed_scores', '_faces'):
        data().pop(k, None)


def _learn(kind, **data):
    """A human decision for the learning logs (learning_log.py, 2026-12-02): picks, retiring, decks, choices."""
    try:
        import learning_log
        learning_log.add(kind, dict(mode='gauntlet', **data))
    except Exception as e:  # noqa: BLE001 - logging never stops the game
        print('learning log:', e)


def _note_play(key, cards):
    try:
        import card_play
        card_play.note(key, cards)
    except Exception:
        pass


def deck_score(deck):
    """The deck score: the mean card power of the Main Deck (0-100)."""
    main = deck.get('main', [])
    return round(sum(power(c) for c in main) / len(main)) if main else 0


def _kind(cid):
    c = _card(cid)
    typ = int(c['data']['type']) if c else 1
    return 'monster' if typ & 1 else 'spell' if typ & 2 else 'trap'


def base_power(cid):
    """Card power without this device's play data: what the prepared speed decks are built from."""
    power(0)
    return _power.get(int(cid), 0)


def _any_kind(cid):
    import draft_night
    c = draft_night._card(cid)
    typ = int(c['data']['type']) if c else 1
    return 'monster' if typ & 1 else 'spell' if typ & 2 else 'trap'


# Cards that can never be activated on the three-zone Speed Duel field (user, 2026-12-07: "scapegoat is not working ...
# There are not enough zones"): Scapegoat Special Summons four Sheep Tokens at once and the field has three Monster
# Zones, so the core only lets it be Set.
SPEED_UNPLAYABLE = {73915051}  # Scapegoat


def speed_fix(speed, main, power_fn=None):
    """speed with every SPEED_UNPLAYABLE card replaced by the strongest card of the normal deck main not yet used up
    (same kind first, then any), so it stays inside the deck's card pool."""
    if not any(c in SPEED_UNPLAYABLE for c in speed):
        return list(speed)
    power_fn = power_fn or base_power
    out = [c for c in speed if c not in SPEED_UNPLAYABLE]
    for gone in [c for c in speed if c in SPEED_UNPLAYABLE]:
        left = [c for c in dict.fromkeys(main) if c not in SPEED_UNPLAYABLE and out.count(c) < main.count(c)]
        if not left:
            continue
        kind = _any_kind(gone)
        best = sorted(left, key=lambda c: (_any_kind(c) != kind, -power_fn(c), main.index(c)))[0]
        out.append(best)
    return out


def reduce_deck(main, target=20, power_fn=None):
    """A speed duel Main Deck from a normal one (user, 2026-11-29): only cards of that deck, never more copies, so it
    stays inside the deck's card pool. It keeps the deck's share of Monsters, Spells and Traps and, within each, the
    strongest cards by card power, one copy of each before any second copy. Cards that cannot work on the Speed Duel
    field (SPEED_UNPLAYABLE) are left out."""
    power_fn = power_fn or base_power
    main = [c for c in main if c not in SPEED_UNPLAYABLE]
    target = min(target, len(main))
    if not main:
        return []
    counts = {}
    for c in main:
        counts[c] = counts.get(c, 0) + 1
    kinds = {}
    for c in counts:
        kinds.setdefault(_any_kind(c), []).append(c)
    # Slots per kind by largest remainder, so 20 keeps the deck's mix.
    share = {k: sum(counts[c] for c in v) * target / len(main) for k, v in kinds.items()}
    slots = {k: int(v) for k, v in share.items()}
    for k in sorted(share, key=lambda k: -(share[k] - slots[k]))[:target - sum(slots.values())]:
        slots[k] += 1
    out = []
    for k, ids in kinds.items():
        ranked = sorted(ids, key=lambda c: (-power_fn(c), -counts[c], main.index(c)))
        taken = {}
        for copy in range(3):
            for c in ranked:
                if slots[k] <= 0:
                    break
                if counts[c] > copy and taken.get(c, 0) == copy:
                    taken[c] = copy + 1
                    out.append(c)
                    slots[k] -= 1
    out.sort(key=main.index)
    return out


_speed_file = None


def speed_main(mode, key, main, mine=True):
    """The prepared speed deck of an opponent (data/speed-decks.json, tools/build_speed_decks.py), else built now."""
    global _speed_file
    if _speed_file is None:
        f = HERE / 'data/speed-decks.json'
        _speed_file = json.loads(f.read_text(encoding='utf8')) if f.exists() else {}
    import mode_overrides, deck_edits
    own = deck_edits.speed_edit(mode, key) if mine else None  # the player's own Speed version (deck_edits.py)
    if own:
        return list(own)
    if deck_edits.deck_edited(mode, key):  # an edited deck: its Speed version comes from the edit
        return reduce_deck(main)
    got = mode_overrides.speed(mode, key) or _speed_file.get(mode, {}).get(str(key))
    return speed_fix(got, main) if got else reduce_deck(main)


def speed_deck(deck_id, mine=True):
    """A Gauntlet opponent's speed run deck: 20 Main Deck cards from their normal deck (reduce_deck); the Extra Deck stays."""
    d = data()['decks'][deck_id]
    own = _speed_edits().get(deck_id) if mine else None
    if own:  # the player's own Speed version (Collection deck editor, 2026-12-02)
        return dict(main=list(own), extra=list(d['extra']))
    if deck_id in _deck_edits():  # an edited deck: its speed deck is built from the edit
        return dict(main=reduce_deck(d['main']), extra=list(d['extra']))
    return dict(main=speed_main('gauntlet', deck_id, d['main']), extra=list(d['extra']))


# Run settings (user, 2026-12-07: "the gauntlet is very long ... give players the option to streamline and more
# rewarding ... toggable settings"). length: 'full' every table, 'year' the starting table, the first core booster of
# each later year and the final table, 'era' the starting table to the end of its era (ERAS). fee: cards the judge takes
# after a win. pool: 'fixed' (keeping more than the fee means retiring) or 'growing' (nothing is retired). losses: losses
# at one table that end the run. shop: the Duel Points shop after every win (SHOP_PRICES; user 2026-12-08), which
# replaced the staple wheel (wheel: pick one of three staples after an elite duel; old runs keep their option). start: the core booster table the run starts at. start_deck (user, 2026-12-07: "offer 1 of
# the opponent decks for the player as starter deck"): '' the usual starter offers, 'random' or a deck id of a duelist
# at the starting table, whose deck becomes the player's starter.
LENGTHS = ('full', 'year', 'era')
FEES = (0, 1, 3, 5)
POOLS = ('fixed', 'growing')
LOSSES = (1, 3, 5)
PRESETS = {
    'classic': dict(length='full', fee=3, pool='fixed', losses=3, shop=True),  # user 2026-12-08: on by default in Classic
    'quick': dict(length='year', fee=1, pool='fixed', losses=3, shop=False),
    'relaxed': dict(length='full', fee=0, pool='growing', losses=3, shop=True),
    'hardcore': dict(length='full', fee=5, pool='fixed', losses=1, shop=False),
}
# The summoning eras by level (the first core booster of each: The Duelist Genesis, Generation Force, Duelist Alliance,
# Code of the Duelist).
ERAS = ((1, 'Classic'), (28, 'Synchro'), (40, 'Xyz'), (52, 'Pendulum'), (64, 'Link'))
START_BOOSTERS = 4  # boosters opened at the start, of the focus the player picks


def era_of(level):
    return [name for lv, name in ERAS if lv <= level][-1]


# The duel rules by date (user, 2026-12-07: "each format has a date, also the tables with their products have a date.
# So, take that to determine"). The engine's real rule sets (OcgDuelMode). Each change comes with the first product of
# the Gauntlet that brought the new summon type, Master Rule 5 on its own date:
#   before Starter Deck 5D's: the classic rules (EDOPro's GOAT mode, 2005)
#   Starter Deck 5D's (Synchro, 2008-08-05): Master Rule 1
#   Starter Deck: Dawn of the Xyz (2011-07-12): Master Rule 2
#   Starter Deck: Space-Time Showdown (Pendulum, 2014-07-11): Master Rule 3, separate Pendulum Zones
#   Starter Deck: Link Strike (2017-07-21): Master Rule 4, Extra Deck monsters to an Extra Monster Zone or a Link arrow
#   April 1, 2020: Master Rule 5, Fusion/Synchro/Xyz also to a Main Monster Zone (Master Duel's rules)
RULE_DATES = (('2008-08-05', 'mr1'), ('2011-07-12', 'mr2'), ('2014-07-11', 'mr3'), ('2017-07-21', 'mr4'), ('2020-04-01', 'mr5'))
RULE_NAMES = dict(goat='Classic rules (GOAT)', mr1='Master Rule 1', mr2='Master Rule 2', mr3='Master Rule 3', mr4='Master Rule 4', mr5='Master Rule 5')


def rules_for(date):
    rules = 'goat'
    for start, name in RULE_DATES:
        if str(date or '') >= start:
            rules = name
    return rules


def first_table():
    return next(t['id'] for t in chain() if t['type'] == 'coreBooster')


def clean_options(value):
    """A run's options from the Start screen (unknown or missing values get the Classic ones)."""
    o = value if isinstance(value, dict) else {}
    base = dict(PRESETS['classic'])
    out = dict(relic=bool(o.get('relic')), carry=bool(o.get('carry')), speed=bool(o.get('speed')), free=bool(o.get('free')),
               no_side=bool(o.get('no_side')), no_elite=bool(o.get('no_elite')), no_banlist=bool(o.get('no_banlist')),
               length=o.get('length') if o.get('length') in LENGTHS else base['length'],
               fee=int(o['fee']) if str(o.get('fee')).lstrip('-').isdigit() and int(o['fee']) in FEES else base['fee'],
               pool=o.get('pool') if o.get('pool') in POOLS else base['pool'],
               losses=int(o['losses']) if str(o.get('losses')).isdigit() and int(o['losses']) in LOSSES else base['losses'],
               shop=bool(o.get('shop')))
    # Adaptive offers (adaptive_cards.py, user 2026-12-18): new runs pick it on the Start screen (default Balanced); a run
    # from before the setting has it off. Not part of the presets, like relics and carried LP.
    import adaptive_cards
    out['adaptive'] = adaptive_cards.level(o.get('adaptive'))
    out['preset'] = next((k for k, p in PRESETS.items() if all(out[x] == p[x] for x in p)), 'custom')
    start = o.get('start')
    out['start'] = start if any(t['id'] == start and t['type'] == 'coreBooster' for t in data()['tables']) else first_table()
    sd = o.get('start_deck')
    out['start_deck'] = sd if sd == 'random' or sd in table(out['start'])['opponents'] else ''
    return out


def options(run):
    o = run.get('options') or {}
    # Runs started before the settings get the Classic values: the old start (Legend of Blue Eyes) and rules.
    return clean_options(o)


def full_lp(run):
    """Starting LP: 4000 in a speed run, else 8000 (both duelists)."""
    return 4000 if options(run)['speed'] else 8000


def min_main(run):
    """A speed run allows Main Decks from 20 cards."""
    return 20 if options(run)['speed'] else data()['rules']['minMain']


# ---- Cards ----
def _card(cid):
    import campaign
    c = campaign.BY_ID.get(int(cid))
    if c is None:
        d = data()
        if '_cards' not in d:
            d['_cards'] = {x['id']: x for x in d.get('cards', [])}
        c = d['_cards'].get(int(cid)) or rush_cards().get(int(cid))
    return c


# ---- Rush (user, 2026-11-30: "for draft night and table one, I want Rush as additional era. they will need rush rules") ----
_rush = {}


def rush_cards():
    """The Rush Duel cards (data/rush-cards.json, tools/import_rush.py) by id."""
    if 'cards' not in _rush:
        f = HERE / 'data/rush-cards.json'
        _rush['cards'] = {c['id']: c for c in json.loads(f.read_text(encoding='utf8'))['cards']} if f.exists() else {}
    return _rush['cards']


def rush_era():
    """Draft Night's Rush cube, Table One's Rush format and the Rush cards' power (data/rush-era.json)."""
    if 'era' not in _rush:
        f = HERE / 'data/rush-era.json'
        _rush['era'] = json.loads(f.read_text(encoding='utf8')) if f.exists() else {}
    return _rush['era']


def rush_problems(cards):
    """Rush deck rule: one Legend Monster, one Legend Spell and one Legend Trap at most, one copy each."""
    out = []
    legends = {}
    for c in sorted(set(cards)):
        card = rush_cards().get(int(c))
        if card and card.get('legend'):
            legends.setdefault(_kind(c), []).append(card['name'])
            if cards.count(c) > 1:
                out.append(f"{card['name']}: a Legend card, one copy at most.")
    for k, names in sorted(legends.items()):
        if len(names) > 1:
            out.append(f"One Legend {k.title()} per deck ({', '.join(names)}).")
    return out


EXTRA_TYPES = 0x40 | 0x2000 | 0x800000 | 0x4000000  # Fusion, Synchro, Xyz, Link


def is_extra(cid):
    c = _card(cid)
    return bool(c and int(c['data']['type']) & EXTRA_TYPES)


def card_name(cid):
    c = _card(cid)
    return c['name'] if c else str(cid)


def rng(run, key):
    return random.Random(f"{run['seed']}:{key}")


def pool_count(run, cid):
    return int(run['pool'].get(str(cid), 0))


# ---- Card rarities (user, 2026-12-06: "implement phase 1"): every copy a booster gives keeps the rarity it was printed
# at in that product (data/gauntlet.json products, "r"). run['finish'] counts the copies above Common per card
# ({cid: {rarity: n}}); every other copy is Common, so older runs and cards from starters and structure decks need
# nothing. archive['rarity'] keeps the best rarity ever pulled of each card (above Common) for the collection.
def finishes(run, cid):
    """The rarities of every copy of a card in the pool, best first."""
    have = (run.get('finish') or {}).get(str(cid), {})
    out = [r for r in sorted(have, key=RARITY_ORDER.index, reverse=True) for _ in range(int(have[r]))]
    return out + ['common'] * max(0, pool_count(run, cid) - len(out))


def pool_rarities(run):
    """One rarity per copy, in pool_list order (each card's copies best first)."""
    out, last = [], None
    for cid in pool_list(run):
        if cid != last:
            copies, last = finishes(run, cid), cid
        out.append(copies.pop(0))
    return out


def add_card(run, cid, s=None, rarity='common'):
    run['pool'][str(cid)] = pool_count(run, cid) + 1
    if rarity in RARITY_ORDER and rarity != 'common':
        mine = run.setdefault('finish', {}).setdefault(str(cid), {})
        mine[rarity] = int(mine.get(rarity, 0)) + 1
    if s is not None:
        disc = s['archive']['discovered']
        if cid not in disc:
            disc.append(cid)
        if rarity in RARITY_ORDER and rarity != 'common':
            best = s['archive'].setdefault('rarity', {})
            if RARITY_ORDER.index(rarity) > RARITY_ORDER.index(best.get(str(cid), 'common')):
                best[str(cid)] = rarity


def remove_card(run, cid, rarity=None):
    """Removes one copy: of that rarity when given and owned, else the plainest one (a Common first)."""
    n = pool_count(run, cid)
    if n <= 0:
        raise ValueError(f'{card_name(cid)} is not in your Gauntlet pool.')
    prot = run.get('protected') or {}
    if int(prot.get(str(cid), 0)) >= n:  # the last copies were protected: one protection goes with the copy
        prot[str(cid)] = n - 1
        if not prot[str(cid)]:
            del prot[str(cid)]
    copies = finishes(run, cid)
    gone = rarity if rarity in copies else copies[-1]
    if gone != 'common':
        mine = run['finish'][str(cid)]
        mine[gone] -= 1
        if not mine[gone]:
            del mine[gone]
        if not mine:
            del run['finish'][str(cid)]
    if n == 1:
        del run['pool'][str(cid)]
    else:
        run['pool'][str(cid)] = n - 1
    # The deck can't hold more copies than the pool owns.
    deck = run['deck']
    while deck['main'].count(cid) + deck['extra'].count(cid) > n - 1:
        part = deck['extra'] if cid in deck['extra'] else deck['main']
        del part[len(part) - 1 - part[::-1].index(cid)]


def pool_size(run):
    return sum(run['pool'].values())


def pool_list(run):
    return [int(k) for k, n in sorted(run['pool'].items(), key=lambda kv: int(kv[0])) for _ in range(n)]


# ---- Banlists and decks ----
_profile_memo = {}


def adaptive(run):
    """(profile, (single rate, booster rate)) for the run's adaptive offers: the profile of its saved deck, else its pool.
    (None, (0, 0)) when the run has the setting off."""
    import adaptive_cards
    lv = options(run).get('adaptive', 'off')
    if lv == 'off':
        return None, (0, 0)
    deck = run.get('deck') or {}
    ids = tuple(sorted((deck.get('main') or []) + (deck.get('extra') or []))) or tuple(sorted(pool_list(run)))
    if ids not in _profile_memo:
        _profile_memo.clear()
        _profile_memo[ids] = adaptive_cards.Profile(ids, _card)
    return _profile_memo[ids], adaptive_cards.RATES[lv]


def limits(name):
    return data()['banlists'].get(name, {})


def limit_of(name, cid):
    return int(limits(name).get(str(cid), 3))


def run_banlist(run, name):
    """The banlist a run's deck is checked against: none when the run turned the banlist off (user, 2026-12-09:
    "an additional setting to turn off banlist"), so every card may be played 3 times."""
    return None if options(run).get('no_banlist') else name


def current_banlist(run):
    """The banlist the deck editor checks: the next table to clear (a Free run's newest open table), else the run's
    starting list. The deck editor itself checks the banlist of the table selected on the map (gauntlet-ui.js)."""
    if options(run).get('no_banlist'):
        return None
    for t in available_tables(run):
        return t['banlist']
    if run.get('active'):
        return table(run['active'])['banlist']
    return data()['startBanlist']


def deck_problems(run, deck, banlist=None):
    r = data()['rules']
    main, extra = deck.get('main', []), deck.get('extra', [])
    out = []
    if not min_main(run) <= len(main) <= r['maxMain']:
        out.append(f"Main Deck needs {min_main(run)}-{r['maxMain']} cards ({len(main)} now).")
    if len(extra) > r['maxExtra']:
        out.append(f"Extra Deck may hold up to {r['maxExtra']} cards.")
    if any(is_extra(c) for c in main):
        out.append('Fusion, Synchro, Xyz and Link Monsters belong in the Extra Deck.')
    if any(not is_extra(c) for c in extra):
        out.append('Only Fusion, Synchro, Xyz and Link Monsters go in the Extra Deck.')
    counts = {}
    for c in main + extra:
        counts[c] = counts.get(c, 0) + 1
    for c, n in counts.items():
        if n > pool_count(run, c):
            out.append(f'You own {pool_count(run, c)} {card_name(c)}.')
        lim = limit_of(banlist, c) if banlist else 3
        if n > lim:
            out.append(f'{card_name(c)}: {["Forbidden", "Limited to 1", "Semi-Limited to 2"][lim] if lim < 3 else "at most 3"} under the {banlist} list.')
    return out


# ---- Tables ----
def cleared(run, tid):
    return run['tables'].get(tid) == 'cleared'


def chain():
    """The tables one after another (user, 2026-11-29: "the tables have to be progressive again, e.g. Table 1A only unlocks
    1B"): by level, in the Master Duel mod's order within a level. The goal (the Level 75 elite table) comes last."""
    d = data()
    if '_chain' not in d:
        d['_chain'] = sorted(d['tables'], key=lambda t: t['level'])
    return d['_chain']


def unlocked(run, t):
    """Only the first table not cleared yet is open."""
    return any(x['id'] == t['id'] for x in available_tables(run))


_CHAINS = {}  # run_chain per set of options


def run_chain(run):
    """The run's tables in order: without the side products (promo tables) or the elite duels when the run leaves them
    out (user, 2026-12-04: "disable side products & disable elite duel"; side products are every table but the
    booster and its elite duel: starter and structure decks, tournament packs and promos). The last one wins the run."""
    o = options(run)
    key = repr(sorted(o.items()))
    if key in _CHAINS:
        return _CHAINS[key]
    base = [t for t in chain() if not (o.get('no_side') and t['type'] not in ('coreBooster', 'elite')) and not (o.get('no_elite') and t['type'] == 'elite')]
    # The starting point (2026-12-07): the tables before the chosen core booster are not part of the run.
    ids = [t['id'] for t in chain()]
    at = ids.index(o['start'])
    base = [t for t in base if ids.index(t['id']) >= at]
    start = table(o['start'])
    if o['length'] == 'year':
        out, years = [start], {start['date'][:4]}
        for t in base:
            if t['type'] == 'coreBooster' and t['date'][:4] not in years:
                years.add(t['date'][:4])
                out.append(t)
        if base and base[-1] not in out:
            out.append(base[-1])  # the final table (the Eternity Code elite duel) still wins the run
        base = out
    elif o['length'] == 'era':
        nxt = [lv for lv, _ in ERAS if lv > start['level']]
        base = [t for t in base if not nxt or t['level'] < nxt[0]]
    _CHAINS[key] = base
    return base


def available_tables(run):
    """The first table not cleared yet; a Free run also keeps every cleared table open (user, 2026-12-02: "nodes don't
    lock after win"). The next table comes first: the map selects it and the deck editor checks its banlist (Discord,
    2026-12-16: "Every win it returns automatically at the very first table and ban list in deckbuilding is locked on
    this table")."""
    nxt = next((t for t in run_chain(run) if not cleared(run, t['id'])), None)
    done = [t for t in run_chain(run) if cleared(run, t['id'])] if options(run).get('free') else []
    return ([nxt] if nxt else []) + done


def replays(run, tid):
    """How many times a Free run has won at this table before: replays draw new rewards (their own random keys)."""
    return int((run.get('wins_at') or {}).get(tid, 0))


def reward_key(run, tid):
    n = replays(run, tid)
    return tid if n <= 1 else f'{tid}#{n}'


def opponent_for(run, tid):
    if tid not in run['opponents']:
        ops = [x for x in table(tid)['opponents'] if x != run.get('starter_deck')] or table(tid)['opponents']
        run['opponents'][tid] = ops[rng(run, 'opponent:' + tid).randrange(len(ops))]
    return run['opponents'][tid]


def progress(run):
    """[tables cleared, the last one's label], like [12, 'Table 3-C']; [0, ''] before the first."""
    done = [t for t in run_chain(run) if cleared(run, t['id'])]
    return [len(done), done[-1]['label'] if done else '']


def _better(a, b):
    return tuple(a) > tuple(b)


# ---- Run lifecycle ----
def new_run(s, value=None):
    """value: the run's options {relic, carry, speed} (Start screen). relic: the portrait's relic slot plays in every
    duel of the run; carry: the LP left after a won duel start the next one; speed: 4000 LP, Main Decks from 20 cards
    and three Monster and Spell & Trap columns; free: no table fee and no retiring, cleared tables stay open, no loss
    limit, and the player picks each opponent (user, 2026-12-02)."""
    o = clean_options(value)
    if isinstance(value, dict) and value.get('name'):
        set_name(s, value.get('name'))
    portrait = s['archive']['portrait']
    relic = slot(s, portrait) if portrait else None
    if o['relic'] and not relic:
        raise ValueError('Put a relic in your portrait\'s relic slot first.')
    if o['relic'] and relic == 'random':
        relic = random.SystemRandom().choice(sorted(allowed_relics()))
    if s.get('run') and s['run']['status'] == 'active':
        s['archive']['runs'] += 1
    seed = random.SystemRandom().randrange(1, 2 ** 31)
    starters = [x['id'] for x in data()['starters']]
    offers = random.Random(f'{seed}:starter').sample(starters, min(data()['starterOffers'], len(starters)))
    s['run'] = dict(seed=seed, started_at=int(time.time()), status='starter', offers=offers, starter=None, pool={},
                    deck=dict(main=[], extra=[]), tables={}, losses={}, total_losses=0, active=None, opponents={},
                    pending=None, retry=None, last_reward=None, options=o, portrait=portrait, relic=relic if o['relic'] else None,
                    name=s['archive']['name'])
    s['run']['lp'] = full_lp(s['run'])
    if o['start_deck']:
        _start_with_deck(s, s['run'])
    return s['run']


def _start_with_deck(s, run):
    """The starter is a duelist's deck from the starting table (start_deck): it becomes the pool like a starter theme,
    the focus of the starting boosters comes next, and that duelist does not sit at the first table."""
    o = options(run)
    ops = table(o['start'])['opponents']
    did = o['start_deck'] if o['start_deck'] in ops else ops[random.Random(f"{run['seed']}:start-deck").randrange(len(ops))]
    d = data()['decks'][did]
    run['offers'] = []
    run['starter'] = 'deck:' + did
    run['starter_deck'] = did
    run['starter_label'] = f"{d.get('character') or d['name']}'s deck: {d['name']}"
    run['deck'] = dict(main=list(d['main']), extra=list(d['extra']))
    run['picked'] = list(d['main']) + list(d['extra'])
    for c in d['main'] + d['extra']:
        add_card(run, c, s)
    run['start_offers'] = [f['id'] for f in start_choice(run)['focus']]


def start_choice(run):
    """The booster choice of the run's starting table (its focus pools are offered at the start)."""
    return data()['boosters'][table(options(run)['start'])['reward']['choice']]


def choose_starter(s, sid):
    """The start (user, 2026-12-07): the starter's deck is the pool, without the old 30-card reserve; then the player
    picks a focus of the starting table's booster and opens START_BOOSTERS of it (choose_start_focus)."""
    run = _run(s, 'starter')
    if run.get('starter'):
        raise ValueError('Choose the focus of your starting boosters.')
    if sid not in run['offers']:
        raise ValueError('Choose one of the three offered starters.')
    st = data()['_starters'][sid]
    _learn('starter', offered=list(run['offers']), chosen=sid)
    run['starter'] = sid
    run['deck'] = dict(main=list(st['main']), extra=list(st['extra']))
    run['picked'] = list(st['main']) + list(st['extra'])  # the run's own choices, for the ending screen
    for c in st['main'] + st['extra']:
        add_card(run, c, s)
    run['start_offers'] = [f['id'] for f in start_choice(run)['focus']]
    return run


def choose_start_focus(s, fid):
    run = _run(s, 'starter')
    if not run.get('starter'):
        raise ValueError('Choose a starter first.')
    ch = start_choice(run)
    focus = next((f for f in ch['focus'] if f['id'] == fid), None)
    if not focus:
        raise ValueError('Choose one of the focuses.')
    _learn('focus', table=options(run)['start'], offered=list(run.get('start_offers') or []), chosen=fid)
    cards, rarities = [], []
    for b in range(START_BOOSTERS):
        pulled = _booster(run, ch, focus, f'start:{fid}:{b}', cards)
        cards += [c for c, _ in pulled]
        rarities += [r for _, r in pulled]
    for c, r in zip(cards, rarities):
        add_card(run, c, s, r)
    run['picked'] = run.get('picked', []) + cards
    run['opening'] = dict(label=focus['label'], product=table(options(run)['start'])['product'], cards=cards, rarities=rarities)
    run.pop('start_offers', None)
    run['status'] = 'active'
    return run


def opening_seen(s):
    run = _run(s)
    run.pop('opening', None)
    return run


def _fill_reserve(s, run, st, target):
    """Rogue.cs EnsureRogueStarterPoolSize: LOB cards, scarce rarity slots first, two draws in three from the theme."""
    lob = [c for c in data()['products']['LOB'] if c.get('shared') and c.get('special') != 'forbidden-one-complete-only'
           and c['id'] not in set(st.get('exclude', []))]
    prefer, draw = set(st.get('prefer', [])), 0
    under = lambda c: pool_count(run, c['id']) < c.get('max', 2)
    for slot_index in range(len(st.get('slots', [])) - 1, -1, -1):
        slot = st['slots'][slot_index]
        for _ in range(slot['count']):
            if pool_size(run) >= target:
                return
            cands = [c for c in lob if c['r'] in slot['rarities'] and under(c)]
            if not cands:
                break
            themed = [c for c in cands if c['id'] in prefer]
            if draw % 3 != 2 and themed:
                cands = themed
            pick = rng(run, f'reserve:{slot_index}:{draw}').choice(cands)
            add_card(run, pick['id'], s, pick.get('r', 'common'))
            draw += 1
    while pool_size(run) < target:
        cands = [c for c in lob if c['r'] in ('common', 'shortPrint', 'superShortPrint') and under(c)]
        if not cands:
            break
        pick = rng(run, f'reserve:fallback:{draw}').choice(cands)
        add_card(run, pick['id'], s, pick.get('r', 'common'))
        draw += 1


def _run(s, status='active'):
    run = s.get('run')
    if not run:
        raise ValueError('Start a Gauntlet run first.')
    if status and run['status'] != status:
        raise ValueError({'starter': 'Choose a starter first.', 'active': 'This Gauntlet run is over. Start a new one.'}.get(run['status'] if status == 'active' else status, 'Not now.'))
    return run


def save_deck(s, deck):
    run = _run(s)
    deck = dict(main=[int(c) for c in deck.get('main', [])], extra=[int(c) for c in deck.get('extra', [])])
    problems = [p for p in deck_problems(run, deck) if not p.startswith('Main Deck needs')]
    if problems:
        raise ValueError(problems[0])
    run['deck'] = deck
    return run


def draw(s, value):
    """Reveals the opponent of an open table (the client spins a reel first). Stable: the run's seed picks it. A Free run
    passes {table, opponent}: the player chooses who sits there, and may choose again before the duel."""
    run = _run(s)
    free = options(run).get('free')
    tid = value.get('table') if isinstance(value, dict) else value
    t = table(tid)
    if cleared(run, tid) and not free:
        raise ValueError('You already cleared this table.')
    if not unlocked(run, t):
        raise ValueError('This table is not open yet.')
    if free:
        pick = value.get('opponent') if isinstance(value, dict) else None
        if pick not in t['opponents']:
            raise ValueError('Choose one of the duelists at this table.')
        if run['opponents'].get(tid) != pick:
            _learn('opponent', table=tid, offered=list(t['opponents']), chosen=pick)
        run['opponents'][tid] = pick
    opp = opponent_for(run, tid)
    meet(s, opp)
    return opp


def begin(s, tid):
    run = _run(s)
    if run['pending']:
        raise ValueError('Finish the card exchange first.')
    t = table(tid)
    if cleared(run, tid) and not options(run).get('free'):
        raise ValueError('You already cleared this table.')
    if not unlocked(run, t):
        raise ValueError('This table is not open yet.')
    if options(run).get('free') and tid not in run['opponents']:
        raise ValueError('Choose an opponent first.')
    problems = deck_problems(run, run['deck'], run_banlist(run, t['banlist']))
    if problems:
        raise ValueError(problems[0])
    run['active'] = tid
    run['retry'] = None
    opp = speed_deck(opponent_for(run, tid)) if options(run)['speed'] else data()['decks'][opponent_for(run, tid)]
    o = options(run)
    import run_stats
    run_stats.note_deck(run, run['deck']['main'] + run['deck']['extra'])
    # The deck built from the pool, once per change (the same deck again teaches nothing new).
    deck_cards = sorted(run['deck']['main'] + run['deck']['extra'])
    if run.get('learned_deck') != deck_cards:
        run['learned_deck'] = deck_cards
        _learn('deck', table=tid, pool=pool_list(run), deck=deck_cards, free=o.get('free', False))
    return dict(table=tid, opponent=run['opponents'][tid], deck=dict(main=list(opp['main']), extra=list(opp['extra'])),
                player=dict(main=list(run['deck']['main']), extra=list(run['deck']['extra'])),
                retry=run['losses'].get(tid, 0), lp=run.get('lp', full_lp(run)) if o['carry'] else full_lp(run),
                enemyLP=full_lp(run), speed=o['speed'], relics=[run['relic']] if run.get('relic') else [],
                enemyRelics=[r for r in [opponent_relic('gauntlet', run['opponents'][tid])] if r] if o['relic'] else [],
                rules=rules_for(table(tid)['date']))


def finish(s, winner, lp=None, played=None, events=None, first=None):
    """winner: 0 player, 1 opponent, anything else a draw (nothing changes, the table stays open). lp: the player's LP
    at the end; with LP carry-over a win keeps them for the next duel, a loss or draw starts the next one at full LP."""
    run = _run(s)
    if options(run)['carry']:
        run['lp'] = max(1, min(int(lp), 99999)) if winner == 0 and lp is not None else full_lp(run)
    tid = run['active']
    if not tid:
        raise ValueError('There is no Gauntlet duel to finish.')
    run['active'] = None
    t = table(tid)
    import run_stats
    run_stats.add_duel(run, played, winner == 0)
    if winner == 1:
        n = run['losses'][tid] = run['losses'].get(tid, 0) + 1
        run['total_losses'] += 1
        run['retry'] = tid
        limit = options(run)['losses']
        if n >= limit and not options(run).get('free'):
            run['status'] = 'failed'
            run['ended'] = f'{["", "A loss", "Two losses", "Three losses", "Four losses", "Five losses"][limit]} at {t["label"]}.'
            run['ended_at'] = int(__import__('time').time())
            run['lost_to'] = run['opponents'].get(tid)  # who ended the run (the summary image)
            s['archive']['runs'] += 1
        return dict(result='loss', losses=n)
    if winner != 0:
        return dict(result='draw')
    run['tables'][tid] = 'cleared'
    cleared_ever = s['archive'].setdefault('tables_cleared', [])  # TCG achievements (tcg_achievements.py)
    if tid not in cleared_ever:
        cleared_ever.append(tid)
    free = options(run).get('free')
    if free:
        run.setdefault('wins_at', {})[tid] = replays(run, tid) + 1
    s['archive']['duels_won'] += 1
    opp = run['opponents'].get(tid)
    if opp and opp not in s['archive']['defeated']:
        s['archive']['defeated'].append(opp)
    p = progress(run)
    if _better(p, s['archive']['best']) and not free:  # a Free run sets no records
        s['archive']['best'] = p
    shop = options(run)['shop']
    fee = [] if free or shop else _charge_fee(run, tid)  # with the shop, the fee comes after it (shop_done)
    r = t.get('reward') or {}
    key = reward_key(run, tid)
    pend = dict(table=tid, key=key, fee=fee, completes=tid == run_chain(run)[-1]['id'] and run['status'] == 'active' and not (free and replays(run, tid) > 1))
    if r.get('kind') == 'booster':
        ch = data()['boosters'][r['choice']]
        pend.update(stage='focus', choice=r['choice'], boosters=ch['boosters'], keep=ch['keep'],
                    offers=_focus_offers(run, ch, key, ch['offers']))
    elif r.get('kind') == 'elite':
        ch = data()['boosters'][r['choice']]
        pend.update(stage='focus', choice=r['choice'], boosters=r['boosters'], keep=r['keep'],
                    offers=_focus_offers(run, ch, key + ':elite', 3))
    elif r.get('kind') == 'side':
        side = data()['sides'][r['pool']]
        cards = _side_cards(run, side, key)
        pend.update(stage='keep', cards=cards, keep=min(side['keep'], len(cards)), label=side['label'])
    else:
        pend.update(stage='keep', cards=[], keep=0)
    run['pending'] = pend
    if shop:
        tally, earned = duel_points(run, events, first, lp)
        run['points'] = int(run.get('points', 0)) + earned
        pend.update(next_stage=pend['stage'], stage='shop', points=dict(lines=tally, earned=earned), bought=[], spun=[], protected=[])
        return dict(result='win', fee=fee, earned=earned)
    if pend['stage'] == 'keep' and not pend['cards']:
        _complete_exchange(s, run)
    return dict(result='win', fee=fee)


def _charge_fee(run, tid):
    copies = unprotected_list(run)  # protected copies (the Duel Points shop) are never taken
    fee = []
    r = rng(run, 'fee:' + tid)
    for _ in range(min(options(run)['fee'], len(copies))):
        cid = copies.pop(r.randrange(len(copies)))
        remove_card(run, cid)
        fee.append(cid)
    return fee


def _focus_offers(run, ch, key, n):
    ids = [f['id'] for f in ch['focus']]
    return rng(run, 'focus:' + key).sample(ids, min(n, len(ids)))


RARE = ('rare', 'super', 'ultra', 'secret')
RARITY_ORDER = ('common', 'shortPrint', 'superShortPrint', 'rare', 'super', 'ultra', 'secret')


def choose_focus(s, fid):
    run = _run(s)
    p = run['pending']
    if not p or p.get('stage') != 'focus':
        raise ValueError('There is no reward focus to choose.')
    if fid not in p['offers']:
        raise ValueError('Choose one of the offered focuses.')
    ch = data()['boosters'][p['choice']]
    # A focus removed in the product editor after it was offered gives way to the first one left (2026-12-06).
    focus = next((f for f in ch['focus'] if f['id'] == fid), ch['focus'][0])
    _learn('focus', table=p['table'], offered=list(p['offers']), chosen=fid)
    cards, rarities = [], []
    for b in range(p['boosters']):
        pulled = _booster(run, ch, focus, f"{p.get('key') or p['table']}:{fid}:{b}", cards)
        cards += [c for c, _ in pulled]
        rarities += [r for _, r in pulled]
    p.update(stage='keep', focus=fid, label=focus['label'], cards=cards, rarities=rarities, keep=min(p['keep'], len(cards)))
    return run


def _booster(run, ch, focus, key, granted):
    """Rogue.cs GrantRogueBooster: slots 1-4 from the set, 5-7 from the focus sheet, 8 a focus Rare or better.
    Returns (card, rarity) pairs; granted holds the card ids already given by this reward."""
    prod = data()['products'][ch['pack']]
    shared = [c for c in prod if c.get('shared')]
    featured = [c for c in shared if focus['sheet'] in c.get('s', [])]
    have = lambda c: pool_count(run, c['id']) + granted.count(c['id']) + [x for x, _ in out].count(c['id'])
    r = rng(run, 'booster:' + key)
    prof, rates = adaptive(run)
    out = []
    jackpot = None
    for j in ch.get('jackpots', []):
        if r.random() < j['chance']:
            jackpot = j
            break
    skip = set(jackpot['slots']) if jackpot else set()
    # The pack's layout (product editor, 2026-12-06); the default is slots 1-4 from the set, 5-7 from the focus, 8 a focus
    # Rare or better, and draws exactly as before.
    for slot, spec in enumerate(ch.get('layout') or DEFAULT_LAYOUT, 1):
        if slot in skip:
            continue
        low = _rank(spec.get('min', 'common'))
        ok = lambda c: _rank(c.get('r', 'common')) >= low and have(c) < c.get('max', 2)
        pool = [c for c in (featured if spec.get('src') == 'focus' else shared) if ok(c)]
        odds = spec.get('odds')
        fallback = [c for c in shared if ok(c)] if odds or not pool else []
        elig = pool or fallback
        if odds and elig:
            present = [k for k in RARITY_ORDER if any(c.get('r', 'common') == k for c in pool + fallback) and float(odds.get(k, 0)) > 0]
            if present:
                x, kind = r.random() * sum(float(odds[k]) for k in present), present[-1]
                for k in present:
                    x -= float(odds[k])
                    if x < 0:
                        kind = k
                        break
                elig = [c for c in pool if c.get('r', 'common') == kind] or [c for c in fallback if c.get('r', 'common') == kind]
        if elig:
            c = r.choice(elig)
            if prof:  # adaptive: a pull that does not fit the deck may become one of the same slot's cards that does
                import adaptive_cards
                c = adaptive_cards.swap(prof, c, elig, rates[1], ('booster', key, slot), cid=lambda x: x['id'])
            out.append((c['id'], c.get('r', 'common')))
    if jackpot:
        printed = {c['id']: c.get('r', 'common') for c in prod}
        out += [(c, printed.get(c, 'ultra')) for c in jackpot['cards']]
    return out


def _side_cards(run, side, tid):
    """Rogue.cs GrantRogueSideReward: fixed promos first, then the product pool, least-owned cards and themes preferred."""
    out = []
    count = lambda cid: pool_count(run, cid) + out.count(cid)
    for cid in side['fixed']:
        if len(out) < side['grant'] and count(cid) < 2:
            out.append(cid)
    r = rng(run, 'side:' + tid)
    prof, rates = adaptive(run)
    while len(out) < side['grant']:
        elig = [c for c in side['cards'] if count(c['id']) < c.get('max', 2)]
        if not elig:
            break
        low = min(count(c['id']) for c in elig)
        pref = [c for c in elig if c.get('pref')]
        cands = pref if (side['fixed'] or len(out) >= 6) and pref else [c for c in elig if count(c['id']) == low]
        pick = r.choice(cands)
        if prof:
            import adaptive_cards
            pick = adaptive_cards.swap(prof, pick, cands, rates[0], ('side', tid, len(out)), cid=lambda x: x['id'])
        out.append(pick['id'])
    return out


def keep_cards(s, kept):
    run = _run(s)
    p = run['pending']
    if not p or p.get('stage') != 'keep':
        raise ValueError('There is no reward to keep cards from.')
    offered = list(zip(p['cards'], p.get('rarities') or ['common'] * len(p['cards'])))
    # The screens send the positions of the kept cards ({"indexes": [...]}), so a copy keeps its own rarity; a plain
    # list of card ids takes the best offered copy of each.
    if isinstance(kept, dict):
        idx = [int(i) for i in kept.get('indexes', [])]
        if len(set(idx)) != len(idx) or any(not 0 <= i < len(offered) for i in idx):
            raise ValueError('A kept card was not offered.')
        chosen = [offered[i] for i in idx]
    else:
        chosen, left = [], list(offered)
        for c in (int(c) for c in kept):
            match = sorted((o for o in left if o[0] == c), key=lambda o: RARITY_ORDER.index(o[1]) if o[1] in RARITY_ORDER else 0)
            if not match:
                raise ValueError('A kept card was not offered.')
            left.remove(match[-1])
            chosen.append(match[-1])
    kept = [c for c, _ in chosen]
    least = min(len(p['fee']), p['keep'])
    if not least <= len(kept) <= p['keep']:
        raise ValueError(f"Keep {least} to {p['keep']} cards." if least != p['keep'] else f"Keep {least} cards.")
    _learn('pick', table=p['table'], label=p.get('label', ''), offered=list(p['cards']), taken=list(kept), keep=p['keep'],
           free=options(run).get('free', False))
    for c, rarity in chosen:
        add_card(run, c, s, rarity)
    p['kept'] = kept
    p['kept_rarities'] = [r for _, r in chosen]
    run.setdefault('picked', []).extend(kept)
    _note_play('kept', kept)
    o = options(run)
    extra = len(p.get('bought') or []) + len(p.get('spun') or [])  # cards from the shop count like kept cards
    p['retire'] = 0 if o.get('free') or o['pool'] == 'growing' else max(0, len(kept) + extra - len(p['fee']))
    if p['retire']:
        p['stage'] = 'retire'
    else:
        _complete_exchange(s, run)
    return run


def retire_cards(s, cards):
    run = _run(s)
    p = run['pending']
    if not p or p.get('stage') != 'retire':
        raise ValueError('There is nothing to retire.')
    # Positions in the pool as the screen lists it ({"indexes": [...]}, pool_list order) retire those exact copies.
    rarities = None
    if isinstance(cards, dict):
        pool, kinds = pool_list(run), pool_rarities(run)
        idx = [int(i) for i in cards.get('indexes', [])]
        if len(set(idx)) != len(idx) or any(not 0 <= i < len(pool) for i in idx):
            raise ValueError('Choose cards from your pool.')
        cards, rarities = [pool[i] for i in idx], [kinds[i] for i in idx]
        flags = protected_flags(run)
        unprotect = [pool[i] for i in idx if flags[i]]  # a protected copy chosen on purpose takes its protection along
    else:
        unprotect = []
    cards = [int(c) for c in cards]
    if len(cards) != p['retire']:
        raise ValueError(f"Retire exactly {p['retire']} cards.")
    for c in set(cards):
        if cards.count(c) > pool_count(run, c):
            raise ValueError(f'You own {pool_count(run, c)} {card_name(c)}.')
    _learn('retire', table=p['table'], pool=pool_list(run), deck=sorted(run['deck']['main'] + run['deck']['extra']), retired=list(cards))
    prot = run.get('protected') or {}
    for c in unprotect:
        if int(prot.get(str(c), 0)) > 0:
            prot[str(c)] = int(prot[str(c)]) - 1
            if not prot[str(c)]:
                del prot[str(c)]
    for i, c in enumerate(cards):
        remove_card(run, c, rarities[i] if rarities else None)
    p['retired'] = cards
    _note_play('retired', cards)
    _complete_exchange(s, run)
    return run


def wheel_after(run, tid):
    """The staple wheel (2026-12-07) turns after an elite duel or the last duel of a level in this run."""
    if not options(run).get('wheel'):  # old runs only; new runs have the Duel Points shop
        return False
    t = table(tid)
    return t['type'] == 'elite' or not any(x['level'] == t['level'] for x in run_chain(run)[run_chain(run).index(t) + 1:])


def staples(tid):
    """The era's staples at a table: the strongest cards (card power) the Gauntlet's products give up to this table,
    allowed by its banlist. Exodia's pieces and other special cards stay out."""
    d = data()
    cache = d.setdefault('_staples', {})
    if tid in cache:
        return cache[tid]
    order = [t['id'] for t in chain()]
    upto = order[:order.index(tid) + 1]
    t = table(tid)
    ids = set()
    for x in chain():
        if x['id'] not in upto:
            continue
        r = x.get('reward') or {}
        if r.get('kind') in ('booster', 'elite') and r.get('choice') in d['boosters']:
            ids |= {c['id'] for c in d['products'].get(d['boosters'][r['choice']]['pack'], []) if c.get('shared') and not c.get('special')}
        elif r.get('kind') == 'side' and r.get('pool') in d['sides']:
            side = d['sides'][r['pool']]
            ids |= set(side['fixed']) | {c['id'] for c in side['cards']}
    ids = [c for c in ids if limit_of(t['banlist'], c) > 0]
    cache[tid] = sorted(ids, key=lambda c: (-power(c), c))[:40]
    return cache[tid]


def staple_offers(run, tid, key):
    elig = [c for c in staples(tid) if pool_count(run, c) < 3]
    return rng(run, 'wheel:' + key).sample(elig, min(3, len(elig)))


def choose_staple(s, value):
    run = _run(s)
    p = run['pending']
    if not p or p.get('stage') != 'wheel':
        raise ValueError('There is no staple wheel to spin.')
    i = int(value.get('index') if isinstance(value, dict) else value)
    if not 0 <= i < len(p['wheel']):
        raise ValueError('Choose one of the three staples.')
    cid = p['wheel'][i]
    _learn('staple', table=p['table'], offered=list(p['wheel']), chosen=cid)
    add_card(run, cid, s)
    run.setdefault('picked', []).append(cid)
    p['staple'] = cid
    p['wheel'] = None
    _complete_exchange(s, run)
    return run



# ---- Duel Points shop (user, 2026-12-08: "add a point system. we can use the one from rogue duelist, that rewards points
# based on duel actions ... directly after duel it will offer to protect a card in your pool, buy and protect a card from
# the current product, spin the staple wheel. remove the previous staple picker ... After that it continues to the fee,
# which can't take protected cards. The number of cards bought/spinned adds to the gained cards, so you have to retire
# more. You can retire protected cards, but get a short warning."; prices: "increase the price for protection. spinned
# cards get protected automatically and should be about the same price as protection"). A win pays Duel Points by the
# campaign's duel score (duel_rewards.score: 30 for the win plus the duel's milestones, at most 400). Points stay with
# the run. A protected copy (run['protected'], {cid: copies}) is safe from the table fee for the rest of the run.
# Protection follows the copy's rarity, a little below buying a new one (user, 2026-12-08: "protecting should also
# consider rarity, slightly less cheaper than to buy a new one").
SHOP_PRICES = dict(spin=70,
                   buy=dict(common=70, shortPrint=80, superShortPrint=90, rare=100, super=130, ultra=170, secret=230),
                   protect=dict(common=60, shortPrint=70, superShortPrint=80, rare=90, super=115, ultra=150, secret=200))


class _Cards(dict):
    """Card lookup for duel_rewards (the Gauntlet's cards are not all campaign cards)."""
    def get(self, cid, default=None):
        try:
            return _card(cid) or default
        except Exception:
            return default


def duel_points(run, events, first, lp):
    """The points of a won duel: (lines [[label, points]], total)."""
    import duel_rewards
    stub = dict(lp=int(lp or 0), first_player=1 if first == 1 else 0, round=0, artifacts=[], guaranteed=[])
    try:
        tally, total = duel_rewards.score(stub, events if isinstance(events, list) else [], _Cards())
    except Exception as e:  # noqa: BLE001 - a scoring problem never costs the win
        print('duel points:', e)
        tally, total = {'Victory': 30}, 30
    # One line per milestone ladder ("Damage dealt: 500+" ... "8,000+" become "Damage dealt: 8,000+" with their sum).
    lines, at = [], {}
    for k, v in tally.items():
        head = 'Win within' if k.startswith('Win within') else k.split(': ')[0] if ': ' in k else k
        if head in at:
            lines[at[head]] = [lines[at[head]][0] if head == 'Win within' else k, lines[at[head]][1] + int(v)]  # the fewest turns come first
        else:
            at[head] = len(lines)
            lines.append([k, int(v)])
    return lines, int(total)


def protected_count(run, cid):
    return min(int((run.get('protected') or {}).get(str(cid), 0)), pool_count(run, cid))


def protected_flags(run):
    """One flag per copy in pool_list order: each card's first copies are its protected ones."""
    out, seen = [], {}
    for cid in pool_list(run):
        seen[cid] = seen.get(cid, 0) + 1
        out.append(seen[cid] <= protected_count(run, cid))
    return out


def unprotected_list(run):
    return [cid for cid, prot in zip(pool_list(run), protected_flags(run)) if not prot]


def _protect(run, cid):
    prot = run.setdefault('protected', {})
    prot[str(cid)] = min(pool_count(run, cid), int(prot.get(str(cid), 0)) + 1)


def _shop_pending(run):
    p = run.get('pending')
    if not p or p.get('stage') != 'shop':
        raise ValueError('The Duel Points shop is closed.')
    return p


def _pay(run, price):
    if int(run.get('points', 0)) < price:
        raise ValueError(f'Not enough Duel Points ({run.get("points", 0)} of {price}).')
    run['points'] = int(run.get('points', 0)) - price


def shop_products(run, tid):
    """The cards of the table's product the shop sells: (card, rarity), one entry per card."""
    d, t = data(), table(tid)
    r = t.get('reward') or {}
    if r.get('kind') in ('booster', 'elite') and r.get('choice') in d['boosters']:
        cards = [c for c in d['products'].get(d['boosters'][r['choice']]['pack'], []) if c.get('shared') and not c.get('special')]
    elif r.get('kind') == 'side' and r.get('pool') in d['sides']:
        side = d['sides'][r['pool']]
        cards = [dict(id=c) for c in side['fixed']] + list(side['cards'])
    else:
        cards = [c for c in d['products'].get(t.get('set'), []) if not c.get('special')]
    banlist = t['banlist']
    out, seen = [], set()
    for c in cards:
        if c['id'] in seen or limit_of(banlist, c['id']) <= 0:
            continue
        seen.add(c['id'])
        out.append((c['id'], c.get('r', 'common') if c.get('r') in SHOP_PRICES['buy'] else 'common'))
    return out


def shop_offers(run):
    p = run['pending']
    have = lambda cid: pool_count(run, cid)
    prof, _ = adaptive(run)
    fit = lambda cid: prof.score(cid) if prof else 0  # adaptive: the Buy tab marks and lists first the cards that fit the deck
    return dict(prices=SHOP_PRICES,
                product=[dict(id=c, r=r, price=SHOP_PRICES['buy'][r], own=have(c), fit=fit(c)) for c, r in shop_products(run, p['table']) if have(c) < 3],
                staples=[c for c in staples(p['table']) if have(c) < 3])


def shop_protect(s, value):
    run = _run(s)
    p = _shop_pending(run)
    i = int(value.get('index') if isinstance(value, dict) else value)
    pool = pool_list(run)
    if not 0 <= i < len(pool):
        raise ValueError('Choose a card from your pool.')
    cid, rarity = pool[i], pool_rarities(run)[i]
    if protected_count(run, cid) >= pool_count(run, cid):
        raise ValueError(f'{card_name(cid)} is already protected.')
    _pay(run, SHOP_PRICES['protect'].get(rarity, SHOP_PRICES['protect']['common']))
    _protect(run, cid)
    p['protected'].append(cid)
    _learn('shop-protect', table=p['table'], card=cid)
    return run


def shop_buy(s, value):
    run = _run(s)
    p = _shop_pending(run)
    cid = int(value.get('card') if isinstance(value, dict) else value)
    offer = dict(shop_products(run, p['table'])).get(cid)
    if offer is None:
        raise ValueError('That card is not sold here.')
    if pool_count(run, cid) >= 3:
        raise ValueError(f'You already own 3 {card_name(cid)}.')
    _pay(run, SHOP_PRICES['buy'][offer])
    add_card(run, cid, s, offer)
    _protect(run, cid)
    p['bought'].append(cid)
    run.setdefault('picked', []).append(cid)
    _learn('shop-buy', table=p['table'], card=cid, rarity=offer)
    return run


def shop_spin(s):
    run = _run(s)
    p = _shop_pending(run)
    elig = [c for c in staples(p['table']) if pool_count(run, c) < 3]
    if not elig:
        raise ValueError('The staple wheel has nothing left for you.')
    _pay(run, SHOP_PRICES['spin'])
    cid = rng(run, f"spin:{p.get('key') or p['table']}:{len(p['spun'])}").choice(elig)
    prof, rates = adaptive(run)
    if prof:
        import adaptive_cards
        cid = adaptive_cards.swap(prof, cid, elig, rates[0], ('spin', p.get('key') or p['table'], len(p['spun'])))
    add_card(run, cid, s)
    _protect(run, cid)
    p['spun'].append(cid)
    run.setdefault('picked', []).append(cid)
    _learn('shop-spin', table=p['table'], card=cid)
    return dict(card=cid, wheel=elig)


def shop_done(s):
    """Leaves the shop: the table fee (never a protected copy), then the reward as usual."""
    run = _run(s)
    p = _shop_pending(run)
    p['fee'] = [] if options(run).get('free') else _charge_fee(run, p['table'])
    p['stage'] = p.pop('next_stage', 'keep')
    if p['stage'] == 'keep' and not p['cards']:
        o = options(run)
        extra = len(p['bought']) + len(p['spun'])
        p['kept'] = []
        p['retire'] = 0 if o.get('free') or o['pool'] == 'growing' else max(0, extra - len(p['fee']))
        if p['retire']:
            p['stage'] = 'retire'
        else:
            _complete_exchange(s, run)
    return dict(fee=p['fee'])

def _complete_exchange(s, run):
    p = run['pending']
    if p.get('wheel'):
        p['stage'] = 'wheel'
        return
    run['last_reward'] = {k: p.get(k) for k in ('table', 'fee', 'kept', 'kept_rarities', 'retired', 'label', 'staple', 'bought', 'spun')}
    run['pending'] = None
    if p.get('completes'):
        run['status'] = 'complete'
        run['ended'] = 'Gauntlet cleared.'
        run['ended_at'] = int(__import__('time').time())
        o = options(run)
        if not o.get('free'):
            s['archive']['wins'] += 1
            feats = s['archive'].setdefault('feats', {})  # TCG achievements: won runs of each kind
            for key, ok in (('win', True), ('speed', o.get('speed')), ('carry', o.get('carry')),
                            ('flawless', run.get('total_losses', 0) == 0), ('relic', bool(run.get('relic')))):
                if ok:
                    feats[key] = feats.get(key, 0) + 1
        s['archive']['runs'] += 1


def abandon(s):
    run = s.get('run')
    if run and run['status'] in ('active', 'starter'):
        if run['status'] == 'active':
            s['archive']['runs'] += 1
        run['status'] = 'abandoned'
        run['ended'] = 'Run abandoned.'
        run['ended_at'] = int(__import__('time').time())
    return run


# ---- Client view ----
def identity(s=None):
    """The player's name and portrait (the Gauntlet's start screen), also used by Table One and Draft Night."""
    a = (s or load())['archive']
    return dict(name=a.get('name') or 'Vagabond', icon=a.get('portrait') or DEFAULT_PORTRAIT)


def ending(s, run):
    """The ending screen of a finished run (run_stats.py)."""
    import run_stats, content
    n, label = progress(run)
    o = options(run)
    relic = run.get('relic')
    beaten = []
    for t in run_chain(run):
        if cleared(run, t['id']) and run['opponents'].get(t['id']):
            d = data()['decks'][run['opponents'][t['id']]]
            beaten.append(dict(icon=f"p-{d['portrait']}", name=d.get('character') or d['name']))
    return run_stats.ending(
        run, result='Gauntlet cleared!' if run['status'] == 'complete' else f'{label} cleared' if n else 'No table cleared',
        sub=f"{n} of {len(run_chain(run))} tables" + (f" · {run['ended']}" if run.get('ended') else ''),
        identity=dict(name=run.get('name') or identity(s)['name'], icon=run.get('portrait') or identity(s)['icon']),
        deck=run['deck'],
        settings=[f"Relic: {content.ARTIFACTS[relic][0]}" if relic in content.ARTIFACTS else 'No relic',
                  'LP carry over' if o['carry'] else 'Full LP every duel',
                  'Speed run: 4000 LP, 20+ card decks, 3 zones' if o['speed'] else '8000 LP, standard field']
                 + (['Free run: no retiring, no loss limit, chosen opponents'] if o.get('free') else [])
                 + (['No side products'] if o.get('no_side') else []) + (['No elite duels'] if o.get('no_elite') else [])
                 + (['No banlist: every card up to 3 copies'] if o.get('no_banlist') else [])
                 + [f"Preset: {o['preset'].capitalize()}", f"Start: {table(o['start'])['label']} · {table(o['start'])['product']}",
                    {'full': 'Full length', 'year': 'One table per year', 'era': f"{era_of(table(o['start'])['level'])} era only"}[o['length']],
                    f"Table fee: {o['fee']}", 'Growing pool' if o['pool'] == 'growing' else 'Fixed pool size',
                    f"{o['losses']} loss{'es' if o['losses'] > 1 else ''} per table"] + (['Duel Points shop'] if o.get('shop') else []),
        beaten=beaten, picked=run.get('picked') or pool_list(run), mode='Locals Gauntlet', won=run['status'] == 'complete', progress=[n, len(run_chain(run))],
        relic=relic or None,
        lost_to=(lambda d: d and dict(icon=f"p-{d['portrait']}", name=d.get('character') or d['name']))(data()['decks'].get(run.get('lost_to') or '')))


def view(s):
    run = s.get('run')
    ics = icons(s)
    out = dict(archive={k: v for k, v in s['archive'].items() if k not in ('discovered', 'met', 'met_icons', 'tables_cleared', 'rarity')}, discovered=len(s['archive']['discovered']),
               met=len(s['archive']['met_icons']), icons=ics, run=None)
    # The slots as the screens show them: the player's choice, else the portrait's assigned relic.
    out['archive']['slots'] = {i['id']: slot(s, i['id']) for i in ics if slot(s, i['id'])}
    out['assigned'] = {i['id']: assigned_slot(i['id']) for i in ics if assigned_slot(i['id'])}
    if not run:
        return out
    v = {k: run[k] for k in ('status', 'offers', 'starter', 'deck', 'tables', 'losses', 'total_losses', 'active', 'pending', 'retry', 'last_reward', 'started_at', 'portrait', 'relic', 'lp', 'start_offers', 'opening', 'starter_deck', 'starter_label') if k in run}
    v['options'] = options(run)
    v['chain'] = [t['id'] for t in run_chain(run)]
    if run['status'] in ('failed', 'complete', 'abandoned'):
        v['ending'] = ending(s, run)
    v['deck_score'] = deck_score(run['deck'])
    v['power'] = {str(c): power(c) for c in run['pool']}
    v['full_lp'] = full_lp(run)
    v['min_main'] = min_main(run)
    v['ended'] = run.get('ended')
    v['pool'] = pool_list(run)
    v['pool_rarity'] = pool_rarities(run)
    v['points'] = int(run.get('points', 0))
    v['protected'] = protected_flags(run)
    if (run.get('pending') or {}).get('stage') == 'shop':
        v['shop'] = shop_offers(run)
    if run['status'] != 'starter':
        v['available'] = [t['id'] for t in available_tables(run)]
        v['banlist'] = current_banlist(run)
        v['progress'] = progress(run)
        # Only drawn opponents (draw, or a duel already played there); the others wait for the reel.
        v['opponents'] = dict(run['opponents'])
        v['problems'] = deck_problems(run, run['deck'], v['banlist'])
    out['run'] = v
    return out


def static():
    """Content the screens need once: tables, starters, opponent decks and banlists (data/gauntlet.json)."""
    d = data()
    out = {k: d[k] for k in ('name', 'maxLevel', 'rules', 'tables', 'decks', 'starters', 'banlists', 'startBanlist', 'boosters', 'sides')}
    # The start screen's counts (2026-11-29): every card a run can add to its pool, every duelist at the tables.
    if '_totals' not in d:
        cards = {c for st in d['starters'] for c in st['main'] + st['extra']}
        cards |= {c['id'] for p in d['products'].values() for c in p}
        cards |= {c for side in d['sides'].values() for c in side['fixed']} | {c['id'] for side in d['sides'].values() for c in side['cards']}
        # Duelists: every portrait at the tables, each look of a character its own entry (2026-12-02).
        d['_totals'] = dict(cards=len(cards), duelists=len({d['decks'][o]['portrait'] for t in d['tables'] for o in t['opponents'] if d['decks'].get(o, {}).get('portrait')}))
    out['totals'] = d['_totals']
    out['presets'] = PRESETS  # the run settings (2026-12-07)
    out['shopPrices'] = SHOP_PRICES
    out['eras'] = ERAS
    out['startBoosters'] = START_BOOSTERS
    out['variants'] = variants()
    # The focus wheel shows each focus as its rarest card; the table panel shows each opponent's deck score.
    if '_faces' not in d:
        rank = lambda c: RARITY_ORDER.index(c['r']) if c.get('r') in RARITY_ORDER else 0
        d['_faces'] = {}
        for bid, ch in d['boosters'].items():
            prod = d['products'].get(ch['pack'], [])
            for f in ch['focus']:
                sheet = [c for c in prod if f['sheet'] in c.get('s', [])] or prod
                if sheet:
                    d['_faces'][f'{bid}:{f["id"]}'] = max(sheet, key=lambda c: (rank(c), power(c['id'])))['id']
        d['_scores'] = {k: deck_score(v) for k, v in d['decks'].items()}
        d['_speed_scores'] = {k: deck_score(speed_deck(k)) for k in d['decks']}
    import mode_overrides  # the planner's wheel cards (2026-11-29)
    out['faces'] = {**d['_faces'], **mode_overrides.section('faces').get('focus', {})}
    out['starterFaces'] = mode_overrides.section('faces').get('starters', {})
    out['relics'] = {k: opponent_relic('gauntlet', k) for k in d['decks']}  # shown in runs with relics
    out['banners'] = mode_overrides.section('banners')  # the planner's table banners
    out['scores'] = d['_scores']
    out['speedScores'] = d['_speed_scores']
    return out


# ---- Collection (user, 2026-12-01: "cards discovered and duelists discovered should lead you to a list of the
# collected and missing cards/duelists ... for cards which table and product/focus you can get it") ----
def card_sources():
    """Where a run can get each card: {card id: [[table id, focus/pool label], ...]}. Booster tables (core and elite)
    give their set's shared cards, a card on a focus sheet under that focus (else in any focus); side tables give their
    reward pool; the starter decks give their own cards (table id '')."""
    d = data()
    if '_sources' in d:
        return d['_sources']
    out = {}

    def add(cid, tid, label):
        row = [tid, label]
        lst = out.setdefault(int(cid), [])
        if row not in lst:
            lst.append(row)
    for st in d['starters']:
        for cid in st['main'] + st['extra']:
            add(cid, '', f"Starter: {st['label']}")
    for t in d['tables']:
        r = t.get('reward') or {}
        if r.get('kind') in ('booster', 'elite'):
            ch = d['boosters'].get(r.get('choice'))
            if not ch:
                continue
            focus = {f['sheet']: f['label'] for f in ch['focus']}
            for c in d['products'].get(ch['pack'], []):
                if not c.get('shared'):
                    continue
                named = [focus[x] for x in c.get('s', []) if x in focus]
                add(c['id'], t['id'], 'Focus: ' + ', '.join(named) if named else 'Any focus')
            for j in ch.get('jackpots', []):
                for cid in j['cards']:
                    add(cid, t['id'], 'Rare jackpot')
        elif r.get('kind') == 'side':
            side = d['sides'].get(r.get('pool'))
            if not side:
                continue
            for cid in side['fixed']:
                add(cid, t['id'], f"Reward: {side['label']} (fixed)")
            for c in side['cards']:
                add(c['id'], t['id'], f"Reward: {side['label']}")
    d['_sources'] = out
    return out


def collection(s):
    """The lists: every card a run can add (the start screen's total), the ones owned, and the duelists found. Where a
    card comes from is asked per card (sources), the whole map is too large to send."""
    return dict(cards=sorted(card_sources()), discovered=sorted(set(s['archive']['discovered'])), met=list(s['archive']['met_icons']),
                rarity=dict(s['archive'].get('rarity') or {}))


def sources(cid):
    try:
        return card_sources().get(int(cid), [])
    except (TypeError, ValueError):
        raise ValueError('Unknown card.')


ACTIONS = {
    'state': lambda s, v: None,
    'collection': lambda s, v: collection(s),
    'deck-edit': lambda s, v: deck_edit_info(v),
    'deck-edit-save': lambda s, v: save_deck_edit(v),
    'deck-edit-reset': lambda s, v: reset_deck_edit(v),
    'deck-speed-save': lambda s, v: save_speed_edit(v),
    'deck-speed-reset': lambda s, v: reset_speed_edit(v),
    'sources': lambda s, v: sources(v),
    'new': lambda s, v: new_run(s, v),
    'portrait': lambda s, v: set_portrait(s, v),
    'slot': lambda s, v: set_slot(s, v or {}),
    'name': lambda s, v: set_name(s, v),
    'starter': lambda s, v: choose_starter(s, v),
    'start-focus': lambda s, v: choose_start_focus(s, v),
    'opening-seen': lambda s, v: opening_seen(s),
    'staple': lambda s, v: choose_staple(s, v),
    'shop-protect': lambda s, v: shop_protect(s, v),
    'shop-buy': lambda s, v: shop_buy(s, v),
    'shop-spin': lambda s, v: shop_spin(s),
    'shop-done': lambda s, v: shop_done(s),
    'deck': lambda s, v: save_deck(s, v),
    'draw': lambda s, v: draw(s, v),
    'begin': lambda s, v: begin(s, v),
    'finish': lambda s, v: finish(s, int(v.get('winner', -1)), v.get('lp'), v.get('played'), v.get('events'), v.get('first')) if isinstance(v, dict) else finish(s, int(v)),
    'focus': lambda s, v: choose_focus(s, v),
    'keep': lambda s, v: keep_cards(s, v),
    'retire': lambda s, v: retire_cards(s, v),
    'abandon': lambda s, v: abandon(s),
    'product': lambda s, v: product_info(v),
    'product-save': lambda s, v: save_product(v),
    'product-reset': lambda s, v: reset_product(v),
}


def dispatch(action, value):
    """gauntlet-<action> from the client. Returns {gauntlet: view, result}; 'static' returns the content instead."""
    if action == 'static':
        return dict(result=static())
    if action not in ACTIONS:
        raise ValueError('Unknown Gauntlet action.')
    s = load()
    result = ACTIONS[action](s, value)
    if action not in ('state', 'collection', 'sources', 'deck-edit', 'product'):
        save(s)
    keep = ('draw', 'begin', 'finish', 'shop-spin', 'shop-done', 'collection', 'sources', 'deck-edit', 'deck-edit-save', 'deck-edit-reset', 'deck-speed-save', 'deck-speed-reset', 'product', 'product-save', 'product-reset')
    return dict(gauntlet=view(s), result=result if action in keep else None)
