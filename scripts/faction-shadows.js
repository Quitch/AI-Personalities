"use strict";
// node scripts/faction-shadows.js --write|--check <faction> <source dir>
// Copies the faction's build files named in its gate map (scripts/factions/<faction>.js)
// to pa/ai/, with "HasPersonalityTag <suppressor> false" first in every condition group
// of each mapped entry. --check regenerates in memory and reports any difference from
// the files in pa/ai/, so a faction release is re-synced with --write and a diff.
const path = require("path");
const data = require("./lib/ai-data.js");

function shadow(source, gates, file) {
  const names = new Set(Object.keys(gates));
  const out = data.clone(source);
  out.build_list = out.build_list.map(function (entry) {
    if (!Object.hasOwn(gates, entry.name)) {
      return entry;
    }
    names.delete(entry.name);
    return data.withGate(entry, gates[entry.name], false);
  });
  if (names.size) {
    throw new Error(
      file +
        ": gate map names entries the source lacks: " +
        Array.from(names).join(", ")
    );
  }
  return out;
}

async function main() {
  const args = data.parseArgs(process.argv.slice(2));
  const [factionName, sourceDir] = args._;
  if ((!args.write && !args.check) || !factionName || !sourceDir) {
    console.error(
      "usage: node scripts/faction-shadows.js --write|--check <faction> <source dir>"
    );
    process.exit(64);
  }
  const faction = data.loadFaction(factionName);
  let drift = 0;
  for (const [file, gates] of Object.entries(faction.shadows)) {
    const sourceFile = path.join(sourceDir, "pa", "ai", file);
    const target = path.join(data.REPO_AI, file);
    const expected = shadow(data.readJson(sourceFile), gates, file);
    if (args.write) {
      await data.writeJson(target, expected);
      console.log("wrote pa/ai/" + file);
      continue;
    }
    const problem = await data.drift(target, expected);
    if (problem) {
      console.log(problem + " pa/ai/" + file);
      drift++;
    }
  }
  if (args.check) {
    console.log(
      drift
        ? drift +
            " shadow file(s) out of step with " +
            faction.name +
            " " +
            faction.version
        : "shadows match " + faction.name + " " + faction.version
    );
    process.exitCode = drift ? 1 : 0;
  }
}

main().catch(function (e) {
  console.error(e.message);
  process.exit(1);
});
