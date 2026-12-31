"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { REPO_AI, listJson, readJson } = require("../scripts/lib/ai-data.js");
const { personalities } = require("../scripts/lib/personalities.js");
const {
  createContext,
  inContext,
  loadScene,
  plain,
} = require("../scripts/lib/scene-loader.js");

// Stock Absurd, from the base game's ui/main/game/new_game/js/ai.js:244-281.
const ABSURD = {
  display_name: "!LOC:Absurd",
  percent_vehicle: 0.45,
  percent_bot: 0.25,
  percent_air: 0.2,
  percent_naval: 0.05,
  percent_orbital: 0.05,
  personality_tags: ["Default", "PreventsWaste"],
  metal_drain_check: 0.54,
  energy_drain_check: 0.65,
  metal_demand_check: 0.71,
  energy_demand_check: 0.8,
  micro_type: 2,
  go_for_the_kill: true,
  priority_scout_metal_spots: true,
  enable_commander_danger_responses: true,
  neural_data_mod: 1.0,
  unable_to_expand_delay: 0,
  per_expansion_delay: 0,
  factory_build_delay_min: 0,
  adv_eco_mod: 1.3,
  adv_eco_mod_alone: 0.85,
  fabber_to_factory_ratio_basic: 1.0,
  fabber_to_factory_ratio_advanced: 1.0,
  fabber_alone_on_planet_mod: 2.0,
  basic_to_advanced_factory_ratio: 0,
  factory_alone_on_planet_mod: 0.5,
  min_basic_fabbers: 2,
  max_basic_fabbers: 20,
  min_advanced_fabbers: 3,
  max_advanced_fabbers: 50,
  starting_location_evaluation_radius: 400,
};

// What stock ai_types() returns (ai.js:599-607), cut to the entries the tests
// need. The mod reads only the keys and Absurd.
function stockPersonalities() {
  const table = {
    Idle: { display_name: "!LOC:Idle", idle: true },
    Normal: { display_name: "!LOC:Normal" },
    Absurd: ABSURD,
    Random: { display_name: "!LOC:Random" },
    qBronze: {
      ai_path: "/pa/ai_queller/q_bronze",
      display_name: "!LOC:Q-Bronze",
    },
    qUber: { ai_path: "/pa/ai_queller/q_uber", display_name: "!LOC:Q-Uber" },
    qRandom: { display_name: "!LOC:Q-Random" },
    qUberRandom: { display_name: "!LOC:Q-Uber Random" },
  };
  for (const [key, value] of Object.entries(table)) {
    table[key] = { ...value, name: key };
  }
  return table;
}

const STOCK_KEYS = Object.keys(stockPersonalities());
const STOCK_DRAWABLE = ["Normal", "Absurd", "qBronze", "qUber"];

const PENCHANT_KEYS = Object.keys(personalities());
const DRAWABLE = PENCHANT_KEYS.filter((key) => key !== "aipRandom");
const without = (...keys) => DRAWABLE.filter((key) => !keys.includes(key));
const FACTION_LIMITED = [
  "aipAllTerrain",
  "aipArtillery",
  "aipAssault",
  "aipBoomer",
  "aipFortress",
  "aipHeavy",
  "aipInfernodier",
  "aipMinelayer",
  "aipNuker",
  "aipRaider",
  "aipSniper",
  "aipTactical",
];

const COMMANDERS = {
  MLA: [
    "/pa/units/commanders/imperial_aceal/imperial_aceal.json",
    "/pa/units/commanders/quad_armalisk/quad_armalisk.json",
    "/pa/units/commanders/raptor_beast/raptor_beast.json",
    "/pa/units/commanders/tank_aeson/tank_aeson.json",
  ],
  Legion: "/pa/units/commanders/l_overwatch/l_overwatch.json",
  Bugs: "/pa/units/commanders/bug_commander/bug_commander.json",
  Exiles: "/pa/units/commanders/exiles_blueberry/exiles_blueberry.json",
  unknown: "/pa/units/commanders/custom_commander/custom_commander.json",
};

function slotPersonalities(model) {
  return model
    .armies()
    .flatMap((army) => army.slots().map((slot) => slot.aiPersonality()));
}

