"use strict";
// node scripts/lint-faction-builds.js <faction> <source dir> --media <PA media dir>
// Checks the faction files this repo ships (shadows and penchants/<faction>/): every
// unit-map name they use exists in the faction's map or this repo's, and every builder
// can build what it is given, either because the faction's own AI data pairs them or
// because the builder's buildable_types accept the unit. A pair that fails the second
// test makes the engine log "not able to do" for every attempt.
const path = require("path");
const data = require("./lib/ai-data.js");
const unitTypes = require("./lib/unit-types.js");

const UNIT_NAME_TESTS = ["CanFindPlaceToBuild", "CanAffordPotentialDrain"];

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
  const sourceAi = data.aiFiles(path.join(sourceDir, "pa", "ai"));
  const map = {
    ...data.unitMap(sourceAi),
    ...data.readJson(
      path.join(data.REPO_AI, "unit_maps", "penchant_" + faction.dir + ".json")
    ).unit_map,
  };
  const catalogue = unitTypes.catalogue(media, sourceDir);
  const known = new Set();
  for (const item of data.buildEntries(sourceAi)) {
    for (const builder of item.entry.builders || []) {
      known.add(builder + ">" + item.entry.to_build);
    }
  }

  const files = Object.keys(faction.shadows).concat(
    ["factory_builds", "fabber_builds"].flatMap(function (dir) {
      return data
        .listJson(path.join(data.REPO_AI, dir, "penchants", faction.dir))
        .map((file) => data.rel(data.REPO_AI, file));
    })
  );
  const problems = [];
  for (const file of files) {
    for (const entry of data.readJson(path.join(data.REPO_AI, file))
      .build_list) {
      const where = file + ": " + entry.name;
      const names = (entry.builders || []).slice();
      if (entry.to_build) {
        names.push(entry.to_build);
      }
      for (const group of entry.build_conditions) {
        for (const condition of group) {
          if (
            UNIT_NAME_TESTS.includes(condition.test_type) &&
            condition.string0
          ) {
            names.push(condition.string0);
          }
        }
      }
      for (const name of names) {
        if (!map[name]) {
          problems.push(
            where + ": " + name + " is not in the " + faction.name + " unit map"
          );
        }
      }
      if (!entry.to_build) {
        continue;
      }
      for (const builder of entry.builders || []) {
        if (
          map[builder] &&
          map[entry.to_build] &&
          !known.has(builder + ">" + entry.to_build) &&
          !unitTypes.canBuild(map, catalogue, builder, entry.to_build)
        ) {
          problems.push(
            where + ": " + builder + " cannot build " + entry.to_build
          );
        }
      }
    }
  }
  problems.forEach((p) => console.log(p));
  console.log(
    problems.length
      ? problems.length + " problem(s) in " + files.length + " file(s)"
      : files.length + " " + faction.name + " file(s) clean"
  );
  process.exitCode = problems.length ? 1 : 0;
}

main();
