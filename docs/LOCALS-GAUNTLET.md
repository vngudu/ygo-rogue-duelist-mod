# Locals Gauntlet

A separate game mode next to the campaign (main menu → **Locals Gauntlet**), ported from the user's Master Duel mod
(`YGOmaster-tcg-rogue`, its server code in `YgoMasterServer/Rogue.cs`). The campaign, its saves, relics and profile
are not touched. Table One (`docs/TABLE-ONE.md`) and Draft Night (`docs/DRAFT-NIGHT.md`) reuse its screen class, duel path and portraits.

## How a run plays

- **Start screen** (2026-11-29): shows cards owned (every card ever added to a pool, out of every card a run can
  obtain) and duelists found (drawn at a table, out of the 745 duelists at the tables). *New run* opens the run setup:
  - **Portrait:** Vagabond (the standard) or Vagabonda, the OC icons (`assets/gauntlet/icons`,
    `tools/import_profile_icons.py`) and the portraits of duelists beaten in the Gauntlet. It is shown on your side in
    duels.
  - **Name:** the name shown in duels, editable. Choosing Vagabond, Vagabonda or a beaten duelist fills in their name;
    an OC icon keeps the name you had.
  - **Relic slot:** every portrait has one; any relic that works in Free Duels can go in it, or *Random* (a different
    random relic, picked when a run starts).
  - **Run options:** *Activate relic* (the portrait's relic plays in every duel of the run, through the Free Duel relic
    setup), *LP carry over* (the LP left after a win start the next duel; a loss or draw starts it at full LP), *Speed
    run* (4000 LP for both duelists, Main Decks from 20 cards, only the middle three Monster and Spell & Trap zones:
    engine rules `{zones, speed:true}` add THREE_COLUMNS_FIELD; the closed zones are drawn locked). Opponents then play
    a speed deck: 20 Main Deck cards from their normal deck, keeping its share of Monsters, Spells and Traps and, within
    each, the strongest cards by base card power (`reduce_deck` in gauntlet.py; prepared for all 3,581 opponents of the three modes in `data/speed-decks.json` by `tools/build_speed_decks.py`, the same on every device; the Extra Deck stays). Tested in
    `tools/test_gauntlet.py` and `android/test_gauntlet_speed.mjs`.
- **Deck score** (2026-11-29): the mean card power (0–100) of a Main Deck. Card power (`tools/build_card_power.py`,
  `data/card-power.json`) combines what the modes already carry: use in Table One's 1,600 tournament decks (45%),
  Draft Night pick counts (20%), banlist history (20%: Forbidden 1, Limited .8, Semi-Limited .5) and best printed
  rarity (15%). Play then moves a card's power by up to 20 points: CPU duels with all three modes' decks
  (`tools/simulate_card_play.mjs`, 1,500 duels, `data/card-play-stats.json`) count, per card, how often its deck won,
  how often it closed a win (on the winner's field or played in their last two turns) or sat in a winning hand, how
  often it was a dead draw (3+ of its owner's turns in hand unplayed) and how often it was drawn by the loser in their
  last two turns and stayed in hand (`android/web/card-tracker.js`). Each is measured against the usual card
  (`card_play.play_score`). On top, this device's own Gauntlet, Table One and Draft Night duels and the Gauntlet's
  retired cards move power by up to 15 more points (`card_play.py`, `saves/card-play.json`). The deck editor shows it with the Monster, Spell and Trap counts and the run's relic (or "none"); the
  table panel shows the opponent's score (their speed deck's in a speed run) next to yours. It also drives *Fill to
  40/20* (strongest cards first) and the speed decks. Opponent decks score 3–47 (median 26), the starters 5–8.
- **Wheels** (2026-11-29): random picks are shown on card wheels that spin at once and stop one after another, like
  the campaign's boss reward slots: three wheels over the nine starters for the three offers; after a win, one wheel
  per table-fee card over your pool; at booster and elite tables, one wheel per offered focus over all the booster's
  focuses. Side tables (one product) have no reward wheel. Presentation only: the rules pick first. A wheel marks its
  result when its turn has ended and snaps to its exact end first, so a throttled page still lands on the right card.
- **Card scores** (2026-11-29): every card on the Gauntlet's, Table One's and Draft Night's screens shows its card power
  in its upper left corner (`scoreBadge` in gauntlet-ui.js; `cardplay-powers`, card_play.py), coloured by tier
  (15+, 35+, 60+). Not in duels. Every card has one: cards with no tournament use, draft picks, banlist history or
  non-Common print get a baseline from their own stats and rarity (at most about 30).
- **Deck builder filters** (2026-11-29, `filterBar`/`applyFilters` in gauntlet-ui.js, in all three modes' deck editors):
  search by name or text, Attribute, Monster type, Level/Rank/Link, minimum score, and sort by score (default), name,
  ATK, DEF, Level or card kind. Filters apply to the pool; the sort to the deck too.
- **Ending screen** (2026-11-29, `run_stats.py`, `renderEnding` in gauntlet-ui.js), for a finished run of the Gauntlet,
  Table One or Draft Night (also later from *Run summary* on the hub): the result (last table cleared, or consecutive
  wins), the duelist's name and portrait, the duel settings (relic, LP rule, speed run, or format/cube), the beaten
  duelists, the totals of the player's duels (battle and effect damage dealt, attacks, summons, Extra Deck summons,
  turns per duel; counted by card-tracker.js and sent with each result), the most activated cards, the cards whose
  score rose or fell most during the run (against their score when they first went into a duel deck), the picked
  cards per kind and monster type (Gauntlet: starter deck and kept rewards; Table One: the deck; Draft Night: the
  picks), and the deck. Table One custom decks and Draft Night duels show the player's Gauntlet name and portrait.
  Tested in `tools/test_run_endings.py`.
- **Starter:** three of nine themes are offered. The 40-card starter deck plus a 30-card Legend of Blue Eyes reserve
  is the whole card pool (copies count one by one).
- **Tables:** 75 levels and 432 tables, from Legend of Blue Eyes (2002) to Eternity Code (2020). Since 2026-11-29 they
  open one after another (`chain` in gauntlet.py: by level, in the Master Duel mod's order within a level; Table 1-A
  opens only 1-B). The record is the last table cleared ("Table 3-C"); older [level, %] records are converted. Each
  table shows its product's banner (the mod's node banners, `assets/gauntlet/banners`, copied by the importer).
  Map nodes show the product's name without its type (`productName` in gauntlet-ui.js: "Starter Deck: Yugi" is "Yugi",
  "Dragon's Roar Structure Deck" is "Dragon's Roar"); the table panel keeps the full name. Each table has a pool of opponents; the run's seed picks one, and it stays
  the same for retries.