// Stock new_game.js's model as the mod uses it (lines 1004, 1435, 1528-1534), less
// the `local` extender on previousAIPersonality, which only persists the value.
function load(options = {}) {
  const ctx = createContext();
  const ko = ctx.ko;
  const stockCalls = [];
  const model = {
    armies: ko.observableArray([]),
    aiPersonalities: ko.observable(
      inContext(ctx, options.personalities || stockPersonalities())
    ),
    previousAIPersonality: ko.observable(options.previous || "Normal"),
    assignRandomAI: function () {
      stockCalls.push({
        self: this,
        args: [...arguments],
        slots: slotPersonalities(model),
      });
      return "stock result";
    },
  };
  model.aiPersonalityNames = ko.computed(() =>
    ctx._.keys(model.aiPersonalities())
  );
  const stockAssignRandomAI = model.assignRandomAI;
  ctx.model = model;
  loadScene(ctx, "new_game");

  // Records each pool and picks its last entry, so a test can name the pick.
  const draws = [];
  ctx._.sample = (pool) => {
    draws.push(plain(pool));
    return pool[pool.length - 1];
  };
  return { ctx, model, stockCalls, stockAssignRandomAI, draws };
}

// SlotViewModel's observables (new_game.js:18, 35 and 125).
function slot(ctx, personality, commander, ai = true) {
  return {
    ai: ctx.ko.observable(ai),
    aiPersonality: ctx.ko.observable(personality),
    commander: ctx.ko.observable(commander),
  };
}

function seat(ctx, model, armies) {
  model.armies(
    armies.map((slots) => ({ slots: ctx.ko.observableArray(slots) }))
  );
}

describe("Penchant personalities", () => {
  it("adds every personality in the table to the lobby's list", () => {
    const { model } = load();

    assert.deepEqual(plain(model.aiPersonalityNames()), [
      ...STOCK_KEYS,
      ...PENCHANT_KEYS,
    ]);
  });

  it("layers a personality's own fields over Absurd", () => {
    const { model } = load();

    assert.deepEqual(plain(model.aiPersonalities().aipAggressive), {
      ...ABSURD,
      name: "aipAggressive",
      display_name: "!LOC:AIP Aggressive",
      neural_data_mod: 2,
      min_basic_fabbers: 2,
      min_advanced_fabbers: 1,
      personality_tags: ["Default", "PreventsWaste", "PenchantAI"],
    });
  });

  it("replaces Absurd's tags with a personality's own", () => {
    const { model } = load();

    assert.deepEqual(plain(model.aiPersonalities().aipMinelayer), {
      ...ABSURD,
      name: "aipMinelayer",
      display_name: "!LOC:AIP Minelayer (MLA, Legion)",
      personality_tags: ["PreventsWaste", "Minelayer", "PenchantAI"],
    });
  });

  it("tags every Penchant personality PenchantAI, once and last", () => {
    const { model } = load();

    for (const key of PENCHANT_KEYS) {
      const tags = plain(model.aiPersonalities()[key].personality_tags);
      assert.equal(tags.indexOf("PenchantAI"), tags.length - 1, key);
    }
  });

  it("leaves every stock personality as it was", () => {
    const { model } = load();
    const after = plain(model.aiPersonalities());

    for (const [key, before] of Object.entries(stockPersonalities())) {
      assert.deepEqual(after[key], before, key);
    }
  });

  it("names the factions of a personality that lacks one", () => {
    const { model } = load();
    const names = model.aiPersonalities();

    assert.equal(
      names.aipBoomer.display_name,
      "!LOC:AIP Boomer (MLA, Legion, Bugs)"
    );
    assert.equal(
      names.aipMinelayer.display_name,
      "!LOC:AIP Minelayer (MLA, Legion)"
    );
  });

  it("names no factions for full support or no faction limit", () => {
    const { model } = load();
    const names = model.aiPersonalities();

    assert.equal(names.aipAllTerrain.display_name, "!LOC:AIP All-terrain");
    assert.equal(names.aipAir.display_name, "!LOC:AIP Air");
  });
});

