"use strict";

// Runs shipped scene scripts the way a PA scene does. Each context is one scene's
// global scope: a top-level var or function becomes a global, so a load guard
// works as it does in game, and lodash 3.9.3 and knockout 3.5.1 (the versions PA
// ships) are loaded into the same scope. Objects a script builds belong to the
// context's realm, so pass them through plain() before assert.deepEqual.

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const REPO_ROOT = path.resolve(__dirname, "..", "..");
const COUI_PREFIX = "coui://";

function library(name) {
  const file = require.resolve(name);
  return new vm.Script(fs.readFileSync(file, "utf8"), { filename: file });
}

const lodash = library("lodash");
const knockout = library("knockout");

function modinfo() {
  return JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "modinfo.json"), "utf8")
  );
}

function couiToFsPath(entry) {
  if (!entry.startsWith(COUI_PREFIX)) {
    throw new Error("scene-loader: not a coui:// entry: " + entry);
  }
  return path.resolve(REPO_ROOT, entry.slice(COUI_PREFIX.length));
}

// PA keeps only the first console argument per line, and so does this.
function fakeConsole() {
  const lines = { log: [], error: [], warn: [] };
  return {
    lines: lines,
    log: (first) => lines.log.push(String(first)),
    error: (first) => lines.error.push(String(first)),
    warn: (first) => lines.warn.push(String(first)),
  };
}

// `stubs` are the engine globals the test supplies (model, $, loc...). A stub
// given as undefined is left absent.
function createContext(stubs) {
  const ctx = {
    console: fakeConsole(),
    loc: (text) => text,
  };
  Object.keys(stubs || {}).forEach((name) => {
    if (stubs[name] === undefined) {
      delete ctx[name];
    } else {
      ctx[name] = stubs[name];
    }
  });
  ctx.window = ctx;
  vm.createContext(ctx);
  lodash.runInContext(ctx);
  knockout.runInContext(ctx);
  return ctx;
}

function loadFile(ctx, entry) {
  const fsPath = entry.startsWith(COUI_PREFIX)
    ? couiToFsPath(entry)
    : path.join(REPO_ROOT, entry);
  vm.runInContext(fs.readFileSync(fsPath, "utf8"), ctx, { filename: fsPath });
  return ctx;
}

// The scene's scripts in modinfo.json order. Stylesheets are skipped.
function loadScene(ctx, scene) {
  const files = modinfo().scenes[scene];
  if (!files) {
    throw new Error("scene-loader: modinfo.json has no scene " + scene);
  }
  files
    .filter((entry) => entry.endsWith(".js"))
    .forEach((entry) => loadFile(ctx, entry));
  return ctx;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

// The reverse of plain(): a copy built in the context's realm, as scene code builds it.
function inContext(ctx, value) {
  return vm.runInContext("JSON", ctx).parse(JSON.stringify(value));
}

module.exports = {
  REPO_ROOT,
  createContext,
  fakeConsole,
  inContext,
  loadFile,
  loadScene,
  modinfo,
  plain,
};
