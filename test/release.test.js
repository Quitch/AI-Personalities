"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { REPO, listJson } = require("../scripts/lib/ai-data.js");
const {
  changelogSection,
  compareVersions,
  isMinifiedOnMaster,
  masterIcon,
  minifyJson,
  releaseHeading,
  releaseModinfo,
  releasePrettierIgnore,
} = require("../scripts/lib/release.js");

const read = (file) => fs.readFileSync(path.join(REPO, file), "utf8");

const CHANGELOG =
  "# Changelog\n\n## v3.7.0 - 2026-12-06\n\n- One\n- Two\n\n## v3.6.5 - 2026-12-03\n\n- Old\n";

const DEVELOP_MODINFO =
  '{\n  "identifier": "com.pa.quitch.qaipersonalities-dev",\n  "display_name": "Penchant AI DEV",\n  "version": "3.7.0",\n  "icon": "https://raw.githubusercontent.com/Quitch/AI-Personalities/develop/images/icon.png",\n  "priority": 90\n}\n';
const MASTER_MODINFO =
  '{\n  "identifier": "com.pa.quitch.qaipersonalities",\n  "display_name": "Penchant AI",\n  "version": "3.6.5",\n  "icon": "https://raw.githubusercontent.com/Quitch/AI-Personalities/master/images/icon.png",\n  "priority": 100\n}\n';

