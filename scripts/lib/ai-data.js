"use strict";
const fs = require("node:fs");
const path = require("node:path");
const util = require("node:util");

const REPO = path.resolve(__dirname, "..", "..");
const REPO_AI = path.join(REPO, "pa", "ai");
const BUILD_DIRS = ["factory_builds", "fabber_builds"];
const PENCHANT_PREFIXES = ["Penchant"];

function readJson(file) {
  const text = fs.readFileSync(file, "utf8");
  return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
}

// A Windows checkout has CRLF in the working tree (.gitattributes text=auto).
function readText(file) {
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

function listJson(dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const out = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      out.push(...listJson(full));
    } else if (item.name.endsWith(".json")) {
      out.push(full);
    }
  }
  return out.sort(compareText);
}

// Code-unit order, as Array.prototype.sort uses by default.
function compareText(a, b) {
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}

function rel(root, file) {
  return path.relative(root, file).split(path.sep).join("/");
}

// The game mounts pa_ex1/ over pa/, so a TITANS file replaces the classic one.
function stockAiFiles(media) {
  const files = {};
  for (const tree of ["pa", "pa_ex1"]) {
    const root = path.join(media, tree, "ai");
    for (const file of listJson(root)) {
      files[rel(root, file)] = file;
    }
  }
  return files;
}

function aiFiles(root) {
  const files = {};
  for (const file of listJson(root)) {
    files[rel(root, file)] = file;
  }
  return files;
}

function buildEntries(files, dirs) {
  const wanted = dirs || BUILD_DIRS;
  const out = [];
  for (const [name, file] of Object.entries(files)) {
    if (!wanted.includes(name.split("/")[0])) {
      continue;
    }
    for (const entry of readJson(file).build_list || []) {
      out.push({ file: name, entry: entry });
    }
  }
  return out;
}

function unitMap(files) {
  const map = {};
  for (const [name, file] of Object.entries(files)) {
    if (name.startsWith("unit_maps/")) {
      Object.assign(map, readJson(file).unit_map);
    }
  }
  return map;
}

function gate(tag, value) {
  return { test_type: "HasPersonalityTag", string0: tag, boolean: value };
}

function isGate(condition, tag) {
  return (
    condition.test_type === "HasPersonalityTag" &&
    (tag === undefined || condition.string0 === tag)
  );
}

// Suppressors stop a tier of default builds (PenchantT1Bot ...); PenchantAI only swaps
// an entry for Penchant's own version of it.
function isSuppressor(tag) {
  return /^PenchantT\d/.test(tag);
}

function isPenchantGate(condition) {
  return (
    isGate(condition) &&
    PENCHANT_PREFIXES.some(function (prefix) {
      return condition.string0.startsWith(prefix);
    })
  );
}

// A gate map value is one tag or a list of tags.
function tagList(value) {
  return Array.isArray(value) ? value : [value];
}

// A source fix replaces fields of a named entry in a faction source file: a change the
// faction has taken but not yet released. A fix whose entry is missing, or that the
// source already matches, fails the run, so the re-sync to that release drops it.
function sourceJson(faction, sourceDir, file) {
  const json = readJson(path.join(sourceDir, "pa", "ai", file));
  const fixes = (faction.sourceFixes || {})[file] || {};
  for (const [name, fields] of Object.entries(fixes)) {
    const entry = json.build_list.find((e) => e.name === name);
    if (!entry) {
      throw new Error(file + ": source fix for missing entry " + name);
    }
    const keys = Object.keys(fields);
    if (keys.every((k) => util.isDeepStrictEqual(entry[k], fields[k]))) {
      throw new Error(file + ": the source already has the fix for " + name);
    }
    Object.assign(entry, clone(fields));
  }
  return json;
}

