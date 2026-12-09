"""Text fixes for the imported Locals Gauntlet decks (2026-12-07 typo pass).

The source data names many later decks "<product> - <deck id>", where the id is a run-together word with a stray set
letter ("Chaos Impact - Gladc", "Magical Hero - Darkmagc"), and has a few misspelt duelist names. import_gauntlet.py runs
fix() on every import; `python tools/gauntlet_text_fixes.py` applies it to data/gauntlet.json in place."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Deck id (title-cased, as the source writes it after " - ") -> readable archetype name.
DECK_NAMES = dict(
    Abc='ABC', Abck='ABC', Abyssactor='Abyss Actor', Accesscode='Access Code Talker', Ancient='Ancient Gear',
    Anciente='Ancient Gear', Ancientw='Ancient Warriors', Angelrose='Rose Angels', Appliancer='Appliancers',
    Arcdragon='Odd-Eyes Arc', Arcspell='Arc Spells', Arcsupreme='Supreme Arc', Arrivale='Arrival Cyberse',
    Assaultd='Assault Mode', Battlesdino='Dinosaurs', Battleshero='HERO', Battleslightsworn='Lightsworn',
    Blue='Blue-Eyes', Blueeyesc='Blue-Eyes Chaos', Breaksword='Break Sword', Chaose='Chaos', Codef='Code Talker',
    Cyberangel='Cyber Angels', Cyberdragon='Cyber Dragon', Cyberfusion='Cyber Fusion', Cyberh='Cyber Dragon',
    Cybernova='Cyber Nova', Darklord='Darklords', Darkmagc='Dark Magician', Darkmagician='Dark Magician', Ddd='D/D/D',
    Dddpendulum='D/D Pendulum', Dddsynchro='D/D Synchro', Destiny='Destiny HERO', Dinoaggro='Dino Aggro',
    Dinosaur='Dinosaurs', Dinowrest='Dinowrestlers', Dinowresthunt='Dinowrestler Hunt', Dragonmaide='Dragonmaid',
    Dream='Dream Mirror', Dreamc='Dream Mirror', Evilh='Evil HERO', Eye='Eyes Restrict', Fairy='Fairies',
    Firefist='Fire Fist', Firefistritual='Fire Fist Ritual', Fortunel='Fortune Ladies', Fossil='Fossil Fusion',
    Gadget='Gadgets', Gadgetr='Gadgets', Gladc='Gladiator Beasts', Goukif='Gouki', Grave='Gravekeepers',
    Harpie='Harpie Ladies', Hero='HERO', Heroc='HERO', Ignister='@Ignister', Infini='Infinitrack', Joker='Jokers',
    Jurracc='Jurrac', Karakurig='Karakuri', Linkex='Link Extra', Linkrescue='Link Rescue', Linkwarrior='Link Warriors',
    Machinag='Machina', Magician='Magicians', Magnet='Magnet Warriors', Marincessc='Marincess', Maya='Mayakashi',
    Mayad='Mayakashi', Mekk='Mekk-Knights', Movieblue='Blue-Eyes Movie', Moviecubic='Cubic', Neph='Nephthys',
    Ninja='Ninjas', Ocean='Ocean Warriors', Orcustd='Orcust', Paleo='Paleozoic', Pendulummage='Pendulum Mages',
    Plunder='Plunder Patroll', Plundere='Plunder Patroll', Prank='Prank-Kids', Predafusion='Predaplant Fusion',
    Puppetr='Puppets', Quantd='Quantum', Raid='Raidraptor', Redeyes='Red-Eyes', Redeyesledu='Red-Eyes Legacy',
    Resonator='Resonators', Rokketfusion='Rokket Fusion', Rokketsynchro='Rokket Synchro', Rose='Roses',
    Sacred='Sacred Beasts', Shaddollg='Shaddoll', Silent='Silent Swordsman', Skull='Skull Servants', Sky='Sky Striker',
    Spellsea='Sea Spells', Spyralcotd='SPYRAL', Subterrorcotd='Subterror', Supreme='Supreme King', Synchronc='Synchron',
    Tenyic='Tenyi', Toone='Toons', Valk='Valkyries', Vision='Vision HERO', Warrior='Warriors', Warriorsea='Sea Warriors',
    Wasp='Battlewasp', Witch='Witchcrafter')

CHARACTERS = {'DMShane Jordan': 'Shane Jordan', 'Corw Hogan': 'Crow Hogan', 'WIlla Mette': 'Willa Mette',
              'Jean-Michel Rogret': 'Jean-Michel Roger', 'Truemen': 'Trueman', 'Rolf (Possessed': 'Rolf (Possessed)'}


def fix(decks):
    """Fixes deck names and duelist names in place; returns how many fields changed."""
    n = 0
    for d in decks.values():
        name = d.get('name', '')
        if ' - ' in name:
            head, tail = name.rsplit(' - ', 1)
            if tail.lower() == d.get('concept') and tail in DECK_NAMES:
                d['name'] = f'{head} - {DECK_NAMES[tail]}'
                n += 1
        if d.get('character') in CHARACTERS:
            d['character'] = CHARACTERS[d['character']]
            n += 1
    return n


if __name__ == '__main__':
    p = ROOT / 'data/gauntlet.json'
    g = json.loads(p.read_text(encoding='utf8'))
    print('fixed', fix(g['decks']), 'fields')
    p.write_text(json.dumps(g, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
