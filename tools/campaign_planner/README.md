# Campaign planner

A local editor for planning an extended campaign: eras, tiers, card pools, banlists, packs and every character's deck per tier. It reads the game's data and only writes `planner/campaign-plan.json` (previous version kept as `.json.bak`). Nothing in the game changes until a later step pulls the plan into the real data files.

```powershell
python -B tools/campaign_planner/server.py
```

Opens http://localhost:8010. Options: `--port N`, `--no-browser`. The first start seeds a plan from the current game.

## Views

**Studio suggestions** (checkbox in the header, off by default, remembered per browser) shows or hides everything from Yu-Gi-Oh! Studio: the duelist link and suggestion counts on a character's page, the Studio options in the Card Library and deck builder, and the import button. Links set earlier are kept while hidden.

- **Overview**: characters × 18 tiers. Green cells are legal decks, amber cells have problems. Click a cell to build that deck.
- **Characters**: portrait, background, unlock, starting relic, signature cards, packs, the game's existing decks, campaign on/off, role per tier (opponent, boss, not offered) and notes. **New character** creates one from scratch, and **New character based on this** copies an existing one (theme, relic, cards, packs and planned decks). Characters made in the planner get planner IDs from 1000; the real ID is given when they are pulled into the game. The **Cards** panel shows the cards tagged for the character (right-click to untag), the linked Yu-Gi-Oh! Studio duelist (matched by name, or picked by hand), and how many of each source's suggestions are tagged.
- **Card Library**: search every card and tag cards with the characters they belong to: pick a character, then click cards (or tag or untag all shown). Show all cards, the character's cards, Yu-Gi-Oh! Studio's suggestions for them (all or per source: anime, manga, Legacy of the Duelist, Tag Force, Duel Links), cards nobody has, or cards anyone has. Tagged cards carry ★ (the character in focus) or ◆ (others) everywhere, and the card details name the characters. The pack editor can filter its card browser by tags.
- **Assets**: drop an image (PNG, JPEG or WebP) on a character's portrait, background or variant background slot, or on a pack's art, or click the slot to choose a file. Uploads go to `planner/assets/` and override the game's image in the planner only; "Remove upload" goes back to the game's image.
- **Deck builder**: drag and drop from the tier's card pool into Main, Extra and Side. Only cards in that tier's pool can be added, and the era's banlist limits apply. Copy decks from the game or another tier, and download `.ydk` files. The pool shows the character's tagged cards first (★); the dropdown limits it to their cards, Studio's suggestions, or cards nobody has.
- **Eras & Rules**: name, format, Master Rule, LP, hand size, draws, deck size limits and notes for each era of three tiers.
- **Tier Pools**: a tier's pool is the cards of every pack opened by then. Assign packs to a tier, move them to another tier or switch them off, create a pack here from a real product or an empty one, and view the pool (new at the tier, or whole). Hover a card to see which packs hold it.
- **Banlists**: per era. Search to add, paste lists (`Raigeki 0`, `1 Pot of Greed`, headings), or copy from another era.
- **Packs**: set the tier each pack opens at and take packs out of the campaign. Custom packs are built here: pick cards from all cards or from one product, drag or click them in, right-click or drag them out, or paste a list. **Hide cards other packs have** leaves out cards another pack in the campaign already holds, to keep each card in few packs; otherwise a badge counts the other packs. Game packs keep their card lists; **Make an editable copy** replaces one with a custom copy. **Newer packs never repeat cards** (on by default, switch in the pack list, saved as `settings.uniquePacks`): packs in the campaign are ordered by opening tier, then release date, then name, and a card belongs to the first pack that holds it. Whenever packs change (adding cards here or from Products, a new pack from a product, a changed tier, date or on/off), custom packs later in the order lose cards an earlier pack has, and the toast says how many were left out or taken out. Cards taken out are not put back when a pack moves again. A banner in the pack list counts repeats left over (for example in game packs, which cannot be edited) and removes them on request.
- **Balance packs** (button in the Packs list, or the link on Tier Pools): one tier at a time. On top, every custom pack in the campaign in opening order with its size as a bar, its tier's average (line) and how far it is above (+) or below (−); click a row or a tier button to switch tier. Below, the **Tier N pool** gallery (filter: *Without a pack*, *In a pack*, *All new at this tier*) and one box per custom pack of that tier. Click cards to select them (Shift+click for a range within a box), then **Move selected here** on any box, or drag them onto it; a card always moves from where it really is. Cards moved to the tier pool are **tier cards**: in the campaign from that tier without being in any pack (saved as `tiers.N.cards`, counted in tier pools, dashed outline on Tier Pools). **Undo last move** reverses the last move. Filters (search, type, attribute, sort) apply to every box. The no-repeats rule covers tier cards too: within a tier, packs come first, then its tier cards, then the next tier, so a card is in exactly one place.
- **Products**: every real product on YGOPRODeck (boosters, structure and starter decks, tins, promos…) with release date, box image, a type guessed from its name, the era its date falls in, and its cards with set numbers and rarities. Make a product into a planner pack, or add its cards to a custom pack. Custom packs can also pull cards from a product. **Add its cards to** offers every custom pack and every tier pool without a pack (the tier its release date suggests is marked and picked first; the last choice is remembered). Cards already in an earlier pack or tier pool are left out by the no-repeats rule, and the toast says how many. *Already placed* counts a product's cards that are in a pack or a tier pool. **Progress**: each product is *not done*, *merged* (into which packs) or *skipped*. Making it a pack or adding its cards to a pack marks it merged; **Mark done**, **Skip** and **Not done** set it by hand. The list shows a badge for each (and, for products not done yet, how many of their cards some pack already holds), the detail shows which packs hold its cards, and **Continue** / **Next** jump to the next product not done yet in the current list (oldest first). The filter **Not done yet** shows only what is left. Saved in the plan as `products` (`{name: {status, packs, at}}`).
- **Relics**: all of the game's relics with art, effect, shop price, tag, engine effect and which characters start with them. Set the tier a relic becomes available from, take it out of the campaign, replace its art, and plan new relics (name, price, tag, effect text). New relics can be given to new characters as their starting relic.
- **Sleeves**: duelist sleeves (one per playable character, Challenge Level 6) and card sleeves (`data/card-sleeves.json`). Replace the art, change the unlock text and rule (rule kinds and counters from `sleeve_progress.py`; a counter the game does not track yet is flagged), take a sleeve out, and plan new card sleeves. A playable character's sleeve also shows in its Assets panel.
- **Modes**: the Locals Gauntlet, Table One and Draft Night. Unlike the plan, changes here are live: they are saved to `data/mode-overrides.json`, which the game reads (`mode_overrides.py`), and images go to `assets/modes/`; rebuild to ship them. Tabs: **Gauntlet / Table One / Draft Night duelists** (search, or type `changed`; per duelist the deck name, the relic, and the full and speed deck side by side: click a card to take it out, → copies one from the full deck into the speed deck, the corner numbers count the copies in the other deck, red marks speed cards the full deck lacks), **Starter pools** (the Gauntlet's starter decks as the game offers them, the mod's added staples and Exodia's Call included: change a starter's name, description, Main and Extra Deck and reserve size, i.e. how many random cards of the first table's set join the pool; **Copy as a new starter** makes a new one that keeps the original's card slots and preferences and is offered like the others; saved as `starters` in `data/mode-overrides.json`), **OC portraits** (each portrait's relic), **Wheel cards** (the card each starter and reward focus shows on the Gauntlet's wheels, new starters included), **Menu cards & art** (the TCG Expansion card in the main menu, the TCG Achievements card, and each mode's menu card in the TCG Expansion submenu, screen background and the Gauntlet's table banners).
- **Visual**: the visual overhaul editor. The real game (served from `android/web` at `/game/`) runs in a frame at a chosen screen size (phone, tablet, desktop; Fit or a fixed zoom).
  - **Play** mode is the game: play or click through to the screen you want to restyle. **Edit** mode puts an editing layer on top: hover outlines elements, click selects (Alt+click again on the same spot goes one element deeper, P selects the parent, Esc clears), drag moves, the eight handles resize, arrow keys nudge (Shift: 10 px, also snaps drags to 10 px), Ctrl+Z / Ctrl+Y undo and redo.
  - The inspector picks what a change targets: **Only this one**, **All like this here** or **All like this everywhere** (each with its match count), or a hand-written CSS selector. It sets X, Y, width, height, rotation, layer (z-index), opacity, hidden, and an image (drop a file, or an image from Assets) with Cover / Contain / Stretch.
  - **Changes apply to** this layout or all layouts. Layouts follow the game's breakpoints: Portrait, Phone landscape (landscape up to 500 px high) and Landscape (tablet, desktop). Moves are in CSS pixels, so a Desktop change shows the same on every landscape screen of 501 px and up.
  - **Assets** lists every image under `android/web/assets/` by folder, with search. Drop a file on an image (or click it) to replace it everywhere; ↺ goes back to the game's image. Drag an image onto an element in the game to use it there.
  - Everything is saved in `planner/visual/`: `layout.json` (the changes; previous version in `.json.bak`), `assets/` (replaced images, same paths as under `android/web/assets/`) and `spots/` (images dropped onto single elements). `visual_layer.py` compiles the changes into `visual-theme.css`, loaded after `mobile.css`. With **Use in builds** on, `tools/package_assets.py` puts the stylesheet, the replaced images and the spot images into the web and Android builds; the game's own files are never changed. Switch it off to build the plain game.
