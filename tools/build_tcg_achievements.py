"""TCG achievements (user, 2026-12-02/03: "our additional cosmetics should be unlockable by our modes ... I would also like to
make the additional starter icons unlockable. Only available would be Vagabond and Vagabonda. Now find an achievement
for each item. List them in a "TCG achievements" menu").

Writes data/tcg-achievements.json: one achievement per cosmetic of this mod, each unlocking exactly that item.
  Fields (the EDOPro skins and Master Duel fields, assets/personal/skins), card sleeves (assets/personal/sleeves) and
  most coins (assets/personal/coins): one per Locals Gauntlet table, in table order. Fields go to the 75 elite tables,
  the 19 structure / starter / tournament deck tables and 13 core booster tables spread over the levels (classic EDOPro
  looks first, Master Duel fields later); coins to 23 more core booster tables; sleeves to every other table.
  The last coins: Gauntlet run feats (a won run, a Speed run, an LP carry-over run, a run without a loss, a relic run).
  Portraits (data/gauntlet-icons.json, all but Vagabond and Vagabonda, which stay free): Table One (per format: wins and
  streaks), Draft Night (per cube: a won duel, a streak, a clear; and cube clears in all), Gauntlet cards owned (every
  500) and duelists found (spread up to all of them).
  UI themes (android/web/ui-theme.js; TCG Expansion stays free): Table One and Draft Night records, Custom for a won
  run in all three modes.
  Songs (assets/personal/music, tools/import_duelist_world_music.py): win milestones in each mode, see "Songs" below.
tcg_achievements.py checks the conditions against the modes' saves.

    python -B tools/build_tcg_achievements.py
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
FREE_ICONS = ['v-vagabond', 'v-vagabonda']
# The Classic Playmat is unlocked from the start and starred (user, 2026-12-08): its achievement (Table 75-I) is dropped,
# every other item keeps its place.
FREE_FIELDS = ['md-classic-playmat']
THEMES = [('original', 'Original'), ('millennium', 'Millennium'), ('shadow', 'Shadow Realm'), ('kaiba', 'Kaiba Corp'), ('custom', 'Custom')]


def read(p):
    return json.loads((ROOT / p).read_text(encoding='utf-8-sig'))


def spread(items, n):
    """n items of a list, evenly spread (keeps order)."""
    if n >= len(items):
        return list(items)
    return [items[round(i * (len(items) - 1) / max(1, n - 1))] for i in range(n)]


def main():
    import tempfile
    import storage
    storage.ROOT = Path(tempfile.mkdtemp())
    import gauntlet as G
    import table_one as T1
    import draft_night as DN
    skins = read('assets/personal/skins/index.json')['skins']
    fields = [s['id'] for s in skins if not s['id'].startswith('md-')] + [s['id'] for s in skins if s['id'].startswith('md-')]
    names = {s['id']: s.get('name', s['id']) for s in skins}
    sleeves = read('assets/personal/sleeves/index.json')
    sleeves = sleeves if isinstance(sleeves, list) else next(v for v in sleeves.values() if isinstance(v, list))
    coins = read('assets/personal/coins/index.json')
    coins = coins if isinstance(coins, list) else next(v for v in coins.values() if isinstance(v, list))
    icons = [i for i in read('data/gauntlet-icons.json')['icons'] if i['id'] not in FREE_ICONS]
    out = []

    def add(aid, group, title, cond, kind, item, name):
        out.append(dict(id=aid, group=group, title=title, cond=cond, item=dict(kind=kind, id=item, name=name)))

    # ---- Gauntlet tables: fields, coins, sleeves ----
    chain = G.chain()
    elite = [t for t in chain if t['type'] == 'elite']
    decks = [t for t in chain if t['type'] in ('structureDeck', 'starterDeck', 'tournamentPack')]
    core = [t for t in chain if t['type'] == 'coreBooster']
    core_fields = spread(core, len(fields) - len(elite) - len(decks))
    rest = [t for t in core if t not in core_fields]
    run_coins = 5
    core_coins = spread(rest, len(coins) - run_coins)
    kind_of = {}
    for t in elite + decks + core_fields:
        kind_of[t['id']] = 'field'
    for t in core_coins:
        kind_of[t['id']] = 'coin'
    pools = {'field': iter(fields), 'coin': iter(coins), 'sleeve': iter(sleeves)}
    for t in chain:
        k = kind_of.get(t['id'], 'sleeve')
        item = next(pools[k])
        iid, iname = (item, names.get(item, item)) if k == 'field' else (item['id'], item.get('name', item['id']))
        add(f"table:{t['id']}", f"Gauntlet · Level {t['level']}", f"Clear {t['label']} · {t['product']}", dict(type='table', table=t['id']), k, iid, iname)
    left_coins = list(pools['coin'])
    feats = [('win', 'Win a Gauntlet run'), ('speed', 'Win a Gauntlet Speed run'), ('carry', 'Win a Gauntlet run with LP carry-over'),
             ('flawless', 'Win a Gauntlet run without a single loss'), ('relic', 'Win a Gauntlet run with a relic active')]
    for (feat, title), c in zip(feats, left_coins):
        add(f'gauntlet:{feat}', 'Gauntlet · Runs', title, dict(type='gauntlet_feat', feat=feat), 'coin', c['id'], c.get('name', c['id']))
    assert not list(pools['field']) and not list(pools['sleeve']) and len(left_coins) == run_coins, 'every item placed once'

    # ---- Portraits ----
    icons_left = iter(icons)
    formats = [f for f in T1.data()['formats']]
    for f in formats:
        for n in (1, 5, 15, 30):
            ic = next(icons_left)
            add(f"t1:{f['id']}:wins:{n}", f"Table One · {f['name']}", f"{f['name']}: win {n} duel{'s' if n > 1 else ''}", dict(type='t1_wins', format=f['id'], n=n), 'icon', ic['id'], ic.get('name', ic['id']))
        for n in (3, 6, 10):
            ic = next(icons_left)
            add(f"t1:{f['id']}:streak:{n}", f"Table One · {f['name']}", f"{f['name']}: hold the table for {n} duels in a row", dict(type='t1_streak', format=f['id'], n=n), 'icon', ic['id'], ic.get('name', ic['id']))
    cubes = DN.data()['cubes']
    for c in cubes:
        name = c.get('name', c['id'])
        for key, title, cond in (('win', f'{name}: win a duel', dict(type='dn_wins', cube=c['id'], n=1)),
                                 ('streak', f'{name}: win 3 duels in one draft', dict(type='dn_streak', cube=c['id'], n=3)),
                                 ('clear', f'{name}: beat every duelist of the cube', dict(type='dn_clear', cube=c['id']))):
            ic = next(icons_left)
            add(f"dn:{c['id']}:{key}", f'Draft Night · {name}', title, cond, 'icon', ic['id'], ic.get('name', ic['id']))
    for n in (3, 7):
        ic = next(icons_left)
        add(f'dn:clears:{n}', 'Draft Night · All cubes', f'Clear {n} Draft Night cubes', dict(type='dn_clears', n=n), 'icon', ic['id'], ic.get('name', ic['id']))
    total_cards = G.static()['totals']['cards']
    steps = list(range(500, total_cards, 500)) + [total_cards]
    for n in steps:
        ic = next(icons_left)
        add(f'cards:{n}', 'Gauntlet · Collection', f'Own {n:,} Gauntlet cards' if n < total_cards else 'Own every Gauntlet card', dict(type='cards', n=n), 'icon', ic['id'], ic.get('name', ic['id']))
    rest_icons = list(icons_left)
    total_duelists = G.static()['totals']['duelists']
    for i, ic in enumerate(rest_icons, 1):
        n = round(total_duelists * i / len(rest_icons))
        add(f'duelists:{n}', 'Gauntlet · Duelists', f'Find {n:,} Gauntlet duelists' if n < total_duelists else 'Find every Gauntlet duelist', dict(type='duelists', n=n), 'icon', ic['id'], ic.get('name', ic['id']))

    # ---- UI themes ----
    theme_conds = {
        'original': ('Win a Table One duel', dict(type='t1_any_wins', n=1)),
        'millennium': ('Clear a Draft Night cube', dict(type='dn_clears', n=1)),
        'shadow': ('Hold a Table One table for 10 duels in a row', dict(type='t1_any_streak', n=10)),
        'kaiba': ('Win a Table One duel in every format', dict(type='t1_all_formats')),
        'custom': ('Win a Gauntlet run, clear a Draft Night cube and hold a Table One table for 5 duels', dict(type='all_modes')),
    }
    for tid, tname in THEMES:
        title, cond = theme_conds[tid]
        add(f'theme:{tid}', 'UI themes', title, cond, 'theme', tid, tname)

    # ---- Songs (user, 2026-12-06: the personal duel music is unlockable "as achievements through our game") ----
    # Each mode deals out the songs of its own games, one per win milestone on a rising curve: the Gauntlet (duelists
    # beaten) Duelists of the Roses and Tag Force 5, Table One (duels won in all formats) The Sacred Cards, Reshef of
    # Destruction and EDOPro, Draft Night (duels won in all cubes) Forbidden Memories, Link Evolution and 7 Trials.
    music = ROOT / 'assets/personal/music/index.json'
    songs = json.loads(music.read_text(encoding='utf-8'))['tracks'] if music.exists() else []
    by_game = lambda *games: [t for g in games for t in songs if t['game'] == g]

    def milestones(count, top):
        steps, last = [], 0
        for i in range(1, count + 1):
            last = max(last + 1, round(1 + (top - 1) * (i / count) ** 1.6))
            steps.append(last)
        return steps
    for mode, group, games, top, cond, title in (
            ('gauntlet', 'Songs · Gauntlet', ('Duelists of the Roses', 'Tag Force 5'), total_duelists, 'beaten',
             lambda n: f'Beat {n:,} Gauntlet duelist{"s" if n > 1 else ""}' if n < total_duelists else 'Beat every Gauntlet duelist'),
            ('t1', 'Songs · Table One', ('The Sacred Cards', 'Reshef of Destruction', 'EDOPro'), 500, 't1_any_wins',
             lambda n: f'Win {n:,} Table One duel{"s" if n > 1 else ""}'),
            ('dn', 'Songs · Draft Night', ('Forbidden Memories', 'Link Evolution', '7 Trials to Glory'), 400, 'dn_any_wins',
             lambda n: f'Win {n:,} Draft Night duel{"s" if n > 1 else ""}')):
        rows = by_game(*games)
        for t, n in zip(rows, milestones(len(rows), top)):
            add(f'song:{mode}:{n}', group, title(n), dict(type=cond, n=n), 'music', t['id'], f"{t['game']} · {t['title']}")

    ids = [a['id'] for a in out]
    assert len(ids) == len(set(ids)), 'achievement ids are unique'
    items = [(a['item']['kind'], a['item']['id']) for a in out]
    assert len(items) == len(set(items)), 'one achievement per item'
    data = {'_note': 'Generated by tools/build_tcg_achievements.py: one TCG achievement per cosmetic of this mod.',
            'free': {'icon': FREE_ICONS, 'theme': ['tcg'], 'field': FREE_FIELDS},
            'achievements': [a for a in out if not (a['item']['kind'] == 'field' and a['item']['id'] in FREE_FIELDS)]}
    (ROOT / 'data/tcg-achievements.json').write_text(json.dumps(data, ensure_ascii=False, indent=0) + '\n', encoding='utf8')
    from collections import Counter
    print(len(out), 'achievements:', dict(Counter(a['item']['kind'] for a in out)))


if __name__ == '__main__':
    main()
