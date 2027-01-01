"use strict";
// node scripts/release-master.js [--drop-master-commits=<sha>[,<sha>]]
// Builds the next master commit from develop's committed tree (every pa/**/*.json
// minified, master's identifier, display name, and icon in modinfo.json, and pa/** in
// .prettierignore), checks it, and moves the local master branch to it. Pushes nothing,
// and never reads or writes the working tree, which is the live -dev mod folder.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { REPO } = require("./lib/ai-data.js");
const {
  git,
  gitRaw,
  revParse,
  runNode,
  tagExists,
} = require("./lib/commands.js");
const {
  changelogSection,
  compareVersions,
  isMinifiedOnMaster,
  minifyJson,
  releaseHeading,
  releaseModinfo,
  releasePrettierIgnore,
} = require("./lib/release.js");

const DEVELOP = "refs/heads/develop";
const ORIGIN_DEVELOP = "refs/remotes/origin/develop";
const MASTER = "refs/heads/master";
const ORIGIN_MASTER = "refs/remotes/origin/master";
const DROP_FLAG = "--drop-master-commits";

const show = (commit, file) => git(["cat-file", "blob", commit + ":" + file]);
const short = (commit) => commit.slice(0, 8);
const oneline = (shas) => git(["log", "--no-walk", "--oneline", ...shas]);

function droppedCommits(argv) {
  const dropped = [];
  for (const arg of argv) {
    if (!arg.startsWith(DROP_FLAG + "=")) {
      throw new Error(
        "unknown argument " +
          JSON.stringify(arg) +
          "; the only option is " +
          DROP_FLAG +
          "=<sha>[,<sha>]"
      );
    }
    for (const ref of arg.slice(DROP_FLAG.length + 1).split(",")) {
      const sha = ref && revParse(ref);
      if (!sha) {
        throw new Error(
          DROP_FLAG + ": " + JSON.stringify(ref) + " is not a commit"
        );
      }
      dropped.push(sha);
    }
  }
  return dropped;
}

// master is rebuilt from develop alone, so a commit made straight to master since its
// last release tag is lost unless develop has the same patch.
function checkMasterOnlyCommits(develop, originMaster, dropped) {
  const lastTag = gitRaw(
    ["describe", "--tags", "--abbrev=0", "--match", "v[0-9]*", originMaster],
    { allowFailure: true }
  );
  const since =
    lastTag.status === 0 ? ["^" + String(lastTag.stdout).trim()] : [];
  const masterOnly = git([
    "rev-list",
    "--no-merges",
    "--cherry-pick",
    "--right-only",
    develop + "..." + originMaster,
    ...since,
  ]);
  const shas = masterOnly ? masterOnly.split("\n") : [];
  const stray = dropped.filter((sha) => !shas.includes(sha));
  if (stray.length) {
    throw new Error(
      DROP_FLAG +
        " names " +
        stray.map(short).join(", ") +
        ", which master does not have since its last release, or which develop" +
        " already has"
    );
  }
  const kept = shas.filter((sha) => !dropped.includes(sha));
  if (kept.length) {
    throw new Error(
      "master has commits develop does not, which this release would drop:\n" +
        oneline(kept) +
        "\nCherry-pick each one to develop and push it, then run this again. Once a" +
        " change has reached develop another way, name its commit: " +
        DROP_FLAG +
        "=<sha>[,<sha>]. Do not merge master into develop: it would bring the" +
        " minified data with it."
    );
  }
  if (dropped.length) {
    console.warn(
      "\nrelease-master: dropping master-only commits:\n" + oneline(dropped)
    );
  }
}

