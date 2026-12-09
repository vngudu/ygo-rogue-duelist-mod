"""Planner changes to the extra modes (user, 2026-11-29: "prepare the planner to be able to make changes for assigned
relics, decks, speed decks, representative cards for packs/focus for the wheel ... background ... menu cards").

data/mode-overrides.json is written by the campaign planner (tools/campaign_planner, Modes view) and read here; the
generated files stay as they are, a change here wins over them:
  relics       {mode: {key: relic or ""}}  mode: gauntlet (deck id), table-one ("format:character"), draft-night
               ("cube:duelist"), portraits (icon id). "" means no relic. Defaults: data/mode-relics.json.
  decks        {mode: {key: {main, extra}}}  a duelist's deck.
  speed        {mode: {key: [main]}}         a duelist's 20-card speed deck (defaults: data/speed-decks.json).
  names        {mode: {key: deck name}}      a deck's name.
  faces        {starters: {starter id: card}, focus: {"booster:focus": card}}  the wheels' cards.
  menu         {gauntlet|tableone|draftnight|tcg-expansion|tcg-achievements: card}  the menu card (its art crop: tools/generate_art_crops.py).
  backgrounds  {gauntlet|tableone|draftnight: image path under assets/}  the mode screens' background.
  banners      {table id: image path under assets/}  a Gauntlet table's product banner.
  starters     {starter id: {label, text, main, extra, reserve, base}}  a Gauntlet starter pool (2026-12-04): changed
               fields replace the game's; an id the game does not have is a new starter copied from "base" (its
               card slots and preferences), offered like the others.
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
MODES = ('gauntlet', 'table-one', 'draft-night')
_over = None
_relics = None


def load():
    global _over
    if _over is None:
        f = HERE / 'data/mode-overrides.json'
        try:
            _over = json.loads(f.read_text(encoding='utf8')) if f.exists() else {}
        except ValueError:
            _over = {}
    return _over


def section(name, mode=None):
    s = load().get(name) or {}
    return (s.get(mode) or {}) if mode else s


def assigned_relics():
    global _relics
    if _relics is None:
        f = HERE / 'data/mode-relics.json'
        _relics = json.loads(f.read_text(encoding='utf8')) if f.exists() else {}
    return _relics


def relic(mode, key):
    """The duelist's relic (planner change first, then data/mode-relics.json), None for none."""
    over = section('relics', mode)
    if str(key) in over:
        return over[str(key)] or None
    return (assigned_relics().get(mode) or {}).get(str(key))


def deck(mode, key, d):
    """d with the planner's deck and name, if any (a copy; d itself is not changed)."""
    key = str(key)
    new, name = section('decks', mode).get(key), section('names', mode).get(key)
    if not new and not name:
        return d
    out = dict(d)
    if new:
        out['main'], out['extra'] = list(new.get('main', d['main'])), list(new.get('extra', d['extra']))
    if name:
        out['name' if mode == 'gauntlet' else 'deck'] = name
    return out


def speed(mode, key):
    got = section('speed', mode).get(str(key))
    return list(got) if got else None


def apply_decks(mode, rows, key_of):
    """Replaces the rows (a list of decks, or a {key: deck} dict) with their planner versions in place."""
    if not section('decks', mode) and not section('names', mode):
        return
    if isinstance(rows, dict):
        for k in list(rows):
            rows[k] = deck(mode, key_of(k, rows[k]), rows[k])
    else:
        for i, r in enumerate(rows):
            rows[i] = deck(mode, key_of(i, r), r)


STARTER_FIELDS = ('label', 'text', 'main', 'extra', 'reserve')


def apply_starters(starters):
    """The Gauntlet starters with the planner's edits and new starters (a new list; see "starters" above)."""
    over = section('starters')
    if not over:
        return starters
    by_id = {s['id']: s for s in starters}
    out = []
    for s in starters:
        o = over.get(s['id']) or {}
        out.append({**s, **{k: o[k] for k in STARTER_FIELDS if k in o}} if o else s)
    for sid, o in over.items():
        base = by_id.get(o.get('base')) if sid not in by_id else None
        if base and o.get('main'):
            out.append({**base, 'id': sid, **{k: o[k] for k in STARTER_FIELDS if k in o}})
    for s in out:
        s['main'], s['extra'] = [int(c) for c in s['main']], [int(c) for c in s.get('extra', [])]
        s['reserve'] = max(0, min(80, int(s.get('reserve', 30))))
    return out


def client():
    """What the browser needs before any mode starts (content.json modeArt): menu cards and backgrounds."""
    return dict(menu=section('menu'), backgrounds=section('backgrounds'))
