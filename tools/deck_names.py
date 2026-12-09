"""Deck names for Draft Night's opponents, whose Master Duel mod data has only a note on how each deck was adapted
("Cube-only adaptation, not a canonical deck").

deck_theme: the deck's theme from its own cards: its archetype when enough of its cards share one (strings.conf
!setname, like "Dark World" or "Destiny HERO"), else its main Monster type (with the Attribute most of those monsters
have), else its main Attribute.
creative_name (user, 2026-11-29: "get creative with the deck names, similar to gauntlet and table one"): a title in the
style of those modes, "<signature card>: <subtitle>" like Table One ("Gravekeeper's Servant: The Unbroken Oath") or a
Gauntlet-like title from the theme ("No Rest beneath the Soil", "Shaddoll Requiem").
"""
import hashlib
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
_SETNAMES = None
# strings.conf names that are word parts ("roid" for Vehicroid and friends): the archetype's usual name.
FIX = {'tellarknight': 'Tellarknight', 'roid': 'Roid', 'lswarm': 'Steelswarm', 'Qli': 'Qliphort', 'Abyss-': 'Mermail'}


def setnames():
    global _SETNAMES
    if _SETNAMES is None:
        _SETNAMES = {}
        for line in (ROOT / 'runtime/config/strings.conf').read_text(encoding='utf8', errors='replace').splitlines():
            if line.startswith('!setname '):
                parts = line.split(' ', 2)
                if len(parts) == 3:
                    try:
                        _SETNAMES[int(parts[1], 16)] = parts[2].split('|')[0].strip()
                    except ValueError:
                        pass
    return _SETNAMES


def deck_theme(cards, card):
    """('arch', [names]), ('race', race, attribute or ''), ('attr', attribute) or ('trick',).
    cards: the deck's passcodes (Main and Extra, with copies); card(id): the card record (name, race, attribute, data)."""
    names, exact, base = setnames(), Counter(), Counter()
    for cid in cards:
        c = card(cid)
        codes = {s & 0xffff for s in ((c or {}).get('data') or {}).get('setcodes') or [] if s}
        for s in codes:
            if s in names:
                exact[s] += 1
            if (s & 0xfff) in names:
                base[s & 0xfff] += 1
    arch = []
    for b, n in base.most_common():
        if n < max(6, len(cards) * 0.15):
            break
        # The sub-archetype when it holds most of the family ("Destiny HERO" over "HERO").
        sub = max((s for s in exact if s & 0xfff == b and s != b), key=lambda s: exact[s], default=None)
        name = names[sub] if sub is not None and exact[sub] >= n * 0.8 else names[b]
        if name not in arch:
            arch.append(name)
        if len(arch) == 2 or n < base.most_common(1)[0][1] * 0.6:
            break
    arch = [FIX.get(a, a) for a in arch]
    arch = [a for i, a in enumerate(arch) if a not in arch[:i]]
    if arch:
        return ('arch', arch[:2])
    mons = [c for c in map(card, cards) if c and (c.get('data') or {}).get('type', 0) & 1]
    if not mons:
        return ('trick',)
    race, n = Counter(c['race'] for c in mons if c.get('race')).most_common(1)[0]
    attrs = Counter(c.get('attribute') for c in mons if c.get('race') == race and c.get('attribute'))
    if n >= len(mons) * 0.4:
        a, k = attrs.most_common(1)[0] if attrs else ('', 0)
        return ('race', race, a if k >= n * 0.7 else '')
    if n >= len(mons) * 0.25:
        return ('race', race, '')
    return ('attr', Counter(c.get('attribute') for c in mons if c.get('attribute')).most_common(1)[0][0])


