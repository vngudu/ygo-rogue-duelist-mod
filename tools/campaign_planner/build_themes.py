"""Builds planner/themes.md, planner/themes.xlsx and planner/characters.xlsx (usage: build_themes.py dependencies/ygoprodeck/planner-cards.json planner/themes.md): every engine-supported archetype placed in one era-spanning theme."""
import collections
import json
import sys

sys.stdout.reconfigure(encoding='utf8')
CARDS, OUT = sys.argv[1], sys.argv[2]

# (key, title, description, glue)
FAMILIES = [
 ('Magic and the arcane', [
  ('DARKMAGIC', 'Dark magic', 'DARK Spellcasters, master and apprentice, stage-magic tricks.', 'DARK Spellcasters, Magical Hats, Thousand Knives, Dark Magic Attack, Skilled Dark Magician'),
  ('WHITEMAGIC', 'White magic, healing and the church', 'LIGHT Spellcasters and priests, gaining LP, protection.', 'LIGHT Spellcasters, Mystical Elf, White Magician Pikeru, Cure Mermaid, Marie the Fallen One'),
  ('BOOKS', 'Spellbooks, scholars and spell counters', 'Libraries, magic schools, alchemists, researchers.', 'spell counters, Royal Magical Library, Breaker the Magical Warrior, Magical Citadel of Endymion'),
  ('WITCH', 'Witches and sorceresses', 'Female spellcasters, witchy or royal.', 'female Spellcasters: Dunames Dark Witch, Fire Sorceress, Ebon Magician Curran'),
  ('FORTUNE', 'Fortune, gambling and games', 'Coins, dice, tarot, playing cards, chess, mahjong, hanafuda.', 'Time Wizard, Barrel Dragon, Graceful Dice, Skull Dice, Second Coin Toss, Gamble'),
  ('ELEMENT', 'Elemental spirits and charmers', 'The elements as spirits, and the mages who channel them.', 'one attribute per deck; Elemental Absorber, attribute-swapping cards'),
  ('CHAOS', 'Chaos: light and darkness', 'LIGHT plus DARK, banishing both for power.', 'Chaos Sorcerer, Black Luster Soldier – Envoy, Chaos Emperor Dragon, Lightpulsar and Darkflare Dragon'),
 ]),
 ('Dragons', [
  ('BLUE', 'Blue-Eyes and white dragons', 'The legendary white dragon, its maiden and its priests.', 'Lord of D., The Flute of Summoning Dragon, The White Stone of Legend, Kaibaman'),
  ('RED', 'Red-Eyes and black dragons', 'The dragon of potential, the underdog\'s dragon.', 'Red-Eyes Darkness Dragon, Meteor Black Dragon, Black Dragon\'s Chick, Inferno Fire Blast'),
  ('DRAGON_GOD', 'Dragon gods and rulers', 'Ancient, divine and ruling dragons.', 'Dragon type, Stamping Destruction, Felgrand Dragon, Tyrant Dragon'),
  ('DRAGON_LV', 'Armed and level-up dragons', 'Dragons that grow stronger or arm themselves.', 'Level Up!, armoured Dragons, Dragon\'s Mirror'),
  ('DRAGON_CLAN', 'Dragon clans', 'Families of small dragons that work together.', 'low-level Dragons, Dragon Ravine'),
  ('RIDERS', 'Dragon riders and dragon knights', 'Knights who ride, slay or fuse with dragons.', 'Warrior plus Dragon fusions, Buster Blader'),
  ('SIGNER', 'Signer dragons', 'The 5D\'s dragons and their Synchro legacy.', 'Synchro Dragons, Shooting Star Dragon, Life Stream Dragon'),
  ('GALAXY', 'Galaxy and photon', 'Light from space, dragons that are Numbers.', 'LIGHT Dragons, Number 62, Galaxy Expedition'),
  ('DIMENSION', 'Dimension dragons', 'One dragon split across Pendulum, Xyz, Synchro and Fusion.', 'Pendulum Magicians, Dark Rebellion Xyz Dragon'),
  ('DINO', 'Dinosaurs and prehistory', 'Dinosaurs, fossils, evolution.', 'Dinosaur type, Jurassic World, Big Evolution Pill, Fossil Dig'),
 ]),
 ('Fiends, death and darkness', [
  ('FIEND_LORD', 'Archfiends and demon lords', 'Demon armies, summoned skulls, gargoyles.', 'Fiend type, Pandemonium, Summoned Skull, Dark Ruler Ha Des'),
  ('FIEND_WORLD', 'Fiend kingdoms', 'Whole worlds of fiends and fallen spirits.', 'Fiend type, Dark World Dealings, discard'),
  ('FIEND_HELL', 'Hell and the inferno', 'The underworld\'s circles, hellfire, apocalypse.', 'FIRE and DARK Fiends, Fires of Doomsday'),
  ('FIEND_PACT', 'Imps and infernal contracts', 'Contracts, imps, demonic craftsmen.', 'contract and continuous Spell cards, Fiend Tuners'),
  ('FALLEN', 'Fallen angels', 'Angels cast out of heaven.', 'DARK Fairies, Fallen Angel of Roses'),
  ('VAMPIRE', 'Vampires', 'Vampire lords and their thralls.', 'Zombie type, Vampire Lord, Zombie World'),
  ('ZOMBIE', 'Skeletons and zombies', 'Skulls, mummies and the walking dead.', 'Zombie type, Book of Life, Call of the Mummy, Pyramid Turtle, Mezuki'),
  ('UNDEAD_WARRIOR', 'Undead warriors', 'Undead samurai and necromantic warriors.', 'Zombie Warriors, Gozuki and Mezuki'),
  ('GHOST', 'Ghosts and yokai', 'Haunted houses, ghosts, Japanese yokai.', 'Zombie and Fiend flip monsters, Spirit monsters'),
  ('NIGHTMARE', 'Nightmares and creepy dolls', 'Bad dreams, cursed dolls, shadow horrors.', 'DARK Fiends, flip monsters'),
  ('EVILGODS', 'Sealed horrors and evil gods', 'Ancient evils, Wicked Gods, Earthbound gods.', 'god-like Fiends, fields that lock (Fusion Gate, Necrovalley)'),
  ('SHADOW', 'Shadows, masks and curses', 'Things that strike from the shadows or curse the opponent.', 'flip monsters, Dark Necrofear, Destiny Board, Mask spells'),
 ]),
 ('Holy, divine and myth', [
  ('FAIRY_ANGEL', 'Angels', 'LIGHT Fairies and heavenly hosts.', 'Fairy type, The Sanctuary in the Sky, Shining Angel, Bountiful Artemis'),
  ('FAIRY_MAIDEN', 'Angel maidens and cupids', 'Dancing angels, ritual priestesses, cupids.', 'female Fairies, Ritual Spells'),
  ('FAIRY_MECH', 'Machine angels', 'Holy machines and the Qliphort.', 'LIGHT Machines and Fairies, Tribute Summons'),
  ('COUNTER', 'Heralds and counter traps', 'Heaven\'s judges, negating everything.', 'counter traps, Splendid Venus, Seven Tools of the Bandit'),
  ('EGYPT', 'Ancient Egypt', 'Pharaohs, tombs, Millennium Items, the Egyptian Gods.', 'Necrovalley, Pyramid of Light, mummies, Spirit of the Pharaoh'),
  ('NORSE', 'Norse myth', 'Gods, giants, Valkyries.', 'Gungnir, Nordic Relic cards'),
  ('GREEK', 'Greek heroes and monsters', 'Hoplites, hundred-handed giants, mythical beasts.', 'myth monsters (Cerberus, Medusa)'),
  ('TALES', 'Fairy tales', 'Grimm, Alice in Wonderland, storybook castles.', 'storybook monsters (Red Riding Hood, Cinderella\'s helpers)'),
  ('SAGA', 'Fantasy sagas and legendary weapons', 'Adventurer parties, world-spanning epics, relic weapons.', 'legendary swords, equip relics'),
  ('JAPAN', 'Japanese myth and Shinto', 'Gods, shrine maidens, sacred swords, wind and thunder gods.', 'Spirit monsters (Yata-Garasu, Susa Soldier, Amaterasu)'),
  ('CHINA', 'Chinese myth and martial arts', 'Zodiac, wuxia, Taoist immortals, the Three Kingdoms.', 'Beast-Warrior martial artists'),
  ('LOST', 'Lost civilizations', 'Inca, Aztec, megaliths, out-of-place artifacts, golden cities.', 'Rock type, Ritual Spells'),
 ]),
 ('Warriors', [
  ('KNIGHT_ARTHUR', 'Arthurian knights', 'The Round Table and its holy swords.', 'Warrior type, equips'),
  ('KNIGHT_LEGEND', 'Legendary and card knights', 'The legendary dragon knights, card-suit knights, elf guards.', 'Warrior type, Mataza the Zapper'),
  ('HERALDRY', 'Heraldry', 'Coats of arms that come alive.', 'Xyz Rank 4 Beasts'),
  ('KNIGHT_HOLY', 'Crusaders and star knights', 'Holy orders and starry knights.', 'LIGHT Warriors'),
  ('KNIGHT_MECH', 'Mecha knights', 'Knights in powered or puppet armour.', 'Machine Warriors'),
  ('SAMURAI', 'Samurai', 'Feudal Japan, honour and blades.', 'Legendary Six Samurai, DARK Warriors'),
  ('NINJA', 'Ninja', 'Ninja clans, stealth and face-down tricks.', 'face-down and flip tricks'),
  ('SWORD', 'Swordsmen', 'Duelists who live by the sword.', 'Buster Blader, Gilford the Lightning, sword equips'),
  ('GLADIATOR', 'Gladiators', 'Arena combat and tag-outs.', 'Colosseum – Cage of the Gladiator Beasts, battle-phase traps'),
  ('FIGHT', 'Boxers, wrestlers and martial artists', 'Ring fighters and wrestlers.', 'battle-phase tricks, Beast-Warriors'),
  ('SPORT', 'Sports teams', 'Athletes and stadiums.', 'Warrior swaps, field spells'),
  ('HERO_E', 'Elemental HEROes and Neos', 'Heroes fusing to fight evil.', 'Polymerization, Fusion Gate, Hero Signal'),
  ('HERO_DARK', 'Destiny and Evil HEROes', 'Heroes of fate and dark heroes.', 'Dark Fusion, D-Time'),
  ('SQUAD', 'Sentai, police and rescue', 'Masked squads, police, firefighters.', 'Goyo Guardian, Warrior Synchros'),
  ('THIEF', 'Thieves and phantoms', 'Thieves, bandits and phantom knights.', 'Snatch Steal, Change of Heart, Dark Scorpion Burglars'),
  ('PIRATE', 'Pirates', 'Plunder on the high seas and in the skies.', 'card-stealing effects'),
  ('MERC', 'Spies, mercenaries and gunslingers', 'Hired guns, secret agents, the Wild West.', 'gun monsters, Barrel Dragon, Blowback Dragon'),
  ('WOMEN', 'Warrior women', 'Amazons and fighting queens.', 'Warrior Lady of the Wasteland, D.D. Warrior Lady'),
 ]),
 ('Beasts and nature', [
  ('INSECT_BUG', 'Beetles, wasps and bug warriors', 'Armoured and swarming insects.', 'Insect type, Insect Barrier, Insect Queen'),
  ('BUTTERFLY', 'Butterflies and moths', 'Moths, butterflies and their larvae.', 'Great Moth, Cocoon of Evolution'),
  ('CREEPY', 'Creepy crawlies', 'Spiders, centipedes, man-eaters, bugs in the system.', 'Man-Eater Bug, flip Insects'),
  ('ROSE', 'Roses', 'Roses and their thorny dragons.', 'Black Garden, Rose Tentacles'),
  ('FOREST', 'Forests and nature spirits', 'Forest spirits, trees, the sun-tree.', 'Plant type, Lonefire Blossom'),
  ('FLOWER', 'Flowers and gardens', 'Gardens, perfume, blossoms.', 'Plant type, LP gain'),
  ('CARNIVORE', 'Carnivorous plants', 'Predatory plants and their prey.', 'Plant type, Predaplant counters'),
  ('CAT', 'Cats', 'Cat girls and kittens.', 'Beast type, cat-named cards'),
  ('WILD', 'Wild beasts and hunters', 'Bears, wolves, hunters of the deep forest.', 'Beast type, Beast Fangs'),
  ('BEAST_KING', 'Beast kings and beast warriors', 'Beast kings, tribes and spirit beasts.', 'Beast-Warrior type, Wild Nature\'s Release'),
  ('BIRD_MYTH', 'Harpies and mythic birds', 'Harpies, phoenixes and divine birds.', 'Winged Beast type, Elegant Egotist'),
  ('BIRD_WILD', 'Songbirds and wild birds', 'Real birds: songbirds, swallows, birds of passage.', 'Winged Beast type, Birdface'),
  ('BIRD_WARRIOR', 'Bird warriors', 'Bird-people who fight as a band.', 'Winged Beast Tuners, Black Whirlwind'),
  ('BIRD_CYBER', 'Mechanical birds', 'Machine birds of prey.', 'Winged Beast Xyz, Rank-Up-Magic'),
  ('SHARK', 'Sharks', 'Sharks and abyssal hunters.', 'Fish type, Xyz Rank 3–4'),
  ('SEA_MONSTER', 'Sea monsters and fish', 'Sea monsters, whales, cyborg fish, the Legendary Ocean.', 'Fish, Sea Serpent and Aqua types, Big Whale, The Legendary Fisherman'),
  ('ATLANTIS', 'Atlantis and merfolk', 'Sunken kingdoms, mermaids, water rituals.', 'A Legendary Ocean, Mermaid Knight'),
  ('CRITTER', 'Small animals', 'Frogs, penguins, koalas, cute swarms.', 'low-level Aqua and Beast swarms'),
 ]),
 ('Elements and forces', [
  ('FIRE_BEAST', 'Fire beasts and salamanders', 'Fire spirits, salamanders, phoenix-like beasts.', 'FIRE Pyros, burn'),
  ('FIRE_WARRIOR', 'Flame warriors', 'Warriors and kings of fire.', 'FIRE Warriors, burn'),
  ('VOLCANO', 'Volcanoes and bombs', 'Volcanic bombs and cannons.', 'Bomb tokens, burn'),
  ('ICE', 'Ice and winter', '', 'WATER Aquas, Frostosaurus, Cold Wave'),
  ('WIND', 'Wind, sky and weather', '', 'WIND, Mystical Space Typhoon'),
  ('THUNDER', 'Thunder, electricity and magnetism', '', 'Thunder type, Lightning Vortex'),
  ('EARTH', 'Stone and golems', '', 'Rock type, Guardian Statue'),
  ('GEM', 'Gems and crystals', '', 'Rainbow Dragon, gem-named monsters'),
  ('STAR', 'Stars and constellations', '', 'LIGHT star monsters'),
 ]),
 ('Machines and technology', [
  ('CYBER', 'Cyber', 'The Cyber Dragon line, cybernetic perfection.', 'LIGHT Machines, Power Bond, Overload Fusion'),
  ('CLOCK', 'Clockwork and ancient gears', 'Old machines, mechanical puppets, wind-up toys.', 'EARTH Machines, Gear Golem'),
  ('VEH_CAR', 'Cars and racing', 'Vehicles, racers, Riding Duels.', 'Machine vehicles, Speed Spells'),
  ('VEH_TRAIN', 'Trains and construction', 'Railways and heavy machinery.', 'big EARTH Machines'),
  ('ANDROID', 'Androids and battle robots', 'Humanoid robots, gadget soldiers, giant robots.', 'Machine type, Machine Duplication, Limiter Removal'),
  ('APPLIANCE', 'Gadgets and appliances', 'Household machines, desk toys, transforming gadgets.', 'small Machines, Machine Duplication'),
  ('MACHINE_GOD', 'Machine gods', 'Emperor machines and divine automatons.', 'big Machines, Machine absorbing effects'),
  ('MILITARY', 'Military', 'Armies, tanks, warplanes.', 'EARTH Machines, Machina Defender'),
  ('JUNK', 'Junk, Synchrons and tuning', 'Street Synchro, scrap, the Satellite.', 'Tuners, Speed World'),
  ('DATA_CODE', 'Cyberse and the Ignis', 'Code Talkers and the AI Ignis.', 'Cyberse type (VRAINS only), Link monsters'),
  ('DATA_HANOI', 'Network attackers', 'Hanoi\'s dragons, viruses and knightmares.', 'DARK Dragons, Link monsters'),
  ('DATA_HACK', 'Hackers and programs', 'Hackers, ghosts in the machine, math programs.', 'Spellcaster and Cyberse Links'),
 ]),
 ('Invaders and the cosmos', [
  ('ALIEN', 'Aliens and invaders', 'Space invaders, worms, mind control.', 'Reptile type, A-Counters'),
  ('SPACE', 'Space opera and other worlds', 'Starships, cosmic beings, other planets.', 'Psychic and Machine sci-fi monsters'),
  ('KAIJU', 'Kaiju', 'Giant monsters.', 'big monsters given to the opponent'),
  ('MUTANT', 'Mutants and experiments', 'Chimeras, parasites, cryptids, snakes, lab creatures.', 'Fusion monsters with strange bodies'),
  ('PSYCHIC', 'Psychics', 'ESP and the Arcadia Movement.', 'Psychic type, LP costs, Emergency Teleport'),
  ('TIME', 'Time and dimensions', 'Time travel, other dimensions.', 'banishing, Dimensional Fissure'),
 ]),
 ('Performance and everyday life', [
  ('CIRCUS', 'Circus and performance', 'Shows, clowns, magic acts, theme parks.', 'Mystic Clown, Magical Hats'),
  ('MUSIC', 'Music and idols', 'Bands, idols, orchestras.', 'Fairy idols, musician Spellcasters'),
  ('TOY', 'Toys and puppets', 'Plushies, puppets, toy soldiers.', 'Toy Magician, toy Fiends'),
  ('FOOD', 'Food and cooking', 'Sweets, sushi, chefs.', 'food-named cards'),
  ('CUTE', 'Cute girls and daily life', 'Maids, students, idols, sweet girls.', 'Fairy and Spellcaster girls'),
  ('COMEDY', 'Comedy and joke cards', '', 'Mokey Mokey, Kuribandit, joke cards'),
  ('TOON', 'Toons', '', 'Toon World, Toon Kingdom'),
 ]),
]

