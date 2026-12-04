"use strict";
const path = require("node:path");
const data = require("./ai-data.js");

const NOT_BEHAVIOUR = ["PenchantAI", "GWAlly", "Tutorial", "GalacticWar"];

function behaviourTag(entry) {
  for (const group of entry.build_conditions || []) {
    for (const condition of group) {
      if (
        data.isGate(condition) &&
        condition.boolean === true &&
        !NOT_BEHAVIOUR.includes(condition.string0) &&
        !data.isPenchantGate(condition)
      ) {
        return condition.string0;
      }
    }
  }
  return null;
}

// The MLA penchant entries in this repo, by behaviour tag: { tag: [{file, entry}] }.
function mlaPenchants() {
  const out = {};
  for (const dir of ["factory_builds", "fabber_builds"]) {
    const root = path.join(data.REPO_AI, dir, "penchants");
    for (const file of data.listJson(root)) {
      if (path.dirname(file) !== root) {
        continue;
      }
      for (const entry of data.readJson(file).build_list || []) {
        const tag = behaviourTag(entry);
        if (tag) {
          out[tag] = out[tag] || [];
          out[tag].push({ file: data.rel(data.REPO_AI, file), entry: entry });
        }
      }
    }
  }
  return out;
}

module.exports = {
  behaviourTag: behaviourTag,
  mlaPenchants: mlaPenchants,
};