- **Banlists:** every table uses the TCG list of its time. The deck must be legal for the table to start the duel.
- **Winning:** the judge takes 3 random cards from the pool (the table fee). Then the reward:
  - core booster and elite tables: choose one of three focuses, open the boosters (4 cards from the set, 3 from the
    focus, 1 focus Rare or better), keep 3–9 (elite 3–12);
  - side tables: a fixed product cache, keep 3–6.
  For every card kept beyond 3, one pool card is retired, so the pool keeps its size.
- **Losing:** three losses at one table end the run. Draws change nothing.
- **Goal:** clearing the Level 75 elite table wins the run.
- **Synchro (levels 27+):** Synchro Monsters go in the Extra Deck and are Special Summoned from its pile; the duel
  asks for the Synchro Material. The CPU plans for Synchros of "1 Tuner + 1 or more non-Tuner monsters": it Normal
  Summons the piece that makes one reachable (`synchroSetup` in `android/web/duel.js`). Tested in
  `android/test_gauntlet_synchro.mjs`.
- **Xyz (levels 39+):** Xyz Monsters go in the Extra Deck too. An Xyz Monster on the field shows its attached
  materials as a ◈ badge (engine.js queries OVERLAY_CARD); a detach cost asks for the material from a card list
  (`fieldEntry` in mobile.js), and card details show its Rank with a dark star. The CPU plans "N Level X monsters"
  Xyz Monsters the same way as Synchros. Tested in `android/test_gauntlet_xyz.mjs`.
