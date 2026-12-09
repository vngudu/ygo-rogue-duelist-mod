# Draft Night

A cube draft mode next to the campaign (main menu → **Draft Night**), ported from the Quick Draft mode of the user's
Master Duel mod (`YGOmaster-tcg-rogue`, server code `YgoMasterServer/QuickDraft.cs`). The campaign, the Locals
Gauntlet, Table One and their saves are not touched.

## How a draft plays

- **Cubes:** Duelist Kingdom, Goat, Perfect Circle, Edison, HAT, Duelist Alliance and TOSS, each with its own cards
  (212–624) and duelists (23–80).

  | Cube | Cards (Extra) | Duelists | Extra Deck rounds |
  |---|---:|---:|---:|
  | Duelist Kingdom | 314 (21) | 37 | 2 |
  | Goat | 624 (24) | 80 | 5 |
  | Perfect Circle | 381 (9) | 80 | 2 |
  | Edison | 521 (96) | 59 | 5 |
  | HAT | 212 (43) | 51 | 5 |
  | Duelist Alliance | 395 (108) | 55 | 5 |
  | TOSS | 331 (101) | 23 | 5 |

- **Drafting:** every round offers five different cards and you keep three. 15 Main Deck rounds (45 cards), then the
  cube's Extra Deck rounds, which you may skip. An offer bundles cards of similar strength (2026-11-29): the cards
  left are ranked by card power (see `docs/LOCALS-GAUNTLET.md`, Deck score; the cube's pick counts are part of it).
  A Main Deck offer holds 2 Monsters, 2 Spells and 1 Trap (2026-11-29), each kind from a window of neighbours at one
  random strength (a kind with too few cards left is filled up with the others); an Extra Deck offer comes from a
  window of eight neighbours around a random card. Cards with more copies left are likelier. A card can be drafted up to its copies in the cube, at most three times. Offers are saved,
  so closing the app does not reroll them.
- **Deck names** (2026-11-29): the source only notes how each deck was adapted, so `tools/deck_names.py` titles every
  opponent deck from its signature card ("Dark Magician: Where Legends Rest") or its theme ("No Rest beneath the
  Soil", "Shaddoll Gambit"), unique within a cube. `tools/import_draft_night.py` adds them.
- **Speed duel** (2026-11-29): a toggle on the hub before *New draft*. 4000 LP, three zones, decks from 20 cards; the
  cube's duelists play their prepared 20-card speed decks, reduced from their own decks (`data/speed-decks.json`).
- **Deck:** it starts as all your picks. Edit it between duels: 40–45 Main Deck cards from your Main picks, any of your
  Extra picks.
- **Duels:** a random duelist of the cube you have not beaten with this draft, shown by the reel. A win adds them to
  your beaten list (the streak); a draw changes nothing; a loss or surrender ends the draft. Beating every duelist
  clears the cube. A duel that was started and never reported keeps its duelist: *Resume duel*.
- **Records:** per cube (drafts, best streak, clears) and your wins, losses and draws against each duelist.
- **Duel rules:** the Gauntlet's duel path and rule set; Pendulum and Link Zones when a deck holds such a monster
  (Duelist Alliance, TOSS), as in the Gauntlet and Table One.

## Files

| File | What it is |
|---|---|
| `tools/import_draft_night.py` | Converts `YgoMaster/Data/QuickDraft/Cubes` into `data/draft-night.json`. Cube cards carry passcodes; opponent decks are converted through the cube's cards, else `card_mapper` in `tools/import_table_one.py`. |
| `data/draft-night.json` | Generated: the cubes (cards with copies and bands, draft sizes, duelists) and 32 cards the campaign, the Gauntlet and Table One lack. |
| `draft_night.py` | The rules. Commands `draftnight-*` from the client (`android/mobile_backend.py`). Save: `saves/draft-night.json`. |
| `android/web/draft-night-ui.js` | Hub, draft, review, run, deck editor and records; extends the Gauntlet's screen class. Styles `dn-*` (and Table One's `t1-*`) in `gauntlet.css`. |
| `android/web/mobile.js` | Menu entry, `openDraftNight`, and `modeUI`, which returns a finished duel to the screens that started it. |
| `tools/test_draft_night.py` | Rules test: a whole draft in every cube, offers, deck checks, a 37-duelist clear, a loss. |
| `android/test_draft_night_duels.mjs` | CPU duels with every duelist of every cube and a random drafted deck per cube. |
| `runtime/script/modes/c88264978.lua`, `android/test_red_eyes_metal.mjs` | Red-Eyes Darkness Metal Dragon, written for this game: the bundled script set has none, so the card failed to load in duels of all three modes. `tools/build_android.py` bundles `runtime/script/modes`. |

## Not done yet

- The Master Duel version saved every offer and pick for later weight reviews; Draft Night does not record them.
- The cube duel profiles of the Master Duel version (old-rule profile for most cubes, modern for Duelist Alliance and
  TOSS) are not reproduced: every cube uses the Gauntlet's rule set.
- The player is shown as Yami Yugi in duels; the screens stay English (`data-no-i18n`).

## Relics, LP carry over and planner changes (2026-11-29)

- **Relics** (2026-11-29): every opponent of the three modes and every OC portrait has an assigned relic (`data/mode-relics.json`, `tools/assign_mode_relics.py`: the relic the deck's cards fit best, measured against an average deck). With relics on, the player plays one relic and every opponent plays their own. Change single assignments in the planner's Modes tab (`data/mode-overrides.json`).
  Draft Night: **With relics** on the hub makes the first round a relic round (three relics, keep one).
- **LP carry over** (2026-11-29): an option; after a win the LP left start the next duel, a loss or a draw starts it at full LP.
- A **speed duel draft** has 24 Main Deck picks (8 rounds) and decks of 20–24 cards.
