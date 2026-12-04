"use strict";
// node scripts/pair-stock-entries.js <faction> <source dir> --media <PA media dir>
// Pairs each faction build entry with its stock twin and prints the stock unit -> faction
// unit table, the stock units the penchant files use that have no pair, and the faction
// units no stock entry pairs with.
const path = require("node:path");
const data = require("./lib/ai-data.js");
const pairing = require("./lib/pairing.js");
const penchants = require("./lib/penchants.js");

function printSummary(faction, result) {
  const byMethod = {};
  for (const pair of result.pairs) {
    byMethod[pair.method] = (byMethod[pair.method] || 0) + 1;
  }
  console.log(
    faction.name +
      " " +
      faction.version +
      ": " +
      result.pairs.length +
      " factory and fabber entries; " +
      JSON.stringify(byMethod)
  );
}

function printUnits(faction, result, label) {
  console.log("\nStock unit -> " + faction.name + " unit");
  for (const key of Object.keys(result.units).sort(data.compareText)) {
    const unit = result.units[key];
    const targets = unit.faction.map((k) => label.own(k)).join(", ") || "-";
    console.log(
      "  " +
        label.stock(key).padEnd(48) +
        " -> " +
        targets +
        "  [" +
        unit.method +
        "]"
    );
  }
}

function printUnpairedStock(faction, result, label) {
  console.log(
    "\nStock units the penchant files use, with no " + faction.name + " pair"
  );
  const used = new Map();
  for (const [tag, list] of Object.entries(penchants.mlaPenchants())) {
    for (const item of list) {
      const key = item.entry.to_build;
      const unit = result.units[key];
      if (key && !(unit && unit.faction.length)) {
        used.set(key, (used.get(key) || new Set()).add(tag));
      }
    }
  }
  for (const key of Array.from(used.keys()).sort(data.compareText)) {
    const tags = Array.from(used.get(key)).join(", ");
    console.log("  " + label.stock(key).padEnd(48) + " " + tags);
  }
}

function printUnpairedFaction(faction, result, label) {
  console.log("\n" + faction.name + " entries with no stock pair");
  const paired = new Set(Object.values(result.units).flatMap((u) => u.faction));
  for (const pair of result.pairs.filter((p) => p.method === "none")) {
    const key = pair.item.entry.to_build;
    const unit = key ? label.own(key) : "-";
    const note = key && paired.has(key) ? "  (unit paired elsewhere)" : "";
    console.log("  " + pair.item.entry.name.padEnd(48) + " " + unit + note);
  }
}

function main() {
  const args = data.parseArgs(process.argv.slice(2), ["media"]);
  const [factionName, sourceDir] = args._;
  const media = args.media || process.env.PA_MEDIA;
  if (!factionName || !sourceDir || !media) {
    console.error(
      "usage: node scripts/pair-stock-entries.js <faction> <source dir> --media <PA media dir>"
    );
    process.exit(64);
  }
  const faction = data.loadFaction(factionName);
  const result = pairing.pairUnits(faction, sourceDir, media);
  const stockMap = data.unitMap(data.stockAiFiles(media));
  const ownMap = {
    ...data.unitMap(data.aiFiles(path.join(sourceDir, "pa", "ai"))),
    ...data.unitMap(data.aiFiles(data.REPO_AI)),
  };
  const roots = data.specRoots(media, sourceDir);
  const named = (map) => (key) => {
    const info = data.unitInfo(roots, map, key);
    return info ? key + " (" + info.name + ")" : key;
  };
  const label = { stock: named(stockMap), own: named(ownMap) };
  printSummary(faction, result);
  printUnits(faction, result, label);
  printUnpairedStock(faction, result, label);
  printUnpairedFaction(faction, result, label);
}

main();
