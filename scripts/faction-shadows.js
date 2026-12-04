"use strict";
// node scripts/faction-shadows.js --write|--check <faction> <source dir>
// Copies the faction's build files named in its gate map (scripts/factions/<faction>.js)
// to pa/ai/, with "HasPersonalityTag <suppressor> false" first in every condition group
// of each mapped entry. --check regenerates in memory and reports any difference from
// the files in pa/ai/, so a faction release is re-synced with --write and a diff.
const path = require("node:path");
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
  const outputs = {};
  for (const [file, gates] of Object.entries(faction.shadows)) {
    const sourceFile = path.join(sourceDir, "pa", "ai", file);
    outputs[file] = shadow(data.readJson(sourceFile), gates, file);
  }
  const problems = await data.syncFiles(outputs, args.write);
  problems.forEach((line) => console.log(line));
  const drift = problems.length;
  if (args.write) {
    Object.keys(outputs).forEach((file) => console.log("wrote pa/ai/" + file));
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