describe("the first factory's mix", () => {
  const OWN_MIX = {
    aipAir: [0, 0, 1, 0],
    aipAmphibious: [0.2, 0.2, 0.1, 0.45],
    aipBot: [0, 1, 0, 0],
    aipFoundation: [0.025, 0.025, 0.55, 0.35],
    aipLand: [0.5, 0.5, 0, 0],
    aipLegonisMachina: [0.2, 0.2, 0.35, 0.2],
    aipNaval: [0, 0, 0.25, 0.75],
    aipOrbital: [0.025, 0.025, 0, 0],
    aipRevenants: [0.075, 0.075, 0.15, 0.1],
    aipSynchronous: [0.15, 0.15, 0.3, 0.05],
    aipTactical: [0.25, 0.45, 0.2, 0.05],
    aipTank: [1, 0, 0, 0],
  };
  const absurdMixes = [
    ["no mix", {}],
    ["a land mix", { percent_open_vehicle: 0.45, percent_open_bot: 0.25 }],
    [
      "a full mix",
      {
        percent_open_vehicle: 0.45,
        percent_open_bot: 0.25,
        percent_open_air: 0,
        percent_open_naval: 0,
      },
    ],
  ];
  const openingValues = (personality) =>
    Object.fromEntries(
      Object.entries(personality).filter(([field]) =>
        field.startsWith("percent_open_")
      )
    );

  for (const [description, absurdMix] of absurdMixes) {
    it(
      "is a personality's own army mix, or else Absurd's, when Absurd has " +
        description,
      () => {
        const table = stockPersonalities();
        table.Absurd = { ...table.Absurd, ...absurdMix };
        const { model } = load({ personalities: table });
        const after = plain(model.aiPersonalities());

        for (const key of PENCHANT_KEYS) {
          const own = OWN_MIX[key];
          const expected = own
            ? {
                percent_open_vehicle: own[0],
                percent_open_bot: own[1],
                percent_open_air: own[2],
                percent_open_naval: own[3],
              }
            : absurdMix;
          assert.deepEqual(openingValues(after[key]), expected, key);
        }
        assert.deepEqual(after.Absurd, table.Absurd);
      }
    );
  }
});

describe("every Penchant personality", () => {
  const all = () => {
    const table = plain(load().model.aiPersonalities());
    return PENCHANT_KEYS.map((key) => [key, table[key]]);
  };

  it("keeps PreventsWaste", () => {
    for (const [key, personality] of all()) {
      assert.ok(personality.personality_tags.includes("PreventsWaste"), key);
    }
  });

  it("has an army mix that totals 1", () => {
    for (const [key, personality] of all()) {
      const total =
        personality.percent_vehicle +
        personality.percent_bot +
        personality.percent_air +
        personality.percent_naval +
        personality.percent_orbital;
      assert.ok(Math.abs(total - 1) < 1e-9, key + " totals " + total);
    }
  });

  it("carries only tags that the AI data tests, or Absurd's own", () => {
    const tested = new Set(ABSURD.personality_tags);
    const walk = (node) => {
      if (node && typeof node === "object") {
        if (node.test_type === "HasPersonalityTag") {
          tested.add(node.string0);
        }
        Object.values(node).forEach(walk);
      }
    };
    listJson(REPO_AI).forEach((file) => walk(readJson(file)));

    for (const [key, personality] of all()) {
      for (const tag of personality.personality_tags) {
        assert.ok(tested.has(tag), key + " carries untested tag " + tag);
      }
    }
  });
});

describe("previousAIPersonality", () => {
  it("moves a stored key with the old Mla suffix to its new key", () => {
    const { model } = load({ previous: "aipBoomerMla" });

    assert.equal(model.previousAIPersonality(), "aipBoomer");
  });

  it("leaves any other stored key alone", () => {
    for (const previous of ["Normal", "aipBoomer", "aipGoneMla", "Mla"]) {
      const { model } = load({ previous });

      assert.equal(model.previousAIPersonality(), previous);
    }
  });
});

