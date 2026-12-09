# Table One

A streak mode next to the campaign (main menu → **Table One**), ported from the King of the Hill mode of the user's
Master Duel mod (`YGOmaster-tcg-rogue`, server code `YgoMasterServer/KingOfTheHill.cs`). The campaign, the Locals
Gauntlet and their saves are not touched. Draft Night (`docs/DRAFT-NIGHT.md`) is built the same way.

## How a run plays

- **Formats:** GOAT, Edison, HAT and TOSS. Each has 400 duelists with a deck of their own (the same roster with
  different decks per format) and a legal card pool with the format's copy limits.
- **Ways in:**
  - a duelist's fixed deck, or **Random**; you face the other 399;
  - **Build your own:** the format's whole pool with its copy limits; you face all 400. *Copy a duelist's deck* fills
    the editor with a roster deck to start from;
  - **Instant draft:** 200 different random cards of the pool, three copies each (the copy limits still apply); you
    face all 400. *Fill to 40* builds a playable start (about 18 monsters, the rest Spells and Traps).
  Custom decks: 40–60 Main, up to 15 Extra, edited between duels.
- **Speed duel** (2026-11-29): a toggle on the roster. 4000 LP for both, three Monster and Spell & Trap zones, custom
  decks from 20 cards; a character deck and every opponent play their prepared speed deck (`data/speed-decks.json`,
  `tools/build_speed_decks.py`: 20 Main Deck cards reduced from their own deck, so they never leave its card pool;
  same mix of Monsters, Spells and Traps, strongest cards by card power first; Extra Deck unchanged).
- **Deck scores on the roster** (2026-11-29): every duelist shows the score of the deck they play (the speed deck's when
  the toggle is on; `table_one.scores()`); the roster sorts by roster order, name, deck score (high or low first) or era.
- **Opponents:** random, without repeats until the roster is used up, then it refills. A reel shows the draw, as at
  the Gauntlet's tables.
- **Results:** a win adds to the streak; a draw resets the streak but the run goes on; a loss or surrender ends the
  run. A duel that was started and never reported (the app closed) keeps its opponent: *Resume duel*.
- **Records:** per format (wins, losses, draws, best streak) and per duelist, Build your own and Instant draft
  (Records page, best streak first).
- **Duels:** the Gauntlet's duel path and rule set. A duel where either deck holds a Link Monster gets the Pendulum and
  Extra Monster Zones, one with a Pendulum Monster the Pendulum Zones (in practice: TOSS), as in the Gauntlet. With a
  duelist's deck, that duelist's portrait and name are shown on your side.

## Files

| File | What it is |
|---|---|
| `tools/import_table_one.py` | Converts `YgoMaster/Data/KingOfTheHill` (Formats, Pools, DeckNames) into `data/table-one.json`. Card ids go from Master Duel ids to passcodes through `YgoMaster/Data/YdkIds.txt`, preferring the passcodes the game already uses. Run it again after changing the source data. |
| `data/table-one.json` | Generated: the formats with their rosters and pools, and the 3 cards neither the campaign nor the Gauntlet has (Bubble Blaster, Bubble Illusion, The Grave of Enkindling). |
| `table_one.py` | The rules. Commands `tableone-*` from the client (`android/mobile_backend.py`). Save: `saves/table-one.json`. |
| `android/web/table-one-ui.js` | Hub, roster, run, custom deck editor and records. It extends the Gauntlet's screen class (`gauntlet-ui.js`); styles `t1-*` in `gauntlet.css`. |
| `android/web/mobile.js` | Menu entry; `openTableOne`, and the duel through `startGauntletDuel` (`info.ui`, `info.self`). |
| `tools/test_table_one.py` | Rules test, including a full run through all 399 opponents. |
| `android/test_table_one_duels.mjs` | CPU duels with roster decks of every format: every card is known to the engine and no script fails. |

Portraits are the Gauntlet's (`assets/gauntlet/portraits/<icon id>.jpg`); all 400 were already there.

## Not done yet

- Every format uses the Gauntlet's rule set. The Master Duel version picked a profile per format: its old-rule
  profile for GOAT, Edison and HAT, the modern engine for TOSS.
- Card texts and effects are this engine's: old errata and rulings of the formats are not restored.
- The CPU plays every deck with the same logic; combo and control decks are hard for it, as in the Master Duel mod.
- With Build your own and Instant draft, the player is shown as Yami Yugi in duels.
- Translations: the Table One screens stay English (`data-no-i18n`), like the Gauntlet's.

## Relics, LP carry over and planner changes (2026-11-29)

- **Relics** (2026-11-29): every opponent of the three modes and every OC portrait has an assigned relic (`data/mode-relics.json`, `tools/assign_mode_relics.py`: the relic the deck's cards fit best, measured against an average deck). With relics on, the player plays one relic and every opponent plays their own. Change single assignments in the planner's Modes tab (`data/mode-overrides.json`).
  Table One: a **Relics** toggle on the roster; the chosen duelist's assigned relic is pre-selected in the detail panel, tap it to choose another (or Random, or none). Random uses the drawn duelist's relic, custom decks a random one.
- **LP carry over** (2026-11-29): an option; after a win the LP left start the next duel, a loss or a draw starts it at full LP.
- With **Speed duel** on, the roster's deck preview shows the duelist's 20-card speed deck.