function sourceEntries(faction, sourceDir) {
  const files = Object.keys(aiFiles(path.join(sourceDir, "pa", "ai")));
  for (const file of Object.keys(faction.sourceFixes || {})) {
    if (!files.includes(file)) {
      throw new Error("source fix for missing file " + file);
    }
  }
  const out = [];
  for (const file of files.filter((f) =>
    BUILD_DIRS.includes(f.split("/")[0])
  )) {
    for (const entry of sourceJson(faction, sourceDir, file).build_list || []) {
      out.push({ file: file, entry: entry });
    }
  }
  return out;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function withGate(entry, tags, value) {
  const copy = clone(entry);
  const gates = tagList(tags).map((tag) => gate(tag, value));
  copy.build_conditions = copy.build_conditions.map(function (group) {
    return gates.concat(group);
  });
  return copy;
}

async function format(file, data) {
  const prettier = require("prettier");
  const options = (await prettier.resolveConfig(file)) || {};
  return prettier.format(JSON.stringify(data), {
    ...options,
    filepath: file,
  });
}

// Why the file on disk is not what would be written, or null when it is.
async function drift(file, content) {
  if (!fs.existsSync(file)) {
    return "missing";
  }
  if (!util.isDeepStrictEqual(readJson(file), content)) {
    return "differs";
  }
  if (readText(file) !== (await format(file, content))) {
    return "format";
  }
  return null;
}

async function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await format(file, data));
}

// files maps a path under pa/ai/ to its content. Writes them all, or with write false
// returns one "<reason> pa/ai/<path>" line per file on disk that differs.
async function syncFiles(files, write) {
  const entries = Object.entries(files);
  const targets = entries.map(([file]) => path.join(REPO_AI, file));
  if (write) {
    await Promise.all(
      entries.map(([, content], i) => writeJson(targets[i], content))
    );
    return [];
  }
  const reasons = await Promise.all(
    entries.map(([, content], i) => drift(targets[i], content))
  );
  return entries
    .map(([file], i) => (reasons[i] ? reasons[i] + " pa/ai/" + file : null))
    .filter(Boolean);
}

// Each root plays the part of /pa/: a faction's pa/ folder, then pa_ex1/ over pa/.
function specRoots(media, factionRoot) {
  const roots = [];
  if (factionRoot) {
    roots.push(path.join(factionRoot, "pa"));
  }
  roots.push(path.join(media, "pa_ex1"), path.join(media, "pa"));
  return roots;
}

function resolveSpec(roots, specPath, seen) {
  const visited = seen || new Set();
  if (!specPath || visited.has(specPath)) {
    return {};
  }
  visited.add(specPath);
  const inner = specPath.replace(/^\/pa\//, "");
  for (const root of roots) {
    const file = path.join(root, inner);
    if (fs.existsSync(file)) {
      const spec = readJson(file);
      const base = resolveSpec(roots, spec.base_spec, visited);
      return { ...base, ...spec };
    }
  }
  return {};
}

function unitInfo(roots, map, key) {
  const value = map[key];
  if (!value || !value.spec_id) {
    return null;
  }
  const spec = resolveSpec(roots, value.spec_id);
  return {
    spec: value.spec_id,
    name: String(spec.display_name || "").replace(/^!LOC:/, ""),
    types: (spec.unit_types || []).map(function (t) {
      return t.replace(/^UNITTYPE_/, "");
    }),
    buildable: spec.buildable_types || "",
  };
}

function parseArgs(argv, flags) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      if (flags && flags.includes(key)) {
        out[key] = argv[++i];
      } else {
        out[key] = true;
      }
    } else {
      out._.push(arg);
    }
  }
  return out;
}

function loadFaction(name) {
  const file = path.join(__dirname, "..", "factions", name + ".js");
  if (!fs.existsSync(file)) {
    throw new Error("no faction config scripts/factions/" + name + ".js");
  }
  return require(file);
}

module.exports = {
  REPO: REPO,
  REPO_AI: REPO_AI,
  aiFiles: aiFiles,
  buildEntries: buildEntries,
  clone: clone,
  compareText: compareText,
  drift: drift,
  gate: gate,
  isGate: isGate,
  isPenchantGate: isPenchantGate,
  isSuppressor: isSuppressor,
  listJson: listJson,
  loadFaction: loadFaction,
  parseArgs: parseArgs,
  readJson: readJson,
  readText: readText,
  resolveSpec: resolveSpec,
  rel: rel,
  sourceEntries: sourceEntries,
  sourceJson: sourceJson,
  specRoots: specRoots,
  stockAiFiles: stockAiFiles,
  tagList: tagList,
  syncFiles: syncFiles,
  unitInfo: unitInfo,
  unitMap: unitMap,
  withGate: withGate,
  format: format,
  writeJson: writeJson,
};
