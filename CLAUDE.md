# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

AI-Personalities (shipped as "Penchant AI", mod identifier
`com.pa.quitch.qaipersonalities`) is a **server** mod for Planetary Annihilation:
TITANS. It adds ~35 new AI personalities to Skirmish and Multiplayer, each a
variation on the base game's `Absurd` personality. It ships as plain JS and JSON
loaded by the game - there is no build step, only lint, format, and tests. A release minifies
`pa/**/*.json` on `master` (see "Release flow").

It deliberately does **not** affect Galactic War (`GW-AI-Overhaul` covers that), and
does not interfere with the Queller AI, which selects a different AI tree via its
personalities' `ai_path` field.

Two external trees matter when working here, neither part of this repo:

- **The base game install** - a `media` folder under Steam's
  `.../Planetary Annihilation Titans/`, at a different path on every machine. If it is
  set up as an additional workspace root it appears in "Additional working directories" at session
  start and has its own `CLAUDE.md`; use that rather than assuming a path. Treat it as
  read-only reference - it is the _only_ way to see what a file this mod shadows
  looked like before, and where the AI build-condition vocabulary is documented by
  example. Never edit anything there.
- **`GW-AI-Overhaul`** (a client mod, usually a sibling workspace root) - packages a
  copy of this mod's penchant data as its own `pa/ai_penchant/` tree. See "Relationship
  to GW-AI-Overhaul" below.

## Commands

```bash
npm ci                  # install pinned tooling (once / after deps change)
npm run verify          # ESLint, Prettier check, and tests with 80% line and function floors
npm test                # tests only (test/)
npm run format:write    # apply formatting
```

`verify` runs `lint:js` (ES5/Chrome 40 + correctness lint), `format:check`, and
`test:coverage` (see Testing).

The faction tooling under `scripts/` (dev-only, `export-ignore`) needs the faction's
published server mod unpacked to a folder (`<source>`, holding its `pa/ai/` and
`pa/units/`) and the base install's `media` folder (`--media`, or `PA_MEDIA`):

```bash
node scripts/faction-shadows.js --check legion <source>
node scripts/faction-twins.js --check legion <source> --media <media>
node scripts/lint-faction-builds.js legion <source> --media <media>
node scripts/faction-coverage.js legion
node scripts/pair-stock-entries.js legion <source> --media <media>  # report only
```

`--write` in place of `--check` regenerates the files. All of these are clean as of the
current `develop`; treat any failure as something your change introduced. CI does not
run them; they are manual. `.github/workflows/ci.yml` runs `npm run verify` on pushes
to `develop` and on pull requests.
`sonar-project.properties` is read by SonarCloud automatic analysis, so it shows no
coverage; `sonar.projectVersion` is bumped at release along with `modinfo.json`.

### Why `.prettierrc` says what it says

Both settings are load-bearing - do not drop the file and fall back to Prettier 3's
defaults:

- `"trailingComma": "es5"`. The default `"all"` puts trailing commas in _function call
  arguments_, which is ES2017 syntax **Chrome 40 cannot parse** - Prettier would
  silently reformat `ui/**/*.js` into a file the game fails to load.
  `eslint.config.mjs`'s `ecmaVersion: 6` catches it as a parse error, which is the
  backstop that config's comment refers to, but the Prettier setting is the real fix.
- `"endOfLine": "auto"`. `.gitattributes` sets `* text=auto`, so the repo stores LF
  while a Windows checkout has CRLF in the working tree. Under the default `"lf"`,
  `prettier --check .` flags every file in the repo on Windows.

`.prettierignore` covers only `node_modules` and `package-lock.json`, so `pa/**` **is**
formatted here - see Conventions. Only `master`'s copy adds `pa/**`.

## Testing

[scripts/lib/scene-loader.js](scripts/lib/scene-loader.js) runs `new_game.js`
unchanged as the `new_game` scene does: each test gets its own global scope, so the
`penchantAILoaded` guard behaves as in game, with lodash 3.9.3 and knockout 3.5.1 (the
versions PA ships). `test/new_game.test.js` builds the lobby model from knockout
observables as stock `new_game.js` does, so `aiPersonalityNames` is a computed that
sees `valueHasMutated()`, and replaces `_.sample` with a spy that records each pool and
picks its last entry. Objects the script builds belong to that scope's realm: pass them
through `plain()` before `assert.deepEqual`. The test file holds a copy of stock
`Absurd` and a cut-down stock personality table from the base game's
`ui/main/game/new_game/js/ai.js`, so the tests cannot see a game update that changes
them: re-copy `Absurd` when the base game changes it. `test/release.test.js` covers
`scripts/lib/release.js`. The 80% line and function floors count `ui/**/*.js` only.
Loading the script alone covers most lines, so the function floor is the one that
fails when a test is dropped.

Check in game as well when a change touches the lobby or the random picks: enable the
mod, add AI players with `AIP Random` and `Random` on MLA, Legion, Bugs, and Exiles
commanders, and start a skirmish.

## Architecture

### How a personality is defined

The base game's `ui/main/game/new_game/js/ai.js` builds `model.aiPersonalities` as a
map of personality objects, and already establishes the exact pattern this mod uses:
Queller's personalities there are `_.assign(_.clone(paAI.Absurd), personality)`, i.e.
a sparse diff layered over `Absurd`.

