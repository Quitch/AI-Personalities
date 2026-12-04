"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const data = require("./ai-data.js");

const NEW_GAME = path.join(
  data.REPO,
  "ui",
  "mods",
  "com.pa.quitch.qaipersonalities",
  "new_game.js"
);
const ABSURD_TAGS = ["Default", "PreventsWaste"];

function literal(source, name) {
  const start = source.indexOf("var " + name + " = ");
  if (start < 0) {
    return undefined;
  }
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") {
      depth++;
    } else if (source[i] === "}") {
      depth--;
      if (depth === 0) {
        return vm.runInNewContext("(" + source.slice(open, i + 1) + ")");
      }
    }
  }
  throw new Error("unterminated " + name + " in " + NEW_GAME);
}

// Reads the personality table from new_game.js, so the tooling cannot drift from the lobby.
function personalities() {
  const source = fs.readFileSync(NEW_GAME, "utf8");
  const table = literal(source, "aipPersonalities");
  const out = {};
  for (const [key, value] of Object.entries(table)) {
    out[key] = {
      key: key,
      displayName: value.display_name,
      tags: (value.personality_tags || ABSURD_TAGS).concat("PenchantAI"),
    };
  }
  return out;
}

function factionSupport() {
  return literal(fs.readFileSync(NEW_GAME, "utf8"), "factionSupport") || {};
}

module.exports = {
  factionSupport: factionSupport,
  personalities: personalities,
};
