"use strict";

// Source: the published server mod (the Community Mods zip), not a development branch.
// Exceptions: factory_land_builds.json also has Ferret-Master/Bug-Faction#86 (f7bc3ee),
// #88 (0fa26dd), and #93 (2aa720e), fabber_defense_builds.json has #96 (d2019e7), and
// platoon_land_builds.json has #89 (6db03fc) and #105 (2832251), all unreleased, so the
// source is the 1.40 zip with those three files as the PRs leave them. Settle them at
// the next Bugs re-sync (see CLAUDE.md).
// Unit roles follow Queller-AI's docs/factions.md (Bug Faction section).
const T1_BOT = "PenchantT1Bot";
const T1_VEHICLE = "PenchantT1Vehicle";
const T2_LAND = ["PenchantT2Bot", "PenchantT2Vehicle"];

module.exports = {
  name: "Bugs",
  mod: "com.pa.ferretmaster.bugs",
  version:
    "1.40-124667 + Ferret-Master/Bug-Faction#86, #88, #89, #93, #96, #105",
  entryPrefix: "Bugs - ",
  pairing: "name",
  dir: "bugs",
  // Every twin with a stock source starts from Bugs' own entry, which keeps its
  // research-token tests.
  alwaysDelta: true,
  // The naval hives build MLA ships under the base game's keys.
  stockUnits: true,
  unitMap: {},

  // Bot and vehicle split only at T1 and by hive, as the hives are typed (user ruling,
  // 2026-12-04): the Swarm Hive is the bot factory, the Basic Hive the vehicle factory.
  // The Advanced Hive is typed both, so either T2 land suppressor gates it. Anti-air
  // takes PenchantAI (and the Zapper Raider) where stock's Spinner and Storm do.
  shadows: {
    "factory_builds/bugs/factory_land_builds.json": {
      "Bugs - Ripper": T1_BOT,
      "Bugs - Stealth Ripper": T1_BOT,
      "Bugs - Boomer": T1_BOT,
      "Bugs - Belcher": T1_BOT,
      "Bugs - Bombardier": T1_VEHICLE,
      "Bugs - Needler": T1_VEHICLE,
      "Bugs - Fast Needler": T1_VEHICLE,
      "Bugs - Grunt": T1_VEHICLE,
      "Bugs - Warrior Grunt": T1_VEHICLE,
      "Bugs - Zapper": ["PenchantAI", "Raider"],
      "Bugs - Manticore": T2_LAND,
      "Bugs - Bug Sniper": T2_LAND,
      "Bugs - Hydra": T2_LAND,
      "Bugs - Scorcher": T2_LAND,
      "Bugs - Crusher": T2_LAND,
      "Bugs - Alpha Boomer": T2_LAND,
      "Bugs - Tempest": "PenchantAI",
    },
    "factory_builds/bugs/factory_air_builds.json": {
      "Bugs - Stheno": "PenchantT2Air",
      "Bugs - Basilisk": "PenchantT2Air",
    },
    "factory_builds/bugs/factory_naval_builds.json": {
      "Bugs - Destroyer": "PenchantT1Naval",
      "Bugs - Attack Sub": "PenchantT1Naval",
      "Bugs - Frigate": "PenchantT1Naval",
      "Bugs - Battleship": "PenchantT2Naval",
      "Bugs - MissleShip": "PenchantT2Naval",
      "Bugs - Missile Sub": "PenchantT2Naval",
    },
    "factory_builds/bugs/factory_naval_builds_additional.json": {
      "Bugs - Gunboat": "PenchantT1Naval",
    },
    "factory_builds/bugs/factory_naval_builds_x1.json": {
      "Bugs - Fabrication Barge": "PenchantT1Naval",
      "Bugs - Hover Ship": "PenchantT2Naval",
      "Bugs - Drone Carrier": "PenchantT2Naval",
    },
    "fabber_builds/bugs/fabber_defense_builds.json": {
      "Bugs - Basic Air Defense - Mex": "PenchantT1Defence",
      "Bugs - Needle Turret - Mex": "PenchantT1Defence",
      "Bugs - Basic Air Defense": "PenchantT1Defence",
      "Bugs - Basic Air Defense - Threat": "PenchantT1Defence",
      "Bugs - Needle Turret": "PenchantT1Defence",
      "Bugs - Needle Turret - Threat": "PenchantT1Defence",
      "Bugs - Small Spitter Turret": "PenchantT1Defence",
      "Bugs - Small Spitter Turret - Threat": "PenchantT1Defence",
      "Bugs - Acid Turret": "PenchantT1Defence",
      "Bugs - Acid Turret - Threat": "PenchantT1Defence",
      "Bugs - Pelter": "PenchantT1Defence",
      "Bugs - Umbrella": "PenchantT1Defence",
      "Bugs - Umbrella - Rush": "PenchantT1Defence",
      "Bugs - Lilu Nest - Artillery": "PenchantT2Defence",
      "Bugs - Lilu Nest - AA": "PenchantT2Defence",
      "Bugs - Lilu Nest - AA - Threat": "PenchantT2Defence",
      "Bugs - Lilu Nest": "PenchantT2Defence",
      "Bugs - Stealth Turret": "PenchantT2Defence",
      "Bugs - Stealth Turret - Threat": "PenchantT2Defence",
      "Bugs - Bug Heavy AA Turret": "PenchantT2Defence",
      "Bugs - Bug Heavy AA Turret - Threat": "PenchantT2Defence",
      "Bugs - Anti Nuke Silo": "PenchantT2Defence",
      "Bugs - Anti Nuke Silo - Rush": "PenchantT2Defence",
    },
    "fabber_builds/bugs/fabber_defense_builds_additional.json": {
      "Bugs - Basic Naval Defense - Mex": "PenchantT1Defence",
      "Bugs - Basic Naval Defense": "PenchantT1Defence",
      "Bugs - Basic Naval Defense - Threat": "PenchantT1Defence",
      "Bugs - Advanced Naval Defense": "PenchantT2Defence",
      "Bugs - Advanced Naval Defense - Threat": "PenchantT2Defence",
    },
    // #105's land attack builds: Platoon swaps them for the threat-capped twins in
    // platoon_builds/penchants/bugs/platoon_land.json, as it swaps the stock Small to
    // XLarge. Max stays ungated, as stock's does.
    "platoon_builds/bugs/platoon_land_builds.json": {
      "Bugs - Land Attack Platoon Small": "PenchantPlatoon",
      "Bugs - Land Attack Platoon Medium": "PenchantPlatoon",
      "Bugs - Land Attack Platoon Large": "PenchantPlatoon",
      "Bugs - Land Attack Platoon XLarge": "PenchantPlatoon",
    },
  },

  // Stock builder key -> Bugs builder key. null: Bugs has no such builder.
  builders: {
    AnyBasicFabber: "AnyBugFabberBasic",
    AnyAdvancedFabber: "AnyBugFabberAdvanced",
    Commander: "BugCommander",
    SupportCommander: null,
    BasicBotFactory: "SwarmHive",
    BasicVehicleFactory: "BasicHive",
    AdvancedBotFactory: "AdvancedHive",
    AdvancedVehicleFactory: "AdvancedHive",
    BasicAirFactory: "BasicAirHive",
    AdvancedAirFactory: "AdvancedAirHive",
    BasicNavalFactory: "BasicNavalHive",
    AdvancedNavalFactory: "AdvancedNavalHive",
    UnitCannon: null,
  },

  // Stock unit key -> Bugs unit key(s), from Queller's table. A research upgrade goes
  // with its base unit. null: no Bugs unit, so the penchant entry has no twin.
  units: {
    BasicAssaultBot: ["Ripper", "StealthRipper"],
    LightLaserTank: ["Needler", "FastNeedler"],
    BasicArmorTank: ["Grunt", "WarriorGrunt"],
    BasicArtilleryBot: "Bombardier",
    TeslaBot: "Belcher",
    BoomBot: "Boomer",
    LandScout: "Runner",
    BasicAAVehicle: "Zapper",
    AdvancedAssaultBot: "Manticore",
    AdvancedArtilleryBot: "BugSniper",
    AdvancedLaserTank: "Scorcher",
    AdvancedArmorTank: "Crusher",
    AdvancedArtilleryVehicle: "Hydra",
    FlakTank: "Tempest",
    BasicBomber: "Medusa",
    AdvancedBomber: "Stheno",
    HeavyBomber: "Stheno",
    AdvancedGunship: "Basilisk",
    BasicArtillery: "BugBasicArtillery",
    LongRangeArtillery: "BugAdvancedArtillery",
    TML: "Pike",
    BasicLandDefenseSingle: "NeedleTurret",
    BasicLandDefense: "SmallSpitterTurret",
    AdvancedLandDefense: "StealthTurret",
    BasicAirDefense: "BugBasicAATurret",
    AdvancedAirDefense: "BugAdvancedAATurret",
    Umbrella: "BugUmbrella",
    AntiNukeSilo: "BugAntiNuke",
    NukeSilo: "BugNuke",
    AdvancedBotCombatFabber: null,
    AttackVehicle: null,
    BasicAABot: null,
    BasicBotCombatFabber: null,
    HoverTank: null,
    LandMine: null,
    MiniUnitCannon: null,
    NanoSwarm: null,
    Strafer: null,
    SupportPlatform: null,
    TMLBot: null,
    UnitCannon: null,
  },

  // All-terrain builds only Hover and Amphibious units where it can get them (user
  // ruling, 2026-12-04).
  personalityUnits: {
    AllTerrain: {
      BasicAssaultBot: ["Belcher"],
      HoverTank: ["Needler", "FastNeedler"],
      AdvancedAssaultBot: ["Manticore", "Scorcher"],
    },
  },

  overrides: {},

  // Where a delta cannot carry MLA's limit. The Pike is typed Basic, so MLA's count of
  // advanced surface defence never sees it; Queller counts it as Structure & Tactical.
  // Bugs' own Holkins entry has no cap; it takes MLA's, which leaves out the Lilu Nest.
  conditionFixes: {
    "Tactical - Bugs - Pike": {
      types: {
        "Structure & Advanced & SurfaceDefense": "Structure & Tactical",
      },
    },
    "Artillery - Bugs - Holkins": {
      add: [
        {
          test_type: "UnitCountInBase",
          unit_type_string0:
            "Structure & Artillery & Advanced - Factory - AirDefense",
          compare0: "<",
          value0: 1,
        },
      ],
    },
  },

  // Queller models the Alpha Boomer on the Boom. Fortress keeps the Bugs-only defences,
  // aligned by role (user ruling, 2026-12-04): the Acid Turret like the Laser Defense
  // Tower, the Lilu Nest like the Pelter, and its anti-air entries like the flak. Bugs'
  // two artillery Lilu Nest entries differ only in their cap, which the Pelter's cap
  // replaces, so their twins come out the same.
  extraTwins: [
    { tag: "Boomer", entry: "Bugs - Alpha Boomer", like: "Boomer - Boom Bot" },
    {
      tag: "Fortress",
      entry: "Bugs - Acid Turret",
      like: "Fortress - Basic Land Defense",
    },
    {
      tag: "Fortress",
      entry: "Bugs - Acid Turret - Threat",
      like: "Fortress - Basic Land Defense - Threat",
    },
    {
      tag: "Fortress",
      entry: "Bugs - Lilu Nest",
      like: "Fortress - Basic Artillery",
    },
    {
      tag: "Fortress",
      entry: "Bugs - Lilu Nest - Artillery",
      like: "Fortress - Basic Artillery",
    },
    {
      tag: "Fortress",
      entry: "Bugs - Lilu Nest - AA",
      like: "Fortress - Advanced Air Defense",
    },
    {
      tag: "Fortress",
      entry: "Bugs - Lilu Nest - AA - Threat",
      like: "Fortress - Advanced Air Defense - Threat",
    },
  ],

  suppressedCopies: [],

  // MLA entries in this repo that test a Penchant tag true, twinned for Bugs.
  suppressorTwins: [
    {
      file: "factory_builds/penchants/penchant_ai.json",
      entry: "Penchant AI - Basic AA Vehicle",
      stock: "Basic AA Vehicle",
      tag: "PenchantAI",
      prefix: "Penchant AI",
      out: "penchant_ai.json",
    },
    {
      file: "factory_builds/penchants/penchant_ai.json",
      entry: "Penchant AI - Advanced AA Vehicle",
      stock: "Advanced AA Vehicle",
      tag: "PenchantAI",
      prefix: "Penchant AI",
      out: "penchant_ai.json",
    },
    {
      file: "factory_builds/factory_naval_builds.json",
      entry: "Frigate - AA",
      stock: "Frigate",
      tag: "PenchantT1Naval",
    },
    {
      file: "factory_builds/factory_naval_builds.json",
      entry: "MissleShip - AA",
      stock: "MissleShip",
      tag: "PenchantT2Naval",
    },
  ],
};