function preflight(argv) {
  git(["fetch", "--tags", "origin"]);
  const dropped = droppedCommits(argv);

  const develop = revParse(DEVELOP);
  if (!develop) {
    throw new Error("there is no local develop branch");
  }
  if (develop !== revParse(ORIGIN_DEVELOP)) {
    throw new Error(
      "develop and origin/develop differ; push or pull develop first, so master is" +
        " built from the develop everyone has"
    );
  }
  const originMaster = revParse(ORIGIN_MASTER);
  if (!originMaster) {
    throw new Error("there is no origin/master");
  }
  const localMaster = revParse(MASTER);
  if (localMaster && localMaster !== originMaster) {
    throw new Error(
      "local master (" +
        short(localMaster) +
        ") is not origin/master (" +
        short(originMaster) +
        "); reset it to origin/master or delete it, then run this again"
    );
  }
  if (
    /^branch refs\/heads\/master$/m.test(
      git(["worktree", "list", "--porcelain"])
    )
  ) {
    throw new Error(
      "master is checked out in a worktree; switch that worktree away from master first"
    );
  }

  const changelog = show(develop, "CHANGELOG.md");
  const heading = releaseHeading(changelog);
  const tag = "v" + heading.version;
  const developModinfo = JSON.parse(show(develop, "modinfo.json"));
  if (developModinfo.version !== heading.version) {
    throw new Error(
      "develop's modinfo.json is version " +
        developModinfo.version +
        " but CHANGELOG.md's first heading is " +
        tag +
        "; commit the release prep to develop first"
    );
  }
  if (developModinfo.date !== heading.date) {
    throw new Error(
      "develop's modinfo.json is dated " +
        developModinfo.date +
        " but CHANGELOG.md's " +
        tag +
        " heading is dated " +
        heading.date +
        "; make them agree in the release prep"
    );
  }
  const masterModinfo = show(originMaster, "modinfo.json");
  const masterVersion = JSON.parse(masterModinfo).version;
  const order = compareVersions(heading.version, masterVersion);
  if (order === 0) {
    throw new Error("master is already at " + tag);
  }
  if (order < 0) {
    throw new Error(
      tag +
        " is lower than master's version " +
        masterVersion +
        "; pick a higher version"
    );
  }
  const tagged = tagExists(tag);
  if (tagged) {
    throw new Error(
      tag + " is already tagged " + tagged + "; pick a new version"
    );
  }

  checkMasterOnlyCommits(develop, originMaster, dropped);

  return {
    changelog,
    develop,
    heading,
    localMaster,
    masterModinfo,
    originMaster,
    tag,
  };
}

function lsTree(commit) {
  const out = String(gitRaw(["ls-tree", "-r", "-z", commit]).stdout);
  return out
    .split("\0")
    .filter(Boolean)
    .map((record) => {
      const tab = record.indexOf("\t");
      const [mode, type, oid] = record.slice(0, tab).split(" ");
      return { mode, type, oid, path: record.slice(tab + 1) };
    });
}

function readBlobs(oids) {
  const out = gitRaw(["cat-file", "--batch"], {
    input: oids.join("\n") + "\n",
  }).stdout;
  const blobs = new Map();
  let at = 0;
  while (at < out.length) {
    const headerEnd = out.indexOf(10, at);
    const [oid, type, size] = out.toString("utf8", at, headerEnd).split(" ");
    if (type !== "blob") {
      throw new Error("expected a blob for " + oid + ", got " + type);
    }
    const start = headerEnd + 1;
    blobs.set(oid, out.toString("utf8", start, start + Number(size)));
    at = start + Number(size) + 1;
  }
  return blobs;
}

