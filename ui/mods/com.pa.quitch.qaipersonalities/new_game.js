var penchantAILoaded;

function penchantAI() {
  if (penchantAILoaded) {
    return;
  }

  penchantAILoaded = true;

  try {
    var aipPersonalities = {
      aipAggressive: {
        display_name: "!LOC:AIP Aggressive",
        neural_data_mod: 2,
        min_basic_fabbers: 2,
        min_advanced_fabbers: 1,
      },
      aipAir: {
        display_name: "!LOC:AIP Air",
        percent_vehicle: 0,
        percent_bot: 0,
        percent_air: 1,
        percent_naval: 0,
        percent_orbital: 0,
      },
      aipAllTerrain: {
        display_name: "!LOC:AIP All-terrain",
        personality_tags: [
          "Default",
          "PreventsWaste",
          "AllTerrain",
          "PenchantT1Bot",
          "PenchantT2Bot",
          "PenchantT1Vehicle",
          "PenchantT2Naval",
        ],
      },
      aipAmphibious: {
        display_name: "!LOC:AIP Amphibious",
        percent_vehicle: 0.2,
        percent_bot: 0.2,
        percent_air: 0.1,
        percent_naval: 0.45,
        percent_orbital: 0.05,
        percent_open_air: 0,
      },
      aipArtillery: {
        display_name: "!LOC:AIP Artillery",
        personality_tags: ["Default", "PreventsWaste", "Artillery"],
      },
      aipAssault: {
        display_name: "!LOC:AIP Assault",
        personality_tags: [
          "PreventsWaste",
          "Assault",
          "PenchantT2Air",
          "PenchantT1Bot",
          "PenchantT2Bot",
          "PenchantT1Vehicle",
          "PenchantT2Vehicle",
          "PenchantT1Naval",
          "PenchantT2Naval",
        ],
      },
      aipBoomer: {
        display_name: "!LOC:AIP Boomer",
        personality_tags: [
          "Default",
          "PreventsWaste",
          "Boomer",
          "PenchantT1Bot",
          "PenchantT2Bot",
        ],
      },
      aipBot: {
        display_name: "!LOC:AIP Bot",
        percent_vehicle: 0,
        percent_bot: 1,
        percent_air: 0,
        percent_naval: 0,
        percent_orbital: 0,
      },
      aipCautious: {
        display_name: "!LOC:AIP Cautious",
        neural_data_mod: 0.75,
        min_basic_fabbers: 4,
      },
      aipDefender: {
        display_name: "!LOC:AIP Defender",
        metal_drain_check: 0.71,
        energy_drain_check: 0.8,
        metal_demand_check: 0.54,
        energy_demand_check: 0.65,
        adv_eco_mod: 1,
        min_basic_fabbers: 4,
      },
      aipEconomist: {
        display_name: "!LOC:AIP Economist",
        metal_drain_check: 0.71,
        energy_drain_check: 0.8,
        metal_demand_check: 0.99,
        energy_demand_check: 0.99,
        adv_eco_mod: 1,
        min_basic_fabbers: 4,
      },
      aipFabber: {
        display_name: "!LOC:AIP Fabber",
        fabber_to_factory_ratio_basic: 2,
        fabber_to_factory_ratio_advanced: 2,
        fabber_alone_on_planet_mod: 4,
        factory_alone_on_planet_mod: 0.25,
      },
      aipFactory: {
        display_name: "!LOC:AIP Factory",
        fabber_to_factory_ratio_basic: 0.5,
        fabber_to_factory_ratio_advanced: 0.5,
        metal_demand_check: 0.99,
        energy_demand_check: 0.99,
      },
      aipFastTech: {
        display_name: "!LOC:AIP Fast Tech",
        adv_eco_mod: 0.5,
        adv_eco_mod_alone: 0.5,
        fabber_to_factory_ratio_basic: 3,
        min_basic_fabbers: 4,
        min_advanced_fabbers: 1,
      },
      aipFortress: {
        display_name: "!LOC:AIP Fortress",
        personality_tags: [
          "Default",
          "PreventsWaste",
          "Fortress",
          "PenchantT1Defence",
          "PenchantT2Defence",
          "Minelayer",
        ],
      },
      aipFoundation: {
        display_name: "!LOC:AIP Foundation",
        fabber_to_factory_ratio_basic: 1.5,
        min_basic_fabbers: 1,
        max_basic_fabbers: 15,
        max_advanced_fabbers: 50,
        percent_vehicle: 0.025,
        percent_bot: 0.025,
        percent_orbital: 0.05,
        percent_air: 0.55,
        percent_naval: 0.35,
        metal_drain_check: 0.75,
        energy_drain_check: 0.85,
        metal_demand_check: 0.75,
        energy_demand_check: 0.85,
      },
      aipHeavy: {
        display_name: "!LOC:AIP Heavy",
        personality_tags: [
          "PreventsWaste",
          "Heavy",
          "NoPercentage",
          "PenchantT2Air",
          "PenchantT1Bot",
          "PenchantT2Bot",
          "PenchantT1Vehicle",
          "PenchantT2Vehicle",
          "PenchantT1Naval",
          "PenchantT2Naval",
        ],
      },
      aipInfernodier: {
        display_name: "!LOC:AIP Infernodier",
        personality_tags: [
          "PreventsWaste",
          "Infernodier",
          "NoPercentage",
          "PenchantT1Bot",
          "PenchantT2Bot",
          "PenchantT1Vehicle",
          "PenchantT2Vehicle",
        ],
      },
      aipLand: {
        display_name: "!LOC:AIP Land",
        percent_vehicle: 0.5,
        percent_bot: 0.5,
        percent_air: 0,
        percent_naval: 0,
        percent_orbital: 0,
      },
      aipLegonisMachina: {
        display_name: "!LOC:AIP Legonis Machina",
        fabber_to_factory_ratio_basic: 1.5,
        min_basic_fabbers: 1,
        max_basic_fabbers: 15,
        max_advanced_fabbers: 50,
        percent_vehicle: 0.2,
        percent_bot: 0.2,
        percent_air: 0.35,
        percent_naval: 0.2,
        percent_orbital: 0.05,
        metal_drain_check: 0.75,
        energy_drain_check: 0.85,
        metal_demand_check: 0.75,
        energy_demand_check: 0.85,
      },
      aipLowTech: {
        display_name: "!LOC:AIP Low Tech",
        adv_eco_mod: 3,
        adv_eco_mod_alone: 2,
      },
      aipMinelayer: {
        display_name: "!LOC:AIP Minelayer",
        personality_tags: ["PreventsWaste", "Minelayer"],
      },
      aipNaval: {
        display_name: "!LOC:AIP Naval",
        percent_vehicle: 0,
        percent_bot: 0,
        percent_air: 0.25,
        percent_naval: 0.75,
        percent_orbital: 0,
      },
      aipNuker: {
        display_name: "!LOC:AIP Nuker",
        adv_eco_mod: 1,
        personality_tags: ["Default", "PreventsWaste", "Nuker"],
      },
      aipOrbital: {
        display_name: "!LOC:AIP Orbital",
        percent_vehicle: 0.025,
        percent_bot: 0.025,
        percent_air: 0,
        percent_naval: 0,
        percent_orbital: 0.95,
      },
      aipPlatoon: {
        display_name: "!LOC:AIP Platoon",
        personality_tags: ["PreventsWaste", "Platoon", "PenchantPlatoon"],
      },
      aipRaider: {
        display_name: "!LOC:AIP Raider",
        personality_tags: [
          "PreventsWaste",
          "Raider",
          "PenchantT2Air",
          "PenchantT1Bot",
          "PenchantT2Bot",
          "PenchantT1Vehicle",
          "PenchantT1Naval",
          "PenchantT2Naval",
        ],
      },
      aipRandom: {
        display_name: "!LOC:AIP Random",
      },
      aipRevenants: {
        display_name: "!LOC:AIP Revenants",
        fabber_to_factory_ratio_basic: 1.5,
        min_basic_fabbers: 1,
        max_basic_fabbers: 15,
        max_advanced_fabbers: 50,
        percent_vehicle: 0.075,
        percent_bot: 0.075,
        percent_air: 0.15,
        percent_naval: 0.1,
        percent_orbital: 0.6,
        metal_drain_check: 0.75,
        energy_drain_check: 0.85,
        metal_demand_check: 0.75,
        energy_demand_check: 0.85,
      },
      aipRush: {
        display_name: "!LOC:AIP Rush",
        neural_data_mod: 1.5,
        adv_eco_mod: 2,
        min_basic_fabbers: 2,
        min_advanced_fabbers: 1,
      },
      aipSniper: {
        display_name: "!LOC:AIP Sniper",
        personality_tags: [
          "PreventsWaste",
          "Sniper",
          "NoPercentage",
          "PenchantT2Air",
          "PenchantT1Bot",
          "PenchantT2Bot",
          "PenchantT1Vehicle",
          "PenchantT2Vehicle",
          "PenchantT1Naval",
          "PenchantT2Naval",
        ],
      },
      aipSwarm: {
        display_name: "!LOC:AIP Swarm",
        basic_to_advanced_factory_ratio: 10,
        fabber_to_factory_ratio_advanced: 3,
      },
      aipSynchronous: {
        display_name: "!LOC:AIP Synchronous",
        fabber_to_factory_ratio_basic: 1.5,
        min_basic_fabbers: 1,
        max_basic_fabbers: 15,
        max_advanced_fabbers: 50,
        percent_vehicle: 0.15,
        percent_bot: 0.15,
        percent_air: 0.3,
        percent_naval: 0.05,
        percent_orbital: 0.35,
        metal_drain_check: 0.75,
        energy_drain_check: 0.85,
        metal_demand_check: 0.75,
        energy_demand_check: 0.85,
      },
      aipTactical: {
        display_name: "!LOC:AIP Tactical",
        percent_vehicle: 0.25,
        percent_bot: 0.45,
        percent_open_air: 0,
        percent_open_naval: 0,
        personality_tags: [
          "PreventsWaste",
          "Tactical",
          "NoPercentage",
          "PenchantT2Defence",
          "PenchantT2Air",
          "PenchantT2Bot",
          "PenchantT2Naval",
        ],
      },
      aipTank: {
        display_name: "!LOC:AIP Tank",
        percent_vehicle: 1,
        percent_bot: 0,
        percent_air: 0,
        percent_naval: 0,
        percent_orbital: 0,
      },
      aipTurtle: {
        display_name: "!LOC:AIP Turtle",
        metal_drain_check: 0.71,
        energy_drain_check: 0.8,
        metal_demand_check: 0.54,
        energy_demand_check: 0.65,
        neural_data_mod: 0.5,
        adv_eco_mod: 0.5,
        adv_eco_mod_alone: 0.5,
        fabber_to_factory_ratio_basic: 3,
        fabber_to_factory_ratio_advanced: 3,
        min_basic_fabbers: 4,
      },
    };
    var factions = ["MLA", "Legion", "Bugs", "Exiles"];
    var factionSupport = {
      aipAllTerrain: ["MLA", "Legion", "Bugs", "Exiles"],
      aipArtillery: ["MLA", "Legion", "Bugs"],
      aipAssault: ["MLA", "Legion", "Bugs", "Exiles"],
      aipBoomer: ["MLA", "Legion", "Bugs"],
      aipFortress: ["MLA", "Legion", "Bugs", "Exiles"],
      aipHeavy: ["MLA", "Legion", "Bugs", "Exiles"],
      aipInfernodier: ["MLA", "Legion", "Bugs", "Exiles"],
      aipMinelayer: ["MLA", "Legion"],
      aipNuker: ["MLA", "Legion", "Bugs", "Exiles"],
      aipRaider: ["MLA", "Legion", "Bugs", "Exiles"],
      aipSniper: ["MLA", "Legion", "Bugs", "Exiles"],
      aipTactical: ["MLA", "Legion", "Bugs"],
    };

    var factionSuffix = function (name) {
      var supported = factionSupport[name];
      if (!supported || _.difference(factions, supported).length === 0) {
        return "";
      }
      return " (" + supported.join(", ") + ")";
    };

    var galacticWarBosses = [
      "aipFoundation",
      "aipLegonisMachina",
      "aipRevenants",
      "aipSynchronous",
    ];

    var firstFactoryMix = function (name, personality, complete) {
      var ownShares = _.pick(personality, [
        "percent_vehicle",
        "percent_bot",
        "percent_air",
        "percent_naval",
      ]);
      if (_.isEmpty(ownShares) || _.includes(galacticWarBosses, name)) {
        return {};
      }
      return {
        percent_open_vehicle: complete.percent_vehicle,
        percent_open_bot: complete.percent_bot,
        percent_open_air: complete.percent_air,
        percent_open_naval: complete.percent_naval,
      };
    };

    var aipCompletePersonalities = _.mapValues(
      aipPersonalities,
      function (personality, name) {
        var result = _.assign(
          _.clone(model.aiPersonalities().Absurd),
          personality
        );
        _.assign(
          result,
          firstFactoryMix(name, personality, result),
          personality
        );
        result.name = name;
        result.display_name = result.display_name + factionSuffix(name);
        result.personality_tags = result.personality_tags.concat("PenchantAI");
        return result;
      }
    );

    _.assign(model.aiPersonalities(), aipCompletePersonalities);
    model.aiPersonalities.valueHasMutated();

    var previous = model.previousAIPersonality();
    if (
      _.endsWith(previous, "Mla") &&
      aipCompletePersonalities[previous.slice(0, -3)]
    ) {
      model.previousAIPersonality(previous.slice(0, -3));
    }

    var commanderFactions = [
      { faction: "MLA", prefixes: ["imperial_", "quad_", "raptor_", "tank_"] },
      { faction: "Legion", prefixes: ["l_"] },
      { faction: "Bugs", prefixes: ["bug_"] },
      { faction: "Exiles", prefixes: ["exiles_"] },
    ];

    var slotFaction = function (slot) {
      var folder = "/pa/units/commanders/";
      var commander = slot.commander() || "";
      if (!_.startsWith(commander, folder)) {
        return null;
      }
      var name = commander.slice(folder.length);
      var match = _.find(commanderFactions, function (candidate) {
        return _.some(candidate.prefixes, function (prefix) {
          return _.startsWith(name, prefix);
        });
      });
      return match ? match.faction : null;
    };

    var supports = function (name, faction) {
      var supported = factionSupport[name];
      return !supported || _.includes(supported, faction);
    };

    var filterValidPersonalities = function (slot) {
      var faction = slotFaction(slot);
      return _.filter(_.keys(aipCompletePersonalities), function (name) {
        return !_.startsWith(name, "aipRandom") && supports(name, faction);
      });
    };

    var stockRandomPersonalities = function (slot) {
      var faction = slotFaction(slot);
      return _.filter(model.aiPersonalityNames(), function (name) {
        return (
          !_.startsWith(name, "Idle") &&
          !_.includes(name, "Random") &&
          supports(name, faction)
        );
      });
    };

    var assignRandomPersonalities = function () {
      _.forEach(model.armies(), function (army) {
        _.forEach(army.slots(), function (slot) {
          if (slot.ai() !== true) {
            return;
          }
          var personality = slot.aiPersonality();
          var chosenPersonality;
          if (personality === "aipRandom") {
            chosenPersonality = _.sample(filterValidPersonalities(slot));
          } else if (personality === "Random" && slotFaction(slot) !== "MLA") {
            chosenPersonality = _.sample(stockRandomPersonalities(slot));
          }
          if (chosenPersonality) {
            slot.aiPersonality(chosenPersonality);
          }
        });
      });
    };

    model.assignRandomAI = (function () {
      var cachedFunction = model.assignRandomAI;

      return function () {
        assignRandomPersonalities();

        return cachedFunction.apply(this, arguments);
      };
    })();
  } catch (e) {
    console.error(e);
    console.error("Penchant AI: " + (e.stack || e.message || e));
  }
}
penchantAI();
