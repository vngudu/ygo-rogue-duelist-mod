# Rogue Duelist TCG Expansion: changelog

## 1.0.11 (2026-12-21), on base game v0.2.65

### Base game v0.2.65
- The mod now runs on base game v0.2.65: the Blindfold boss curse, Double-Click to Play (Settings › Gameplay), double tap to activate a card's only effect, card lookup from the run screens, shiny cards, real pull rates for the real sets, quick restart (hold R), Endless Mode via the deck editor, Draft hosting and tournament rules, Mod Maker dependencies and subtypes, many CPU fixes and more (see the in-game patch notes). All TCG Expansion modes and fixes are kept; the new features were checked against them (Total ATK leaves Blindfold's hidden monsters out).

### Fixes
- Locals Gauntlet deck builder: the card count (Main, Extra, banlist, what's missing) stays at the top while you scroll again. It had scrolled away since 1.0.9.
- PC: `Start Rogue Duelist.cmd` explains what to do when the "game files" folder or `server.ps1` is missing (started from inside the ZIP, or removed by an antivirus) instead of Windows' "The system cannot find the path specified". It also finds PowerShell on PCs where it is not on the PATH.

## 1.0.10 (2026-12-20), on base game v0.2.64

### Small updates (new)
- The update button now downloads only the files that changed, not the whole 1 GB game. Skipped versions are fine: it goes straight to the newest version and fetches each changed file once.
- PC (Windows, Linux, Steam Deck): the game installs the update and restarts by itself, without unzipping or replacing folders.
- Android: the update installs inside the app, with no APK install prompt. A release that changes the app itself (not only game files) still downloads the full APK.
- Every file is checked before it is used, and nothing changes until all have arrived. If an update fails, you keep the previous version.
- From 1.0.9 or older, install 1.0.10 by hand once (as before); small updates start from there.

### Adaptive offers (new)
- Settings for Locals Gauntlet and Draft Night: **Adaptive offers** Off, Light, Balanced or Strong (Draft Night also Very strong). Booster slots, staple spins, side rewards and draft picks lean toward cards that fit what you already have (named in your cards' texts, same archetype, related, owned, main monster Type). The Gauntlet shop's Buy tab marks fitting cards and lists them first. New runs and drafts start on Balanced; older ones stay off.
- Draft Night: the archetype bonus setting is gone; adaptive offers cover it.

### Total ATK display (new)
- Tap TURN (or hold the middle mouse button) in a duel to see TOTAL (the ATK of your face-up Attack Position monsters) and LEFT (what you can still swing this turn, extra attacks included), for both sides.

### Fixes
- With the All-in-One mod installed, Locals Gauntlet, Table One, Draft Night and Duel Puzzles duels got Extra Monster Zones under rules without them (GOAT, Master Rule 1-3, Speed, Rush). These duels keep their own rules now.
- Mod checks, mod updates and Install from link failed with "Failed to fetch" in the offline TCG build. They work again.
- Classic Playmat (and other skins with a picture pinned to the board): zone frames were stretched out of shape. Each tile now keeps its own shape.
- Locals Gauntlet: leaving the Gauntlet right after the shop's fee and focus wheels could draw the Gauntlet map over the next mode (for example Table One), which then could not go on.
- Table One: "New run" could fail right after opening it.
- More TCG Expansion texts translated in all 11 languages (Locals Gauntlet table names, shop and reward sentences with numbers, "losses per table").

## 1.0.9 (2026-12-18), on base game v0.2.64

### Base game v0.2.64
- The mod now runs on base game v0.2.64: Turkish, the new main menu cards and deck editor look, Paper and Ink duel looks, drag to attack from Main Phase 1, dual screens, fullscreen in browsers, music that keeps playing between screens, Damage Step relic blocks, mod loader updates and more (see the in-game patch notes). All TCG Expansion modes and fixes are kept.

### Translations
- All TCG Expansion text in all 11 game languages (German, Spanish, French, Italian, Portuguese, Japanese, Korean, Simplified and Traditional Chinese, Arabic, and Turkish, new in base v0.2.64): Locals Gauntlet, Table One, Draft Night, Labyrinth Run (cards, enemies, relics), Card Quiz, Duel Puzzles, TCG achievements and the mod's settings, about 5,600 texts each. Card, archetype, duelist, deck, set and format names stay as written.

### Fixes
- Locals Gauntlet, Free run: after a win the map went back to the first table, and the deck builder always checked the first table's banlist. The map now opens on the next table, and the deck builder checks the banlist of the table you select on the map.
- Locals Gauntlet deck builder: with a big growing pool (about 1,000 cards), adding or removing a card could take minutes on a phone. The pool is now shown in pages (Cards per page: 60, 120, 240 or all), and a tap only updates the deck and that card.

## 1.0.8 (2026-12-15), on base game v0.2.62

### Fix
- Locals Gauntlet shop: buying and protecting cards did nothing (the Buy and Protect buttons stayed off after tapping a card). Came with the E-ink labels in 1.0.6.

## 1.0.7 (2026-12-15), on base game v0.2.62

### Fix
- Locals Gauntlet, Table One and Draft Night: the game froze when a duel ended (opponent or you at 0 LP) and never showed the result. Came with the v0.2.62 update in 1.0.6.

## 1.0.6 (2026-12-15), on base game v0.2.62

### Base game v0.2.62
- The mod now runs on base game v0.2.62: 26 new opponents and new decks from the cpu-decks forum, Pure Chaos, the Unbound Rite rework, relic effect bullet lines and new relic art, Tag tournaments and tournament achievements, run deck saving, the controller pointer and drop-down picker, and more (see the in-game patch notes). All TCG Expansion modes and fixes are kept.

### Display modes and E-ink (new)
- Settings › Display › **Display Mode**: Normal, Battery Saver, Low-end Device or E-ink in one tap. Changing a single switch shows "Custom"; Normal puts everything back.
- **E-ink Screen** switch: no motion (each change is one screen refresh), plain black backgrounds, high-contrast white text and selection frames, SPELL / TRAP labels on card tiles. For e-readers like Boox.
- The Gauntlet, Table One, Draft Night and Labyrinth Run screens now honor Performance Mode and Reduce Motion (no pulsing tables, glows, foil shine or lunges).

## 1.0.5 (2026-12-11), on base game v0.2.56

### Update button (new)
- A download arrow in the main menu's top-left corner checks GitHub for a new TCG Expansion version. It asks first ("This connects to the internet once"), then shows "No update available" or the new version and its download size, and downloads only after you confirm. Android installs it over the old app (progress stays); PC downloads the zip. The game stays offline otherwise. 1.0.4 has no button: install 1.0.5 by hand once.

### Locals Gauntlet: speed
- Tables map: clicking a table took about 6 s with all 432 tables; now about 0.03 s. Drawing an opponent and other map redraws are just as fast now.
- Shop: tapping a card no longer redraws the whole pool (0.7 s → 0.14 s with 700 cards). Same for choosing cards to retire.
- Long card pools (shop Protect tab, Retire) show in pages: Cards per page 60 · 120 · 240 · All, remembered per device (default 120).
- Foil shine in card lists only moves on the selected or hovered card.

### Duels
- The opponent's hand is always visible, with its card count as a badge.

## 1.0.4 (2026-12-09), on base game v0.2.54

### Labyrinth Run (new)
- TCG Expansion › **Labyrinth Run**: a deck-building climb through a labyrinth. You play one monster as your hero; its LP are your HP, and ATK and DEF power your attack and block cards (each card says how, e.g. "Deal 650 damage (25% of ATK)"). Swipe a card up to play it, or drag it onto an enemy to target that enemy.
- **15 heroes**: Dark Magician, Cyber Dragon, Gladiator Beast Heraklinos, Elemental HERO Neos, Ancient Gear Golem, Ultimate Conductor Tyranno, Stardust Dragon, Red Dragon Archfiend, Black-Winged Dragon, Galaxy-Eyes Photon Dragon, Dark Rebellion Xyz Dragon, Judgment Dragon, Odd-Eyes Pendulum Dragon, Great Shogun Shien and Super Vehicroid Jumbo Drill. Each has a starting deck, a card pool of about 60 archetype cards with three build paths, its own relic and 2–3 mechanics of its own (shown as buttons on the hero page). Cards of your hero carry its badge, also on the hero portrait.
- 1,506 cards with upgraded "+" versions, 195 relics, 29 consumables, 8 events and shops, rest sites and treasure on the map. Only the card art is shown; tap a card or reward to read it before taking it.
- **Six acts, one per era**: Duel Monsters, GX, 5D's, ZEXAL, ARC-V and VRAINS, each with its own map, opponents and three bosses. A climb starts with Act 1; clearing a climb through every unlocked act opens the next era, and the hero page sets how many acts a climb goes through. Beating an act's boss heals you and gives coins, a relic and a rare card choice.
- **161 opponents** in 143 fights, with mechanics from the card game: Tuners, Overlay Units, Link Arrows, Hand Traps, Maxx "C", Kaiju, Flip Effects, tokens and monsters left behind on death (Giant Rat summons Sangan), Toon World, Battle Fury, Life Drain and more. Tap an enemy's badge or move to see what it does. Every boss has its own last stand below half LP. Damage shows the final number with the normal one struck through beside it.
- **Ascension 0–10.** A level unlocks by clearing the one below in a long enough climb: A1–A2 any climb, A3–A4 2 acts, A5–A6 3, A7–A8 4, A9 5, A10 all 6. Hero levels unlock rarer cards; the hero page has **Starting deck** and **Card pool** (cards still locked are greyed out and say how to unlock them).
- Runs are saved, also in the middle of a duel. The duel uses your sleeve, playmat, zone backgrounds and Cosmetics music (♪ shows the song).
- **Editor** in the mode for cards, heroes, opponents, fights, relics, consumables and events, with art replacement, **Export** and **Import** (tick each change you want). A PC version runs as its own page from the phone server (`labyrinth-editor.html`); it is not part of the APK or webapp.

### Draft Night: settings
- Every cube is now a singleton list, and each cube uses the TCG banlist of its format date (Duelist Kingdom Oct 2002, Goat Apr 2005, Perfect Circle Sep 2007, Edison Mar 2010, HAT Apr 2014, Duelist Alliance Jul 2014, TOSS Oct 2019).
- New **Settings** per cube: Copies (Singleton or Multi, up to 3), Cards reappear, Banlist (on by default), cards shown (2–10) and kept per round, number of Main Deck rounds, Archetype bonus and Similar strength. The defaults draft as before.
- The title shows the round count, e.g. "Round 8 / 17".

### Locals Gauntlet and Table One
- New option **No banlist**.
- Duel Points shop: the Buy, Protect and Spin button is pinned to the bottom of the screen next to Continue, so there's no scrolling back up.
- Duelists' deck views show how many copies of each card are in the deck.

### Phone layout
- All TCG Expansion screens checked at phone size: main buttons float at the bottom (Start, Keep, Retire, Continue, Next puzzle, Start quiz), settings and rarely used overviews are folded with a one-line summary, and tapping a setting or fold no longer jumps the page.
- End run / End draft are a flag button in the header.
- Card Quiz: swipe left for the next card; the Next button stays at the bottom. Highscore and run count save with every answer, so reloading or closing no longer loses them.
- The song info in duels is a small ♪ button instead of a banner over the field.

### Friends version
- **Linux and Steam Deck**: `Start Rogue Duelist.sh` starts the game in its own browser window (README.txt explains adding it to Steam as a Non-Steam Game). It uses `game files/server.py`, which needs only Python 3.
- **Docker**: `Dockerfile` and `compose.yaml`; `docker compose up -d` serves the game to your network on port 47120.

## 1.0.3 (2026-12-08), on base game v0.2.54

### Duel Puzzles (new)
- TCG Expansion › **Duel Puzzles**: 373 puzzles copied from Duelist World, which ships the Project Ignis (EDOPro) puzzle collection (AGPL-3.0, license included):
  - RUSH DUEL: Dawn of the Battle Royale: 218
  - Miscellaneous (community puzzles): 48
  - World Championship: 47
  - Nightmare Troubadour: 19
  - Duel Links (Speed Duels): 15
  - Tutorials: 15
  - GX Spirit Caller: 11
- Each puzzle runs its own original script in this game's engine, with its own LP, opponent name, rules (Master Rule 2 to 5, Speed Duel or Rush Duel) and "win this turn" rule.
- No Rogue Duelist portraits in puzzles: you play as your TCG identity (the name and portrait chosen in the Gauntlet), and the opponent shows the art of the card it is named after, else the "Question" art.
- The briefing shows every card, the goal, the complexity where given and, for 85 puzzles, the written solution (hidden until you open it). In the duel, the pause menu has the goal, Restart puzzle and Puzzle list. Solved puzzles get a check mark, and "Next puzzle" takes you to the next unsolved one.
- 85 of the 458 puzzles are left out: 82 need anime-only or unofficial cards this game doesn't have, and 3 don't run correctly in this engine.
- `tools/import_duelist_world_puzzles.py` imports them from the Duelist World archive (never run) into `assets/personal/puzzles`. `tools/test_puzzles.mjs` loads every puzzle in the engine and checks that giving up loses.
- Tutorials come first and Duel Links last; "Next puzzle" follows the same order.

### Card Quiz (new)
- TCG Expansion › **Card Quiz**: guess cards from their art. Choose an era (Duel Monsters, GX, 5D's, ZEXAL, ARC-V, VRAINS or All eras) and any mix of 16 question types: name, effect text, flavor text, archetype, ATK, DEF, Level/Rank/Link, Pendulum Scale, card type, Spell/Trap kind, Attribute, Monster Type, beta name, TCG release year, first set and highest rarity.
- Only the art is shown, cut from the card. Three answers, one is right; after answering, the full card is shown. A run ends at the third wrong answer.
- Highscore per era, and right/asked statistics per era and question type (TCG Expansion › Card Quiz › Statistics).
- 10,165 cards, from the offline YGOPRODeck data. `tools/build_quiz.py` writes `assets/personal/quiz/cards.json`.

### Locals Gauntlet: Duel Points shop (new)
- Every won duel pays Duel Points, scored like the Rogue Duelist duel rewards: 30 for the win plus points for what you did in the duel (summons, damage, big hits, a quick win and more), up to 400. There are no animations during the duel, only a summary afterwards from Tour Guide From the Underworld. Points stay with the run.
- Right after the duel, before the table fee, you can spend them:
  - **Protect** a card in your pool. Table fees never take protected cards. The price follows the copy's rarity, a little below buying one: Common 60, Short Print 70, Super Short Print 80, Rare 90, Super Rare 115, Ultra Rare 150, Secret Rare 200.
  - **Buy** a card of the table's product (the side deck at side tables), already protected. The price follows the card's rarity: Common 70, Short Print 80, Super Short Print 90, Rare 100, Super Rare 130, Ultra Rare 170, Secret Rare 230.
  - **Spin the staple wheel**: 70 for one of the 40 strongest cards the Gauntlet has given up to that table, already protected.
- Bought and spun cards count like kept reward cards, so you retire that many more. You can retire a protected card; a short warning says it gives up the card and its protection.
- The Card Trader hosts the fee, the reward and retiring. Both hosts use their own portraits (`assets/personal/hosts`); the public friends version, which has no personal files, shows their card art instead. Protected cards carry a gold shield in the pool and in the Gauntlet deck builder (lower left, with the number of protected copies when more than one).
- New run setting **Duel Points shop**, on in the Classic and Relaxed presets. It replaces the staple wheel (pick 1 of 3 after elite duels). Runs already in progress go on without the shop and without the staple wheel.

### Duel screen
- On wide screens the opponent's portrait could disappear behind playmats such as the Classic Playmat. It now stays in front.
- The song that's playing shows in the bottom-left corner (title and game). It fades in when the song changes and is hidden when music is off.

### CPU
- Learned from 10,000 more self-play duels on the current engine (16,500 in all); beat the previous CPU 127–118 (55 draws) in the strength test.
- Card power (deck scores, speed decks) rebuilt from 6,000 new CPU duels on the current engine, with no script errors (the previous run had 105).

### Android
- The app icon is now Kuriboh.

### Friends version
- The zip and its folder now always have the same name, `Rogue-Duelist-TCG.zip` with the folder `Rogue-Duelist-TCG`, so a new version just replaces the old one. The version is shown on the main menu and in README.txt.
- `Start Rogue Duelist.cmd` now also makes a "Rogue Duelist" shortcut next to it with the game's own icon (a .cmd file can't show an icon itself). README.txt says to use it from then on.

## 1.0.2 (2026-12-07), on base game v0.2.54

### Base game updated to v0.2.54
The original game's v0.2.54 release is merged in. Main points from its notes:
- Joey's pack adds Black Skull Dragon, Meteor Black Dragon and Meteor Dragon. Summoned Skull shows up more often. Insect Armor with Laser Cannon moves out of Rex Raptor's pack.
- Moth LV cards are tinted. The New run window is clearer. Relics get Normal / Fused / Shadow tabs, and Collection › Relics shows undiscovered fused relics as silhouettes.
- Every duelist in a tier has equal odds. Randomized cards no longer need a Challenge Level.
- Name Changer archetypes. Dragon Blood Fusion with renamed Blue-Eyes / Red-Eyes.
- Tag deck odds and starting-hand relics now apply to both players.
- Shadow Betting 1.5 can auto-play Destiny Duels.
- CPU fixes from the Dec 7 reports, including a Skilled Dark Magician summoned before the Spells that give it Spell Counters.
- Fixes for Magic Drain, Fusion Gate, Pandemonium and Dark Spirit.
- Smaller pack and meerkat images.
- The base game's mod loader is included but stays switched off.
- Online-only features from v0.2.54 (spectating rooms, Fallen Collectors refresh) don't apply because this edition stays offline.

### Rules follow the date
- Every Locals Gauntlet table, Table One format and Draft Night cube uses the rules of its date:
  - GOAT before 2008-08-05
  - Master Rule 1 until 2011-07-12
  - Master Rule 2 until 2014-07-11
  - Master Rule 3 until 2017-07-21
  - Master Rule 4 until 2020-04-01
  - Master Rule 5 after that
- The first player draws on turn 1 only under GOAT, MR1 and MR2.
- Pendulum Zones follow the era. Under MR3 they are separate zones; from MR4 on they are the outer Spell & Trap Zones.

### Duel screen
- Chain button: it no longer jumps around in the Master Rule 3 field layout. It sits in its own slot and stays in step with prompts that open and close.
- The card panel follows the card being played.
- Taps during the coin toss are queued instead of lost.
- Locals Gauntlet settings and presets.

### Cosmetics
- The Classic Playmat is unlocked from the start and starred in your favorites. Its achievement (clear Table 75-I) is gone. If you unstar it, it stays unstarred.

### Deck building
- The card count (Main / Extra, legality) stays at the top while you scroll through the deck and the pool. This applies to the Gauntlet, Table One, Draft Night and the Collection deck editor. On narrow screens each count stays on one line.

### Locals Gauntlet: starter deck
- New run → Starting point → **Starter deck**. Choose the usual starter themes, a random duelist's deck, or the deck of any duelist at your starting table. A duelist's deck becomes your card pool, then you choose the focus of your 4 starting boosters. That duelist never sits at your first table. This replaces the earlier "First opponent" choice.

### CPU
- Uses generic Fusion spells (Polymerization and "Fusion Summon 1 Fusion Monster" cards) with any fitting materials, cheapest first. In 200 test duels, Fusion spell plays went from 7 to 38.
- Takes more Link Summons, including a Link-1 that is at least as strong as its weakest monster.

### Speed Duels
- Scapegoat is out of every opponent's Speed deck and never offered in Speed drafts. It needs four free Monster Zones and the Speed field has three, so it could only be Set. Each deck gets another card from its normal deck instead.

### Text fixes
- Over 180 Locals Gauntlet deck names now use readable archetype names instead of internal codes. For example, "Chaos Impact - Gladc" is now "Chaos Impact - Gladiator Beasts", "Magical Hero - Darkmagc" is now "Magical Hero - Dark Magician", and "Immortal Destiny - Evilh" is now "Immortal Destiny - Evil HERO".
- Duelist names: Shane Jordan, Crow Hogan, Willa Mette, Jean-Michel Roger, Trueman, and "Rolf (Possessed)" with its missing bracket.

### Extras
- Two short videos show the Pendulum rules under Master Rule 3 and Master Rule 5 (`poster/pendulum-master-rule-3.mp4`, `poster/pendulum-master-rule-5.mp4`).
- New tests and tools:
  - `tools/simulate_modern_play.mjs`, a CPU-vs-CPU simulator for MR3–MR5 decks. 750+ duels ran with no errors or stuck duels.
  - Summon-mechanics tests by rule set.
  - The Speed Scapegoat test.
  - `tools/gauntlet_text_fixes.py`, so the name fixes survive a re-import.

## 1.0.1
Earlier release (base game v0.2.53).