STRATEGIES = [  # key, title, glue
 ('S_BURN', 'Burn', 'Stealth Bird, Lava Golem, Wave-Motion Cannon, Chain Burn; archetypes: Volcanic, Flamvell, Magical Musket'),
 ('S_STALL', 'Stall and lockdown', 'Messenger of Peace, Gravity Bind, Level Limit – Area B, walls; archetypes: Gravekeeper\'s (Necrovalley), Altergeist'),
 ('S_MILL', 'Mill and self-mill', 'Needle Worm, Morphing Jar, Card Trooper'),
 ('S_DISCARD', 'Discard and empty hand', 'Trade-In, Card Destruction, Graceful Charity'),
 ('S_BANISH', 'Banish', 'Macro Cosmos, Dimensional Fissure, D.D. Warrior Lady'),
 ('S_TRIBUTE', 'Tribute Summons and Monarchs', 'Treeborn Frog, Brain Control, Tribute monsters'),
 ('S_UNION', 'Union and combining', 'XYZ-Dragon Cannon, Union monsters'),
 ('S_EQUIP', 'Equip Spells', 'Axe of Despair, Mage Power, Big Bang Shot'),
 ('S_ALTWIN', 'Alternate win', 'Final Countdown, Last Turn'),
 ('S_FLIP', 'Flip effects', 'Morphing Jar, Man-Eater Bug, Penguin Soldier'),
 ('S_TRAP', 'Trap decks', 'Mirror Force, Torrential Tribute, Magic Cylinder'),
 ('S_HANDTRAP', 'Hand traps', 'Effect Veiler, Kuriboh, D.D. Crow'),
 ('M_FUSION', 'Fusion', 'Polymerization, Fusion Gate, King of the Swamp'),
 ('M_RITUAL', 'Ritual', 'Ritual Spells, Manju of the Ten Thousand Hands, Sonic Bird'),
 ('M_SYNCHRO', 'Synchro', 'generic Tuners'),
 ('M_XYZ', 'Xyz and Numbers', 'Rank-Up-Magic, generic Rank 4'),
 ('M_PENDULUM', 'Pendulum', 'generic Pendulum Scales'),
]
NOT_TITLE = 'Not themes'

