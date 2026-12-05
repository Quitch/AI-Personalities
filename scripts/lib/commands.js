"use strict";
// Process runners for scripts/release-master.js. Every argument list is built from
// constants and git's own output, except a ref named on the command line, which reaches
// git only through revParse.
const { spawnSync } = require("node:child_process");
const { REPO } = require("./ai-data.js");

const withEnv = (env) => (env ? { ...process.env, ...env } : process.env);

function gitRaw(args, options = {}) {
  const result = spawnSync("git", args, {
    cwd: options.cwd || REPO,
    env: withEnv(options.env),
    input: options.input,
    maxBuffer: 512 * 1024 * 1024,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(
      "git " + args.join(" ") + " failed: " + String(result.stderr).trim()
    );
  }
  return result;
}

function git(args, options) {
  return String(gitRaw(args, options).stdout).replace(/\r?\n$/, "");
}

function revParse(ref) {
  const result = gitRaw(["rev-parse", "-q", "--verify", ref + "^{commit}"], {
    allowFailure: true,
  });
  return result.status === 0 ? String(result.stdout).trim() : null;
}

function tagExists(tag) {
  if (revParse("refs/tags/" + tag)) {
    return "locally";
  }
  const remote = git(["ls-remote", "--tags", "origin", "refs/tags/" + tag]);
  return remote ? "on origin" : null;
}

function runNode(args, options = {}) {
  console.log("\n> node " + args.join(" "));
  const result = spawnSync(process.execPath, args, {
    cwd: options.cwd || REPO,
    env: withEnv(options.env),
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error("node " + args.join(" ") + " failed");
  }
}

module.exports = {
  git: git,
  gitRaw: gitRaw,
  revParse: revParse,
  runNode: runNode,
  tagExists: tagExists,
};