describe("releaseHeading", () => {
  it("reads the first heading's version and date", () => {
    assert.deepEqual(releaseHeading(CHANGELOG), {
      version: "3.7.0",
      date: "2026-12-06",
    });
  });

  it("refuses an Unreleased first heading", () => {
    assert.throws(
      () => releaseHeading("# Changelog\n\n## Unreleased\n\n## v3.6.5 - x\n"),
      /"## Unreleased", not ## v<version> - <date>/
    );
  });

  it("refuses a version part with a leading zero", () => {
    assert.throws(
      () => releaseHeading("# Changelog\n\n## v3.6.06 - 2026-12-06\n"),
      /version "3\.6\.06", not <major>\.<minor>\.<patch> with no leading zeros/
    );
  });

  it("refuses a version that is not three parts", () => {
    assert.throws(
      () => releaseHeading("# Changelog\n\n## v3.7 - 2026-12-06\n"),
      /version "3\.7", not <major>\.<minor>\.<patch>/
    );
  });

  it("refuses a changelog with no heading", () => {
    assert.throws(() => releaseHeading("# Changelog\n"), /no ## heading/);
  });
});

describe("compareVersions", () => {
  it("orders by major, then minor, then patch, as numbers", () => {
    assert.equal(compareVersions("3.6.5", "3.6.5"), 0);
    assert.ok(compareVersions("3.7.0", "3.6.5") > 0);
    assert.ok(compareVersions("3.6.6", "3.6.5") > 0);
    assert.ok(compareVersions("3.5.6", "3.6.5") < 0);
    assert.ok(compareVersions("3.10.0", "3.9.0") > 0);
    assert.ok(compareVersions("4.0.0", "3.99.99") > 0);
  });

  it("refuses a master version that is not <major>.<minor>.<patch>", () => {
    assert.throws(
      () => compareVersions("3.7.0", "3.6"),
      /master's version "3\.6" is not <major>\.<minor>\.<patch>/
    );
    assert.throws(
      () => compareVersions("3.7.0", "3.6.05"),
      /master's version "3\.6\.05" is not <major>\.<minor>\.<patch> with no leading zeros/
    );
  });
});

describe("changelogSection", () => {
  it("returns the named section's body", () => {
    assert.equal(changelogSection(CHANGELOG, "3.7.0"), "- One\n- Two\n");
  });

  it("returns the last section up to the end of the file", () => {
    assert.equal(changelogSection(CHANGELOG, "3.6.5"), "- Old\n");
  });

  it("does not match a version that only shares a prefix", () => {
    assert.throws(
      () => changelogSection(CHANGELOG, "3.7"),
      /no ## v3\.7 heading/
    );
  });
});

describe("minifyJson", () => {
  it("removes whitespace between tokens only", () => {
    assert.equal(
      minifyJson('{\r\n  "a b": [ 1, "x\\" y" ],\n\t"c":\n {} }\n', "t"),
      '{"a b":[1,"x\\" y"],"c":{}}'
    );
  });

  it("keeps number literals as written", () => {
    assert.equal(
      minifyJson('{ "n": 1.0, "e": 1e3 }', "t"),
      '{"n":1.0,"e":1e3}'
    );
  });

  it("keeps a duplicate key rather than dropping one", () => {
    assert.equal(minifyJson('{ "a": 1, "a": 2 }', "t"), '{"a":1,"a":2}');
  });

  it("names the file it cannot parse", () => {
    assert.throws(
      () => minifyJson("{ 'a': 1 }", "pa/x.json"),
      /^Error: pa\/x\.json: not valid JSON/
    );
  });

  it("is lossless and idempotent over every file under pa/", () => {
    const files = listJson(path.join(REPO, "pa"));
    assert.ok(files.length > 0);
    for (const file of files) {
      const label = path.relative(REPO, file);
      const text = fs.readFileSync(file, "utf8");
      const minified = minifyJson(text, label);
      assert.deepEqual(JSON.parse(minified), JSON.parse(text), label);
      assert.equal(minifyJson(minified, label), minified, label);
      assert.doesNotMatch(minified, /\n/, label);
    }
  });
});

describe("isMinifiedOnMaster", () => {
  it("minifies JSON under pa/ only", () => {
    assert.ok(
      isMinifiedOnMaster("pa/ai/factory_builds/penchants/legion/heavy.json")
    );
    assert.ok(!isMinifiedOnMaster("modinfo.json"));
    assert.ok(!isMinifiedOnMaster("package.json"));
    assert.ok(
      !isMinifiedOnMaster("ui/mods/com.pa.quitch.qaipersonalities/new_game.js")
    );
  });
});

describe("masterIcon", () => {
  it("points the URL at the master branch", () => {
    assert.equal(
      masterIcon(
        "https://raw.githubusercontent.com/Quitch/AI-Personalities/develop/images/icon.png"
      ),
      "https://raw.githubusercontent.com/Quitch/AI-Personalities/master/images/icon.png"
    );
  });

  it("refuses a URL that does not name develop exactly once", () => {
    assert.throws(
      () => masterIcon("https://example.com/master/icon.png"),
      /does not name the develop branch exactly once/
    );
    assert.throws(
      () => masterIcon("https://example.com/develop/develop/icon.png"),
      /does not name the develop branch exactly once/
    );
  });
});

describe("releaseModinfo", () => {
  it("changes the identifier, display name, and icon, and nothing else", () => {
    const out = releaseModinfo(DEVELOP_MODINFO, MASTER_MODINFO);
    assert.equal(
      out,
      DEVELOP_MODINFO.replace("qaipersonalities-dev", "qaipersonalities")
        .replace("Penchant AI DEV", "Penchant AI")
        .replace("/develop/", "/master/")
    );
  });

  const repoModinfo = read("modinfo.json");
  it(
    "keeps the layout of this repo's modinfo.json",
    { skip: !/-dev"/.test(repoModinfo) && "master's own modinfo.json" },
    () => {
      const out = releaseModinfo(repoModinfo, MASTER_MODINFO);
      const beforeLines = repoModinfo.split("\n");
      const changed = out
        .split("\n")
        .filter((line, i) => line !== beforeLines[i]);
      assert.equal(out.split("\n").length, beforeLines.length);
      assert.equal(changed.length, 3);
    }
  );

  it("refuses a master that carries the -dev identifier", () => {
    assert.throws(
      () => releaseModinfo(DEVELOP_MODINFO, DEVELOP_MODINFO),
      /should be the release identifier/
    );
  });

  it("refuses a modinfo.json with the key twice", () => {
    assert.throws(
      () =>
        releaseModinfo(
          DEVELOP_MODINFO.replace(
            '"version"',
            '"display_name": "x",\n  "version"'
          ),
          MASTER_MODINFO
        ),
      /modinfo.json display_name: expected one match, found 2/
    );
  });
});

describe("releasePrettierIgnore", () => {
  it("adds pa/** once", () => {
    const once = releasePrettierIgnore("node_modules\npackage-lock.json");
    assert.match(once, /^package-lock\.json\n\n# master only.*\npa\/\*\*\n$/m);
    assert.equal(releasePrettierIgnore(once), once);
  });
});
