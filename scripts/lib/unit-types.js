"use strict";
const path = require("path");
const data = require("./ai-data.js");

function tokenize(expression) {
  const tokens = String(expression).match(/[A-Za-z0-9_]+|[&|()-]/g);
  return tokens || [];
}

// Binary operators bind left to right with equal precedence; parentheses group.
function matches(expression, types) {
  const tokens = tokenize(expression);
  let pos = 0;
  function operand() {
    const token = tokens[pos++];
    if (token === "(") {
      const value = sequence();
      pos++;
      return value;
    }
    return types.has(token);
  }
  function sequence() {
    let value = operand();
    while (pos < tokens.length && tokens[pos] !== ")") {
      const op = tokens[pos++];
      const right = operand();
      if (op === "&") {
        value = value && right;
      } else if (op === "|") {
        value = value || right;
      } else {
        value = value && !right;
      }
    }
    return value;
  }
  return tokens.length ? sequence() : false;
}

// Units a faction can field: its unit list plus the stock list, resolved to unit types.
function catalogue(media, sourceDir) {
  const roots = data.specRoots(media, sourceDir);
  const lists = [path.join(sourceDir, "pa", "units", "unit_list.json")];
  const units = {};
  for (const list of lists) {
    for (const spec of data.readJson(list).units || []) {
      const resolved = data.resolveSpec(roots, spec);
      units[spec] = {
        types: new Set(
          (resolved.unit_types || []).map(function (t) {
            return t.replace(/^UNITTYPE_/, "");
          })
        ),
        buildable: resolved.buildable_types || "",
      };
    }
  }
  return units;
}

function specsFor(map, units, key) {
  const value = map[key];
  if (!value) {
    return [];
  }
  if (value.spec_id) {
    return units[value.spec_id] ? [value.spec_id] : [];
  }
  return Object.keys(units).filter(function (spec) {
    return matches(value.unit_types, units[spec].types);
  });
}

function canBuild(map, units, builderKey, unitKey) {
  const targets = specsFor(map, units, unitKey);
  if (!targets.length) {
    return false;
  }
  return specsFor(map, units, builderKey).some(function (builder) {
    return targets.every(function (target) {
      return matches(units[builder].buildable, units[target].types);
    });
  });
}

module.exports = {
  canBuild: canBuild,
  catalogue: catalogue,
  matches: matches,
  specsFor: specsFor,
};
