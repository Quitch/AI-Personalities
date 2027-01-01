"use strict";
// The text edits behind scripts/release-master.js, as pure functions so the tests cover
// everything that decides what master ships.
const { isDeepStrictEqual } = require("node:util");

// A version part has no leading zero, so `3.7.00` cannot pass as `3.7.0`.
const PART = "(0|[1-9]\\d*)";
const VERSION = new RegExp("^" + PART + "\\." + PART + "\\." + PART + "$");
const VERSION_RULE = "<major>.<minor>.<patch> with no leading zeros";
const VERSION_HEADING = /^## v(\S+) - (\d{4}-\d{2}-\d{2})\s*$/;

function releaseHeading(changelog) {
  const heading = changelog
    .split(/\r?\n/)
    .find((line) => line.startsWith("## "));
  if (!heading) {
    throw new Error("CHANGELOG.md has no ## heading");
  }
  const match = VERSION_HEADING.exec(heading);
  if (!match) {
    throw new Error(
      "CHANGELOG.md's first heading is " +
        JSON.stringify(heading) +
        ", not ## v<version> - <date>; retitle it before releasing"
    );
  }
  if (!VERSION.test(match[1])) {
    throw new Error(
      "CHANGELOG.md's first heading has version " +
        JSON.stringify(match[1]) +
        ", not " +
        VERSION_RULE
    );
  }
  return { version: match[1], date: match[2] };
}

function versionParts(version, label) {
  const match = VERSION.exec(version);
  if (!match) {
    throw new Error(
      label + " version " + JSON.stringify(version) + " is not " + VERSION_RULE
    );
  }
  return match.slice(1).map(Number);
}

// Negative, zero, or positive as the release version is lower than, equal to, or
// higher than master's.
function compareVersions(release, master) {
  const a = versionParts(release, "the release");
  const b = versionParts(master, "master's");
  const at = a.findIndex((part, i) => part !== b[i]);
  return at === -1 ? 0 : a[at] - b[at];
}

function changelogSection(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) =>
    line.startsWith("## v" + version + " ")
  );
  if (start === -1) {
    throw new Error("CHANGELOG.md has no ## v" + version + " heading");
  }
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return (end === -1 ? rest : rest.slice(0, end)).join("\n").trim() + "\n";
}

// Replaces one top-level string value in place, so the file keeps Prettier's layout.
function setModinfoString(text, key, value) {
  const pattern = new RegExp('^( *"' + key + '": *)"[^"]*"', "m");
  const matches = text.match(new RegExp(pattern.source, "gm"));
  if (!matches || matches.length !== 1) {
    throw new Error(
      "modinfo.json " +
        key +
        ": expected one match, found " +
        (matches ? matches.length : 0)
    );
  }
  return text.replace(pattern, (_, prefix) => prefix + JSON.stringify(value));
}

const MASTER_IDENTITY_KEYS = ["identifier", "display_name"];
const MASTER_PRETTIER_IGNORE =
  "\n# master only, added by scripts/release-master.js: pa/** is minified there.\npa/**\n";

const isMinifiedOnMaster = (relative) =>
  relative.startsWith("pa/") && relative.toLowerCase().endsWith(".json");

// Removes the whitespace between JSON tokens and nothing else. A JSON.parse /
// JSON.stringify round trip would also rewrite number literals (`1.0` -> `1`) and drop
// duplicate keys.
function minifyJson(text, label) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(label + ": not valid JSON: " + error.message, {
      cause: error,
    });
  }
  const minified = text.replace(/"(?:[^"\\]|\\.)*"|[ \t\n\r]+/g, (token) =>
    token.startsWith('"') ? token : ""
  );
  if (!isDeepStrictEqual(JSON.parse(minified), parsed)) {
    throw new Error(label + ": minified JSON does not parse to the same value");
  }
  return minified;
}

function masterIcon(developIcon) {
  const branch = "/develop/";
  const at = developIcon.indexOf(branch);
  if (at === -1 || developIcon.includes(branch, at + 1)) {
    throw new Error(
      "develop's modinfo.json icon " +
        JSON.stringify(developIcon) +
        " does not name the develop branch exactly once"
    );
  }
  return (
    developIcon.slice(0, at) +
    "/master/" +
    developIcon.slice(at + branch.length)
  );
}

function releaseModinfo(developText, masterText) {
  const master = JSON.parse(masterText);
  if (/-dev$/i.test(master.identifier)) {
    throw new Error(
      "master's modinfo.json identifier is " +
        JSON.stringify(master.identifier) +
        "; it should be the release identifier"
    );
  }
  let out = developText;
  for (const key of MASTER_IDENTITY_KEYS) {
    out = setModinfoString(out, key, master[key]);
  }
  return setModinfoString(out, "icon", masterIcon(JSON.parse(out).icon));
}

function releasePrettierIgnore(developText) {
  if (/^pa\/\*\*$/m.test(developText)) {
    return developText;
  }
  return developText.trimEnd() + "\n" + MASTER_PRETTIER_IGNORE;
}

module.exports = {
  changelogSection: changelogSection,
  compareVersions: compareVersions,
  isMinifiedOnMaster: isMinifiedOnMaster,
  masterIcon: masterIcon,
  minifyJson: minifyJson,
  releaseHeading: releaseHeading,
  releaseModinfo: releaseModinfo,
  releasePrettierIgnore: releasePrettierIgnore,
};