A = {}  # archetype -> key
def put(key, names):
    for n in names.split('|'):
        n = n.strip()
        if n in A: print('DUP', n, A[n], key)
        A[n] = key

put('FIEND', 'Archfiend|Dark World|Maju|Fabled|Gorgonic|D/D|Dark Contract|Burning Abyss|Infernoid|Impcantation|Unchained|Void|Despia|Ashened|Fiendsmith')
put('BOOKS', 'Book of|Spellbook|Priestess|Endymion|Aleister|Magistus|Magikey|Skilled Magician|Libromancer|Artmage')
put('DARKMAGIC', 'Dark Magician|Prophecy|Magician|Magician Girl')
put('RIDERS', 'Gaia The Fierce Knight|Dragunity|Draconia|Dracoslayer|Curse of Dragon|Gaia Knight')
put('S_TRAP', 'Hole|Trap Hole|Trap Monster|Mirror Trap|Dominus')
put('M_RITUAL', 'Djinn|Demise|Nekroz|Rites|Ritual Art|End of the World')
put('NOT', 'Fan-Made Cards|Recolored counterpart|Greed|Anti|Call of the Haunted|Alligator|Madoor|Bonding|Forbidden|Royal|Cyclone|Change|Aether|Empower|Risebell|Dark counterpart|Zombie counterpart|Signature move|Mythical Dragon|Field Searcher|Heart|Emblema|Uniform Nomenclature|25th Anniversary Monsters|Test|Tiki|Warrior|P|Swamp|Death')
A['| supports_archetypes    Power Patron'] = 'NOT'
put('DATA', 'Code Talker|Cynet|Rokket|Borrel|Altergeist|Knightmare|@Ignister|A.I.|Mathmech|Firewall|Topologic|Codebreaker')
put('SAMURAI', 'Six Samurai|Secret Six Samurai|Superheavy|Superheavy Samurai|Six Strike')
put('S_FLIP', 'Subterror')
put('THUNDER', 'Watt|Thunder Dragon|Magnet Warrior|Batteryman|Magnet|hunder|Magna Warrior|Blitzclique')
put('BLUE', 'Blue-Eyes|White|with Eyes of Blue|Paladins of Dragons|Blue Tears|White Knight')
put('UNDEAD', 'Skull Servant|Vampire|Shiranui|Vendread|Wight|Underworld|From the Underworld')
put('COMEDY', 'Slime|Kuriboh|Ojama|Duston|Prank-Kids|Potan|Mokey Mokey|Corn')
put('SEA', 'Umi|Shark|Fishborg|Phantasm Spiral|Stealth Kragen|Abyss-|Fortress Whale|Kairyu-Shin|Sea Stealth|Ghoti|Aqua Jet')
put('KNIGHT', 'Celtic Guard|Knight|Noble Knight|Heraldic|Heraldry|Legendary Knight|Igknight|Mekk-Knight|Crusadia|Roland|Infernoble Knight|Holy Knight|Starry Knight|Infernoble Arms|Noble Arms|Centur-Ion|Timaeus')
put('CRITTER', 'Penguin|Frog|Nimble|Koala|Melffy|Purrely')
put('S_ALTWIN', 'Exodia|Spirit Message|Exodd')
put('NINJA', 'Ninja|Ninjitsu Art')
put('RED', 'Red-Eyes')
put('ELEMENT', 'Doriado|Charmer|Elemental Lord|Invoked|Elementsaber|Spiritual Art|Possessed|Attribute Summoner|Familiar-Possessed')
put('BIRD', 'Harpie|Simorgh|Blackwing|Raidraptor|Lyrilusc|Floowandereeze|Assault Blackwing')
put('FAIRY', 'Fairy|The Agent|Parshath|Vylon|Star Seraph|Cyber Angel|Cupid|Sky Scourge|Hyperion|The Sanctuary in the Sky|Zera|Mannadium')
put('SHADOW', 'Mask|PaniK\'s monsters|Shaddoll|Evil Eye|Clear')
put('JAPAN', 'Gate Guardian|Bujin|Yosenju|Shinobird|Vaylantz|Mikanko|Mitsurugi')
put('CLOCK', 'Karakuri|Ancient Gear|Geargia|Wind-Up')
put('S_TRIBUTE', 'Monarch|Vassal')
put('ALIEN', 'Worm|Alien|Steelswarm|Infestation|Lswarm|Kashtira')
put('ROBOT', 'Jinzo|Gadget|Ally of Justice|Morphtronic|Meklord|Super Defense Robot|Deskbot|Qli|Apoqliphort|Gizmek|Boot-Up|Appliancer|Regenesis|R.B.|Enneacraft')
put('PLANT', 'Rose Dragon|Naturia|Mystical Beast of the Forest|Sylvan|Aroma|Predaplant|Predap|Rose|Rikka|Sunavalon|Sunvine|Sunseed|Fleur|Vernusylph')
put('COUNTER', 'Solemn|Herald|Counter Fairy')
put('TOON', 'Toon')
put('CHAOS', 'Black Luster Soldier|Chaos|Grepher|Chaos Phantom|Light and Darkness Dragon|Light and Darkness Ritual|Emissary of Darkness')
put('ARENA', 'Battleguard|Gladiator Beast|Battlin\' Boxer|U.A.|Gouki|Martial Art Spirit|Dinowrestler|Dual Avatar|Vanquish Soul|Battlin\' Boxing|Argostars|Gladiator')
put('TIME', 'D.D.|Timelord|Time Thief|Theorealize')
put('S_EQUIP', 'Guardian|Bamboo Sword|Metalmorph')
put('EGYPT', 'Eyes Restrict|Gravekeeper\'s|Sphinx|sphinx|Nephthys|Egyptian God|Hieratic|Ogdoadic|Horus|Relinquished|Shining Sarcophagus|Millennium|Wedju|Apophis|Ra|Serket|Temple of the Kings')
put('MUTANT', 'Parasite|Venom|Koa\'ki Meiru|Reptilianne|Graydle|Amorphage|Chemicritter|Danger!|Myutant|Chimera|GMX')
put('WOMEN', 'Amazoness')
put('FALLEN', 'Darklord')
put('EVILGODS', 'Earthbound|Wicked God|Sacred Beast|Yubel|Malefic|Phantasm|Phantom Beast')
put('GALAXY', 'Cipher|Photon|Galaxy-Eyes|Galaxy|Tachyon')
put('OUTLAW', 'Dark Scorpion|Phantom Knights|SPYRAL|Magical Musket|Fur Hire|Plunder Patroll|Springans|Sinful Spoils|Goblin')
put('FORTUNE', 'Dice|Arcana Force|Fortune Lady|Prediction Princess|Flower Cardian|Fortune Fairy|Puppet|Tenpai Dragon|Sangen|Angelechy')
put('VEHICLE', 'Roid|Train|Hi-Speedroid|roid|F.A.|Speedroid|Infinitrack|Gold Pride|Motor')
put('S_UNION', 'ABC|A-to-Z')
put('DRAGONS', 'Armed Dragon|Horus the Black Flame Dragon|Gandora|Dracoverlord|True Draco|Guardragon|Branded|Albaz Dragon|Divine Dragon|Felgrand|Bystial|Primite|Ryu-Ge|Gem Dragon|Dragon Ruler|Dracotail|Dragon Mech')
put('SPACE', 'B.E.S.|Kozmo|Cubic|Tindangle|Nemeses|Drytron|Broken World|Visas|Veda|Anotherverse|Power Patron|Konami Arcade Games')
put('SWORD', 'Silent Swordsman|X-Saber|Destruction Sword|Saber|Flame Swordsman|Gottoms')
put('HERO', 'Elemental HERO|Destiny HERO|Evil HERO|Neo-Spacian|Chrysalis|Vision HERO|HERO|Masked HERO|Contact|Neo Space|Neos|Favorite')
put('WHITEMAGIC', 'Silent Magician|Dogmatika|Exosister|Voiceless Voice|Medius|Ecclesia')
put('CYBER', 'Cyber Dragon|Cyberdark|Cyber')
put('MILITARY', 'Machina|Bounzer|Mecha Phantom Beast|Sky Striker|Bugroth|DoomZ')
put('SIGNER', 'Majestic|Stardust|Assault Mode|/Assault Mode|Power Tool|Cosmic Synchro Monster|Ancient Fairy Dragon')
put('FIRE', 'Volcanic|Blaze Accelerator|Flamvell|Laval|Hazy|Fire King|Salamangreat|Snake-Eye|King|Salamandra')
put('WITCH', 'Allure Queen|Witchcrafter|Diabellstar|Diabell|White Forest|Azamina|Morganite')
put('GEM', 'Crystal Beast|Gem-|Crystron|Adamancipator|Advanced Crystal Beast|Crystal|Rainbow Bridge|Tistina')
put('WIND', 'Cloudian|Mist Valley|Gusto|Majespecter|Windwitch|The Weather|Radiant Typhoon')
put('ATLANTIS', 'Atlantean|Deep Sea|Gishki|Mermail|Aquaactress|Marincess|Tearlaments|Aquamirror')
put('S_MILL', 'Lightsworn|Jar')
put('JUNK', 'Junk|Synchron|Resonator|Genex|Iron Chain|Scrap|T.G.|Scrap-Iron')
put('ICE', 'Ice Barrier|Cataclysmic|Glacial Beast|Icejade')
put('DINO', 'Jurrac|Evolsaur|Evoltile|Evolzar|Evol|Paleozoic|Dinomist|Evolution Pill|Fossil|Dinomorphia|Doodle Beast|Doodlebook|Transcendosaurus')
put('S_DISCARD', 'Infernity')
put('S_HANDTRAP', '"C"|Yo-kai Girl|Mulcharmy')
put('CIRCUS', 'Jester|Performapal|Performage|Abyss Actor|Amazement|Attraction|Abyss Script|Clown Crew')
put('INSECT', 'Butterfly|Inzektor|Butterspy|Traptrix|Digital Bug|Krawler|Battlewasp|Man-Eater Bug|Beetrooper|Spider|Ragnaraika|Swarm of|Indestructible Insect')
put('NORSE', 'Aesir|Nordic|Valkyrie|Generaider|Runick')
put('MUSIC', 'Symphonic Warrior|Melodious|Trickstar|Orcust|War Rock|Solfachord|P.U.N.K.|GranSolfachord|Vaalmonica|Kewl Tune|Elfnote')
put('M_XYZ', 'Utopia|Gagaga|Gogogo|Dododo|Number|CXyz|Onomat|Numeron|Rank-Up-Magic|Zexal|Materiactor|Utopic|Barian\'s|Seventh|Xyz|Overlay|Ryzeal|Zubaba')
put('STAR', 'Constellar|Tellarknight|tellarknight|Stellarknight|Starliege|Star')
put('LOST', 'Chronomaly|Triamid|Megalith|Eldlich|Golden Land|Exchange of the Spirit|Ancient Treasure|Memento|Eldlixir')
put('WESTMYTH', 'Heroic|Artifact|Mythical Beast|World Chalice|World Legacy|Golden Castle of Stromberg|Fairy Tail|Adventurer|Adventurer Token|Maliss|Hecahands')
put('FOOD', 'Madolche|Malicevorous|Gunkan|Patissciel|Recipe|Nouvelles|Yummy')
put('CHINA', 'Fire Fist|Fire Formation|Empowered Warrior|Yang Zing|Zoodiac|Tenyi|Ancient Warriors|Virtual World|Swordsoul')
put('TOY', 'Gimmick Puppet|Edge Imp|Fluffal|Frightfur|Doll Monster|Toy')
put('SPOOKY', 'Umbral Horror|Ghostrick|Lady of Lament|Mayakashi|Dream Mirror|Doll|Labrynth|Mimighoul|Yokai')
put('DIMENSION', 'Odd-Eyes|-Eyes Dragon|Pendulum Dragon|Clear Wing|Supreme King|Starving Venom')
put('SQUAD', 'Rescue Squad|Super Quant|S-Force|Rescue-ACE|K9')
put('M_PENDULUM', 'Zefra|Pendulum|Metalfoes')
put('S_BANISH', 'Metaphys')
put('KAIJU', 'Kaiju')
put('PSYCHIC', 'PSY-Frame|Skyblaster|Teleport')
put('BEAST', 'Barbaros|Ritual Beast|Lunalight|Tri-Brigade|Ursarctic|Scareclaw|Therion|Mischief|Hunting Scout of the Deep Forest')
put('CUTE', 'Dragonmaid|Evil★Twin|Live☆Twin|Lil-la|Ki-sikil|Spright|Circular|Nemleria|Nemurelia|Schoolwork|WAKE CUP!')
put('EARTH', 'G Golem|Labyrinth Wall|Piece Golem')
put('M_FUSION', 'Polymerization|Fusion')
put('M_SYNCHRO', 'Synchro|Dark Tuner')

