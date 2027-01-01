"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { readJson } = require("../scripts/lib/ai-data.js");
const {
  REPO_ROOT,
  createContext,
  inContext,
  loadScene,
  plain,
} = require("../scripts/lib/scene-loader.js");

const LOCALES = path.join("ui", "main", "_i18n", "locales");
const OWN_FILE = "com.pa.quitch.qaipersonalities.json";
const GAME_FILE = "ai-personalities.json";
const MEDIA = process.env.PA_MEDIA;

const languages = fs.readdirSync(path.join(REPO_ROOT, LOCALES));
const shipped = (language, file) =>
  path.join(REPO_ROOT, LOCALES, language, file);
const readOwn = (language) => readJson(shipped(language, OWN_FILE));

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

// The factions listed at the end of a name, or null.
function factionList(name) {
  const match = / \(([^()]+)\)$/.exec(name);
  return match && match[1].split(", ");
}

describe("the translation files", () => {
  it("translate only names the lobby shows, and keep the AIP prefix", () => {
    const names = lobbyNames();
    assert.notEqual(languages.length, 0);

    for (const language of languages) {
      // The base game's German and Dutch names join the prefix with a hyphen.
      const prefix = /^(de|nl)$/.test(language) ? /^AIP[ -]\S/ : /^AIP \S/;

      for (const [key, entry] of Object.entries(readOwn(language))) {
        assert.equal(names.includes(key), true, language + " " + key);
        assert.match(entry.message, prefix, language + " " + key);
      }
    }
  });

  it("translate every name that lists its factions, and keep the list", () => {
    const listed = lobbyNames().filter(factionList);
    assert.notEqual(listed.length, 0);

    for (const language of languages) {
      const entries = readOwn(language);
      for (const key of listed) {
        assert.equal(key in entries, true, language + " " + key);
        assert.equal(
          (factionList(entries[key].message) || []).length,
          factionList(key).length,
          language + " " + key
        );
      }
    }
  });

  it("replace a game file in Simplified Chinese only, to rename Rush", () => {
    const replaced = languages.filter((language) =>
      fs.existsSync(shipped(language, GAME_FILE))
    );
    assert.deepEqual(replaced, ["zh-CN"]);

    const names = readJson(shipped("zh-CN", GAME_FILE));
    assert.notEqual(names["AIP Rush"].message, names["AIP Raider"].message);
  });
});

describe(
  "the translation files beside the game's",
  { skip: !MEDIA && "set PA_MEDIA to the game's media folder" },
  () => {
    const gameFile = (language, file) =>
      path.join(MEDIA, LOCALES, language, file);

    // What the game merges for a language, without this mod.
    function gameEntries(language) {
      const folder = path.join(MEDIA, LOCALES, language);
      return Object.assign(
        {},
        ...fs
          .readdirSync(folder)
          .filter((file) => file.endsWith(".json"))
          .map((file) => readJson(path.join(folder, file)))
      );
    }

    it("add no key the game has, as either text could then show", () => {
      for (const language of languages) {
        const game = gameEntries(language);
        const shared = Object.keys(readOwn(language)).filter(
          (key) => key in game
        );
        assert.deepEqual(shared, [], language);
      }
    });

    it("give every lobby name a translation of its own", () => {
      const names = lobbyNames();

      for (const language of languages) {
        const entries = Object.assign(
          gameEntries(language),
          fs.existsSync(shipped(language, GAME_FILE)) &&
            readJson(shipped(language, GAME_FILE)),
          readOwn(language)
        );
        assert.deepEqual(
          names.filter((name) => !entries[name]),
          [],
          language
        );
        const messages = names.map((name) => entries[name].message);
        assert.equal(new Set(messages).size, messages.length, language);
      }
    });

    it("match the replaced game file in all but Rush", () => {
      const game = readJson(gameFile("zh-CN", GAME_FILE));
      const ours = readJson(shipped("zh-CN", GAME_FILE));

      assert.equal(
        game["AIP Rush"].message,
        game["AIP Raider"].message,
        "the game now tells Rush from Raider: delete this mod's copy"
      );
      assert.deepEqual(
        { ...ours, "AIP Rush": null },
        { ...game, "AIP Rush": null }
      );
    });
  }
);
