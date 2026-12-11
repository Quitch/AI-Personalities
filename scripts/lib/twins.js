"use strict";
// Builds a faction twin of an MLA penchant entry. Where the faction's own entry for the
// unit mirrors the stock entry the penchant copied (delta mode), the twin is the faction's
// entry plus the penchant's changes to that stock entry. Otherwise (translate mode) the
// twin is the penchant entry with its unit names translated and the faction's builders.
const util = require("node:util");
const data = require("./ai-data.js");
const pairing = require("./pairing.js");

const UNIT_NAME_TESTS = ["CanFindPlaceToBuild", "CanAffordPotentialDrain"];
const SUFFIXES = ["Threat", "Mex", "Rush", "Alone", "Intel", "Field", "Pri"];
const DELTA_THRESHOLD = 0.5;
const SCALAR_SKIP = [
  "name",
  "to_build",
  "builders",
  "build_conditions",
  "placement_rules",
];

function suffixes(name) {
  return name
    .split(" - ")
    .slice(1)
    .filter(function (part) {
      return SUFFIXES.includes(part);
    })
    .sort(data.compareText)
    .join(",");
}

function key(condition) {
  return JSON.stringify(
    Object.keys(condition)
      .sort(data.compareText)
      .reduce(function (out, k) {
        out[k] = condition[k];
        return out;
      }, {})
  );
}

function stripGate(entry, tag) {
  const copy = data.clone(entry);
  copy.build_conditions = copy.build_conditions.map(function (group) {
    return group.filter(function (condition) {
      return !data.isGate(condition, tag);
    });
  });
  return copy;
}

function groupSimilarity(a, b) {
  return pairing.similarity(
    pairing.signature({ build_conditions: [a] }),
    pairing.signature({ build_conditions: [b] })
  );
}

function align(from, to, minimum) {
  const pairs = [];
  const usedTo = new Set();
  const scored = [];
  from.forEach(function (a, i) {
    to.forEach(function (b, j) {
      scored.push({ i: i, j: j, score: groupSimilarity(a, b) });
    });
  });
  scored.sort(function (x, y) {
    return y.score - x.score || x.i - y.i || x.j - y.j;
  });
  const usedFrom = new Set();
  for (const s of scored) {
    if (s.score < minimum || usedFrom.has(s.i) || usedTo.has(s.j)) {
      continue;
    }
    usedFrom.add(s.i);
    usedTo.add(s.j);
    pairs.push(s);
  }
  return pairs;
}

function multisetMinus(a, b) {
  const counts = new Map();
  for (const c of b) {
    counts.set(key(c), (counts.get(key(c)) || 0) + 1);
  }
  const out = [];
  for (const c of a) {
    const k = key(c);
    if (counts.get(k)) {
      counts.set(k, counts.get(k) - 1);
    } else {
      out.push(c);
    }
  }
  return out;
}

function makeTranslator(names, ownStock, ownFaction) {
  return function translate(condition, report) {
    if (!UNIT_NAME_TESTS.includes(condition.test_type) || !condition.string0) {
      return data.clone(condition);
    }
    const copy = data.clone(condition);
    if (copy.string0 === ownStock) {
      copy.string0 = ownFaction;
    } else if (names[copy.string0]) {
      copy.string0 = names[copy.string0];
    } else if (report) {
      report.push("no faction name for " + copy.string0);
    }
    return copy;
  };
}

function looselyMatches(c, wanted) {
  return (
    c.test_type === wanted.test_type &&
    c.compare0 === wanted.compare0 &&
    c.boolean === wanted.boolean &&
    c.string0 === wanted.string0
  );
}

function findCondition(group, wanted) {
  const exact = group.findIndex(function (c) {
    return key(c) === key(wanted);
  });
  if (exact >= 0) {
    return { index: exact, fuzzy: false };
  }
  const loose = [];
  group.forEach(function (c, i) {
    if (looselyMatches(c, wanted)) {
      loose.push(i);
    }
  });
  return loose.length === 1 ? { index: loose[0], fuzzy: true } : null;
}

function modify(target, condition, replacement, translate, report) {
  const changed = translate(replacement, report);
  for (const k of new Set([
    ...Object.keys(condition),
    ...Object.keys(changed),
  ])) {
    if (util.isDeepStrictEqual(condition[k], replacement[k])) {
      continue;
    }
    if (changed[k] === undefined) {
      delete target[k];
    } else {
      target[k] = changed[k];
    }
  }
}