# Finer themes: move archetypes out of the broad themes above.
def move(key, names):
    for n in names.split('|'):
        assert n in A, n
        A[n] = key

move('DRAGON_GOD', 'Divine Dragon|Felgrand|Dragon Ruler|True Draco|Dracoverlord|Bystial|Albaz Dragon|Branded')
move('DRAGON_LV', 'Armed Dragon|Horus the Black Flame Dragon|Gandora|Dragon Mech')
move('DRAGON_CLAN', 'Guardragon|Ryu-Ge|Dracotail|Primite|Gem Dragon')
move('FIEND_LORD', 'Archfiend|Maju|Gorgonic')
move('FIEND_WORLD', 'Dark World|Fabled')
move('FIEND_HELL', 'Burning Abyss|Infernoid|Ashened|Void|Despia')
move('FIEND_PACT', 'D/D|Dark Contract|Impcantation|Fiendsmith|Unchained')
move('VAMPIRE', 'Vampire')
move('ZOMBIE', 'Skull Servant|Wight|Underworld|From the Underworld')
move('UNDEAD_WARRIOR', 'Shiranui|Vendread')
move('GHOST', 'Ghostrick|Mayakashi|Yokai|Mimighoul|Labrynth')
move('NIGHTMARE', 'Umbral Horror|Dream Mirror|Lady of Lament|Doll')
move('FAIRY_ANGEL', 'Fairy|The Agent|Parshath|Star Seraph|Zera|Hyperion|The Sanctuary in the Sky|Sky Scourge|Mannadium')
move('FAIRY_MAIDEN', 'Cyber Angel|Cupid')
move('FAIRY_MECH', 'Vylon|Qli|Apoqliphort')
move('GREEK', 'Heroic|Hecahands|Mythical Beast')
move('TALES', 'Golden Castle of Stromberg|Fairy Tail|Maliss')
move('SAGA', 'World Chalice|World Legacy|Adventurer|Adventurer Token|Artifact')
move('KNIGHT_ARTHUR', 'Noble Knight|Noble Arms|Infernoble Knight|Infernoble Arms|Roland')
move('KNIGHT_LEGEND', 'Legendary Knight|Timaeus|Knight|Celtic Guard')
move('HERALDRY', 'Heraldic|Heraldry')
move('KNIGHT_HOLY', 'Crusadia|Starry Knight|Holy Knight')
move('KNIGHT_MECH', 'Mekk-Knight|Igknight|Centur-Ion')
move('GLADIATOR', 'Battleguard|Gladiator Beast|Gladiator|Vanquish Soul')
move('FIGHT', "Battlin' Boxer|Battlin' Boxing|Gouki|Dinowrestler|Martial Art Spirit|Dual Avatar")
move('SPORT', 'U.A.|Argostars')
move('HERO_E', 'Elemental HERO|Neo-Spacian|Contact|Neos|Neo Space|Chrysalis|HERO|Masked HERO|Vision HERO|Favorite')
move('HERO_DARK', 'Destiny HERO|Evil HERO')
move('THIEF', 'Dark Scorpion|Goblin|Sinful Spoils|Phantom Knights')
move('PIRATE', 'Plunder Patroll|Springans')
move('MERC', 'SPYRAL|Fur Hire|Magical Musket')
move('INSECT_BUG', 'Inzektor|Beetrooper|Battlewasp|Ragnaraika|Krawler')
move('BUTTERFLY', 'Butterfly|Butterspy')
move('CREEPY', 'Man-Eater Bug|Spider|Swarm of|Indestructible Insect|Digital Bug')
move('ROSE', 'Rose Dragon|Rose')
move('FOREST', 'Naturia|Sylvan|Mystical Beast of the Forest|Vernusylph|Sunavalon|Sunvine|Sunseed')
move('FLOWER', 'Aroma|Rikka|Fleur')
move('CARNIVORE', 'Predaplant|Predap|Traptrix')
move('CAT', 'Lunalight|Purrely')
move('WILD', 'Ursarctic|Scareclaw|Mischief|Hunting Scout of the Deep Forest')
move('BEAST_KING', 'Barbaros|Therion|Tri-Brigade|Ritual Beast')
move('BIRD_MYTH', 'Harpie|Simorgh')
move('BIRD_WILD', 'Lyrilusc|Floowandereeze')
move('BIRD_WARRIOR', 'Blackwing|Assault Blackwing')
move('BIRD_CYBER', 'Raidraptor')
move('SHARK', 'Shark|Abyss-')
move('SEA_MONSTER', 'Umi|Fishborg|Phantasm Spiral|Kairyu-Shin|Fortress Whale|Stealth Kragen|Sea Stealth|Ghoti|Aqua Jet')
move('FIRE_BEAST', 'Salamangreat|Laval|Fire King|Snake-Eye|Salamandra|Hazy')
move('FIRE_WARRIOR', 'Flamvell|King')
move('VOLCANO', 'Volcanic|Blaze Accelerator')
move('VEH_CAR', 'Roid|Speedroid|Hi-Speedroid|roid|F.A.|Gold Pride|Motor')
move('VEH_TRAIN', 'Train|Infinitrack')
move('ANDROID', 'Jinzo|Gadget|Super Defense Robot|Boot-Up|R.B.|Ally of Justice')
move('APPLIANCE', 'Morphtronic|Deskbot|Appliancer')
move('MACHINE_GOD', 'Meklord|Regenesis|Enneacraft|Gizmek')
move('DATA_CODE', 'Code Talker|Cynet|Firewall|Topologic|@Ignister|A.I.')
move('DATA_HANOI', 'Rokket|Borrel|Knightmare|Codebreaker')
move('DATA_HACK', 'Altergeist|Mathmech')

