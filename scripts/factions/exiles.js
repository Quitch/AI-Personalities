"use strict";

// Source: the published server mod (the Community Mods zip), not a development branch.
// Unit roles follow Queller-AI's docs/factions.md (Exiles section).
module.exports = {
  name: "Exiles",
  mod: "com.pa.nik.exiles",
  version: "0.8.5.4-124730",
  entryPrefix: "Exiles - ",
  pairing: "name",
  dir: "exiles",
  unitMap: {},

  // Exiles' own "Basic Land Defense - Mex" checks the placement of MLA's single laser
  // tower, which resolves through the base game's map.
  stockNames: ["BasicLandDefenseSingle"],

  // Boomer and Tactical have no Exiles theme unit but carry suppressors: they play as
  // Exiles' own AI, every entry their suppressors gate copied back under their tag
  // (user ruling, 2026-12-04).
  unsupported: ["aipBoomer", "aipTactical"],

  // Each entry takes its stock namesake's gate. Units with no stock namesake take their
  // own type and factory tier: the Puma and Cyclops T2 bot, the Brick (built by the
  // advanced naval factory) T2 naval. The Tarantula takes PenchantAI, as Legion's advanced
  // anti-air bot does. The Shah stays ungated, so every personality builds it (user ruling,
  // 2026-12-05): its own entry already has the Penchant AI anti-air test, for orbital. The
  // Meerkat, Cape, scouts, fabbers and titans stay ungated, as stock's do.
  shadows: {
    "factory_builds/exiles/factory_land_builds.json": {
      "Exiles - Basic Assault Bot": "PenchantT1Bot",
      "Exiles - Basic Artillery Bot": "PenchantT1Bot",
      "Exiles - Tesla Bot": "PenchantT1Bot",
      "Exiles - Basic Combat Fabber Bot": "PenchantAI",
      "Exiles - Light Laser Tank": "PenchantT1Vehicle",
      "Exiles - Basic Armor Tank": "PenchantT1Vehicle",
      "Exiles - Hover Tank": "PenchantT1Vehicle",
      "Exiles - Basic AA Vehicle": ["PenchantAI", "Raider"],
      "Exiles - T3 Assault Bot": "PenchantT2Bot",
      "Exiles - Advanced Assault Bot": "PenchantT2Bot",
      "Exiles - Advanced Artillery Bot": "PenchantT2Bot",
      "Exiles - T3 Artillery Bot": "PenchantT2Bot",
      "Exiles - Advanced AA Bot": "PenchantAI",
      "Exiles - Advanced Laser Tank": "PenchantT2Vehicle",
      "Exiles - Advanced Armor Tank": "PenchantT2Vehicle",
      "Exiles - Advanced Artillery Vehicle": "PenchantT2Vehicle",
      "Exiles - Advanced AA Vehicle": "PenchantAI",
    },
    "factory_builds/exiles/factory_air_builds.json": {
      "Exiles - Advanced Air Bomber": "PenchantT2Air",
      "Exiles - Heavy Air Bomber": "PenchantT2Air",
      "Exiles - Advanced Gunship": "PenchantT2Air",
    },
    "factory_builds/exiles/factory_naval_builds.json": {
      "Exiles - Gunboat": "PenchantT1Naval",
      "Exiles - Destroyer": "PenchantT1Naval",
      "Exiles - Attack Sub": "PenchantT1Naval",
      "Exiles - Frigate": "PenchantT1Naval",
      "Exiles - Battleship": "PenchantT2Naval",
      "Exiles - Cruiser": "PenchantT2Naval",
      "Exiles - Missile Sub": "PenchantT2Naval",
      "Exiles - Drone Carrier": "PenchantT2Naval",
    },
    "fabber_builds/exiles/fabber_defense_builds_air.json": {
      "Exiles - Basic Air Defense - Mex": "PenchantT1Defence",
      "Exiles - Basic Air Defense": "PenchantT1Defence",
      "Exiles - Basic Air Defense - Threat": "PenchantT1Defence",
      "Exiles - Intermediate Air Defense": "PenchantT2Defence",
      "Exiles - Intermediate Air Defense - Threat": "PenchantT2Defence",
      "Exiles - Advanced Air Defense": "PenchantT2Defence",
      "Exiles - Advanced Air Defense - Threat": "PenchantT2Defence",
    },
    "fabber_builds/exiles/fabber_defense_builds_intercept.json": {
      "Exiles - Anti Ballistics Tower": "PenchantT2Defence",
      "Exiles - Anti Ballistics Tower - Threat": "PenchantT2Defence",
      "Exiles - Wall": "PenchantT1Defence",
      "Exiles - Anti Nuke Silo": "PenchantT2Defence",
      "Exiles - Anti Nuke Silo - Rush": "PenchantT2Defence",
    },
    "fabber_builds/exiles/fabber_defense_builds_land.json": {
      "Exiles - Basic Land Defense - Mex": "PenchantT1Defence",
      "Exiles - Basic Land Defense": "PenchantT1Defence",
      "Exiles - Basic Land Defense - Threat": "PenchantT1Defence",
      "Exiles - Basic Artillery": "PenchantT1Defence",
      "Exiles - Advanced Land Defense": "PenchantT2Defence",
      "Exiles - Advanced Land Defense - Threat": "PenchantT2Defence",
    },
    "fabber_builds/exiles/fabber_defense_builds_naval.json": {
      "Exiles - Basic Naval Defense - Mex": "PenchantT1Defence",
      "Exiles - Basic Naval Defense": "PenchantT1Defence",
      "Exiles - Basic Naval Defense - Threat": "PenchantT1Defence",
      "Exiles - Advanced Naval Defense": "PenchantT2Defence",
      "Exiles - Advanced Naval Defense - Threat": "PenchantT2Defence",
    },
    "fabber_builds/exiles/fabber_defense_builds_orbital.json": {
      "Exiles - Umbrella": "PenchantT1Defence",
      "Exiles - Umbrella - Rush": "PenchantT1Defence",
    },
  },

  // Stock builder key -> Exiles builder key. null: Exiles has no such builder.
  builders: {
    AnyBasicFabber: "AnyExilesBasicFabber",
    AnyAdvancedFabber: "AnyExilesAdvancedFabber",
    Commander: "ExilesCommander",
    SupportCommander: null,
    BasicBotFactory: "ExilesBasicBotFactory",
    BasicVehicleFactory: "ExilesBasicVehicleFactory",
    AdvancedBotFactory: "ExilesAdvancedBotFactory",
    AdvancedVehicleFactory: "ExilesAdvancedVehicleFactory",
    BasicAirFactory: "ExilesBasicAirFactory",
    AdvancedAirFactory: "ExilesAdvancedAirFactory",
    BasicNavalFactory: "ExilesBasicNavalFactory",
    AdvancedNavalFactory: "ExilesAdvancedNavalFactory",
    UnitCannon: null,
  },

  // Stock unit key -> Exiles unit key(s), from Queller's table where it differs from
  // the name pairing. null: no Exiles unit the AI can use, so no twin. The Folga fires
  // only forward and the Lamya only on an order; the Hyena lays no mines.
  units: {
    HeavyBomber: "ExilesHeavyBomber",
    FlakTank: ["ExilesAdvancedAAVehicle", "ExilesAdvancedAABot"],
    BasicArtillery: null,
    LongRangeArtillery: null,
    BasicBotCombatFabber: null,
    AdvancedBotCombatFabber: null,
    AttackVehicle: null,
    BasicAABot: null,
    BasicLandDefenseSingle: null,
    BoomBot: null,
    HoverShip: null,
    LandMine: null,
    MiniUnitCannon: null,
    MissleShip: null,
    NanoSwarm: null,
    Strafer: null,
    SupportBarge: null,
    SupportPlatform: null,
    TML: null,
    TMLBot: null,
    UnitCannon: null,
  },

  // All-terrain builds only Hover and Amphibious units (user ruling, 2026-12-04): the
  // Crocodile, and the Puma and Cyclops in place of the Slammer. Its suppressors empty
  // the basic bot and advanced naval factories, so the fallback gives those back.
  personalityUnits: {
    AllTerrain: {
      BasicAssaultBot: [],
      AdvancedAssaultBot: ["ExilesT3AssaultBot", "ExilesT3ArtilleryBot"],
    },
  },

  overrides: {},
  conditionFixes: {},

  // Fortress keeps the Exiles-only defences, aligned by role as Queller models them: the
  // Aurora Turret like the Flak Cannon, the Anti Ballistics Tower like the Advanced Laser
  // Defense Tower. Exiles' own metal-spot land tower stands in for the Single Laser Tower.
  extraTwins: [
    {
      tag: "Fortress",
      entry: "Exiles - Basic Land Defense - Mex",
      like: "Fortress - Basic Land Defense Single - Mex",
    },
    {
      tag: "Fortress",
      entry: "Exiles - Intermediate Air Defense",
      like: "Fortress - Advanced Air Defense",
    },
    {
      tag: "Fortress",
      entry: "Exiles - Intermediate Air Defense - Threat",
      like: "Fortress - Advanced Air Defense - Threat",
    },
    {
      tag: "Fortress",
      entry: "Exiles - Anti Ballistics Tower",
      like: "Fortress - Advanced Land Defense",
    },
    {
      tag: "Fortress",
      entry: "Exiles - Anti Ballistics Tower - Threat",
      like: "Fortress - Advanced Land Defense - Threat",
    },
  ],

  // Exiles' Frigate entry already waits for enemy air, as Legion's does, so suppressing
  // personalities keep one at a time, as MLA's "Frigate - AA" does.
  suppressedCopies: [
    {
      file: "factory_builds/exiles/factory_naval_builds.json",
      entry: "Exiles - Frigate",
      tag: "PenchantT1Naval",
      set: { instance_count: 1 },
    },
  ],

  // Exiles' Shah entry as raised in an Exiles PR (user ruling, 2026-12-05): the Advanced
  // AA Vehicle's priority. Remove it at the re-sync to the Exiles release that ships it,
  // which fails until then.
  sourceFixes: {
    "factory_builds/exiles/factory_land_builds.json": {
      "Exiles - Advanced Orbital Defence Vehicle": { priority: 199 },
    },
  },

  // The Penchant AI anti-air builds, twinned for Exiles.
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
  ],
};
