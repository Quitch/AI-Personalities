"use strict";
// node scripts/faction-coverage.js <faction>
// For each personality, each faction factory whose entries its suppressors gate, and the
// unlimited entries (instance_count -1) left there: the faction's ungated entries plus the
// twins under the personality's tags. Fails if a suppressed factory is left with none, or
// if new_game.js's factionSupport table and the twins disagree about who supports the faction.
const path = require("path");
const data = require("./lib/ai-data.js");
const personalities = require("./lib/personalities.js");

function gates(entry, value) {
  const out = new Set();
  for (const group of entry.build_conditions) {
    for (const condition of group) {
      if (data.isGate(condition) && condition.boolean === value) {
        out.add(condition.string0);
      }
    }
  }
  return out;
}

function main() {
  const [factionName] = data.parseArgs(process.argv.slice(2))._;
  if (!factionName) {
    console.error("usage: node scripts/faction-coverage.js <faction>");
    process.exit(64);
  }
  const faction = data.loadFaction(factionName);
  const shadows = Object.keys(faction.shadows)
    .filter((file) => file.startsWith("factory_builds/"))
    .flatMap(function (file) {
      return data.readJson(path.join(data.REPO_AI, file)).build_list;
    });
  const twins = data
    .listJson(
      path.join(data.REPO_AI, "factory_builds", "penchants", faction.dir)
    )
    .flatMap((file) => data.readJson(file).build_list);
  const factories = Array.from(
    new Set(
      shadows.filter((e) => gates(e, false).size).flatMap((e) => e.builders)
    )
  ).sort();

  let empty = 0;
  for (const p of Object.values(personalities.personalities())) {
    const tags = new Set(p.tags);
    const lines = [];
    for (const factory of factories) {
      const here = shadows.filter((e) => e.builders.includes(factory));
      const suppressed = here.some((e) =>
        Array.from(gates(e, false)).some((t) => tags.has(t))
      );
      if (!suppressed) {
        continue;
      }
      const ungated = here.filter(
        (e) =>
          e.instance_count === -1 &&
          !Array.from(gates(e, false)).some((t) => tags.has(t))
      );
      const themed = twins.filter(
        (e) =>
          e.builders.includes(factory) &&
          e.instance_count === -1 &&
          Array.from(gates(e, true)).every((t) => tags.has(t))
      );
      if (!ungated.length && !themed.length) {
        empty++;
      }
      lines.push(
        "  " +
          factory.padEnd(32) +
          " themed: " +
          (themed.map((e) => e.to_build).join(", ") || "-") +
          " | ungated: " +
          (ungated.map((e) => e.to_build).join(", ") || "-") +
          (!ungated.length && !themed.length ? "  EMPTY" : "")
      );
    }
    if (lines.length) {
      console.log(p.key);
      lines.forEach((line) => console.log(line));
    }
  }
  console.log(
    empty ? empty + " empty factory slot(s)" : "no suppressed factory is empty"
  );

  const themedTags = new Set(
    ["factory_builds", "fabber_builds"]
      .flatMap((dir) =>
        data.listJson(path.join(data.REPO_AI, dir, "penchants", faction.dir))
      )
      .flatMap((file) => data.readJson(file).build_list)
      .flatMap((e) => Array.from(gates(e, true)))
      .filter((t) => !t.startsWith("Penchant"))
  );
  const support = personalities.factionSupport();
  let mismatch = 0;
  for (const p of Object.values(personalities.personalities())) {
    const twinned = p.tags.some((t) => themedTags.has(t));
    const listed = (support[p.key] || []).includes(faction.name);
    if (twinned !== listed) {
      mismatch++;
      console.log(
        p.key +
          (twinned
            ? " has " + faction.name + " twins but factionSupport omits it"
            : " is listed for " + faction.name + " but has no twins")
      );
    }
  }
  process.exitCode = empty || mismatch ? 1 : 0;
}

main();