# Canon duelists: (era, name, canon deck, [main theme, other themes...])
CHARS = [
 ('DM', 'Yami Yugi', 'Dark Magician, Black Luster Soldier, Egyptian Gods', ['DARKMAGIC', 'CHAOS', 'EGYPT']),
 ('DM', 'Yugi Muto', 'Silent Magician and Silent Swordsman, Kuriboh, Magnet Warriors', ['WHITEMAGIC', 'SWORD', 'THUNDER', 'COMEDY']),
 ('DM', 'Seto Kaiba', 'Blue-Eyes, XYZ union machines, Obelisk', ['BLUE', 'S_UNION']),
 ('DM', 'Joey Wheeler', 'Red-Eyes, Time Wizard and dice, Flame Swordsman', ['RED', 'FORTUNE', 'SWORD']),
 ('DM', 'Téa Gardner', 'fairies and healing', ['WHITEMAGIC', 'FAIRY_ANGEL']),
 ('DM', 'Mai Valentine', 'Harpie Ladies', ['BIRD_MYTH', 'WOMEN']),
 ('DM', 'Pegasus J. Crawford', 'Toons, Thousand-Eyes Restrict', ['TOON', 'EGYPT']),
 ('DM', 'Bakura', 'Dark Necrofear, Destiny Board', ['SHADOW', 'FIEND_LORD', 'S_ALTWIN']),
 ('DM', 'Marik Ishtar', 'The Winged Dragon of Ra, Lava Golem', ['EGYPT', 'EVILGODS', 'S_BURN']),
 ('DM', 'Ishizu Ishtar', 'Kelbek, Keldo, Agido, Mudora; mill', ['LOST', 'S_MILL']),
 ('DM', 'Odion', 'Embodiment of Apophis, Temple of the Kings', ['EGYPT', 'S_TRAP']),
 ('DM', 'Weevil Underwood', 'Insect Queen, Great Moth', ['INSECT_BUG', 'BUTTERFLY']),
 ('DM', 'Rex Raptor', 'dinosaurs', ['DINO']),
 ('DM', 'Mako Tsunami', 'Umi, sea monsters', ['SEA_MONSTER']),
 ('DM', 'Bandit Keith', 'machines, Barrel Dragon', ['ANDROID', 'FORTUNE', 'MERC']),
 ('DM', 'Bonz', 'zombies', ['ZOMBIE']),
 ('DM', 'Espa Roba', 'Jinzo', ['PSYCHIC', 'ANDROID']),
 ('DM', 'Paradox Brothers', 'Gate Guardian, Labyrinth Wall', ['JAPAN', 'EARTH']),
 ('DM', 'Duke Devlin', 'dice monsters', ['FORTUNE']),
 ('DM', 'Dartz', 'Orichalcos, Atlantis', ['ATLANTIS', 'EVILGODS']),
 ('DM', 'Rafael', 'Guardian Eatos and the Guardians', ['S_EQUIP', 'FAIRY_ANGEL']),
 ('DM', 'Valon', 'armour monsters', ['MILITARY', 'S_EQUIP']),
 ('DM', 'Alister', 'war machines', ['MILITARY']),
 ('DM', 'Zorc Necrophades', 'fiends', ['FIEND_LORD']),
 ('DM', 'Priest Seto and Kisara', 'Blue-Eyes', ['BLUE']),
 ('GX', 'Jaden Yuki', 'Elemental HERO, Neos, Winged Kuriboh', ['HERO_E', 'COMEDY']),
 ('GX', 'Supreme King Jaden', 'Evil HERO', ['HERO_DARK', 'FIEND_LORD']),
 ('GX', 'Aster Phoenix', 'Destiny HERO', ['HERO_DARK', 'TIME']),
 ('GX', 'Chazz Princeton', 'Ojama, Armed Dragon, VWXYZ', ['COMEDY', 'DRAGON_LV', 'S_UNION']),
 ('GX', 'Zane Truesdale', 'Cyber Dragon, Cyberdark', ['CYBER']),
 ('GX', 'Syrus Truesdale', 'Vehicroids', ['VEH_CAR']),
 ('GX', 'Alexis Rhodes', 'Cyber Angels, Cyber Blader', ['FAIRY_MAIDEN', 'M_RITUAL']),
 ('GX', 'Dr. Vellian Crowler', 'Ancient Gear', ['CLOCK']),
 ('GX', 'Tyranno Hassleberry', 'dinosaurs', ['DINO']),
 ('GX', 'Bastion Misawa', 'element-based decks', ['ELEMENT']),
 ('GX', 'Jesse Anderson', 'Crystal Beasts', ['GEM']),
 ('GX', 'Atticus Rhodes', 'Red-Eyes', ['RED', 'MUSIC']),
 ('GX', 'Sartorius', 'Arcana Force', ['FORTUNE']),
 ('GX', 'Axel Brodie', 'Volcanic', ['VOLCANO']),
 ('GX', 'Jim Crocodile Cook', 'Fossil Fusion', ['DINO']),
 ('GX', 'Adrian Gecko', 'Cloudian', ['WIND']),
 ('GX', 'Professor Viper', 'Venom snakes', ['MUTANT']),
 ('GX', 'Kagemaru', 'Sacred Beasts', ['EVILGODS']),
 ('GX', 'Yubel', 'Yubel', ['EVILGODS']),
 ('GX', 'Camula', 'vampires', ['VAMPIRE']),
 ('GX', 'Titan', 'fiends', ['FIEND_LORD']),
 ('GX', 'Tania', 'Amazoness', ['WOMEN']),
 ('GX', 'Don Zaloog', 'Dark Scorpions', ['THIEF']),
 ('GX', 'Professor Banner', 'alchemy', ['BOOKS']),
 ("5D's", 'Yusei Fudo', 'Junk, Synchron, Stardust Dragon', ['JUNK', 'SIGNER']),
 ("5D's", 'Jack Atlas', 'Resonators, Red Dragon Archfiend', ['JUNK', 'SIGNER', 'FIEND_LORD']),
 ("5D's", 'Akiza Izinski', 'Black Rose Dragon, plants', ['ROSE', 'PSYCHIC']),
 ("5D's", 'Crow Hogan', 'Blackwing', ['BIRD_WARRIOR']),
 ("5D's", 'Leo', 'Morphtronic, Power Tool Dragon', ['APPLIANCE', 'SIGNER']),
 ("5D's", 'Luna', 'Ancient Fairy Dragon, fairies', ['FAIRY_ANGEL', 'SIGNER']),
 ("5D's", 'Kalin Kessler', 'Infernity, Earthbound Immortal', ['S_DISCARD', 'EVILGODS']),
 ("5D's", 'Dark Signers (Roman, Greiger, Devack)', 'Earthbound Immortals', ['EVILGODS']),
 ("5D's", 'Misty Tredwell', 'Reptilianne, Earthbound Immortal', ['MUTANT', 'EVILGODS']),
 ("5D's", 'Carly Carmine', 'Fortune Lady, Earthbound Immortal', ['FORTUNE', 'EVILGODS']),
 ("5D's", 'Rex Goodwin', 'Earthbound Immortal, the sun god', ['EVILGODS', 'EGYPT']),
 ("5D's", 'Sayer', 'Arcadia Movement psychics', ['PSYCHIC']),
 ("5D's", 'Tetsu Trudge', 'Goyo Guardian, Sector Security', ['SQUAD']),
 ("5D's", 'Lazar', 'clowns', ['CIRCUS']),
 ("5D's", 'Team Ragnarok', 'Aesir, Nordic', ['NORSE']),
 ("5D's", 'Bruno / Antinomy', 'T.G.', ['JUNK', 'VEH_CAR']),
 ("5D's", 'Aporia (Lester, Primo, Jakob)', 'Meklord Emperors', ['MACHINE_GOD']),
 ("5D's", 'Z-ONE', 'Timelords', ['TIME']),
 ("5D's", 'Paradox', 'Malefic', ['EVILGODS']),
 ("5D's", 'Sherry LeBlanc', 'fleur-de-lis knights', ['KNIGHT_HOLY', 'FLOWER']),
 ('ZEXAL', 'Yuma Tsukumo', 'Utopia, Gagaga', ['M_XYZ', 'COMEDY']),
 ('ZEXAL', 'Shark / Nash', 'Number sharks, Barians', ['SHARK', 'M_XYZ']),
 ('ZEXAL', 'Kite Tenjo', 'Photon, Galaxy-Eyes', ['GALAXY']),
 ('ZEXAL', 'IV', 'Gimmick Puppet', ['TOY']),
 ('ZEXAL', 'III', 'Chronomaly', ['LOST']),
 ('ZEXAL', 'Mizael', 'Galaxy-Eyes Tachyon Dragon', ['GALAXY']),
 ('ZEXAL', 'Vector', 'Umbral Horror', ['NIGHTMARE']),
 ('ZEXAL', 'Alito', "Battlin' Boxer", ['FIGHT']),
 ('ZEXAL', 'Rio Kastle / Merag', 'ice and water', ['ICE', 'ATLANTIS']),
 ('ZEXAL', 'Anna Kozuki', 'trains', ['VEH_TRAIN']),
 ('ZEXAL', 'Cathy', 'cats', ['CAT']),
 ('ZEXAL', 'Barian Emperors', 'Barian Numbers', ['M_XYZ']),
 ('ARC-V', 'Yuya Sakaki', 'Performapal, Odd-Eyes, Pendulum Magicians', ['CIRCUS', 'DIMENSION', 'DARKMAGIC']),
 ('ARC-V', 'Yuzu Hiiragi', 'Melodious', ['MUSIC']),
 ('ARC-V', 'Gongenzaka', 'Superheavy Samurai', ['SAMURAI']),
 ('ARC-V', 'Sora Perse', 'Fluffal, Frightfur, Edge Imp', ['TOY']),
 ('ARC-V', 'Declan Akaba', 'D/D, Dark Contract', ['FIEND_PACT', 'TIME']),
 ('ARC-V', 'Shay Obsidian', 'Raidraptor', ['BIRD_CYBER']),
 ('ARC-V', 'Yuto', 'Phantom Knights, Dark Rebellion', ['THIEF', 'DIMENSION']),
 ('ARC-V', 'Yugo', 'Speedroid, Clear Wing', ['VEH_CAR', 'DIMENSION']),
 ('ARC-V', 'Yuri', 'Predaplant, Starving Venom', ['CARNIVORE', 'DIMENSION']),
 ('ARC-V', 'Zarc', 'Supreme King dragons', ['DIMENSION']),
 ('ARC-V', 'Celina', 'Lunalight', ['CAT']),
 ('ARC-V', 'Rin', 'Windwitch', ['WIND']),
 ('ARC-V', 'Lulu Obsidian', 'Lyrilusc', ['BIRD_WILD']),
 ('ARC-V', 'Dennis McField', 'Performage', ['CIRCUS']),
 ('ARC-V', 'Gloria and Grace Tyler', 'Amazoness', ['WOMEN']),
 ('ARC-V', 'Tsukikage', 'ninja', ['NINJA']),
 ('ARC-V', 'Ayu', 'Aquaactress', ['ATLANTIS']),
 ('ARC-V', 'Leo Akaba', 'Academia Fusion', ['M_FUSION', 'CLOCK']),
 ('VRAINS', 'Playmaker', 'Code Talker', ['DATA_CODE']),
 ('VRAINS', 'Ai', '@Ignister', ['DATA_CODE']),
 ('VRAINS', 'Revolver', 'Rokket, Borrel', ['DATA_HANOI', 'DRAGON_GOD']),
 ('VRAINS', 'Soulburner', 'Salamangreat', ['FIRE_BEAST']),
 ('VRAINS', 'Blue Angel / Blue Maiden', 'Trickstar, Marincess', ['MUSIC', 'ATLANTIS']),
 ('VRAINS', 'Go Onizuka', 'Gouki', ['FIGHT']),
 ('VRAINS', 'Ghost Gal', 'Altergeist', ['DATA_HACK', 'THIEF']),
 ('VRAINS', 'Specter', 'Sunavalon', ['FOREST']),
]

