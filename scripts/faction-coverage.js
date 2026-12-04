"use strict";
// node scripts/faction-coverage.js <faction>
// For each personality, each faction factory whose entries its suppressors gate, and the
// unlimited entries (instance_count -1) left there: the faction's ungated entries plus the
// twins under the personality's tags. Fails if a suppressed factory is left with none, or
// if new_game.js's factionSupport table and the twins disagree about who supports the faction.
const path = require("node:path");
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

function gatedFor(entry, tags) {
  return Array.from(gates(entry, false)).some((t) => tags.has(t));
}

function suppressedFor(entry, tags) {
  return Array.from(gates(entry, false)).some(
    (t) => data.isSuppressor(t) && tags.has(t)
  );
}

function twinFiles(faction, dirs) {
  return dirs
    .flatMap((dir) =>
      data.listJson(path.join(data.REPO_AI, dir, "penchants", faction.dir))
    )
    .flatMap((file) => data.readJson(file).build_list);
}

function factoryLine(factory, themed, ungated) {
  const names = (list) => list.map((e) => e.to_build).join(", ") || "-";
  const empty = !ungated.length && !themed.length ? "  EMPTY" : "";
  return (
    "  " +
    factory.padEnd(32) +
    " themed: " +
    names(themed) +
    " | ungated: " +
    names(ungated) +
    empty
  );
}

// Returns the number of suppressed factories left with no unlimited entry.
function coverage(personality, factories, shadows, twins) {
  const tags = new Set(personality.tags);
  const lines = [];
  let empty = 0;
  for (const factory of factories) {
    const here = shadows.filter((e) => e.builders.includes(factory));
    if (!here.some((e) => suppressedFor(e, tags))) {
      continue;
    }
    const ungated = here.filter(
      (e) => e.instance_count === -1 && !gatedFor(e, tags)
    );
    const themed = twins.filter((e) => {
      const needs = Array.from(gates(e, true));
      return (
        e.builders.includes(factory) &&
        e.instance_count === -1 &&
        needs.every((t) => tags.has(t)) &&
        needs.some((t) => !t.startsWith("Penchant"))
      );
    });
    if (!ungated.length && !themed.length) {
      empty++;
    }
    lines.push(factoryLine(factory, themed, ungated));
  }
  if (lines.length) {
    console.log(personality.key);
    lines.forEach((line) => console.log(line));
  }
  return empty;
}

// Returns the number of personalities whose factionSupport row and twins disagree.
function supportMismatches(faction) {
  const themedTags = new Set(
    twinFiles(faction, ["factory_builds", "fabber_builds"])
      .flatMap((e) => Array.from(gates(e, true)))
      .filter((t) => !t.startsWith("Penchant"))
  );
  const support = personalities.factionSupport();
  let mismatch = 0;
  for (const p of Object.values(personalities.personalities())) {
    const twinned = p.tags.some((t) => themedTags.has(t));
    const listed = (support[p.key] || []).includes(faction.name);
    if (twinned === listed) {
      continue;
    }
    mismatch++;
    const problem = twinned
      ? " has " + faction.name + " twins but factionSupport omits it"
      : " is listed for " + faction.name + " but has no twins";
    console.log(p.key + problem);
  }
  return mismatch;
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
    .flatMap((file) => data.readJson(path.join(data.REPO_AI, file)).build_list);
  const twins = twinFiles(faction, ["factory_builds"]);
  const factories = Array.from(
    new Set(
      shadows
        .filter((e) => Array.from(gates(e, false)).some(data.isSuppressor))
        .flatMap((e) => e.builders)
    )
  ).sort(data.compareText);

  let empty = 0;
  for (const p of Object.values(personalities.personalities())) {
    empty += coverage(p, factories, shadows, twins);
  }
  console.log(
    empty ? empty + " empty factory slot(s)" : "no suppressed factory is empty"
  );
  const mismatch = supportMismatches(faction);
  process.exitCode = empty || mismatch ? 1 : 0;
}

main();
