"use strict";
// node scripts/lint-faction-builds.js <faction> <source dir> --media <PA media dir>
// Checks the factory and fabber files this repo ships for a faction (shadows and
// penchants/<faction>/): every unit-map name they use exists in the faction's map or
// this repo's, and every builder can build what it is given, either because the
// faction's own AI data pairs them or because the builder's buildable_types accept the
// unit. A pair that fails the second test makes the engine log "not able to do" for
// every attempt. A faction with stockUnits builds base-game units too (Bugs' naval
// hives build MLA ships), so the stock map counts.
// A faction config's stockNames lists the stock keys its own entries name; the base
// game's map is always loaded, so they resolve.
const path = require("node:path");
const data = require("./lib/ai-data.js");
const unitTypes = require("./lib/unit-types.js");

const UNIT_NAME_TESTS = ["CanFindPlaceToBuild", "CanAffordPotentialDrain"];

function namesIn(entry) {
  const names = (entry.builders || []).slice();
  if (entry.to_build) {
    names.push(entry.to_build);
  }
  for (const group of entry.build_conditions) {
    for (const condition of group) {
      if (UNIT_NAME_TESTS.includes(condition.test_type) && condition.string0) {
        names.push(condition.string0);
      }
    }
  }
  return names;
}

function shippedFiles(faction) {
  // A platoon build's to_build names a template, not a unit, so platoon shadows are
  // left out.
  return Object.keys(faction.shadows)
    .filter((file) => !file.startsWith("platoon_builds/"))
    .concat(
      ["factory_builds", "fabber_builds"].flatMap((dir) =>
        data
          .listJson(path.join(data.REPO_AI, dir, "penchants", faction.dir))
          .map((file) => data.rel(data.REPO_AI, file))
      )
    );
}

function stockNames(faction, media) {
  const stock = data.unitMap(data.stockAiFiles(media));
  const out = {};
  for (const name of faction.stockNames || []) {
    if (stock[name]) {
      out[name] = stock[name];
    }
  }
  return out;
}

function context(faction, sourceDir, media) {
  const sourceAi = data.aiFiles(path.join(sourceDir, "pa", "ai"));
  const known = new Set();
  for (const item of data.buildEntries(sourceAi)) {
    for (const builder of item.entry.builders || []) {
      known.add(builder + ">" + item.entry.to_build);
    }
  }
  return {
    faction: faction,
    map: {
      ...(faction.stockUnits ? data.unitMap(data.stockAiFiles(media)) : {}),
      ...stockNames(faction, media),
      ...data.unitMap(sourceAi),
      ...data.unitMap(data.aiFiles(data.REPO_AI)),
    },
    catalogue: unitTypes.catalogue(media, sourceDir),
    known: known,
  };
}

function entryProblems(ctx, where, entry) {
  const problems = namesIn(entry)
    .filter((name) => !ctx.map[name])
    .map(
      (name) =>
        where + ": " + name + " is not in the " + ctx.faction.name + " unit map"
    );
  const unit = entry.to_build;
  if (!unit || !ctx.map[unit]) {
    return problems;
  }
  for (const builder of entry.builders || []) {
    const fails =
      ctx.map[builder] &&
      !ctx.known.has(builder + ">" + unit) &&
      !unitTypes.canBuild(ctx.map, ctx.catalogue, builder, unit);
    if (fails) {
      problems.push(where + ": " + builder + " cannot build " + unit);
    }
  }
  return problems;
}

function main() {
  const args = data.parseArgs(process.argv.slice(2), ["media"]);
  const [factionName, sourceDir] = args._;
  const media = args.media || process.env.PA_MEDIA;
  if (!factionName || !sourceDir || !media) {
    console.error(
      "usage: node scripts/lint-faction-builds.js <faction> <source dir> --media <PA media dir>"
    );
    process.exit(64);
  }
  const faction = data.loadFaction(factionName);
  const ctx = context(faction, sourceDir, media);
  const files = shippedFiles(faction);
  const problems = files.flatMap((file) =>
    data
      .readJson(path.join(data.REPO_AI, file))
      .build_list.flatMap((entry) =>
        entryProblems(ctx, file + ": " + entry.name, entry)
      )
  );
  problems.forEach((p) => console.log(p));
  console.log(
    problems.length
      ? problems.length + " problem(s) in " + files.length + " file(s)"
      : files.length + " " + faction.name + " file(s) clean"
  );
  process.exitCode = problems.length ? 1 : 0;
}

main();