// A removed stock condition with an added one of the same test is a change of fields; it
// is applied field by field to the faction's condition, so a loosely matched cap keeps
// its own unit types. A removal with no match skips its replacement too.
function removeOrChange(group, condition, replacement, translate, report) {
  const found = findCondition(group, translate(condition));
  if (!found) {
    if (!data.isGate(condition)) {
      const skipped = replacement ? "; its replacement was not added" : "";
      report.push("nothing to change for " + condition.test_type + skipped);
    }
    return;
  }
  if (found.fuzzy) {
    report.push("matched " + condition.test_type + " loosely");
  }
  if (replacement) {
    modify(group[found.index], condition, replacement, translate, report);
  } else {
    group.splice(found.index, 1);
  }
}

function changeGroup(group, removed, added, translate, report) {
  const pending = added.slice();
  for (const condition of removed) {
    const at = pending.findIndex((a) => a.test_type === condition.test_type);
    const replacement = at >= 0 ? pending.splice(at, 1)[0] : null;
    removeOrChange(group, condition, replacement, translate, report);
  }
  const before = group.slice();
  for (const condition of pending) {
    const wanted = translate(condition, report);
    if (before.some((c) => key(c) === key(wanted))) {
      report.push("already has " + wanted.test_type + "; not added again");
      continue;
    }
    if (before.some((c) => looselyMatches(c, wanted))) {
      report.push(
        "already has " +
          wanted.test_type +
          " with other values; added beside it"
      );
    }
    group.push(wanted);
  }
}

function pairGroups(stock, penchant) {
  if (stock.length === penchant.length) {
    return stock.map((g, i) => ({ i: i, j: i }));
  }
  return align(stock, penchant, 0.3);
}

// A group that holds every test of another group passes only when that group does, so it
// adds nothing. One is left when the faction's entry has more groups than the stock entry
// and the penchant drops the test that told them apart.
function dropRedundantGroups(groups, report) {
  const keys = groups.map((group) => new Set(group.map(key)));
  return groups.filter(function (group, i) {
    const redundant = keys.some(function (other, j) {
      if (j === i || [...other].some((k) => !keys[i].has(k))) {
        return false;
      }
      return other.size < keys[i].size || j < i;
    });
    if (redundant) {
      report.push("dropped a group that another group covers");
    }
    return !redundant;
  });
}

function applyConditions(twin, stock, penchant, translate, report) {
  const groups = twin.build_conditions;
  const pairs = pairGroups(stock, penchant);
  const pairedStock = new Set(pairs.map((p) => p.i));
  const pairedPenchant = new Set(pairs.map((p) => p.j));
  const targetOf = new Map(align(stock, groups, 0.3).map((t) => [t.i, t.j]));

  for (const p of pairs) {
    const removed = multisetMinus(stock[p.i], penchant[p.j]);
    const added = multisetMinus(penchant[p.j], stock[p.i]);
    if (!removed.length && !added.length) {
      continue;
    }
    if (targetOf.has(p.i)) {
      changeGroup(groups[targetOf.get(p.i)], removed, added, translate, report);
    } else {
      report.push(
        "stock group " + p.i + " has no counterpart; its change was skipped"
      );
    }
  }
  const drop = [];
  stock.forEach(function (group, i) {
    if (!pairedStock.has(i) && targetOf.has(i)) {
      drop.push(targetOf.get(i));
      report.push("dropped the group that mirrors stock group " + i);
    }
  });
  twin.build_conditions = groups.filter((group, i) => !drop.includes(i));
  penchant.forEach(function (group, j) {
    if (!pairedPenchant.has(j)) {
      twin.build_conditions.push(group.map((c) => translate(c, report)));
      report.push("added penchant group " + j);
    }
  });
  twin.build_conditions = dropRedundantGroups(twin.build_conditions, report);
}

