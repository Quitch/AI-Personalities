# Third-party notices

This mod's own work is licensed under the MIT License in [`LICENSE`](LICENSE). The files listed below hold content from Planetary Annihilation, Legion Expansion, Bug Faction, and Exiles, which the MIT License does not cover. Each source's section gives the terms that apply. Where a file holds content from more than one source, each part keeps its own source's terms. The Bug Faction and Exiles licence texts are reproduced in full below.

Each file is one of three kinds:

- A **shadow** is a copy of a source's file at the same path, so that the game loads it in place of the source's file. The mod adds a `HasPersonalityTag` test with `"boolean": false` at the start of each condition group of the entries it gates, so that personalities with that tag do not use the entry. A shadow has no other changes, except where its section says so.
- A **twin** holds the mod's build entries for one personality, made from the source's entries. Each entry is the source's entry for a unit with the personality's changes applied, the source's entry with only its gate, name, or instance limit changed, or a Penchant AI entry with its units changed to the source's units. `scripts/faction-twins.js` generates the factory and fabber twins. The Bug Faction platoon twins in `platoon_land.json` are made by hand from Bug Faction's entries.
- A **penchant file** (`penchants/*.json`) holds one personality's build entries or platoon templates. Most of its entries are copies of a base-game entry with the personality's changes.

## Planetary Annihilation

These files are derived from Planetary Annihilation code, created by Uber Entertainment and owned by Planetary Annihilation Inc. since 2018. The base-game content in them remains under its owner's terms, and the MIT License covers only this mod's changes to it. The twins listed under the factions below can also hold base-game content, through the Penchant AI entries they translate.

Shadows of the base game's AI files. `factory_naval_builds.json` also holds two entries that are this mod's own work, `Frigate - AA` and `MissleShip - AA`. `platoon_templates.json` is the base game's file unchanged.

- `pa/ai/fabber_builds/fabber_defense_builds.json`
- `pa/ai/fabber_builds/fabber_defense_builds_additional.json`
- `pa/ai/factory_builds/factory_air_builds.json`
- `pa/ai/factory_builds/factory_air_builds_additional.json`
- `pa/ai/factory_builds/factory_air_builds_x1.json`
- `pa/ai/factory_builds/factory_land_builds.json`
- `pa/ai/factory_builds/factory_land_builds_additional.json`
- `pa/ai/factory_builds/factory_land_builds_x1.json`
- `pa/ai/factory_builds/factory_naval_builds.json`
- `pa/ai/factory_builds/factory_naval_builds_additional.json`
- `pa/ai/factory_builds/factory_naval_builds_x1.json`
- `pa/ai/factory_builds/factory_uc_builds.json`
- `pa/ai/factory_builds/factory_uc_builds_x1.json`
- `pa/ai/platoon_builds/platoon_air_builds.json`
- `pa/ai/platoon_builds/platoon_amphibious_builds.json`
- `pa/ai/platoon_builds/platoon_hover_builds.json`
- `pa/ai/platoon_builds/platoon_land_builds.json`
- `pa/ai/platoon_templates/platoon_templates.json`

Penchant files:

- `pa/ai/fabber_builds/penchants/artillery.json`
- `pa/ai/fabber_builds/penchants/fortress.json`
- `pa/ai/fabber_builds/penchants/minelayer.json`
- `pa/ai/fabber_builds/penchants/nuker.json`
- `pa/ai/fabber_builds/penchants/tactical.json`
- `pa/ai/factory_builds/penchants/allterrain.json`
- `pa/ai/factory_builds/penchants/assault.json`
- `pa/ai/factory_builds/penchants/boomer.json`
- `pa/ai/factory_builds/penchants/heavy.json`
- `pa/ai/factory_builds/penchants/infernodier.json`
- `pa/ai/factory_builds/penchants/minelayer.json`
- `pa/ai/factory_builds/penchants/penchant_ai.json`
- `pa/ai/factory_builds/penchants/raider.json`
- `pa/ai/factory_builds/penchants/sniper.json`
- `pa/ai/factory_builds/penchants/subcommander.json`
- `pa/ai/factory_builds/penchants/tactical.json`
- `pa/ai/platoon_builds/penchants/no_percentage.json`
- `pa/ai/platoon_builds/penchants/penchant_ai.json`
- `pa/ai/platoon_builds/penchants/platoon_air.json`
- `pa/ai/platoon_builds/penchants/platoon_amphibious.json`
- `pa/ai/platoon_builds/penchants/platoon_hover.json`
- `pa/ai/platoon_builds/penchants/platoon_land.json`
- `pa/ai/platoon_templates/penchants/no_percentage.json`
- `pa/ai/platoon_templates/penchants/penchant_ai.json`

Shadow of the base game's Simplified Chinese personality names. Its one change is the name of AIP Rush.

- `ui/main/_i18n/locales/zh-CN/ai-personalities.json`

Translations. The files `ui/main/_i18n/locales/*/com.pa.quitch.qaipersonalities.json` hold this mod's own text, except where the base game already translates a personality's name without its faction list, or a word in it. There the entry repeats the base game's translation.