# Start era: the era of the first card, with overrides where YGOPRODeck counts an older generic card.
ERAS = [('dm', 'DM'), ('gx', 'GX'), ('5ds', "5D's"), ('zexal', 'ZEXAL'), ('arcv', 'ARC-V'), ('vrains', 'VRAINS'), ('post', 'Later')]
STARTS = [('2005-09-01', 'gx'), ('2008-07-01', '5ds'), ('2011-07-01', 'zexal'), ('2014-07-01', 'arcv'), ('2017-03-01', 'vrains'), ('2020-01-01', 'post')]
OVERRIDE = {'Magician': 'arcv', 'Photon': 'zexal', 'Cipher': 'zexal', 'Spellbook': 'zexal', 'Junk': '5ds', 'Synchron': '5ds',
            'Resonator': '5ds', 'Stardust': '5ds', 'Genex': '5ds', 'Odd-Eyes': 'arcv', '-Eyes Dragon': 'arcv', 'Performapal': 'arcv',
            'Melodious': 'arcv', 'Deskbot': 'arcv', 'Ice Barrier': '5ds', 'Gagaga': 'zexal', 'Gogogo': 'zexal', 'Utopia': 'zexal',
            'Geargia': 'zexal', 'Masked HERO': 'zexal', 'Fabled': '5ds', 'Rose Dragon': '5ds', 'Legendary Knight': 'arcv',
            'Cyber Dragon': 'gx', 'Ancient Gear': 'gx', 'Batteryman': 'gx', 'Earthbound': '5ds', 'Egyptian God': 'dm',
            'Speedroid': 'arcv', 'Roid': 'gx', 'Magician Girl': 'dm'}
