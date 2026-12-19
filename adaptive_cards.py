"""Adaptive offers for the TCG modes (user, 2026-12-18: "Build an adaptive Shop and add a setting, also use similar in
draft night"; the idea and its numbers follow the All-in-One mod's Adaptive Shop, written anew here).

A profile of the player's cards (their deck, else their pool; in Draft Night the cards picked so far) scores how well
another card fits it, the highest reason counting:
  5    named in quotes in the text of one of your cards
  4    shares an archetype that appears at least twice among your cards
  3    related by text (relic_affinity: the card names one of yours, or an archetype yours belong to)
  2    you already have it
  1.5  a monster of a Type that a good share of your monsters have (at least 3, and 40% of them)
A level (off, light, balanced, strong; Draft Night also maximum) sets how often a random pick that does not fit is swapped for one that does,
drawn by score among the same candidates. The swaps roll on their own random stream keyed by the offer, so with the
level off every pull is exactly what it was, and an offer is the same after a reload.
"""
import math, random, re
from collections import Counter

LEVELS = ('off', 'light', 'balanced', 'strong')
DRAFT_LEVELS = LEVELS + ('max',)  # Draft Night has a fifth, Maximum (user, 2026-12-19: "add more choices")
DEFAULT = 'balanced'
# Chance to swap a non-fitting pick: single cards (shop, staple wheel, side rewards) and booster slots.
RATES = dict(off=(0, 0), light=(.33, .35), balanced=(.85, .79), strong=(1.0, .93))
# Draft Night swaps less: an offer of fitting cards only would leave nothing to decide.
# (chance, candidates): the swap draws from that many same-kind cards of the nearest strength.
DRAFT_RATES = dict(off=(0, 8), light=(.2, 8), balanced=(.4, 8), strong=(.7, 12), max=(1.0, 24))
QUOTED = re.compile(r'["“”]([^"“”]{2,60})["“”]')


def level(value, levels=LEVELS):
    return value if value in levels else 'off'


def _cards():
    import gauntlet
    return gauntlet._card


def _setcodes(c):
    data = c.get('data') if isinstance(c.get('data'), dict) else {}
    return {int(x) & 0xfff for x in data.get('setcodes') or [] if int(x)}


def _monster(c):
    return 'Monster' in str(c.get('type') or '')


class Profile:
    def __init__(self, ids, card=None):
        card = card or _cards()
        ids = [int(c) for c in ids if c]
        self.owned = set(ids)
        recs = [r for r in (card(c) for c in set(ids)) if r]
        self.named = {q.strip().lower() for r in recs for q in QUOTED.findall(r.get('desc') or '')}
        sets = Counter()
        for c in ids:
            r = card(c)
            if r:
                sets.update(_setcodes(r))
        self.sets = {k for k, n in sets.items() if n >= 2}
        races = Counter(str(r.get('race')) for c in ids for r in [card(c)] if r and _monster(r))
        monsters = sum(races.values())
        need = max(3, math.ceil(monsters * .4))
        self.races = {k for k, n in races.items() if n >= need}
        self.related = set()
        try:
            import relic_affinity
            self.related = relic_affinity.related_ids(Counter(ids))
            self.canon = relic_affinity.canonical_id
        except Exception:
            self.canon = lambda x: x
        self.card = card

    def __bool__(self):
        return bool(self.owned)

    def score(self, cid):
        cid = int(cid)
        r = self.card(cid)
        if not r:
            return 2 if cid in self.owned else 0
        if str(r.get('name') or '').strip().lower() in self.named:
            return 5
        if _setcodes(r) & self.sets:
            return 4
        if self.canon(cid) in self.related:
            return 3
        if cid in self.owned:
            return 2
        if _monster(r) and str(r.get('race')) in self.races:
            return 1.5
        return 0


def swap(profile, picked, candidates, rate, key, cid=lambda c: c):
    """One adaptive slot: `picked` stays when it fits or the roll fails; else a fitting candidate, drawn by score.
    `cid` reads a card id from a candidate. Returns the candidate to use."""
    if not profile or rate <= 0 or profile.score(cid(picked)) > 0:
        return picked
    r = random.Random(repr(key))
    if r.random() >= rate:
        return picked
    fits = [(c, profile.score(cid(c))) for c in candidates]
    fits = [(c, s) for c, s in fits if s > 0]
    if not fits:
        return picked
    x = r.random() * sum(s for _, s in fits)
    for c, s in fits:
        x -= s
        if x < 0:
            return c
    return fits[-1][0]