Test files, which are not in the release ZIP. `test/new_game.test.js` holds a copy of the base game's `Absurd` personality (`ui/main/game/new_game/js/ai.js:244-281`) and a cut-down copy of its personality table (`ai.js:599-607`).

## Legion Expansion

These files of [Penchant AI](https://github.com/Quitch/AI-Personalities) are derivatives of [Legion Expansion](https://github.com/Legion-Expansion/Legion-Expansion/) 1.34.4 by nicb1, Crembels, KillerKiwiJuice, Anonemous2, mgmetal13, zx0, Luther, Alpha2546, PRoeleert, wondible, mikeyh, Quitch, Stuart98, dom314, CptConundrum, Elodea, AndreasG, Clopse, Graushwein, N30N, Qzipco, WPMarshall, xankar, used under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-nc-sa/4.0/). They are licensed under the same licence by Quitch.

Shadows:

- `pa/ai/fabber_builds/legion_fabber_defense_builds.json`
- `pa/ai/factory_builds/legion_factory_air_builds.json`
- `pa/ai/factory_builds/legion_factory_land_builds.json`
- `pa/ai/factory_builds/legion_factory_naval_builds.json`
- `pa/ai/factory_builds/legion_factory_sc_builds.json`

Twins:

- `pa/ai/fabber_builds/penchants/legion/artillery.json`
- `pa/ai/fabber_builds/penchants/legion/fortress.json`
- `pa/ai/fabber_builds/penchants/legion/minelayer.json`
- `pa/ai/fabber_builds/penchants/legion/nuker.json`
- `pa/ai/fabber_builds/penchants/legion/tactical.json`
- `pa/ai/factory_builds/penchants/legion/allterrain.json`
- `pa/ai/factory_builds/penchants/legion/assault.json`
- `pa/ai/factory_builds/penchants/legion/boomer.json`
- `pa/ai/factory_builds/penchants/legion/heavy.json`
- `pa/ai/factory_builds/penchants/legion/infernodier.json`
- `pa/ai/factory_builds/penchants/legion/minelayer.json`
- `pa/ai/factory_builds/penchants/legion/penchant_ai.json`
- `pa/ai/factory_builds/penchants/legion/raider.json`
- `pa/ai/factory_builds/penchants/legion/sniper.json`
- `pa/ai/factory_builds/penchants/legion/suppressors.json`
- `pa/ai/factory_builds/penchants/legion/tactical.json`

## Bug Faction

[Bug Faction](https://github.com/Ferret-Master/Bug-Faction) by Ferret-Master. Copyright (c) 2021 Ferret-Master. Licensed under the MIT License, which these files keep.

The source is Bug Faction 1.41.

Shadows:

- `pa/ai/fabber_builds/bugs/fabber_defense_builds.json`
- `pa/ai/fabber_builds/bugs/fabber_defense_builds_additional.json`
- `pa/ai/factory_builds/bugs/factory_air_builds.json`
- `pa/ai/factory_builds/bugs/factory_land_builds.json`
- `pa/ai/factory_builds/bugs/factory_naval_builds.json`
- `pa/ai/factory_builds/bugs/factory_naval_builds_additional.json`
- `pa/ai/factory_builds/bugs/factory_naval_builds_x1.json`
- `pa/ai/platoon_builds/bugs/platoon_land_builds.json`

Twins:

- `pa/ai/fabber_builds/penchants/bugs/artillery.json`
- `pa/ai/fabber_builds/penchants/bugs/fortress.json`
- `pa/ai/fabber_builds/penchants/bugs/nuker.json`
- `pa/ai/fabber_builds/penchants/bugs/tactical.json`
- `pa/ai/factory_builds/penchants/bugs/allterrain.json`
- `pa/ai/factory_builds/penchants/bugs/assault.json`
- `pa/ai/factory_builds/penchants/bugs/boomer.json`
- `pa/ai/factory_builds/penchants/bugs/heavy.json`
- `pa/ai/factory_builds/penchants/bugs/infernodier.json`
- `pa/ai/factory_builds/penchants/bugs/penchant_ai.json`
- `pa/ai/factory_builds/penchants/bugs/raider.json`
- `pa/ai/factory_builds/penchants/bugs/sniper.json`
- `pa/ai/factory_builds/penchants/bugs/suppressors.json`
- `pa/ai/factory_builds/penchants/bugs/tactical.json`
- `pa/ai/platoon_builds/penchants/bugs/platoon_land.json`

## Exiles

[Exiles](https://github.com/NikolaMX/Exiles-Faction) by Nikola "NikolaMX" Michaylov. The source is Exiles 0.8.5.4, released under the MIT License, Copyright (c) 2025 NikolaMX. On 2026-11-30 Exiles replaced that licence with the Exiles Custom Mod Licence, Copyright (c) 2026 Nikola "NikolaMX" Michaylov, which does not allow commercial use without the copyright holder's prior written permission. This mod gives both notices, and follows the Exiles Custom Mod Licence for these files.

Three shadows also hold changes from Exiles pull requests that are not yet released: `pa/ai/factory_builds/exiles/factory_land_builds.json` (#37 and #39), `pa/ai/factory_builds/exiles/factory_air_builds.json` (#37), and `pa/ai/fabber_builds/exiles/fabber_defense_builds_air.json` (#37).

Shadows:

- `pa/ai/fabber_builds/exiles/fabber_defense_builds_air.json`
- `pa/ai/fabber_builds/exiles/fabber_defense_builds_intercept.json`
- `pa/ai/fabber_builds/exiles/fabber_defense_builds_land.json`
- `pa/ai/fabber_builds/exiles/fabber_defense_builds_naval.json`
- `pa/ai/fabber_builds/exiles/fabber_defense_builds_orbital.json`
- `pa/ai/factory_builds/exiles/factory_air_builds.json`
- `pa/ai/factory_builds/exiles/factory_land_builds.json`
- `pa/ai/factory_builds/exiles/factory_naval_builds.json`

Twins:

- `pa/ai/fabber_builds/penchants/exiles/fortress.json`
- `pa/ai/fabber_builds/penchants/exiles/nuker.json`
- `pa/ai/fabber_builds/penchants/exiles/tactical.json`
- `pa/ai/factory_builds/penchants/exiles/allterrain.json`
- `pa/ai/factory_builds/penchants/exiles/assault.json`
- `pa/ai/factory_builds/penchants/exiles/boomer.json`
- `pa/ai/factory_builds/penchants/exiles/heavy.json`
- `pa/ai/factory_builds/penchants/exiles/infernodier.json`
- `pa/ai/factory_builds/penchants/exiles/penchant_ai.json`
- `pa/ai/factory_builds/penchants/exiles/raider.json`
- `pa/ai/factory_builds/penchants/exiles/sniper.json`
- `pa/ai/factory_builds/penchants/exiles/suppressors.json`
- `pa/ai/factory_builds/penchants/exiles/tactical.json`

## Licence texts

### Bug Faction: MIT License

```text
MIT License

Copyright (c) 2021 Ferret-Master

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Exiles 0.8.5.4: MIT License

```text
MIT License

Copyright (c) 2025 NikolaMX

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Exiles: Exiles Custom Mod Licence

```text
# Exiles Custom Mod Licence

Copyright (c) 2026 Nikola "NikolaMX" Michaylov

## 1. Grant of Permission

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and its associated documentation files (the "Software"), to use, install, copy, modify, and redistribute the Software for personal and non-commercial purposes, subject to the conditions of this licence.

This permission is granted automatically upon obtaining the Software. No individual approval or additional agreement is required.

## 2. Commercial Use

Commercial use of the Software or its associated assets is prohibited without prior written permission from the copyright holder.

This includes, but is not limited to:

- Selling or monetising the Software or its components.
- Incorporating the Software or its assets into commercial products or projects.
- Distributing the Software as part of a paid offering.
- Using the Software or its assets for commercial advertising or promotional activities.

Separate commercial licences may be granted at the copyright holder's discretion.

## 3. Asset Ownership and Reuse

All original creative assets included with the Software, including but not limited to models, meshes, textures, artwork, audio, animations, icons, and other visual or audio materials, remain the intellectual property of their respective copyright holders.

Permission to use the Software does not grant permission to extract, reuse, redistribute, or incorporate its original assets into other projects, modifications, or derivative works without prior written permission from the relevant copyright holder.

This restriction does not apply to third-party materials governed by their own licences.

## 4. Attribution

The original copyright notice and this licence must be included in all copies or substantial portions of the Software.

Modified versions must appropriately credit the original author and clearly identify the modifications made.

## 5. Redistribution and Derivative Works

Redistribution of the Software and modified versions is permitted for non-commercial purposes, provided that:

- This licence accompanies the redistributed Software.
- Original copyright notices are retained.
- Recipients are made aware of the applicable licensing conditions.
- No additional permissions are granted beyond those provided by this licence.
- Third-party materials remain subject to their respective licences.

Redistribution does not grant recipients the right to independently relicense the original Software or its assets.

## 6. Termination and Withdrawal of Permission

The copyright holder reserves the right to withdraw or restrict the permissions granted under this licence, in whole or in part, at their discretion.

Such withdrawal may be communicated through public notice or direct notification to affected recipients.

Following effective withdrawal of permission, affected recipients must cease the uses covered by that withdrawal within 30 days of notification, including further use, reproduction, modification, and redistribution, to the extent required by applicable law.

Permission may also be terminated immediately in the event of a breach of the conditions of this licence.

The copyright holder retains the right to grant individual permissions or alternative licences at their discretion.

Nothing in this section overrides mandatory provisions of applicable law or rights that cannot legally be withdrawn.

## 7. Reservation of Rights

All rights not expressly granted under this licence are reserved by the respective copyright holders.

Nothing in this licence transfers ownership of the Software or its associated assets.

## 8. Disclaimer of Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.

IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