def era_of(d):
    e = 'dm'
    for s, n in STARTS:
        if d >= s: e = n
    return e

data = json.load(open(CARDS, encoding='utf8'))
dates = collections.defaultdict(list)
for c in data['cards']:
    a = c.get('archetype')
    if a:
        ds = [x for x in (c.get('tcgDate'), c.get('ocgDate')) if x]
        dates[a].append(min(ds) if ds else '9999')
missing = [a for a in dates if a not in A]
unknown = [a for a in A if a not in dates]
if missing or unknown:
    print('MISSING', missing); print('UNKNOWN', unknown); sys.exit(1)
start, count, span = {}, {}, {}
for a, ds in dates.items():
    ds = sorted(ds)
    count[a] = len(ds)
    start[a] = OVERRIDE.get(a) or era_of(ds[0])
    span[a] = sorted({era_of(x) for x in ds if x != '9999'}, key=[e for e, _ in ERAS].index)

def by_era(key):
    groups = collections.defaultdict(list)
    for a, k in A.items():
        if k == key: groups[start[a]].append(a)
    return groups

LABEL = dict(ERAS)
def fmt(a):
    last = span[a][-1] if span[a] else start[a]
    order = [e for e, _ in ERAS]
    more = f', to {LABEL[last]}' if order.index(last) > order.index(start[a]) else ''
    return f'{a} ({count[a]}{more})'