- **Pendulum (levels 51+):** a duel where either deck holds a Pendulum Monster adds two Pendulum Zones per player
  (engine.js rules `'pendulum'`: the Gauntlet's MODE_MR1 plus PZONE | SEPARATE_PZONE, Spell & Trap zones 6 and 7). They
  sit in the field's outer corners, and the field is narrower there so the portraits stay beside it. A Pendulum
  Monster's Activate from the hand sets it as a Scale (card details show the Scale); tapping a Scale offers Pendulum
  Summon, and the cards are picked from the hand and the face-up Extra Deck (picked cards are outlined). The opponent's
  Extra Deck can be opened to see its face-up Pendulum Monsters. The CPU sets a Scale only when the pair leaves a Level
  for a monster it holds, and Pendulum Summons whenever it can (`pendulumPlan` in duel.js). Earlier tables keep the
  plain field. Tested in `android/test_gauntlet_pendulum.mjs`.
- **Link (levels 63+):** a duel where either deck holds a Link Monster also gets the two Extra Monster Zones (rules
  `'link'`: the Pendulum set plus EMZONE | FSX_MMZONE). Summoning from the Extra Deck follows Master Rule 5: Fusion,
  Synchro and Xyz Monsters may use any Main Monster Zone; Link Monsters and face-up Pendulum Monsters from the Extra
  Deck need an Extra Monster Zone or a zone a Link Monster points to. The Extra Monster Zones get a row of their own
  between the Monster Zones (`duelRow`/`extraZone` in mobile.js, `.emz-field` in gauntlet.css); the phase bar moves
  below them. Link Monsters show "ATK / LINK-n" on the field and their Link Rating and arrows (↖ ↑ ↗ ← → ↙ ↓ ↘) in the
  card details. The CPU Link Summons only when the Link Monster has 1500 ATK or more and at least 300 more than its
  strongest face-up monster (`linkWorth` in duel.js). Tested in `android/test_gauntlet_link.mjs`.
- **Opponent draw:** an open table hides its opponent until you press Draw opponent; the boss draw's reel spins
  over the table's duelists. The run's seed decides who it is, so retries face the same deck.

## Files

| File | What it is |
|---|---|
| `tools/import_gauntlet.py` | Converts the Master Duel mod's data (levels 1–75, `--max-level`) into `data/gauntlet.json` and copies opponent portraits to `assets/gauntlet/portraits/`. Run it again after changing the source data. |
| `data/gauntlet.json` | Generated: tables, opponent decks with intro lines, rewards, starters, banlists and the Gauntlet-only cards. Card ids are EDOPro passcodes. |
| `gauntlet.py` | The rules. Commands `gauntlet-*` from the client (`android/mobile_backend.py`). Save: `saves/gauntlet.json`. |
| `android/web/gauntlet-ui.js`, `gauntlet.css` | Hub, starter choice, table map, deck editor, reward exchange. |
| `android/web/mobile.js` | Menu entry, and the duel: `startGauntletDuel` uses the Free Duel path (`sandbox`, no relics). |
| `tools/test_gauntlet.py` | Rules test, including three complete runs. |
| `tools/build_card_power.py`, `data/card-power.json` | Card power for the deck score, speed decks and Draft Night offers; run after the three mode importers and the simulation. |
| `tools/simulate_card_play.mjs`, `data/card-play-stats.json` | CPU duels for the play part of card power (`node tools/simulate_card_play.mjs [duels per mode] [seed]`, about 12 minutes for 500 per mode). |
| `android/web/card-tracker.js`, `card_play.py` | Card play tracking in duels; local play data and Gauntlet retires (tests: `android/test_card_tracker.mjs`, `tools/test_card_play.py`). |
| `tools/import_profile_icons.py`, `data/gauntlet-icons.json` | Vagabond, Vagabonda and the OC portraits. |

## Gauntlet-only cards

Levels 15–75 need 8,156 cards the campaign does not have. Two have no local art yet and get a drawn placeholder
(Red-Eyes Darkness Metal Dragon, Blood Sucker); the import says how to replace it. They live only in `data/gauntlet.json`
(`cards`), and `tools/build_android.py` adds their engine data, scripts and art to the build. They are deliberately
not in `data/era-cards.json`: that list feeds the campaign's relic themes, so adding them there changed the campaign.

## Not done yet

- Link duels: the zones a Link Monster points to are not highlighted (the card art shows its arrows), and the CPU
  weighs a Link Monster by ATK only, not by its effect, so most Link-1 and Link-2 effect Monsters stay in its Extra Deck.
- Pendulum duels keep the Gauntlet's old rule set (MODE_MR1) apart from the Pendulum Zones, not Master Rule 3. Pendulum
  effects are played like any other effect; the CPU's plan only covers setting Scales and the Pendulum Summon.
- Card scripts come from the bundled `scripts.json` only. `runtime/script/official` is newer than the bundled
  `utility.lua` (Cost.Detach and similar helpers are missing), so never copy scripts from there.
- Red-Eyes Darkness Metal Dragon has no local art (drawn placeholder). The bundled script set has no script for it; one
  written for this game is in `runtime/script/modes` (2026-11-29, `android/test_red_eyes_metal.mjs`).
- Synchro, Xyz, Pendulum and Link: no summon animation of their own (Fusion has one). The CPU only plans plain
  Synchro and Xyz procedures (about half of each); the others it plays when the engine offers them.
- Translations: the Gauntlet screens stay English (`data-no-i18n`) until their texts get catalogue entries.
- Without a chosen portrait the player is shown as Yami Yugi. The OC icons are other artists' pictures; check their terms
  before publishing builds that contain them.
- Card Binder, rewards catalogue and cosmetics shop of the Master Duel version.

## Relics, LP carry over and planner changes (2026-11-29)

- **Relics** (2026-11-29): every opponent of the three modes and every OC portrait has an assigned relic (`data/mode-relics.json`, `tools/assign_mode_relics.py`: the relic the deck's cards fit best, measured against an average deck). With relics on, the player plays one relic and every opponent plays their own. Change single assignments in the planner's Modes tab (`data/mode-overrides.json`).
  Gauntlet: each portrait's relic slot starts with its assigned relic (a beaten duelist's portrait: their first deck's); the player can change or empty it.
- **Planner** (2026-11-29): the campaign planner's Modes tab edits relics, decks, speed decks, deck names, wheel cards, menu cards, mode backgrounds and table banners (`mode_overrides.py`).