- **Export**: validation report of every deck, and downloads.

### Deleting

Game characters and packs come from the game's data, so **Delete** marks them deleted in the plan instead: they disappear from the overview, tier pools, deck lists, library and sleeves, keep their decks, tags and settings, and come back with **Restore** (Characters → "Deleted", Packs → "Deleted"), switched on or off as before. Characters and Packs also have **Delete all shown** / **Restore all shown** for the current filter (for example all Fallen Collectors). Characters and packs created in the planner are removed outright from their own page. Character IDs in the game are append-only, so pulling the plan into the game would switch a deleted game character off rather than remove its ID.

## Plan format (`planner/campaign-plan.json`, version 1)

| Key | Meaning |
|---|---|
| `eras[]` | `id`, `name`, `format`, `tiers` (3 numbers), `rules` (`masterRule`, `startingLP`, `handSize`, `drawPerTurn`, `firstPlayerDraws`, `mainMin`, `mainMax`, `extraMax`, `sideMax`, `notes`), `banlist` (`{cardId: 0, 1 or 2}`), `banlistSource` |
| `tiers` | `{"1".."18": {notes}}` |
| `packs` | `{packId: {source: "game" or "custom", fromTier, enabled, deleted?, wasEnabled?, image?}}` (`image`: path under `planner/assets/`) |
| `customPacks[]` | `{id, name, date, region, size, cards: [cardIds]}` |
| `characters` | `{characterId: {enabled, roles: {tier: "boss" or "excluded"}, decks: {tier: {main, extra, side}}, deleted?, wasEnabled?, notes, assets?: {portrait, background, variant-background}, studio?: Studio duelist id ("" = none)}}` |
| `relics` | `{relicId: {enabled, fromTier, notes, image?}}` (only relics changed from the default) |
| `customRelics[]` | `{id ("plan_…"), name, price, text, tag}` |
| `sleeves` | `{sleeveId: {enabled, notes, image?, text?, rule?}}` (`duelist-<characterId>` for duelist sleeves; `text` and `rule` replace the game's unlock) |
| `customSleeves[]` | `{id ("plan-…"), art, text, rule: {kind, …}, card}` |
| `customCharacters[]` | `{id (1000+), name, kind (playable, opponent or collector), era?, series?, studioPortrait?, theme, color, unlock, startingRelic, signatureCards: [names], startingPacks: [packIds]}` |
| `cardTags` | `{cardId: [characterIds]}` (Card Library) |

A tier's pool is cumulative: the cards of every enabled pack whose `fromTier` is at or below the tier.

## Card database

```powershell
python -B tools/campaign_planner/fetch_carddb.py            # download once and build
python -B tools/campaign_planner/fetch_carddb.py --refresh  # download again
python -B tools/campaign_planner/fetch_carddb.py --images   # also download small card images
```

Downloads YGOPRODeck's card data (API v7, with sets and release dates) and set list into `dependencies/ygoprodeck/` (gitignored), then keeps only cards the game's engine can run: a passcode in `android/web/engine-data.json` with a Lua script in `android/web/scripts.json`, or a Normal Monster. Tokens are left out. When YGOPRODeck lists a card under an alternate artwork's passcode, the engine's passcode is used. Restart the planner after rebuilding.

Without the download the planner falls back to EDOPro's `runtime/expansions/cards.cdb` (no dates or sets).

## Yu-Gi-Oh! Studio duelist library

```powershell
python -B tools/campaign_planner/import_studio.py "C:/path/to/YugiohStudio-6.0-Windows"
```

Copies the duelists, their cards, descriptions and portraits from Studio's `app/data/duelists.json` and `app/portraits/` into `dependencies/ygostudio/` (gitignored). The planner matches the cards to its database (by passcode, then name) and the duelists to the game's characters by name, and offers them as tag suggestions. Restart the planner after importing.

**Characters → Import from Yu-Gi-Oh! Studio** adds Studio's duelists from the game's eras (Duel Monsters and The Dark Side of Dimensions → Duel Monsters era, GX, 5D's, ZEXAL, ARC-V, VRAINS) as new planner characters: opponent, switched off unless chosen, with their era, Studio portrait and description (as notes), tagged with their cards from the chosen sources. Duelists already linked to a character, deleted ones included, are skipped, so nothing is replaced. Characters and Overview filter by era.

Card images come from the game's `assets/cards` and `assets/cards-thumb`, then images downloaded with `--images`, then images.ygoprodeck.com.