`ui/mods/com.pa.quitch.qaipersonalities/new_game.js` is the whole of this mod's code.
It is injected into the `new_game` scene (`modinfo.json`'s `scenes` block) as a plain
script - not AMD - guarded by a `penchantAILoaded` flag against double-injection, and
wrapped in a try/catch that logs rather than throwing. It:

1. Declares `aipPersonalities`, one sparse object per personality, each merged over a
   clone of `model.aiPersonalities().Absurd`, then assigned back into
   `model.aiPersonalities()` followed by `valueHasMutated()` so the UI picks them up.
2. Wraps `model.assignRandomAI`, resolving each `aipRandom` slot (and each stock
   `Random` slot with a non-MLA commander) before calling the original. Stock `startGame`
   calls it only after its ready checks pass, so a refused start reveals no pick.

Because everything is a diff over `Absurd`, **all personalities are Absurd-difficulty**.
There is no way to offer them at lower difficulties, since in PA terms a difficulty
_is_ a personality (README FAQ).

A personality diff has exactly two levers:

- **Numeric/boolean fields from the `Absurd` schema** - `percent_vehicle` /
  `percent_bot` / `percent_air` / `percent_naval` / `percent_orbital` (the unit-type
  mix; the five should total 1.0, counting the values inherited from Absurd for any
  you omit), `fabber_to_factory_ratio_basic` / `_advanced`, `min`/`max_basic_fabbers`,
  `min`/`max_advanced_fabbers`, `adv_eco_mod` / `adv_eco_mod_alone` (lower = techs to
  T2 sooner - Fast Tech uses 0.5, Low Tech 3), `neural_data_mod` (higher = more
  willing to attack, less likely to retreat - Aggressive 2, Absurd 1, Cautious 0.75,
  Turtle 0.5), `metal`/`energy_drain_check`, `metal`/`energy_demand_check`,
  `basic_to_advanced_factory_ratio`, `factory_alone_on_planet_mod`,
  `fabber_alone_on_planet_mod`. The full field set is whatever `Absurd` defines in the
  base game's `ai.js` - look there, not here, for the authoritative list.
  A personality that sets any of its vehicle, bot, air, or naval shares also gets
  `percent_open_vehicle` / `_bot` / `_air` / `_naval`, the mix the game reads until the
  AI has its first factory (`firstFactoryMix`). Without them it would take any opening
  mix the base game gives `Absurd`. The other personalities keep `Absurd`'s. The values
  equal its complete shares, except where its entry sets its own. By user ruling
  (2026-12-31), Amphibious has 0 for air and Tactical has 0 for air and naval, while
  Foundation, Legonis Machina, Revenants, and Synchronous keep `Absurd`'s opening mix
  too, because they track the Galactic War bosses, which are meant to open by the war's
  difficulty.
- **`personality_tags`** - the bridge to the build data under `pa/ai/`. Overriding this
  field _replaces_ Absurd's `["Default", "PreventsWaste"]` outright, so a tag list must
  restate any it needs. Only `PreventsWaste` matters: the base fabber air, land and naval
  builds test it `true`, and every personality here keeps it. No build file, here or in
  the base game, tests `Default`, so the lists that drop it behave exactly as if they
  kept it.

README.md documents the intended behaviour of every personality in prose and is the
place to update when adding or retuning one.

### The penchant mechanism (`pa/ai/**`)

Personality tags are consumed by the server-side AI through the `HasPersonalityTag`
build condition, a base-game test (`{"test_type": "HasPersonalityTag", "string0":
"<tag>", "boolean": true|false}`). The mod uses it in two opposite directions, and
telling them apart is the key to reading this tree:

- **`Penchant*` tags tested `boolean: false` in shadowed base files.** These are
  _suppressors_. `pa/ai/factory_builds/factory_land_builds.json` etc. are copies of the
  base game's files with a `HasPersonalityTag <tag> false` clause prepended to every
  condition group of the affected entries. A personality carrying `PenchantT1Bot`
  therefore stops using the stock T1 bot builds, freeing it to use a penchant file
  instead. The suppressor tags are `PenchantT1Bot`, `PenchantT2Bot`,
  `PenchantT1Vehicle`, `PenchantT2Vehicle`, `PenchantT2Air`, `PenchantT1Naval`,
  `PenchantT2Naval`, `PenchantT1Defence`, `PenchantT2Defence`, `PenchantPlatoon`.
  A suppressor turns off _every_ stock entry it gates, including builds the penchant
  never mentions, and a build with no penchant replacement is simply lost - that is how
  Tactical lost its anti-nuke (#35) and seven personalities their Support Commander
  (#36). Check what a tag gates before giving it to a personality. Each build the
  personality should keep needs a gated copy in its penchant file (Tactical's anti-nuke
  silos, Assault's Unit Cannon assault bot), or an ungated stock entry (Support
  Commander, "Amphibious Raid Platoon Max").
  Two things break the pattern. `Raider`, a behaviour tag, is also tested `false`, on
  the stock "Basic AA Vehicle" (`factory_land_builds.json`) and "Basic AA Vehicle - UC"
  (`factory_uc_builds.json`) and on "Penchant AI - Basic AA Vehicle", so Raider builds
  no basic AA vehicles. And a few entries test a suppressor tag `true`, to give exactly
  the personalities that lost a stock tier a narrower replacement: "Frigate - AA"
  (`PenchantT1Naval`) and "MissleShip - AA" (`PenchantT2Naval`), added to the shadowed
  `factory_naval_builds.json` so those personalities still answer an air threat at sea,
  and the GWO-only fallbacks in `factory_builds/penchants/subcommander.json`.
- **`PenchantAI`, used both ways.** `new_game.js` appends it to the tags of every
  personality this mod defines; stock and Queller personalities never carry it.
  Where Penchant personalities deliberately differ from stock (the air-threat test on
  mobile anti-air, the Boom and Locust rows in the Transfer templates), the stock entry carries
  `PenchantAI false` and the Penchant version lives in `penchants/penchant_ai.json`
  gated `PenchantAI true`. The stock "Basic Combat Fabber Bot" is gated
  `PenchantAI false` too, but its only replacement is
  `factory_builds/penchants/minelayer.json` (gated `Minelayer true`), so Minelayer and
  Fortress (which also carries `Minelayer`) are the only Penchant personalities that
  build basic combat fabber bots. That entry's conditions differ from the stock entry's on
  purpose (ruled 2026-12-11): it serves minelaying, which the stock AI does not do, so do
  not re-sync it against the stock entry. Templates cannot be gated, so the Penchant Transfer
  templates have their own names (`PenchantAI_Land_Attack_*_Transfer`) and gated
  platoon builds point at them. The Penchant AI and NoPercentage Transfer builds also
  subtract `Titan` from their pool count, because no Transfer row takes Titans (#53).
- **Behaviour tags, tested `boolean: true`, in `penchants/` subdirectories.** These are
  _enablers_: `Artillery`, `Fortress`, `Nuker`, `Minelayer`, `Tactical`, `Raider`,
  `Sniper`, `Heavy`, `Assault`, `Boomer`, `Infernodier`, `AllTerrain`, `Platoon`,
  `NoPercentage`, plus `GWAlly` (used only by `factory_builds/penchants/subcommander.json`,
  which exists for GW-AI-Overhaul's Smart Subcommanders and is inert here). Each
  `penchants/<name>.json` is a new build list whose every entry is gated on its tag, so
  it is dead weight for any personality that does not carry it.

`NoPercentage` is a special case: it gates whole alternative platoon builds _and_
templates (`platoon_builds/penchants/no_percentage.json`,
`platoon_templates/penchants/no_percentage.json`) that ignore the `percent_*` army-mix
weighting entirely, for personalities that compose armies by unit role instead. Its two
teleporter builds use their own `NoPercentage_Land_Attack_*_Transfer` templates, which
add `Hover` to the General row, as the stock transfer templates do, and the Penchant AI
Boom (`"Suicide"`) and Locust rows.

The `penchants/` subdirectory is not a special name to the engine - the AI discovers
build files by scanning the manager directory recursively (the base game's own Queller
tree does the same with `subpersonalities/`). It is purely an organisational
convention, and grouping by tag there is what keeps this mod's additions separable
from its base-file shadows.

**Why it shadows rather than forking a tree.** These personalities are _modifications
of the base game AI_, not separate AIs, so by design they carry no `ai_path` and read
the default `pa/ai/` tree - the same one stock `Absurd`/`Hard`/etc. use. That is what
makes them compose with the vanilla brain (and what keeps them orthogonal to Queller,
which does fork via `ai_path`).

The consequence to respect: shadowing `pa/ai/**` puts the mod's build data in front of
_every_ vanilla AI. Stock personalities still behave identically only because every
clause the mod adds tests a tag they never carry (a `Penchant*` tag, `PenchantAI`, or
`Raider`): a `false` gate passes for them, so the stock entry runs as in the base game,
and an entry gated `true` never runs for them. **Any edit to a shadowed base file that
is not expressed through such a gate silently retunes the vanilla AI.** That is the
single most important invariant in this repo.

Consequently, only the files that actually needed a gate are shipped here - unlike
`GW-AI-Overhaul`'s `pa/ai_penchant/`, this is not a complete AI tree, and the stock
unit maps, `neural_networks/`, `ai_config.json` and the untouched build files are left
to the base game. The faction shadows (see "Faction support" below) are the only other
files under `pa/ai/` outside `penchants/`. Note also that TITANS' versions of most of these files live under `pa_ex1/ai/` on
disk but are addressed as `/pa/ai/...` at runtime, which is why the mod's copies sit at
`pa/ai/` - when diffing against the base install, check `pa_ex1/ai/` first and fall back
to `pa/ai/`.

Shadowed files are full copies, not diffs, so a base-game patch to the parts this mod
did not touch is silently lost until someone re-syncs by hand. When PA updates, re-diff
every file under `pa/ai/` against the install and re-apply the mod's gates (`Penchant*`,
`PenchantAI` and `Raider`) on top of the new base content. Two entries have no base
counterpart and must be carried over by hand: "Frigate - AA" and "MissleShip - AA" in
`factory_naval_builds.json`. The Land Raid and Land Attack entries of
`platoon_land_builds.json` and their `penchants/` copies carry
`"target_layers": ["WL_AnySurface"]`, the PA dev team's change #1952 (#77), and "Land
Attack Titan" carries none (#83). Base's own data has the same lists from labs build
124750 on. The mod's two stock "Land Transfer To Planet" entries carry the
`OtherPlanetCanReceiveLandUnitAssistance` test, which base has from labs build 124761 (PA
issue #2401). On a re-sync against an older base, keep the lists and the test. The three
`penchants/penchant_ai.json` files are base copies too (base entry or template plus the
Penchant change), so re-sync them from the same base entries. Most other `penchants/`
entries are also copies of a base entry with
the penchant's changes - `Fortress - X` mirrors stock `X`, the NoPercentage templates
mirror `Land_Attack_*`, and each NoPercentage `_Transfer` template is its own XLarge or
Max template plus the stock transfer `Hover` and the Penchant AI Boom and Locust rows - and they go
stale the same way: re-diff each against the base entry it mirrors and keep
only the intentional differences. Issue #33 was this kind of drift from build 124683. A
copy can also keep an old mod edit that a re-sync removed from the stock entry, as
"Tactical - Advanced Air Defense" did (#39). The Artillery and Fortress artillery entries
subtract `(Orbital - Land)`, the base game's own term for structures in orbit, from
their `UnitCountAroundBase` enemy structure count, unlike the stock artillery entries:
`Structure` matches the Kessler, which moves in orbit, so the search is a column up to
orbit and counts enemy structures in orbit, which artillery cannot hit (#64). The stock
`Basic Artillery` (which Artillery still runs), `TML` and `Long Range Artillery` keep
`Structure`. Their caps also leave out factories, unlike the stock entries they copy: the
Artillery, Fortress and Tactical artillery and tactical missile caps count
`Structure & (Artillery | Tactical) - Factory` (#89), and the long-range artillery caps
count `Structure & Artillery & Advanced - Factory - AirDefense` (#86). The Close row of
every Penchant-owned land
template (NoPercentage, and the Penchant AI Transfer templates) also subtracts
`NukeDefense`, unlike base, so a platoon takes at most the one Ward its Defense row
allows (#52). The NoPercentage and Platoon land attack builds subtract `SelfDestruct`
from their pool count, unlike base, because their templates take no Booms (#56). The
Penchant-owned land templates leave radar jammers (`RadarJammer`: the Nyx and the Exiles
Cape) out of their `Fast` and `General` rows and take them with the scouts in their
`Defense` row, and the land, amphibious, and hover pool counts in `penchants/` subtract
them, unlike base, because they have no weapon (GWO #964). Bugs' Platoon twins do not:
Bugs have no jammer. The Platoon builds form base templates, which still take a jammer
as a fighter, as do the stock raids and attacks. The
four "Platoon - Heavy Bomber Attack Platoon" builds in `penchants/platoon_air.json` form
`HeavyBomber_Attack_*`, unlike the base entries they mirror, which form
`BomberGunship_Attack_*`, whose `platoon_templates.json` definition takes no Hornet or
Wyrm (#61). The base game's `tutorial/platoon_tutorial_templates.json` defines
`BomberGunship_Attack_*` again as `Air & (Bomber | Gunship | Titan)`. In the #61 test
skirmishes that definition was in effect, so the change showed only with the tutorial
file shadowed; which definition wins, and why, is not known. The Penchant AI Transfer
templates' anti-nuke row requires `Mobile`, unlike base, as the NoPercentage and GWO
rows do, so no structure can join the platoon (#58). The Boom and
Locust rows that the four Penchant-owned `_Transfer` templates add require it too
(`Bot & Mobile & SelfDestruct`, `Bot & Mobile & Deconstruction`), as GWO's do: by the PA
dev team's reading, a teleport platoon drops a unit that cannot teleport, and that unit
never returns to the pool (#63). The `CanAttackWithPoolUnits*` tests in the `penchants/`
platoon builds carry no `unit_type_string0`, unlike the base entries they mirror: the
engine takes the pool units from the template and does not read that key (#63). The four
Penchant-owned transfer builds also test `OtherPlanetCanReceiveLandUnitAssistance`, as the
stock entries do, so they wait until a planet that asks for land units has a teleporter
(#106). Fortress
has no wall build: `Fortress - Wall` had priority 0, which the engine never selects, and
was deleted (#63).
`modinfo.json`'s `build` field records the PA build the mod was last verified against.

### Faction support (`pa/ai/**/legion*`, `pa/ai/*/bugs/`, `pa/ai/*/exiles/`, `penchants/<faction>/`)

Twelve personalities (All-terrain, Artillery, Assault, Boomer, Fortress, Heavy,
Infernodier, Minelayer, Nuker, Raider, Sniper, Tactical) build named units, so each
faction needs its own data. A faction's AI lives in its own build files (Legion's
`legion_factory_land_builds.json` etc.), which carry no Penchant gates, so this repo
**shadows them**: `scripts/faction-shadows.js` copies the files named in the faction's
gate map (`scripts/factions/<faction>.js`) to the same paths here, with
`HasPersonalityTag <suppressor> false` first in every group of each mapped entry. The
gate map works by factory and tier, as the stock shadows do, so faction-only units are
covered too. **A faction entry is gated wherever the stock shadows gate its MLA
counterpart** (user ruling, 2026-12-04): the suppressors by factory and tier,
`PenchantAI` on the AA bots and the combat fabber vehicle (stock gates its AA builds and
Basic Combat Fabber Bot that way), and the T1 naval suppressor on the Frigate and the
Corvette Intel entry. The Starcannon's Advanced AA Bot stays ungated, as stock's unit
cannon has no advanced anti-air entry. The rule applies to entries that name a unit: Legion's land
transfer platoon builds stay ungated (user ruling, 2026-12-04), because the stock and
Penchant AI transfer pools select by unit type with no faction filter, so a Legion army
already gets Penchant's transfer swap as a Legion Absurd army gets stock's, and runs
Legion's own transfers beside it in both cases. **A shadowed faction file may differ from
its source only by those gates**; `faction-shadows.js --check` enforces it. (Some Bugs and
Exiles build files' sources include unreleased PRs; see "Sources are the published
release".)

The Penchant side is `pa/ai/*_builds/penchants/legion/<tag>.json`, generated by
`scripts/faction-twins.js`. Each twin starts from the faction's own entry for the unit
("delta" mode: the penchant's changes to the stock entry it copied, applied to the
faction's entry) or, where the faction has no entry that mirrors the stock one, is the
penchant entry with its unit names translated ("translated" mode). `--write` prints the
mode and any change it could not apply for every twin; read that output after a
re-sync. A condition the penchant adds that the faction's group already has is not added
again, and a group left holding every test of another group is dropped. Unit mapping comes from the faction's own entry names (`Legion - <stock
name>`) and the user's rulings in the faction config (`units`, `personalityUnits`,
`extraTwins`, `overrides`). `stockUnits: true` adds the base game's unit map to the
faction's for the generator and the lint, for a faction whose factories build stock
units under stock keys. `suppressorTwins` twins MLA entries that test a Penchant tag
`true`: the Penchant AI anti-air builds go to `penchants/legion/penchant_ai.json`, and
"MissleShip - AA" to `penchants/legion/suppressors.json`. `suppressedCopies` adds
one-at-a-time copies of `Legion - Frigate` and `Legion - Corvette - Intel` there, under
the T1 naval suppressor, as stock "Frigate - AA" and "Gunboat - Intel" build one at a
time while Legion's own entries have no limit. Where a personality's suppressors empty a
factory and no
twin refills it, the generator re-adds the faction's own combat entries for that
factory under the behaviour tag, so a manually picked personality never idles a
factory. The Spoiler twins in `penchants/legion/minelayer.json` use Legion's own
`LegionDefenseBasicMine` key, which Legion's unit map has from 1.34.4. A faction
config's `unitMap` can name units a faction's map lacks, under Penchant's own keys;
Legion needs none. `faction-coverage.js` prints the personality x factory matrix and
fails on an empty factory or a `factionSupport` row that the twins do not back.

Three facts the design rests on (tested 2026-12-04, labs 124743, local server):

- **Precedence.** Of two server mods shipping one path, the one first in CMM's
  `mount_order` wins: lower `priority` first, and equal priorities in each player's
  install order. Legion and Bugs default to 100 and Exiles is 99, so `modinfo.json`'s
  `priority` is **90**. Raising it to 99 or above makes the faction shadows lose on some
  machines. A side effect, accepted by the user: Penchant's copies of
  `platoon_land_builds.json` and `platoon_templates.json` beat Exiles' copies.
- **Absent faction.** Without Legion, its keys resolve to nothing and the engine never
  evaluates those entries, so the shadows and twins are inert and leave nothing in the
  logs.
- **Sources are the published release**, not a faction repo's development branch, and
  the config records the version (`version`). When the faction releases AI changes,
  re-run both `--check`s against the new release, then `--write` and review the diff.
  Until then the shadows hold the old release's AI for every personality, not only
  Penchant ones. One exception carries unreleased faction PRs. The user rulings that
  allow it (2026-12-05, 2026-12-08, 2026-12-10, and 2026-12-13) also covered six Bug
  Faction PRs, which Bug Faction 1.41 shipped:
  - Exiles' source is the 0.8.5.4 zip with the five files NikolaMX/Exiles-Faction#37
    (`f0f3e72`) and #39 (`ed612cf`) change as the two leave them. #39 changes
    `factory_land_builds.json`, where its entries test for a land route by how their unit
    moves, and the Lice and Meerkat specs, which gain `UNITTYPE_Amphibious` but change no
    file here. #37 changes `factory_land_builds.json`, `factory_air_builds.json`, and
    `fabber_defense_builds_air.json`: mobile anti-air built for another planet tests for
    an air threat in the system, and, under `GalacticWar`, fighters and the basic
    anti-air tower wait for enemy aircraft. Against the zip alone, `--check` reports
    those three files, `penchants/exiles/penchant_ai.json`, and the All-terrain, Assault,
    Boomer, Heavy, Raider, and Tactical twins.

  Before the next Exiles re-sync, check its PRs: a `--write` from a release
  without one removes its change, and a changed PR needs the released version. Then drop
  the exception here, in the faction's config, in its `version`, and in
  `THIRD-PARTY-NOTICES.md`.

**Bugs** (`scripts/factions/bugs.js`, source the Community Mods zip) differs from Legion
in four ways:

- **Unit pairings come from Queller-AI's `docs/factions.md`** (Bug Faction section),
  because Bugs' own entries are named after Bugs units and its basic land entries all
  copy one generic stock entry, so neither names nor conditions pair them.
- **Hives are split by type only at T1** (user ruling, 2026-12-04): the Swarm Hive's
  combat entries take `PenchantT1Bot` and the Basic Hive's `PenchantT1Vehicle`, as the
  hives are typed, whatever the unit's own type. The Advanced Hive is typed both, so
  either T2 land suppressor gates it (a gate map value can be a list of tags).
- **Every twin with a stock source starts from Bugs' own entry** (`alwaysDelta`): Bugs
  locks units behind research, and only its own entries carry the `UnitCount` tests on
  the unlock tokens. A penchant entry with no stock source is still translated, without
  Bugs' tests; none of those targets a locked unit. `stockUnits` lets the checks accept
  the MLA ships that Bugs' naval hives build.
- **A delta carries only what the penchant changed**, so where Bugs' own entry lacks a
  cap that stock has, or types its unit unlike the stock unit, `conditionFixes` adds the
  cap or renames the count's types for that twin.

Bugs is also the one faction with a platoon shadow. `platoon_builds/bugs/platoon_land_builds.json`
gates `Bugs - Land Attack Platoon Small` to `XLarge` on `PenchantPlatoon`, as the stock
shadow gates the stock Small to XLarge, and `platoon_builds/penchants/bugs/platoon_land.json`
holds their Platoon twins (user ruling, 2026-12-13). `faction-twins.js` covers only
factory and fabber builds, so these four twins are made by hand: each is Bugs' entry with
the Platoon penchant's changes to the stock entry, the `Platoon` gate, the
`PlanetHighestEnemyArmyThreat` cap (840, 2800, 5600, 11200), and `- SelfDestruct` in the
pool test, and, like every Penchant-owned attack condition, no `unit_type_string0` on
`CanAttackWithPoolUnitsLand`. No script checks them: `faction-twins.js --check` reads only
factory and fabber files, and the lint skips platoon files. So after every Bugs re-sync,
compare each twin with its shadow entry and rebuild it by hand if the entry changed.

**Exiles** (`scripts/factions/exiles.js`, source the Community Mods zip) pairs by
Exiles' own entry names (`Exiles - <stock name>`), with Queller-AI's `docs/factions.md`
(Exiles section) for the units it rules out: the Folga fires only forward and the Lamya
only on an order, so neither stands in for artillery, and the Hyena lays no mines. Exiles
units with no MLA counterpart take their own factory and tier (the Puma, Cyclops, and
the Brick, which the advanced naval factory builds); the Tarantula takes `PenchantAI`, as
Legion's advanced anti-air bot does. The Shah stays ungated, so every personality builds
it (user ruling, 2026-12-05): its own entry already has the Penchant AI anti-air test,
for orbital. It adds two config fields:

- **`unsupported`** lists personalities that have no theme unit on the faction but whose
  suppressors still gate its entries: Boomer and Tactical (user ruling, 2026-12-04). They
  get no twins; every faction entry their suppressors gate, factory- and fabber-built,
  comes back unchanged under their behaviour tag, so a manual pick plays Exiles' own
  build lists. It is not exactly Exiles' own AI: the `PenchantAI` gates still apply (the
  anti-air swap, and no Hyena: stock gates its basic combat fabber bot the same way, and
  only Minelayer builds one), and entries that test other personality tags follow the
  personality's tags.
  `faction-coverage.js` fails if a copy differs from its entry in more than the gate and
  name, if any other twin applies to them, or if `factionSupport` lists them.
- **`stockNames`** lets the lint accept stock unit-map keys that the faction's own
  entries name: Exiles' "Basic Land Defense - Mex" tests the placement of MLA's single
  laser tower. The base game's map is always loaded, so the key resolves.

Artillery and Minelayer do not support Exiles either; they carry no suppressor, so a
manual pick plays Exiles' own build lists with the same `PenchantAI` exceptions.

All-terrain builds only `Hover` and `Amphibious` units where the faction has them
(user ruling, 2026-12-04): on Exiles, the Crocodile, Puma, and Cyclops, unlimited as
Exiles' own entries are. Its suppressors empty Exiles' basic bot and advanced naval
factories, so the fallback gives those back Exiles' own basic bots and advanced ships.
Minelayer does not support Bugs: it has no mines.

GWO carries a copy of these files, with the `PenchantAI` gates taken out, so its
Penchant AIs play Legion, Bugs, and Exiles too. See "Relationship to
GW-AI-Overhaul".

### `factionSupport` and `aipRandom`

`new_game.js`'s `factionSupport` table lists, for each of the twelve, the factions it
supports; the other personalities work with any faction and are absent from it. The
lobby name takes a suffix built from the table (`AIP Boomer (MLA, Legion, Bugs)`), dropped
only when a personality lists all four of MLA, Legion, Bugs, and Exiles. `slotFaction`
reads the faction from the commander path (`/pa/units/commanders/` then
`imperial_|quad_|raptor_|tank_` for MLA, `l_` for Legion, `bug_` for Bugs, `exiles_`
for Exiles); an unknown
commander gets only personalities absent from the table. `aipRandom`, and the stock `Random` on a
non-MLA slot, draw only personalities that support the slot's faction. The keys lost
their old `Mla` suffix; a stored `previousAIPersonality` with that suffix is mapped to
the new key.

README.md records the same support as a "Supports ..." bullet per personality. Add a
faction to a personality only when its twins exist and `faction-coverage.js` is clean.

### Localisation

Display names use PA's `!LOC:` prefix. The faction suffix is appended in JS before PA
sees the string, and `loc()` (`ui/main/shared/js/localization.js`) uses everything
after `!LOC:` as the key, so the runtime key is `AIP Boomer (MLA, Legion, Bugs)`, and it
changes whenever a personality's support changes.
Stock `new_game.js` binds and `loc()`s `display_name` itself, so the suffix cannot be
kept out of the key. A translation must use the full key. PA merges every locale file
into one flat bundle, so a key added in a locale collides globally.

The game's own `ui/main/_i18n/locales/<lang>/ai-personalities.json` translates most of the
names. This mod ships its own files in the same folders, in the languages that
`GW-AI-Overhaul` ships. The game rebuilds its text tables from every file in the folder
after it mounts the server mods, so the names show from the lobby on, and a player who
joins gets them from the host. No script and no other mod is needed.

This works for a server mod. A client mod that is loaded from a folder replaces the game's
whole language folder instead, and the rest of the UI falls back to English.

- `com.pa.quitch.qaipersonalities.json` adds the names the game lacks. Never put a key in
  it that any of the game's files has: the order the game merges the files in is not
  defined, so either text can show (on labs 124763 the game's did).
- `zh-CN/ai-personalities.json` replaces the game's file, which is the only way to change
  one of its entries. It is the game's file with one change, because the game gives Raider
  and Rush the same name. Re-copy it when the game's file changes, and delete it once the
  game tells the two apart.

Rules for an entry:

- **Wording.** Take the game's own translation of the name without its faction list where
  it has one. Otherwise take the word from `GW-AI-Overhaul`'s translation file, or from
  the game's tables if that has none, so that both mods use one word.
- **Form.** Write the prefix, capitals, and hyphens as `ai-personalities.json` does in that
  language (`AIP-Artillerie`, `AIP artillería`). Faction names are as in
  `GW-AI-Overhaul`'s file: only Japanese and Korean change them.
- **A new or renamed personality, or a change to `factionSupport`,** needs its entry in
  every file, unless the game already translates the new name. Check that no other name in
  that language, the game's included, is the same.
- Remove an entry once the base game has that key.

`test/translations.test.js` fails on a key that is no longer a lobby name and on a name
with a faction list that a file lacks. With `PA_MEDIA` set to the base install's `media`
folder it also reads the game's files. It then fails on a key the game has, a lobby name
with no translation, two names with the same text, and a replaced file that no longer
matches the game's. CI has no game, so run it that way after a game update and before a
release:

```bash
PA_MEDIA=<media> npm test
```

## Relationship to GW-AI-Overhaul

`GW-AI-Overhaul` vendors this mod's penchant data as `pa/ai_penchant/`, a _complete_
AI tree (all base files copied, not just the gated ones), selected per-personality via
`ai_path` by GWO's `shared/ai.js`. Path mapping is `pa/ai/<x>` here ->
`pa/ai_penchant/<x>` there.

The two copies differ in formatting by design (minified single-line there, 2-space
Prettier here), so compare them as **parsed JSON**, never as text. They are meant to
stay in sync, but they **do** drift. Outside the faction files the drift is silent,
because nothing checks it (for the faction files, see below).
On 2026-12-11 the 21 `penchants/` files both trees share were identical (the three
`penchant_ai.json` files exist only here, by design), and the base files both share
differed only by this mod's gates and by GWO's own AI fixes, which GWO applies to its
base copies and this mod does not take. The drift has run both ways.
GWO's Penchant fixes #542-#544 came back here as #37, #33 and #35, its fixes #771-#773
as #63, its #758 as #61, and its #835 as #86. GWO tracks the fixes
made here as #705 (#36), #706 (#33), #707 (#38), #708 (#42), #711 (#39), #724 (#52), #725 (#53), #726 (#56), #790 (#64), #817 (#77), #844 (#89), and #945 (#106). When
changing a penchant file that is not a faction file, diff the GWO counterpart and port the change deliberately in
whichever direction is correct, and before filing a Penchant bug, check whether GWO
already fixed it. Expect to find pre-existing
differences unrelated to your change, which are not automatically yours to fix.

Do not port the `PenchantAI` gates. GWO's tree is read only by Penchant brains, whose
tags come from GWO's own `shared/ai.js` and do not include `PenchantAI`, so a copied
`PenchantAI false` entry would turn the stock behaviour on and every
`penchant_ai.json` entry off. There, the Penchant versions replace the base entries.

The faction files reach GWO by script, not by hand (GWO #823, #824, and #826).
GWO's `scripts/sync-penchant-factions.js <this checkout> <faction>` copies the
faction's files from `pa/ai/` here to the same paths under GWO's `pa/ai_penchant/`.
The faction's files are the paths that its GWO race descriptor's `ai.penchant` sources
name, such as `legion_` and `penchants/legion/`. Bugs' platoon shadow and Platoon twins reach GWO only once its Bugs
descriptor names `platoon_builds/bugs/` and `platoon_builds/penchants/bugs/` too. The script takes the gates out:

- It replaces each entry gated off by `PenchantAI` in place, under that entry's name,
  with the gated-on twin that builds the same unit with the same builders.
- It drops an entry gated off with no twin.
- It drops a file of twins alone, such as `penchant_ai.json`.
- It stops on a gate it does not know: one that not every condition group carries,
  one that differs between groups, or one that a group tests twice. It also stops on a
  twin that no entry gated off uses.

`--check` changes nothing and fails on a file that is missing, differs, or is extra.
After you change a faction file here, run the sync with `--check` in GWO. If the change
must reach Galactic War, run the sync without `--check`, then
`npm run validate:race-trees` in GWO. GWO's `shared/ai.js` keeps
its own copy of `factionSupport`: `UNSUPPORTED` lists the flavours that each faction
does not play. A change to a personality's faction support needs the same change
there.

GWO-specific content that lives here but is inert in this mod (the `GWAlly` tag in
`factory_builds/penchants/subcommander.json`) exists so the two copies can stay
identical; leave it in place.

## Conventions

- Shipped game code must be ES5/Chrome 40 compatible. `eslint.config.mjs` enforces this
  as a **whitelist**, not a denylist: `eslint-plugin-es-x`'s `flat/restrict-to-es5`
  applies to `ui/**`, then individual rules are switched off for what Chrome 40 really
  supports. That whitelist is exhaustive rather than as-needed, so it doubles as the
  answer to "may I use X?" - no entry means no. Each entry carries the Chrome version
  that shipped the feature, from `@mdn/browser-compat-data`. Four restrictions are
  restated as explicit errors with reasons: `let`/`const`, block-scoped function
  declarations, and `String.prototype.startsWith`/`endsWith` (PA's engine polyfills
  these in one-argument form, so a position argument is silently dropped and returns a
  _wrong_ answer rather than throwing - use `_.startsWith`/`_.endsWith`). `ecmaVersion` is pinned
  at 6 as a backstop and cannot be lowered to 5, since `for...of` would then become an
  unsuppressible parse error that skips every other rule in the file. The config file's
  own comments explain each decision in full - read them before changing it.
  `lodash` (`_`) and jQuery are available as globals in shipped code and are the
  idiomatic tools here.
- The `eslint-plugin-lodash` `v3` rules apply to shipped code only, because `_` is a PA runtime global the Node tooling does not have. Every non-`prefer-*` rule is on. Of the `prefer-*` rules only `prefer-get`, `prefer-includes`, and `prefer-startswith` are kept, since there the lodash method stands in for a post-ES5 feature Chrome 40 lacks; the other fourteen are off as style preferences over ES5 equivalents. ESLint is held at **9.x**: `eslint-plugin-lodash` calls `context.getSourceCode`, which ESLint 10 removed. `eslint-plugin-es-x` is held at 9.x for the same reason (its 10.x needs ESLint >= 10.6).
- `pa/**` JSON on `develop` **is** Prettier-formatted (2-space), unlike
  `GW-AI-Overhaul` where the equivalent tree is intentionally minified and
  Prettier-ignored. Keep it that way; do not import GWO's minification convention.
  Only `master` holds minified data, and only `scripts/release-master.js` writes it.
- Changes should touch only what the request needs - no drive-by reformatting.
- The mod's own work is MIT. `THIRD-PARTY-NOTICES.md`, which ships, lists every file
  that holds base-game, Legion, Bug Faction, or Exiles content, with the source's
  version, unreleased PRs, copyright line, and licence. Change it in the same commit as
  a shadow, twin, or penchant file is added, removed, or renamed, a faction is re-synced,
  or a source changes its licence.
- `.gitattributes` `export-ignore` entries keep development files (including this one)
  out of the release ZIP, which is produced by `git archive`. Add new dev-only files
  there.
- **The stock AI must not change.** An edit to a shadowed base file that is not expressed
  through a gate retunes the vanilla AI (see "Why it shadows rather than forking a
  tree"). That is a bug, not a design choice.
- **This mod does not fix stock issues.** A defect in a stock entry goes in a base-game
  report, even when a Penchant personality also runs that entry and the defect blunts a
  Penchant fix. Do not ship a changed stock entry for it: the stock entries in shadowed
  files stay as the base game has them, apart from the base game's own later changes
  that the re-sync steps above carry over (the `target_layers` lists, #77, and the land
  transfers' teleporter test). Fix only the files and entries this mod owns. Ruled
  2026-12-03 in PR #65.
- **Penchant personalities fill most of the stock `Random` pool, and that is intended.**
  The bug to look for is a `Random` or `aipRandom` slot that gets a personality without
  support for the slot's faction (see "`factionSupport` and `aipRandom`").

## Release flow

Work happens on `develop`; `master` carries releases, tagged `vX.Y.Z`. Community Mods
publishes `master` (`archive/master.zip`, so `export-ignore` paths stay out) after its
daily check finds `modinfo.json` changed.

`master` is `develop`'s tree with these differences, and no others:

- `pa/**/*.json` is minified. Only the whitespace between tokens is removed, so number
  literals (`1.0`), key order, and duplicate keys stay as written.
- `modinfo.json` has the identifier `com.pa.quitch.qaipersonalities`, the display name
  `Penchant AI`, and an icon URL on `master`. `develop`'s `-dev` identifier and
  `Penchant AI DEV` name let a dev build install alongside the released one. Do not
  "fix" that difference.
- `.prettierignore` lists `pa/**`.

`scripts/release-master.js` builds every `master` commit from `develop`. Never merge
between the two branches by hand: merging `develop` into `master` conflicts on every data
file `develop` changed, and merging `master` into `develop` brings the minified data and
the release identity with it.

To release:

1. On `develop`, a "Prep for release" commit bumps `version`, `date` (and usually
   `build`, the PA build number) in `modinfo.json` and `sonar.projectVersion` in
   `sonar-project.properties`, and retitles `## Unreleased` as
   `## vX.Y.Z - YYYY-MM-DD`, listing the behaviour changes in user-facing terms. Push it.
2. Run `node scripts/release-master.js`. It reads `develop` and `master` from git, not
   the working tree. It stops unless local `develop` is `origin/develop`, local
   `master` (if any) is `origin/master`, the CHANGELOG heading matches `modinfo.json`'s
   version and date, the version is higher than `master`'s, and the tag is unused. It
   also stops if `master` has commits since its last tag whose patch `develop` lacks:
   cherry-pick each to `develop`, or once its change is there another way, name it with
   `--drop-master-commits=<sha>[,<sha>]`. It then commits the new tree with
   `origin/master` and `develop` as parents, runs Prettier and `node --test` on it in a
   temporary worktree (with this checkout's `node_modules` on `NODE_PATH`, as the tests
   load lodash and knockout), and moves local `master`. It pushes nothing.
   Set `PA_MEDIA` for it, so that its tests also check the translations against the game
   (see Localisation).
3. Run `git push origin master`, then the `gh release create` command it prints (notes
   from the CHANGELOG section, with an Announcements discussion).
