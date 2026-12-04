"use strict";
const path = require("node:path");
const data = require("./ai-data.js");

const UNIT_NAME_TESTS = ["CanFindPlaceToBuild", "CanAffordPotentialDrain"];

function conditionKey(condition) {
  const copy = {};
  for (const key of Object.keys(condition).sort(data.compareText)) {
    if (key === "debug") {
      continue;
    }
    if (key === "string0" && UNIT_NAME_TESTS.includes(condition.test_type)) {
      continue;
    }
    copy[key] = condition[key];
  }
  return JSON.stringify(copy);
}

function signature(entry) {
  const counts = new Map();
  for (const group of entry.build_conditions || []) {
    for (const condition of group) {
      if (data.isGate(condition)) {
        continue;
      }
      const key = conditionKey(condition);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

function similarity(a, b) {
  let shared = 0;
  let total = 0;
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(key) || 0;
    const y = b.get(key) || 0;
    shared += Math.min(x, y);
    total += Math.max(x, y);
  }
  return total ? shared / total : 0;
}

function kind(file) {
  return file.split("/")[0];
}

function pairEntries(faction, sourceDir, media) {
  const stock = data.buildEntries(data.stockAiFiles(media));
  const own = data.buildEntries(data.aiFiles(path.join(sourceDir, "pa", "ai")));
  const byName = new Map();
  for (const item of stock) {
    const list = byName.get(item.entry.name) || [];
    list.push(item);
    byName.set(item.entry.name, list);
  }
  const prefix = faction.entryPrefix || "";
  const threshold = faction.conditionThreshold || 0.8;
  return own.map(function (item) {
    const name = item.entry.name;
    if (prefix && name.startsWith(prefix)) {
      const twins = byName.get(name.slice(prefix.length));
      if (twins) {
        return { item: item, stock: twins, method: "name", score: 1 };
      }
    }
    if (faction.pairing !== "conditions") {
      return { item: item, stock: [], method: "none", score: 0 };
    }
    const mine = signature(item.entry);
    let best = { score: 0, stock: [] };
    for (const candidate of stock) {
      if (kind(candidate.file) !== kind(item.file)) {
        continue;
      }
      const score = similarity(mine, signature(candidate.entry));
      if (score > best.score) {
        best = { score: score, stock: [candidate] };
      } else if (score === best.score && score > 0) {
        best.stock.push(candidate);
      }
    }
    if (best.score >= threshold) {
      return {
        item: item,
        stock: best.stock,
        method: "conditions",
        score: best.score,
      };
    }
    return { item: item, stock: [], method: "none", score: best.score };
  });
}

// Stock unit key -> faction unit keys, from the entry pairs plus the faction's rulings.
function addPair(units, pair) {
  const target = pair.item.entry.to_build;
  if (!target) {
    return;
  }
  for (const twin of pair.stock) {
    const source = twin.entry.to_build;
    if (!source) {
      continue;
    }
    units[source] = units[source] || { faction: [], method: pair.method };
    if (!units[source].faction.includes(target)) {
      units[source].faction.push(target);
    }
  }
}

function pairUnits(faction, sourceDir, media) {
  const pairs = pairEntries(faction, sourceDir, media);
  const units = {};
  for (const pair of pairs) {
    addPair(units, pair);
  }
  for (const [source, target] of Object.entries(faction.units || {})) {
    const list = [].concat(target || []);
    units[source] = {
      faction: list,
      method: list.length ? "ruling" : "none (ruling)",
    };
  }
  return { pairs: pairs, units: units };
}

module.exports = {
  conditionKey: conditionKey,
  pairEntries: pairEntries,
  pairUnits: pairUnits,
  signature: signature,
  similarity: similarity,
};