lines = ['# Themes for distributing cards to characters', '',
 f'Every archetype the game\'s engine can run ({len(A) - 1} in YGOPRODeck\'s data) is placed in one theme here. Each theme lists its archetypes by the era they start in, so a character can keep one identity from Duel Monsters to VRAINS. ', '',
 '- **Eras** use the planner\'s first-tier dates: DM (to Aug 2005), GX (to Jun 2008), 5D\'s (to Jun 2011), ZEXAL (to Jun 2014), ARC-V (to Feb 2017), VRAINS (to 2019). **Later** is after VRAINS; those cards only reach the campaign if you put them in a pack.',
 '- An archetype sits in the era of its first card, and most keep getting support afterwards. The number is its engine-supported cards.',
 '- **Glue** means cards outside any archetype (types, attributes, mechanics) that carry the theme through eras where it has no archetype yet. This matters most in DM and GX.',
 '- **Fits** names canon duelists who match. It\'s a starting point, not a rule.',
 '- Strategies (at the end of the table) can be combined with any flavour theme.', '- The same tables are in `themes.xlsx` (sheets Themes and Notes, with a short description of each theme) and the duelists are in `characters.xlsx`.', '']
def cells(key):
    g = by_era(key)
    return [', '.join(f'{a} ({count[a]})' for a in sorted(g.get(e, []), key=str.lower)) for e, _ in ERAS]

TITLE = {k: t for _, themes in FAMILIES for k, t, _, _ in themes}
TITLE.update({k: t for k, t, _ in STRATEGIES})
known = set(TITLE) | {'NOT'}
bad = {k for k in A.values() if k not in known} | {k for c in CHARS for k in c[3] if k not in known}
if bad: sys.exit(f'unknown theme keys: {bad}')
empty = [t for _, themes in FAMILIES for k, t, _, _ in themes if k not in A.values()]
if empty: sys.exit(f'themes without archetypes: {empty}')

who = collections.defaultdict(list)  # theme -> duelists (main theme first)
for main in (True, False):
    for era, name, _, keys in CHARS:
        for i, k in enumerate(keys):
            if (i == 0) == main: who[k].append(name if main else f'{name} (secondary)')

HEAD = ['Theme'] + [lab for _, lab in ERAS] + ['Glue', 'Characters']
rows = []  # family, title, description, one cell per era, glue, characters
for fam, themes in FAMILIES:
    for key, title, desc, glue in themes:
        rows.append([fam, title, desc] + cells(key) + [glue, ', '.join(who[key])])
for key, title, glue in STRATEGIES:
    rows.append(['Strategies and summoning', title, ''] + cells(key) + [glue, ', '.join(who[key])])
char_rows = [[era, name, canon, TITLE[keys[0]], ', '.join(TITLE[k] for k in keys[1:])] for era, name, canon, keys in CHARS]
CHAR_HEAD = ['Era', 'Duelist', 'Canon deck', 'Main theme', 'Other themes']

PIPE = chr(124)
esc = lambda t: t.replace(PIPE, chr(92) + PIPE)
lines += ['## Themes', '', '| ' + ' | '.join(HEAD) + ' |', '|' + '---|' * len(HEAD)]
fam_seen = None
for r in rows:
    if r[0] != fam_seen:
        fam_seen = r[0]
        lines.append(f'| **{esc(fam_seen.upper())}** |' + ' |' * (len(HEAD) - 1))
    lines.append('| ' + ' | '.join([f'**{esc(r[1])}**'] + [esc(c) for c in r[3:]]) + ' |')
lines += ['', '## Characters', '', '| ' + ' | '.join(CHAR_HEAD) + ' |', '|' + '---|' * len(CHAR_HEAD)]
lines += ['| ' + ' | '.join(esc(c) for c in r) + ' |' for r in char_rows]

FEMALE = 'Amazoness, Harpie, Allure Queen, Magician Girl, Fortune Lady, Cyber Angel, Melodious, Prediction Princess, Lunalight, Aroma, Lyrilusc, Witchcrafter, Trickstar, Marincess, Dragonmaid, Sky Striker, Lady of Lament, Valkyrie, Exosister, Evil★Twin, Live☆Twin, Spright, Labrynth, Purrely, Diabell, White Forest, Azamina, Mikanko, Vaalmonica, Elfnote'
NOTS = ', '.join(f'{a} ({count[a]})' for a in sorted((a for a, k in A.items() if k == 'NOT' and not a.startswith('|')), key=str.lower))
lines += ['', '## Female-led archetypes', 'For characters whose identity is "female" (like Téa\'s white magic): archetypes whose monsters are mostly women, across all themes.', '', FEMALE + '.',
          '', '## Not themes', '', 'Card-name families and database labels without a shared theme. Use them as glue, not as an identity.', '', NOTS, '']
open(OUT, 'w', encoding='utf8').write('\n'.join(lines))

# Workbook: Themes, Characters, Notes.
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
wb = Workbook()
FONT, BOLD = Font(name='Arial', size=10), Font(name='Arial', size=10, bold=True)
HEAD_FILL = PatternFill('solid', fgColor='1F3864')
HEAD_FONT = Font(name='Arial', size=10, bold=True, color='FFFFFF')
BANDS = [PatternFill('solid', fgColor='FFFFFF'), PatternFill('solid', fgColor='EEF2F8')]
WRAP = Alignment(wrap_text=True, vertical='top')
LINE = Border(bottom=Side(style='thin', color='C8CED8'))

def sheet(ws, head, data, widths, band_col):
    ws.append(head)
    for c in ws[1]:
        c.font, c.fill, c.alignment = HEAD_FONT, HEAD_FILL, Alignment(wrap_text=True, vertical='center')
    band, prev = 1, None
    for r in data:
        if r[band_col] != prev:
            band, prev = 1 - band, r[band_col]
        ws.append(r)
        for i, c in enumerate(ws[ws.max_row]):
            c.font = BOLD if i == band_col + 1 else FONT
            c.alignment, c.fill, c.border = WRAP, BANDS[band], LINE
    for i, w in enumerate(widths):
        ws.column_dimensions[chr(65 + i)].width = w
    ws.freeze_panes = ws.cell(row=2, column=band_col + 3)
    ws.auto_filter.ref = ws.dimensions

ws = wb.active
ws.title = 'Themes'
sheet(ws, ['Family', 'Theme', 'Description'] + HEAD[1:], rows, [18, 26, 30] + [26] * len(ERAS) + [34, 34], 0)
notes = wb.create_sheet('Notes')
for r in [['Eras', 'DM to Aug 2005, GX to Jun 2008, 5D\'s to Jun 2011, ZEXAL to Jun 2014, ARC-V to Feb 2017, VRAINS to 2019, Later after that (only in the campaign if you put it in a pack).'],
          ['Archetype cells', 'Archetypes listed in the era of their first card, with their number of engine-supported cards. Most keep getting support afterwards.'],
          ['Glue', 'Cards outside any archetype that carry a theme through eras without a matching archetype.'],
          ['Characters', 'Canon duelists whose main theme this is; "(secondary)" marks a supporting theme. The full duelist list is in characters.xlsx.'],
          ['Female-led archetypes', FEMALE], ['Not themes', NOTS],
          ['Source', 'YGOPRODeck card database (engine-supported cards only), built by tools/campaign_planner/build_themes.py']]:
    notes.append(r)
for row in notes.iter_rows():
    for i, c in enumerate(row):
        c.font, c.alignment = (BOLD if i == 0 else FONT), WRAP
notes.column_dimensions['A'].width, notes.column_dimensions['B'].width = 22, 120
wb.save(OUT.rsplit('.', 1)[0] + '.xlsx')
cwb = Workbook()
cwb.active.title = 'Characters'
sheet(cwb.active, CHAR_HEAD, char_rows, [9, 26, 40, 28, 50], 0)
cwb.save(OUT.rsplit('/', 1)[0] + '/characters.xlsx' if '/' in OUT else 'characters.xlsx')
print('themes', len(rows) - len(STRATEGIES), 'strategies', len(STRATEGIES), 'archetypes', len(A) - 1, 'characters', len(CHARS))