function buildMasterTree(state, tmp) {
  const env = { GIT_INDEX_FILE: path.join(tmp, "index") };
  git(["read-tree", state.develop], { env });

  const entries = lsTree(state.develop).filter(
    (entry) => entry.type === "blob"
  );
  const edited = (entry) =>
    isMinifiedOnMaster(entry.path) ||
    entry.path === "modinfo.json" ||
    entry.path === ".prettierignore";
  const blobs = readBlobs(entries.filter(edited).map((entry) => entry.oid));

  const writes = [];
  let minified = 0;
  for (const entry of entries) {
    if (isMinifiedOnMaster(entry.path)) {
      writes.push({
        entry,
        text: minifyJson(blobs.get(entry.oid), entry.path),
      });
      minified++;
    } else if (entry.path === "modinfo.json") {
      writes.push({
        entry,
        text: releaseModinfo(blobs.get(entry.oid), state.masterModinfo),
      });
    } else if (entry.path === ".prettierignore") {
      writes.push({ entry, text: releasePrettierIgnore(blobs.get(entry.oid)) });
    }
  }
  if (!writes.some((write) => write.entry.path === ".prettierignore")) {
    throw new Error("develop has no .prettierignore to extend");
  }

  const files = writes.map((write, i) => {
    const file = path.join(tmp, "blob-" + i);
    fs.writeFileSync(file, write.text);
    return file;
  });
  const oids = git(["hash-object", "-w", "--no-filters", "--stdin-paths"], {
    input: files.join("\n") + "\n",
  }).split(/\r?\n/);
  const records = writes.map(
    (write, i) => write.entry.mode + " " + oids[i] + "\t" + write.entry.path
  );
  gitRaw(["update-index", "-z", "--index-info"], {
    env,
    input: records.join("\0") + "\0",
  });

  return { tree: git(["write-tree"], { env }), minified };
}

// Lint is left out: master's JavaScript is develop's, byte for byte.
function verifyMaster(commit, tmp) {
  const dir = path.join(tmp, "master");
  git(["worktree", "add", "--detach", dir, commit]);
  try {
    runNode(
      [
        path.join(REPO, "node_modules", "prettier", "bin", "prettier.cjs"),
        "--check",
        ".",
      ],
      { cwd: dir }
    );
    // The worktree has no node_modules; the scene tests load lodash and knockout.
    runNode(["--test"], {
      cwd: dir,
      env: { NODE_PATH: path.join(REPO, "node_modules") },
    });
  } finally {
    // Can fail with "Permission denied" while another process holds the folder; the
    // temporary directory is deleted anyway and `git worktree prune` in main() tidies up.
    gitRaw(["worktree", "remove", "--force", dir], { allowFailure: true });
  }
}

function main() {
  const state = preflight(process.argv.slice(2));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "penchant-master-"));
  try {
    const built = buildMasterTree(state, tmp);
    if (built.tree === git(["rev-parse", state.originMaster + "^{tree}"])) {
      throw new Error("master already has this tree; nothing to release");
    }
    const message =
      "Release " +
      state.tag +
      "\n\nBuilt by scripts/release-master.js from develop at " +
      short(state.develop) +
      ": pa/**/*.json\nminified, with master's identifier, display name, and icon.\n";
    const commit = git(
      [
        "commit-tree",
        built.tree,
        "-p",
        state.originMaster,
        "-p",
        state.develop,
        "-F",
        "-",
      ],
      { input: message }
    );
    console.log(
      "\nrelease-master: built " +
        short(commit) +
        " (" +
        built.minified +
        " data files minified)"
    );

    verifyMaster(commit, tmp);

    git([
      "update-ref",
      "-m",
      "release-master " + state.tag,
      MASTER,
      commit,
      state.localMaster || "0".repeat(commit.length),
    ]);

    console.log("\nChanges to master outside pa/:");
    console.log(
      git([
        "diff",
        "--stat",
        state.originMaster,
        commit,
        "--",
        ".",
        ":(exclude)pa",
      ])
    );

    const notes = path.join(
      os.tmpdir(),
      "penchant-ai-" + state.tag + "-notes.md"
    );
    fs.writeFileSync(
      notes,
      changelogSection(state.changelog, state.heading.version)
    );
    console.log(
      "\nrelease-master: local master is now " +
        short(commit) +
        ". Nothing is pushed. To ship " +
        state.tag +
        ":\n\n  git push origin master\n  gh release create " +
        state.tag +
        " --target master --title " +
        state.tag +
        ' --notes-file "' +
        notes +
        '" --discussion-category Announcements\n'
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    gitRaw(["worktree", "prune"], { allowFailure: true });
  }
}

try {
  main();
} catch (error) {
  console.error("\nrelease-master: " + error.message);
  process.exitCode = 1;
}
