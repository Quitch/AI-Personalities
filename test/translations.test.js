"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  REPO_ROOT,
  createContext,
  inContext,
  loadScene,
  plain,
} = require("../scripts/lib/scene-loader.js");

const MOD_ID = "com.pa.quitch.qaipersonalities";
const DIR = path.join(REPO_ROOT, "ui", "mods", MOD_ID, "translations");

const files = fs.readdirSync(DIR);
const read = (name) =>
  JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"));

// The keys loc() looks up, with the faction suffixes that new_game.js adds.
function lobbyNames() {
  const ctx = createContext();
  ctx.model = {
    aiPersonalities: ctx.ko.observable(
      inContext(ctx, { Absurd: { personality_tags: [] } })
    ),
    previousAIPersonality: ctx.ko.observable("Normal"),
  };
  loadScene(ctx, "new_game");
  return Object.values(plain(ctx.model.aiPersonalities()))
    .filter((personality) => personality.display_name)
    .map((personality) => personality.display_name.replace("!LOC:", ""));
}

function page(translations) {
  const ctx = createContext({ ModTranslations: translations });
  return loadScene(ctx, "global_mod_list");
}

// The factions listed at the end of a name, or null.
function factionList(name) {
  const match = / \(([^()]+)\)$/.exec(name);
  return match && match[1].split(", ");
}

describe("the translation files", () => {
  it("translate only names the lobby shows, and keep the AIP prefix", () => {
    const names = lobbyNames();

    for (const name of files) {
      // The base game's German and Dutch names join the prefix with a hyphen.
      const prefix = /^(de|nl)\./.test(name) ? /^AIP[ -]\S/ : /^AIP \S/;

      for (const [key, entry] of Object.entries(read(name))) {
        assert.equal(names.includes(key), true, name + " " + key);
        assert.match(entry.message, prefix, name + " " + key);
      }
    }
  });

  it("translate every name that lists its factions, and keep the list", () => {
    const listed = lobbyNames().filter(factionList);
    assert.notEqual(listed.length, 0);

    for (const name of files) {
      const entries = read(name);
      for (const key of listed) {
        assert.equal(key in entries, true, name + " " + key);
        assert.equal(
          (factionList(entries[key].message) || []).length,
          factionList(key).length,
          name + " " + key
        );
      }
    }
  });

  it("give no two personalities the same name", () => {
    for (const name of files) {
      const messages = Object.values(read(name)).map((entry) => entry.message);
      assert.equal(new Set(messages).size, messages.length, name);
    }
  });

  it("give Rush its own name in Simplified Chinese", () => {
    // What the base game's zh-CN ai-personalities.json calls both Raider and Rush.
    const raider = "AIP 突袭";
    const entries = read("zh-CN.json");

    assert.equal("AIP Raider" in entries, false);
    assert.notEqual(entries["AIP Rush"].message, raider);
  });
});

describe("the translation registration", () => {
  it("registers the released identifier with the files the mod ships", () => {
    const calls = [];
    page({ register: (...args) => calls.push(plain(args)) });

    assert.deepEqual(calls, [
      [MOD_ID, { languages: files.map((name) => name.replace(/\.json$/, "")) }],
    ]);
  });

  it("does nothing without Mod Translations or its register", () => {
    for (const translations of [undefined, {}]) {
      assert.deepEqual(page(translations).console.lines.error, []);
    }
  });

  it("logs rather than throws when the register throws", () => {
    const ctx = page({
      register: () => {
        throw new Error("bad root");
      },
    });

    assert.deepEqual(ctx.console.lines.error, [
      "Penchant AI: translations not registered: bad root",
    ]);
  });
});