SUBTITLES = [
    'The Midnight Bargain', 'A Crown of Ashes', 'The Unbroken Oath', 'No Quarter Given', 'The Last Draw',
    'Echoes of the Arena', 'A Debt Repaid', 'The Long Night', 'Against the Tide', 'A Promise Kept', 'The Final Gambit',
    'Before the Storm', 'Under a Broken Moon', 'The Price of Victory', 'One More Turn', 'The Hollow Throne',
    'Where Legends Rest', 'The Second Chance', 'Ashes and Embers', 'A Duel at Dawn', 'The Iron Verdict',
    'Shadows on the Field', 'The Silent Pact', 'A Name Remembered', 'The Road Home', 'A Fragile Truce',
    'The Uninvited', "Fortune's Edge", 'The Endless Climb', 'A Spark Rekindled', 'Pride before the Fall', 'Old Wounds',
    'The Turning Point', 'Through the Fire', 'Last Light', 'The Borrowed Crown', 'A Rival Returns', 'The Locked Door',
    'Nothing Left to Lose', 'The Quiet Threat', 'A Storm Unspent', 'The Long Way Up', 'The Card Left Unplayed',
]
RACE_TITLES = {
    'Warrior': ['Blades at the Ready', 'Steel and Resolve', 'The Shieldwall Holds', 'Oath of the Vanguard', 'Sword Saint Doctrine', 'The Last Garrison'],
    'Spellcaster': ['Grimoire of the Night', 'The Arcane Rehearsal', 'Spells in the Margin', 'Wands Drawn at Dusk', 'The Hidden Library', 'Tricks of the Tower'],
    'Fairy': ['Halo over the Arena', 'Wings of Grace', 'The Choir Ascends', 'Light That Answers', 'Sanctuary Rules', 'The Gentle Judgment'],
    'Fiend': ['Contract in Crimson', 'The Abyss Smiles Back', 'Pact of the Underworld', 'Horns in the Dark', 'The Devil in the Details', 'Hellfire Accounting'],
    'Zombie': ['No Rest beneath the Soil', 'The Grave Remembers', 'March of the Restless', "Bones Don't Lie", 'The Unburied', 'Night of the Returning'],
    'Machine': ['Gears of War', 'Foundry of Ruin', 'Clockwork Uprising', 'The Assembly Line', 'Iron Logic', 'Steam and Sparks'],
    'Aqua': ['Undertow', 'The Tide Turns', 'Depths Unknown', 'Rain on the Field', 'Still Waters Run Deep'],
    'Pyro': ['Fan the Flames', 'Embers Never Sleep', 'Wildfire Season', 'The Burning Hour'],
    'Rock': ['Stone Does Not Yield', 'Fault Lines', 'The Quarry War', 'Bedrock Defense'],
    'Winged Beast': ['Talons in the Wind', 'Open Sky Hunt', 'The Storm Roost', 'Feathers and Fury'],
    'Plant': ['Roots Run Deep', 'The Thorned Garden', 'Bloom of Ruin', 'Overgrowth'],
    'Insect': ['The Swarm Awakens', 'Hive Mind', 'Chitin and Venom', 'A Thousand Legs'],
    'Thunder': ['Static on the Horizon', 'Lightning Never Waits', 'The Thunderhead', 'Charged Ground'],
    'Dragon': ['Wings over the Ruins', 'Dragonfire Doctrine', 'The Scaled Crown', 'Roar of the Ancients', 'Hoard and Fury', 'The Sky Is Theirs'],
    'Beast': ['The Pack Hunts', 'Fang and Claw', 'Call of the Wild', 'Untamed'],
    'Beast-Warrior': ['Fists of the Wild', 'The Proving Grounds', 'Honor among Beasts'],
    'Dinosaur': ['Thunder of the Old World', 'Extinction Event', 'Fossil Fury', 'Jurassic Pressure'],
    'Fish': ['Deep Water Ambush', 'The Riptide', 'Salt and Scales'],
    'Sea Serpent': ['Leviathan Rising', 'The Deep Coils', 'Salt and Scales'],
    'Reptile': ['Coils in the Grass', 'Cold-Blooded', "The Serpent's Patience"],
    'Psychic': ['Mind over Matter', 'The Inner Eye', 'Thoughts Made Real'],
    'Wyrm': ['The Coiled Dynasty', 'Jade Heavens', 'The Wyrm Turns'],
    'Cyberse': ['Code in the Storm', 'Data Stream', 'The Firewall Falls'],
    'Divine-Beast': ['Wrath of the Heavens'],
}
ATTR_TITLES = {
    'LIGHT': ['Blinding Dawn', 'Radiant Ruin', 'The Bright Verdict'], 'DARK': ['Midnight Doctrine', 'Total Eclipse', 'The Shade Between'],
    'EARTH': ['Solid Ground', 'Landslide', 'The Firm Foundation'], 'WATER': ['Flood Warning', 'Still Waters', 'The High Tide'],
    'FIRE': ['Scorched Earth', 'Kindling', 'The Burning Line'], 'WIND': ['Gale Force', 'Crosswinds', 'The Open Sky'],
    'DIVINE': ['Wrath of the Heavens'],
}
ARCH_SUFFIX = ['Ascendant', 'Requiem', 'Unbound', 'Overture', 'Dominion', 'Eclipse', 'Reverie', 'Vanguard', 'Uprising',
               'Gambit', 'Crusade', 'Legacy', 'Rhapsody', 'Reckoning']
GENERIC = ['Every Trick in the Book', 'The Wild Card', 'Unwritten Rules', 'A Little of Everything']


def _h(text):
    return int(hashlib.sha1(text.encode('utf8')).hexdigest()[:12], 16)


def creative_name(theme, anchor, key, taken=()):
    """A deck title, the same for the same deck (key: a stable id); `taken`: titles not to repeat (within a cube).
    anchor: the deck's signature card name, '' when it has none."""
    if theme[0] == 'arch':
        own = [f'{theme[1][0]} {s}' for s in ARCH_SUFFIX]
    elif theme[0] == 'race':
        own = RACE_TITLES.get(theme[1], []) + ATTR_TITLES.get(theme[2], [])
    elif theme[0] == 'attr':
        own = list(ATTR_TITLES.get(theme[1], []))
    else:
        own = list(GENERIC)
    signed = [f'{anchor}: {s}' for s in SUBTITLES] if anchor else []
    h = _h(key)
    # Half the decks take a signature card title, the others their theme's.
    first, second = (signed, own) if signed and h % 100 < 50 else (own, signed)
    for pool in (first, second, GENERIC):
        for i in range(len(pool)):
            name = pool[(h // 100 + i) % len(pool)]
            if name not in taken:
                return name
    return f'{anchor or "The Wild Card"}: {SUBTITLES[h % len(SUBTITLES)]}'


def deck_name(cards, card):
    """The plain theme as text ("Shaddoll deck", "WATER Aqua deck")."""
    t = deck_theme(cards, card)
    if t[0] == 'arch':
        return ' / '.join(t[1]) + ' deck'
    if t[0] == 'race':
        return (f'{t[2]} {t[1]}' if t[2] else t[1]) + ' deck'
    return (t[1] + ' deck') if t[0] == 'attr' else 'Spell & Trap deck'