function applyPlacement(twin, stock, penchant, report) {
  const s = stock.placement_rules;
  const p = penchant.placement_rules;
  if (util.isDeepStrictEqual(s, p)) {
    return;
  }
  if (!twin.placement_rules || !s || !p) {
    report.push("placement rules differ but cannot be aligned");
    return;
  }
  for (const k of new Set([...Object.keys(s), ...Object.keys(p)])) {
    if (k === "unit_count_rules" || util.isDeepStrictEqual(s[k], p[k])) {
      continue;
    }
    if (p[k] === undefined) {
      delete twin.placement_rules[k];
    } else {
      twin.placement_rules[k] = data.clone(p[k]);
    }
  }
  const sr = s.unit_count_rules || [];
  const pr = p.unit_count_rules || [];
  const tr = twin.placement_rules.unit_count_rules || [];
  sr.forEach(function (rule, i) {
    if (util.isDeepStrictEqual(rule, pr[i])) {
      return;
    }
    let at = tr.findIndex(function (r) {
      return util.isDeepStrictEqual(r, rule);
    });
    if (at < 0) {
      const loose = tr
        .map(function (r, n) {
          return n;
        })
        .filter(function (n) {
          return (
            tr[n].compare_type === rule.compare_type &&
            tr[n].range === rule.range &&
            tr[n].count === rule.count &&
            tr[n].alliance === rule.alliance
          );
        });
      at = loose.length === 1 ? loose[0] : -1;
    }
    if (at >= 0 && pr[i]) {
      tr[at] = data.clone(pr[i]);
    } else {
      report.push("placement rule " + i + " change skipped");
    }
  });
}

function applyDelta(base, stock, penchant, ctx) {
  const twin = data.clone(base);
  const report = [];
  for (const k of new Set([...Object.keys(stock), ...Object.keys(penchant)])) {
    if (
      SCALAR_SKIP.includes(k) ||
      util.isDeepStrictEqual(stock[k], penchant[k])
    ) {
      continue;
    }
    if (k === "priority") {
      twin.priority = base.priority + (penchant.priority - stock.priority);
    } else if (penchant[k] === undefined) {
      delete twin[k];
    } else {
      twin[k] = data.clone(penchant[k]);
    }
  }
  const removedBuilders = stock.builders.filter(
    (b) => !penchant.builders.includes(b)
  );
  const addedBuilders = penchant.builders.filter(
    (b) => !stock.builders.includes(b)
  );
  for (const b of removedBuilders) {
    const mapped = ctx.builders[b];
    twin.builders = twin.builders.filter((x) => x !== mapped);
  }
  for (const b of addedBuilders) {
    const mapped = ctx.builders[b];
    if (!mapped) {
      report.push("no faction builder for " + b);
    } else if (!ctx.canBuild(mapped, twin.to_build)) {
      report.push(mapped + " cannot build " + twin.to_build + "; not added");
    } else if (!twin.builders.includes(mapped)) {
      twin.builders.push(mapped);
    }
  }
  applyPlacement(twin, stock, penchant, report);
  applyConditions(
    twin,
    stock.build_conditions,
    penchant.build_conditions,
    ctx.translate,
    report
  );
  return { twin: twin, report: report };
}

function translateEntry(penchant, unit, base, ctx) {
  const report = [];
  const twin = data.clone(penchant);
  twin.to_build = unit;
  if (base) {
    twin.builders = data.clone(base.builders);
  } else {
    twin.builders = penchant.builders
      .filter(function (b) {
        if (!ctx.builders[b]) {
          report.push("no faction builder for " + b + "; dropped");
        }
        return ctx.builders[b];
      })
      .map((b) => ctx.builders[b]);
  }
  twin.build_conditions = penchant.build_conditions.map(function (group) {
    return group.map(function (c) {
      return ctx.translate(c, report);
    });
  });
  return { twin: twin, report: report };
}

function chooseBase(candidates, penchantName) {
  const wanted = suffixes(penchantName);
  return (
    candidates.find(function (c) {
      return suffixes(c.entry.name) === wanted;
    }) ||
    candidates.find(function (c) {
      return suffixes(c.entry.name) === "";
    }) ||
    candidates[0]
  );
}

module.exports = {
  DELTA_THRESHOLD: DELTA_THRESHOLD,
  SUFFIXES: SUFFIXES,
  applyDelta: applyDelta,
  chooseBase: chooseBase,
  makeTranslator: makeTranslator,
  stripGate: stripGate,
  suffixes: suffixes,
  translateEntry: translateEntry,
};
