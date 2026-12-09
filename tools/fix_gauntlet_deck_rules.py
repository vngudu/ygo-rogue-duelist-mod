"""Fixes the Gauntlet opponent decks that broke the deck rules (user, 2026-12-02: "fix the decks, that break the
rules"; found by the Collection's deck editor, gauntlet.py deck_edit_problems). Written as planner deck overrides
(data/mode-overrides.json "decks" > "gauntlet"), so a new import of the Gauntlet data keeps them.

  Fusion Monsters kept in the Main Deck move to the Extra Deck (it holds at most 3 copies); the freed Main Deck slots
  take a third copy of the deck's own Fusion Materials or theme cards.
  A fourth copy goes; the slot it leaves takes a theme card.
  Their Speed run decks are rebuilt from the fixed lists (planner "speed" overrides).

Run again after a Gauntlet import: decks already fixed (or overridden) are left as they are.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

# deck id -> (cards moved Main -> Extra, cards removed from the Main Deck, cards added to the Main Deck), by name
FIXES = {
    'mrd-clown-school': (['Empress Judge'] * 2, [], ['Crass Clown', 'Dream Clown']),
    'tp2-ritual-tradition': (['Warrior of Tradition'] * 2, [], ['Sonic Maid', 'Beautiful Headhuntress']),
    'lon-elf-pair': ([], ['Gemini Elf'], []),
    'sdj-red-eyes': (['Thousand Dragon'] * 2, [], ['Baby Dragon', 'Time Wizard']),
    'sdj-warrior': (['Flame Swordsman'] * 2, [], ['Flame Manipulator', 'Masaki the Legendary Swordsman']),
    'nech-row-1001': ([], ['Polymerization'], ['Fluffal Dog']),
    'nech-row-1006': ([], ['Polymerization'], ['Fluffal Dog']),
    'shvi-row-1115': ([], ['Polymerization'], ['Lunalight Blue Cat']),
    'shvi-row-1120': ([], ['Polymerization'], ['Lunalight Blue Cat']),
}


def main():
    import tempfile
    import storage
    storage.ROOT = Path(tempfile.mkdtemp())  # no player deck edits in the way
    import gauntlet as G
    path = ROOT / 'data/mode-overrides.json'
    over = json.loads(path.read_text(encoding='utf8'))
    decks = over.setdefault('decks', {}).setdefault('gauntlet', {})
    for key, (move, drop, add) in FIXES.items():
        d = G.data()['decks'][key]
        if key in decks:
            print(key, 'already overridden, left as it is')
            continue
        main, extra = list(d['main']), list(d['extra'])
        by_name = {G.card_name(c): c for c in main + extra}
        for n in move:
            c = by_name[n]
            main.remove(c)
            extra.append(c)
        for n in drop:
            main.remove(by_name[n])
        for n in add:
            main.append(by_name[n])
        problems = G.deck_edit_problems(key, dict(main=main, extra=extra))
        if problems:
            raise SystemExit(f'{key}: still {problems}')
        decks[key] = dict(main=main, extra=extra)
        print(key, 'fixed:', f'{len(main)} Main, {len(extra)} Extra')
    # Their 20-card Speed run decks (data/speed-decks.json was built from the old lists): rebuilt from the fixed ones.
    speed = over.setdefault('speed', {}).setdefault('gauntlet', {})
    for key in FIXES:
        if key not in speed:
            speed[key] = G.reduce_deck(decks[key]['main'])
            print(key, 'speed deck rebuilt')
    path.write_text(json.dumps(over, ensure_ascii=False, indent=1) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