describe("assignRandomAI", () => {
  it("draws aipRandom on each MLA commander from every Penchant personality", () => {
    const { ctx, model, draws } = load();
    const [a, b, c, d] = COMMANDERS.MLA;
    seat(ctx, model, [
      [slot(ctx, "aipRandom", a), slot(ctx, "aipRandom", b)],
      [slot(ctx, "aipRandom", c), slot(ctx, "aipRandom", d)],
    ]);

    model.assignRandomAI();

    assert.deepEqual(draws, [DRAWABLE, DRAWABLE, DRAWABLE, DRAWABLE]);
    assert.deepEqual(plain(slotPersonalities(model)), [
      DRAWABLE.at(-1),
      DRAWABLE.at(-1),
      DRAWABLE.at(-1),
      DRAWABLE.at(-1),
    ]);
  });

  const factionPools = [
    ["a", "Legion", DRAWABLE],
    ["a", "Bugs", without("aipMinelayer")],
    [
      "an",
      "Exiles",
      without("aipArtillery", "aipBoomer", "aipMinelayer", "aipTactical"),
    ],
  ];

  for (const [article, faction, pool] of factionPools) {
    it(
      "draws aipRandom on " +
        article +
        " " +
        faction +
        " commander from the Penchant personalities that support it",
      () => {
        const { ctx, model, draws } = load();
        seat(ctx, model, [[slot(ctx, "aipRandom", COMMANDERS[faction])]]);

        model.assignRandomAI();

        assert.deepEqual(draws, [pool]);
        assert.deepEqual(plain(slotPersonalities(model)), [pool.at(-1)]);
      }
    );
  }

  it("draws aipRandom on an unknown or unset commander from the personalities with no faction limit", () => {
    const { ctx, model, draws } = load();
    seat(ctx, model, [
      [slot(ctx, "aipRandom", COMMANDERS.unknown)],
      [slot(ctx, "aipRandom", undefined)],
    ]);

    model.assignRandomAI();

    const pool = without(...FACTION_LIMITED);
    assert.deepEqual(draws, [pool, pool]);
  });

  it("draws the stock Random on a non-MLA commander from the stock and supporting Penchant personalities", () => {
    const { ctx, model, draws } = load();
    seat(ctx, model, [
      [slot(ctx, "Random", COMMANDERS.Legion)],
      [slot(ctx, "Random", COMMANDERS.Exiles)],
      [slot(ctx, "Random", COMMANDERS.unknown)],
    ]);

    model.assignRandomAI();

    const pools = [
      [...STOCK_DRAWABLE, ...DRAWABLE],
      [
        ...STOCK_DRAWABLE,
        ...without("aipArtillery", "aipBoomer", "aipMinelayer", "aipTactical"),
      ],
      [...STOCK_DRAWABLE, ...without(...FACTION_LIMITED)],
    ];
    assert.deepEqual(draws, pools);
    assert.deepEqual(
      plain(slotPersonalities(model)),
      pools.map((pool) => pool.at(-1))
    );
  });

  it("leaves a slot as it was when its pool is empty", () => {
    const { ctx, model, draws, stockCalls } = load();
    seat(ctx, model, [[slot(ctx, "Random", COMMANDERS.Legion)]]);
    const { Idle, Random } = model.aiPersonalities();
    model.aiPersonalities({ Idle, Random });

    model.assignRandomAI();

    assert.deepEqual(draws, [[]]);
    assert.deepEqual(plain(stockCalls[0].slots), ["Random"]);
  });

  it("leaves the stock Random on an MLA commander to the stock draw", () => {
    const { ctx, model, draws, stockCalls } = load();
    seat(ctx, model, [[slot(ctx, "Random", COMMANDERS.MLA[0])]]);

    model.assignRandomAI();

    assert.deepEqual(draws, []);
    assert.deepEqual(plain(stockCalls[0].slots), ["Random"]);
  });

  it("leaves other personalities and human slots alone", () => {
    const { ctx, model, draws } = load();
    const slots = [
      slot(ctx, "qRandom", COMMANDERS.Legion),
      slot(ctx, "qUberRandom", COMMANDERS.Bugs),
      slot(ctx, "Absurd", COMMANDERS.Exiles),
      slot(ctx, "aipBoomer", COMMANDERS.Legion),
      slot(ctx, "aipRandom", COMMANDERS.Legion, false),
      slot(ctx, "Random", COMMANDERS.Legion, false),
    ];
    seat(ctx, model, [slots]);

    model.assignRandomAI();

    assert.deepEqual(draws, []);
    assert.deepEqual(plain(slotPersonalities(model)), [
      "qRandom",
      "qUberRandom",
      "Absurd",
      "aipBoomer",
      "aipRandom",
      "Random",
    ]);
  });

  it("resolves the slots before the stock function runs and passes its call through", () => {
    const { ctx, model, stockCalls } = load();
    seat(ctx, model, [[slot(ctx, "aipRandom", COMMANDERS.Bugs)]]);

    const result = model.assignRandomAI("first", 2);

    assert.equal(result, "stock result");
    assert.equal(stockCalls.length, 1);
    assert.equal(stockCalls[0].self, model);
    assert.deepEqual(stockCalls[0].args, ["first", 2]);
    assert.deepEqual(plain(stockCalls[0].slots), [DRAWABLE.at(-1)]);
  });
});

describe("loading", () => {
  it("wraps assignRandomAI once when the scene loads the script twice", () => {
    const { ctx, model, stockAssignRandomAI } = load();
    const wrapped = model.assignRandomAI;

    loadScene(ctx, "new_game");

    assert.notEqual(wrapped, stockAssignRandomAI);
    assert.equal(model.assignRandomAI, wrapped);
  });

  it("logs and leaves the lobby as it was when stock has no Absurd", () => {
    const table = stockPersonalities();
    delete table.Absurd;

    const { ctx, model, stockAssignRandomAI } = load({ personalities: table });

    assert.equal(ctx.console.lines.error.length, 2);
    assert.match(ctx.console.lines.error[0], /^TypeError: /);
    assert.match(ctx.console.lines.error[1], /^Penchant AI: TypeError: /);
    assert.deepEqual(
      plain(model.aiPersonalityNames()),
      STOCK_KEYS.filter((key) => key !== "Absurd")
    );
    assert.equal(model.assignRandomAI, stockAssignRandomAI);
  });
});
