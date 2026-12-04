"use strict";
const fs = require("fs");
const path = require("path");
const util = require("util");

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
  return out.sort();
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

function isPenchantGate(condition) {
  return (
    isGate(condition) &&
    PENCHANT_PREFIXES.some(function (prefix) {
      return condition.string0.startsWith(prefix);
    })
  );
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function withGate(entry, tag, value) {
  const copy = clone(entry);
  copy.build_conditions = copy.build_conditions.map(function (group) {
    return [gate(tag, value)].concat(group);
  });
  return copy;
}

function gatesOf(entry) {
  const out = [];
  for (const group of entry.build_conditions || []) {
    for (const condition of group) {
      if (isGate(condition)) {
        out.push(condition.string0 + "=" + condition.boolean);
      }
    }
  }
  return Array.from(new Set(out)).sort();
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
  drift: drift,
  gate: gate,
  gatesOf: gatesOf,
  isGate: isGate,
  isPenchantGate: isPenchantGate,
  listJson: listJson,
  loadFaction: loadFaction,
  parseArgs: parseArgs,
  readJson: readJson,
  readText: readText,
  resolveSpec: resolveSpec,
  rel: rel,
  specRoots: specRoots,
  stockAiFiles: stockAiFiles,
  unitInfo: unitInfo,
  unitMap: unitMap,
  withGate: withGate,
  format: format,
  writeJson: writeJson,
};
