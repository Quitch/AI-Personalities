"use strict";
// node scripts/pair-stock-entries.js <faction> <source dir> --media <PA media dir>
// Pairs each faction build entry with its stock twin and prints the stock unit -> faction
// unit table, the stock units the penchant files use that have no pair, and the faction
// units no stock entry pairs with.
const path = require("path");
const data = require("./lib/ai-data.js");
const pairing = require("./lib/pairing.js");
const penchants = require("./lib/penchants.js");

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
  const ownFiles = data.aiFiles(path.join(sourceDir, "pa", "ai"));
  const ownMap = Object.assign(
    data.unitMap(ownFiles),
    data.unitMap(data.aiFiles(data.REPO_AI))
  );
  const roots = data.specRoots(media, sourceDir);
  const label = function (map, key) {
    const info = data.unitInfo(roots, map, key);
    return info ? key + " (" + info.name + ")" : key;
  };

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

  console.log("\nStock unit -> " + faction.name + " unit");
  for (const key of Object.keys(result.units).sort()) {
    const unit = result.units[key];
    console.log(
      "  " +
        label(stockMap, key).padEnd(48) +
        " -> " +
        (unit.faction.length
          ? unit.faction
              .map(function (k) {
                return label(ownMap, k);
              })
              .join(", ")
          : "-") +
        "  [" +
        unit.method +
        "]"
    );
  }

  console.log(
    "\nStock units the penchant files use, with no " + faction.name + " pair"
  );
  const used = new Map();
  for (const [tag, list] of Object.entries(penchants.mlaPenchants())) {
    for (const item of list) {
      const key = item.entry.to_build;
      if (key && !(result.units[key] && result.units[key].faction.length)) {
        const tags = used.get(key) || new Set();
        tags.add(tag);
        used.set(key, tags);
      }
    }
  }
  for (const key of Array.from(used.keys()).sort()) {
    console.log(
      "  " +
        label(stockMap, key).padEnd(48) +
        " " +
        Array.from(used.get(key)).join(", ")
    );
  }

  console.log("\n" + faction.name + " entries with no stock pair");
  const paired = new Set();
  for (const unit of Object.values(result.units)) {
    unit.faction.forEach(function (k) {
      paired.add(k);
    });
  }
  for (const pair of result.pairs) {
    if (pair.method !== "none") {
      continue;
    }
    const key = pair.item.entry.to_build;
    console.log(
      "  " +
        pair.item.entry.name.padEnd(48) +
        " " +
        (key ? label(ownMap, key) : "-") +
        (key && paired.has(key) ? "  (unit paired elsewhere)" : "")
    );
  }
}

main();
