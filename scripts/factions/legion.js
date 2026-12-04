"use strict";

// Source: the published server mod, not the repo's develop branch.
module.exports = {
  name: "Legion",
  mod: "com.pa.legion-expansion-server",
  version: "1.34.3-124743",
  entryPrefix: "Legion - ",
  pairing: "name",
  unitMaps: ["unit_maps/legion.json", "unit_maps/penchant_legion.json"],

  // Suppressor per entry, by factory and tier. Entries not listed (fabbers, scouts,
  // "- Intel" entries, fighters, Support Commander) stay ungated. Where the stock shadows
  // gate an MLA entry, its Legion counterpart is gated the same way: the AA bots and
  // the combat fabber vehicle take PenchantAI (see suppressorTwins), and the Frigate and
  // "Legion - Corvette - Intel" take the T1 naval suppressor (see suppressedCopies).
  shadows: {
    "factory_builds/legion_factory_land_builds.json": {
      "Legion - Basic Assault Bot": "PenchantT1Bot",
      "Legion - Basic Sniper Bot": "PenchantT1Bot",
      "Legion - Suicide Bot": "PenchantT1Bot",
      "Legion - Basic AA Bot": "PenchantAI",
      "Legion - Basic Combat Fabber Vehicle": "PenchantAI",
      "Legion - Light Laser Tank": "PenchantT1Vehicle",
      "Legion - Basic Armor Tank": "PenchantT1Vehicle",
      "Legion - Amphibious Tank": "PenchantT1Vehicle",
      "Legion - Hover Artillery": "PenchantT1Vehicle",
      "Legion - Advanced Assault Bot": "PenchantT2Bot",
      "Legion - Advanced Artillery Bot": "PenchantT2Bot",
      "Legion - Advanced Heavy Bot": "PenchantT2Bot",
      "Legion - Advanced Suicide Bot": "PenchantT2Bot",
      "Legion - Advanced AA Bot": "PenchantAI",
      "Legion - Advanced Laser Tank": "PenchantT2Vehicle",
      "Legion - Advanced Armor Tank": "PenchantT2Vehicle",
      "Legion - Advanced Artillery Vehicle": "PenchantT2Vehicle",
      "Legion - Advanced Sniper Vehicle": "PenchantT2Vehicle",
      "Legion - Advanced Swarm Tank": "PenchantT2Vehicle",
    },
    "factory_builds/legion_factory_air_builds.json": {
      "Legion - Advanced Air Bomber": "PenchantT2Air",
      "Legion - Advanced Gunship": "PenchantT2Air",
      "Legion - Advanced Air Carrier": "PenchantT2Air",
    },
    "factory_builds/legion_factory_naval_builds.json": {
      "Legion - Destroyer": "PenchantT1Naval",
      "Legion - Frigate": "PenchantT1Naval",
      "Legion - Attack Sub": "PenchantT1Naval",
      "Legion - Corvette - Intel": "PenchantT1Naval",
      "Legion - Corvette": "PenchantT1Naval",
      "Legion - Battleship": "PenchantT2Naval",
      "Legion - Advanced Frigate": "PenchantT2Naval",
      "Legion - Advanced Destroyer": "PenchantT2Naval",
      "Legion - Hover Ship": "PenchantT2Naval",
    },
    "factory_builds/legion_factory_sc_builds.json": {
      "Legion - Basic Assault Bot": "PenchantT1Bot",
      "Legion - Basic AA Bot": "PenchantAI",
      "Legion - Basic Sniper Bot": "PenchantT1Bot",
      "Legion - Light Laser Tank": "PenchantT1Vehicle",
      "Legion - Amphibious Tank": "PenchantT1Vehicle",
      "Legion - Hover Artillery": "PenchantT1Vehicle",
      "Legion - Advanced Assault Bot": "PenchantT2Bot",
      "Legion - Advanced Laser Tank": "PenchantT2Vehicle",
    },
    "fabber_builds/legion_fabber_defense_builds.json": {
      "Legion - Basic Air Defense - Mex": "PenchantT1Defence",
      "Legion - Basic Land Defense Single - Mex": "PenchantT1Defence",
      "Legion - Basic Air Defense": "PenchantT1Defence",
      "Legion - Basic Air Defense - Threat": "PenchantT1Defence",
      "Legion - Basic Land Defense Single": "PenchantT1Defence",
      "Legion - Basic Land Defense Single - Threat": "PenchantT1Defence",
      "Legion - Basic Land Defense": "PenchantT1Defence",
      "Legion - Basic Land Defense - Threat": "PenchantT1Defence",
      "Legion - Nanoswarm Land Defense": "PenchantT1Defence",
      "Legion - Nanoswarm Land Defense - Threat": "PenchantT1Defence",
      "Legion - Basic Artillery": "PenchantT1Defence",
      "Legion - Basic Naval Defense - Mex": "PenchantT1Defence",
      "Legion - Basic Naval Defense": "PenchantT1Defence",
      "Legion - Basic Naval Defense - Threat": "PenchantT1Defence",
      "Legion - Basic Orbital Defense": "PenchantT1Defence",
      "Legion - Basic Orbital Defense - Rush": "PenchantT1Defence",
      "Legion - Advanced Air Defense": "PenchantT2Defence",
      "Legion - Advanced Air Defense - Threat": "PenchantT2Defence",
      "Legion - Advanced Land Defense": "PenchantT2Defence",
      "Legion - Advanced Land Defense II": "PenchantT2Defence",
      "Legion - Advanced Land Defense - Threat": "PenchantT2Defence",
      "Legion - Advanced Land Defense II - Threat": "PenchantT2Defence",
      "Legion - Advanced Naval Defense": "PenchantT2Defence",
      "Legion - Advanced Naval Defense - Threat": "PenchantT2Defence",
      "Legion - Shield": "PenchantT2Defence",
      "Legion - Shield - Threat": "PenchantT2Defence",
      "Legion - Anti Nuke Silo": "PenchantT2Defence",
      "Legion - Anti Nuke Silo - Rush": "PenchantT2Defence",
    },
  },

  dir: "legion",

  // Units Legion's unit map lacks, under Penchant's own keys.
  unitMap: {
    PenchantLegionLandMine: {
      spec_id: "/pa/units/land/l_land_mine/l_land_mine.json",
    },
  },

  // Stock builder key -> Legion builder key, for builders no paired entry names.
  builders: {
    AnyBasicFabber: "AnyLegionFabberBasic",
    AnyAdvancedFabber: "AnyLegionFabberAdvanced",
    Commander: "LegionCommander",
    SupportCommander: "LegionBotAdvancedSupportCommander",
    UnitCannon: "LegionOrbitalAdvancedCannon",
    BasicBotCombatFabber: "LegionVehicleBasicCFab",
  },

  // Stock unit key -> Legion unit key where the entry names do not pair them (user
  // rulings, 2026-12-04). null: no Legion unit, so the penchant entry has no twin.
  units: {
    AdvancedBotCombatFabber: null,
    AttackVehicle: "LegionVehicleBasicHover",
    BasicArtilleryBot: "LegionVehicleBasicArtillery",
    BasicBotCombatFabber: "LegionVehicleBasicCFab",
    BoomBot: "LegionBotBasicBomb",
    DroneCarrier: "LegionNavalAdvancedDestroyer",
    Gunboat: "LegionNavalBasicScout",
    HoverTank: null,
    LandMine: "PenchantLegionLandMine",
    MiniUnitCannon: null,
    MissileSub: "LegionNavalAdvancedDestroyer",
    MissleShip: "LegionNavalAdvancedTactical",
    NanoSwarm: "LegionBotAdvancedBomb",
    Strafer: null,
    SupportBarge: null,
    SupportPlatform: null,
    TML: null,
    TMLBot: "LegionBotAdvancedTactical",
    TeslaBot: null,
    Umbrella: "LegionDefenseBasicOrbital",
    UnitCannon: null,
  },

  // Per behaviour tag, overrides of the table above.
  personalityUnits: {
    AllTerrain: {
      AdvancedAssaultBot: [],
      HoverTank: ["LegionVehicleBasicHover", "LegionVehicleBasicArtillery"],
    },
    Raider: { MissileSub: [], NanoSwarm: [] },
    Tactical: { TML: ["LegionDefenseAdvancedTactical"] },
    PenchantAI: { FlakTank: ["LegionBotAdvancedAA"] },
  },

  // Field changes after generation, by twin name. The Necromancer is All-terrain's only
  // themed T2 bot, so it keeps Legion's unlimited instance count.
  overrides: {
    "All-terrain - Legion - Advanced Suicide Bot": { instance_count: -1 },
  },

  // Legion-only entries that get a twin aligned like a mapped neighbour: the penchant's
  // changes to the stock source of `like` are applied to `entry`.
  extraTwins: [
    {
      tag: "Fortress",
      entry: "Legion - Nanoswarm Land Defense",
      like: "Fortress - Basic Land Defense",
    },
    {
      tag: "Fortress",
      entry: "Legion - Nanoswarm Land Defense - Threat",
      like: "Fortress - Basic Land Defense - Threat",
    },
    {
      tag: "Fortress",
      entry: "Legion - Advanced Land Defense II",
      like: "Fortress - Advanced Land Defense",
    },
    {
      tag: "Fortress",
      entry: "Legion - Advanced Land Defense II - Threat",
      like: "Fortress - Advanced Land Defense - Threat",
    },
    {
      tag: "Fortress",
      entry: "Legion - Shield",
      like: "Fortress - Advanced Land Defense",
    },
    {
      tag: "Fortress",
      entry: "Legion - Shield - Threat",
      like: "Fortress - Advanced Land Defense - Threat",
    },
  ],

  // Gated faction entries that a suppressing personality still runs, changed by `set`.
  // On MLA those personalities build one anti-air Frigate ("Frigate - AA") and one
  // scout ("Gunboat - Intel") at a time; Legion's own entries have no limit.
  suppressedCopies: [
    {
      file: "factory_builds/legion_factory_naval_builds.json",
      entry: "Legion - Frigate",
      tag: "PenchantT1Naval",
      set: { instance_count: 1 },
    },
    {
      file: "factory_builds/legion_factory_naval_builds.json",
      entry: "Legion - Corvette - Intel",
      tag: "PenchantT1Naval",
      set: { instance_count: 1 },
    },
  ],

  // MLA entries in this repo that test a Penchant tag true, twinned for Legion: the
  // Penchant AI anti-air builds (they wait for enemy air when alone) and "MissleShip - AA".
  suppressorTwins: [
    {
      file: "factory_builds/penchants/penchant_ai.json",
      entry: "Penchant AI - Basic AA Bot",
      stock: "Basic AA Bot",
      tag: "PenchantAI",
      prefix: "Penchant AI",
      out: "penchant_ai.json",
    },
    {
      file: "factory_builds/penchants/penchant_ai.json",
      entry: "Penchant AI - Basic AA Bot - UC",
      stock: "Basic AA Bot - UC",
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
      entry: "MissleShip - AA",
      stock: "MissleShip",
      tag: "PenchantT2Naval",
    },
  ],
};
