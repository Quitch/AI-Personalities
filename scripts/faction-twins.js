"use strict";
// node scripts/faction-twins.js --write|--check <faction> <source dir> --media <PA media dir>
// Generates pa/ai/*_builds/penchants/<faction>/ from the MLA penchant files, the faction's
// build files, and scripts/factions/<faction>.js, plus pa/ai/unit_maps/penchant_<faction>.json
// when the config's unitMap names units (otherwise --write removes that file).
// Each twin of a penchant entry is gated "<behaviour tag> true". A factory that a
// personality's suppressors empty and no twin refills gets the faction's own combat entries
// back under the behaviour tag. A personality the config lists as unsupported gets no
// themed twins; every entry its suppressors gate comes back unchanged under its behaviour
// tag, so it plays as the faction's own AI. --check regenerates in memory and reports drift.
const fs = require("node:fs");
const path = require("node:path");
const data = require("./lib/ai-data.js");
const pairing = require("./lib/pairing.js");
const penchants = require("./lib/penchants.js");
const personalities = require("./lib/personalities.js");
const twins = require("./lib/twins.js");
const unitTypes = require("./lib/unit-types.js");

const NAME_SUFFIXES = twins.SUFFIXES.concat("AA");

function kind(file) {
  return file.split("/")[0];
}

function prefixOf(name) {
  return name.split(" - ")[0];
}

function baseName(name) {
  return name.slice(prefixOf(name).length + 3);
}

function behaviourTags(mla, personality) {
  return personality.tags.filter((t) => Object.hasOwn(mla, t));
}

// The behaviour tags of the config's unsupported personalities. A supported personality
// that shared one would lose its twins, so that fails the run.
function unsupportedTags(faction, mla) {
  const all = personalities.personalities();
  const listed = faction.unsupported || [];
  const tags = new Set();
  for (const key of listed) {
    if (!all[key]) {
      throw new Error("unsupported personality " + key + " not found");
    }
    const own = behaviourTags(mla, all[key]);
    if (!own.length) {
      throw new Error(
        "unsupported personality " + key + " has no behaviour tag"
      );
    }
    own.forEach((t) => tags.add(t));
  }
  for (const p of Object.values(all)) {
    const shared = behaviourTags(mla, p).filter((t) => tags.has(t));
    if (!listed.includes(p.key) && shared.length) {
      throw new Error(
        p.key + " shares unsupported tag(s) " + shared.join(", ")
      );
    }
  }
  return tags;
}

function context(faction, sourceDir, media) {
  const sourceAi = data.aiFiles(path.join(sourceDir, "pa", "ai"));
  const paired = pairing.pairUnits(faction, sourceDir, media).units;
  const names = {};
  for (const [stockKey, unit] of Object.entries(paired)) {
    if (unit.faction.length) {
      names[stockKey] = unit.faction[0];
    }
  }
  const map = {
    ...(faction.stockUnits ? data.unitMap(data.stockAiFiles(media)) : {}),
    ...data.unitMap(sourceAi),
    ...faction.unitMap,
  };
  const catalogue = unitTypes.catalogue(media, sourceDir);
  const mla = penchants.mlaPenchants();
  return {
    faction: faction,
    sourceDir: sourceDir,
    own: data.buildEntries(sourceAi),
    stock: data.buildEntries(data.stockAiFiles(media)),
    paired: paired,
    names: names,
    builders: { ...names, ...faction.builders },
    canBuild: function (builder, unit) {
      return unitTypes.canBuild(map, catalogue, builder, unit);
    },
    cannon: faction.builders.UnitCannon,
    mla: mla,
    unsupported: unsupportedTags(faction, mla),
    files: {},
    log: [],
    made: [],
    named: new Set(),
  };
}

// A condition fix renames the unit types of a twin's counts (`types`), where the faction
// types its unit unlike the stock unit, and inserts tests (`add`) before the placement
// test in every group, where the faction's own entry lacks a cap stock has. A type that
// renames nothing fails the run, so a re-sync cannot drop a fix silently.
function fixConditions(entry, fix) {
  const types = fix.types || {};
  const renamed = new Set();
  for (const group of entry.build_conditions) {
    for (const condition of group) {
      for (const field of ["unit_type_string0", "unit_type_string1"]) {
        if (Object.hasOwn(types, condition[field])) {
          renamed.add(condition[field]);
          condition[field] = types[condition[field]];
        }
      }
    }
    const at = group.findIndex((c) => c.test_type === "CanFindPlaceToBuild");
    group.splice(at < 0 ? group.length : at, 0, ...data.clone(fix.add || []));
  }
  const unused = Object.keys(types).filter((t) => !renamed.has(t));
  if (unused.length) {
    throw new Error(
      "condition fix for " +
        entry.name +
        " renamed nothing: " +
        unused.join(", ")
    );
  }
}

function add(ctx, file, entry, mode, report, tag) {
  const key = entry.name;
  Object.assign(entry, (ctx.faction.overrides || {})[key]);
  const fix = (ctx.faction.conditionFixes || {})[key];
  if (fix) {
    fixConditions(entry, fix);
    report.push("condition fix");
  }
  ctx.named.add(key);
  const target = file.replace(
    "/penchants/",
    "/penchants/" + ctx.faction.dir + "/"
  );
  ctx.files[target] = ctx.files[target] || [];
  ctx.files[target].push(entry);
  ctx.made.push({ tag: tag, entry: entry });
  const notes = report.length ? " " + report.join("; ") : "";
  ctx.log.push(target + ": " + entry.name + " [" + mode + "]" + notes);
}

function unitsFor(ctx, tag, stockKey) {
  const per = (ctx.faction.personalityUnits || {})[tag] || {};
  if (Object.hasOwn(per, stockKey)) {
    return per[stockKey];
  }
  return ctx.paired[stockKey] ? ctx.paired[stockKey].faction : [];
}

function twinName(ctx, namePrefix, penchantName, mode, base) {
  const own = namePrefix
    ? penchantName.slice(namePrefix.length + 3)
    : penchantName;
  const parts = own.split(" - ").filter((part) => part !== "UC");
  let label = ctx.faction.entryPrefix + parts.join(" - ");
  if (mode.startsWith("delta")) {
    const have = base.entry.name.split(" - ");
    const missing = parts.filter(
      (part) => NAME_SUFFIXES.includes(part) && !have.includes(part)
    );
    label = [base.entry.name].concat(missing).join(" - ");
  }
  return (namePrefix ? namePrefix + " - " : "") + label;
}

function stockSource(ctx, name, entry, file) {
  const list = ctx.stock.filter(
    (s) => s.entry.name === name && kind(s.file) === kind(file)
  );
  return list.find((s) => s.entry.to_build === entry.to_build) || list[0];
}

// The faction entry mirrors the stock entry when the names pair or the conditions match.
// A faction with alwaysDelta starts every twin that has a stock source from its own entry,
// which keeps tests only the faction's entries carry (Bugs' research tokens).
function mirrors(ctx, base, source) {
  if (!base || !source) {
    return false;
  }
  if (
    ctx.faction.alwaysDelta ||
    base.entry.name === ctx.faction.entryPrefix + source.entry.name
  ) {
    return true;
  }
  const score = pairing.similarity(
    pairing.signature(base.entry),
    pairing.signature(source.entry)
  );
  return score >= twins.DELTA_THRESHOLD;
}

function twinOf(ctx, tag, penchant, file, unit, sourceName, namePrefix) {
  const isCannon = penchant.builders.every((b) => b === "UnitCannon");
  if (isCannon && !(ctx.cannon && ctx.canBuild(ctx.cannon, unit))) {
    const why = ctx.cannon ? ctx.cannon + " cannot build it" : "no unit cannon";
    ctx.log.push(
      file + ": " + penchant.name + " -> " + unit + " skipped: " + why
    );
    return null;
  }
  const candidates = ctx.own.filter(
    (o) =>
      o.entry.to_build === unit &&
      kind(o.file) === kind(file) &&
      o.entry.builders.includes(ctx.cannon) === isCannon
  );
  const base = twins.chooseBase(candidates, penchant.name);
  const source = stockSource(ctx, sourceName, penchant, file);
  const clean = twins.stripGate(penchant, tag);
  const tctx = {
    builders: ctx.builders,
    canBuild: ctx.canBuild,
    translate: twins.makeTranslator(ctx.names, penchant.to_build, unit),
  };
  let result;
  let mode;
  if (mirrors(ctx, base, source)) {
    result = twins.applyDelta(base.entry, source.entry, clean, tctx);
    mode = "delta from " + base.entry.name;
  } else {
    result = twins.translateEntry(clean, unit, base && base.entry, tctx);
    if (isCannon && !base) {
      result.twin.builders = [ctx.cannon];
    }
    mode = "translated" + (base ? ", builders from " + base.entry.name : "");
  }
  const twin = data.withGate(result.twin, tag, true);
  twin.name =
    twinName(ctx, namePrefix, penchant.name, mode, base) +
    (isCannon ? " - UC" : "");
  return { twin: twin, mode: mode, report: result.report };
}

function penchantTwins(ctx) {
  for (const [tag, list] of Object.entries(ctx.mla)) {
    if (ctx.unsupported.has(tag)) {
      ctx.log.push(tag + ": unsupported on " + ctx.faction.name + ", no twins");
      continue;
    }
    for (const item of list) {
      const units = unitsFor(ctx, tag, item.entry.to_build) || [];
      if (!units.length) {
        ctx.log.push(
          item.file +
            ": " +
            item.entry.name +
            " has no " +
            ctx.faction.name +
            " unit"
        );
      }
      for (const unit of units) {
        const name = item.entry.name;
        const result = twinOf(
          ctx,
          tag,
          item.entry,
          item.file,
          unit,
          baseName(name),
          prefixOf(name)
        );
        if (result) {
          add(ctx, item.file, result.twin, result.mode, result.report, tag);
        }
      }
    }
  }
}

function extraTwins(ctx) {
  for (const extra of ctx.faction.extraTwins || []) {
    const item = (ctx.mla[extra.tag] || []).find(
      (i) => i.entry.name === extra.like
    );
    const base = ctx.own.find((o) => o.entry.name === extra.entry);
    if (ctx.unsupported.has(extra.tag)) {
      throw new Error(
        "extra twin " + extra.entry + " under unsupported " + extra.tag
      );
    }
    if (!item || !base) {
      throw new Error(
        "extra twin " + extra.entry + " / " + extra.like + " not found"
      );
    }
    const name = item.entry.name;
    const source = stockSource(ctx, baseName(name), item.entry, item.file);
    const result = twins.applyDelta(
      base.entry,
      source.entry,
      twins.stripGate(item.entry, extra.tag),
      {
        builders: ctx.builders,
        canBuild: ctx.canBuild,
        translate: twins.makeTranslator(
          ctx.names,
          item.entry.to_build,
          base.entry.to_build
        ),
      }
    );
    const twin = data.withGate(result.twin, extra.tag, true);
    twin.name = prefixOf(name) + " - " + base.entry.name;
    const mode = "aligned like " + extra.like;
    add(ctx, item.file, twin, mode, result.report, extra.tag);
  }
}

function suppressorTwins(ctx) {
  for (const spec of ctx.faction.suppressorTwins || []) {
    const shadow = data.readJson(path.join(data.REPO_AI, spec.file));
    const penchant = shadow.build_list.find((e) => e.name === spec.entry);
    if (!penchant) {
      throw new Error("suppressor twin " + spec.entry + " not found");
    }
    const out = spec.out || "suppressors.json";
    const target = kind(spec.file) + "/penchants/" + out;
    for (const unit of unitsFor(ctx, spec.tag, penchant.to_build)) {
      const prefix = spec.prefix || null;
      const args = [spec.tag, penchant, spec.file, unit, spec.stock, prefix];
      const result = twinOf(ctx, ...args);
      if (result) {
        add(ctx, target, result.twin, result.mode, result.report, spec.tag);
      }
    }
  }
}

function suppressedCopies(ctx) {
  for (const spec of ctx.faction.suppressedCopies || []) {
    const source = path.join(ctx.sourceDir, "pa", "ai", spec.file);
    const entry = data
      .readJson(source)
      .build_list.find((e) => e.name === spec.entry);
    if (!entry) {
      throw new Error("suppressed copy " + spec.entry + " not found");
    }
    const gated = (ctx.faction.shadows[spec.file] || {})[spec.entry];
    if (!gated || !data.tagList(gated).includes(spec.tag)) {
      throw new Error(
        "suppressed copy " + spec.entry + " is not gated " + spec.tag
      );
    }
    const twin = data.withGate(entry, spec.tag, true);
    Object.assign(twin, spec.set);
    twin.name = "Penchant - " + entry.name;
    const target = kind(spec.file) + "/penchants/suppressors.json";
    add(ctx, target, twin, "copy under " + spec.tag, [], spec.tag);
  }
}

function gatedEntries(ctx) {
  const gated = [];
  for (const [file, gates] of Object.entries(ctx.faction.shadows)) {
    const source = path.join(ctx.sourceDir, "pa", "ai", file);
    for (const entry of data.readJson(source).build_list) {
      if (Object.hasOwn(gates, entry.name)) {
        const tags = data.tagList(gates[entry.name]);
        gated.push({ file: file, entry: entry, tags: tags });
      }
    }
  }
  return gated;
}

function byBuilder(entries) {
  const out = {};
  for (const g of entries) {
    for (const b of g.entry.builders) {
      out[b] = out[b] || [];
      out[b].push(g);
    }
  }
  return out;
}

// A factory is emptied when nothing unlimited is left in it: no faction entry that the
// personality's tags leave ungated, and no twin under one of its behaviour tags (an
// anti-air swap does not refill a combat factory).
function emptied(ctx, gated, carried, behaviour, builder) {
  const refilled = ctx.made.some(
    (m) =>
      behaviour.includes(m.tag) &&
      m.entry.instance_count === -1 &&
      m.entry.builders.includes(builder)
  );
  const survivors = ctx.own.filter(function (o) {
    const g = gated.find(
      (x) => x.file === o.file && x.entry.name === o.entry.name
    );
    return (
      o.entry.builders.includes(builder) &&
      o.entry.instance_count === -1 &&
      !(g && g.tags.some((t) => carried.has(t)))
    );
  });
  return !refilled && !survivors.length;
}

function unsupportedCopies(ctx) {
  const gated = gatedEntries(ctx);
  for (const p of Object.values(personalities.personalities())) {
    const tag = behaviourTags(ctx.mla, p)[0];
    if (!ctx.unsupported.has(tag)) {
      continue;
    }
    const carried = new Set(p.tags);
    for (const g of gated) {
      if (!g.tags.some((t) => data.isSuppressor(t) && carried.has(t))) {
        continue;
      }
      const home = ctx.mla[tag].find((i) => kind(i.file) === kind(g.file));
      if (!home) {
        throw new Error(tag + " has no " + kind(g.file) + " penchant file");
      }
      const twin = data.withGate(g.entry, tag, true);
      twin.name = prefixOf(home.entry.name) + " - " + g.entry.name;
      add(ctx, home.file, twin, "copy: " + p.key + " unsupported", [], tag);
    }
  }
}

function fallbackTwins(ctx) {
  const gated = gatedEntries(ctx);
  for (const p of Object.values(personalities.personalities())) {
    const behaviour = behaviourTags(ctx.mla, p);
    const carried = new Set(p.tags);
    const tag = behaviour[0];
    const home =
      tag && ctx.mla[tag].find((i) => kind(i.file) === "factory_builds");
    if (!home || ctx.unsupported.has(tag)) {
      continue;
    }
    const removed = gated.filter(
      (g) =>
        g.tags.some((t) => data.isSuppressor(t) && carried.has(t)) &&
        kind(g.file) === "factory_builds"
    );
    for (const [builder, list] of Object.entries(byBuilder(removed))) {
      if (!emptied(ctx, gated, carried, behaviour, builder)) {
        continue;
      }
      const suffix = builder === ctx.cannon ? " - UC" : "";
      for (const g of list) {
        const twin = data.withGate(g.entry, tag, true);
        twin.name = prefixOf(home.entry.name) + " - " + g.entry.name + suffix;
        const mode = "fallback: " + builder + " has no themed unit";
        add(ctx, home.file, twin, mode, [], tag);
      }
    }
  }
}

function build(faction, sourceDir, media) {
  const ctx = context(faction, sourceDir, media);
  penchantTwins(ctx);
  extraTwins(ctx);
  suppressorTwins(ctx);
  suppressedCopies(ctx);
  unsupportedCopies(ctx);
  fallbackTwins(ctx);
  for (const name of [
    ...Object.keys(faction.overrides || {}),
    ...Object.keys(faction.conditionFixes || {}),
  ]) {
    if (!ctx.named.has(name)) {
      throw new Error("override or condition fix for unknown twin " + name);
    }
  }
  const outputs = {};
  for (const [file, entries] of Object.entries(ctx.files)) {
    outputs[file] = { build_list: entries };
  }
  if (Object.keys(faction.unitMap || {}).length) {
    outputs[unitMapFile(faction)] = { unit_map: faction.unitMap };
  }
  return { outputs: outputs, log: ctx.log };
}

function unitMapFile(faction) {
  return "unit_maps/penchant_" + faction.dir + ".json";
}

function strayFiles(faction, outputs) {
  const unitMap = path.join(data.REPO_AI, unitMapFile(faction));
  return ["factory_builds", "fabber_builds"]
    .flatMap((dir) =>
      data.listJson(path.join(data.REPO_AI, dir, "penchants", faction.dir))
    )
    .concat(fs.existsSync(unitMap) ? [unitMap] : [])
    .map((file) => data.rel(data.REPO_AI, file))
    .filter((file) => !outputs[file]);
}

async function main() {
  const args = data.parseArgs(process.argv.slice(2), ["media"]);
  const [factionName, sourceDir] = args._;
  const media = args.media || process.env.PA_MEDIA;
  if ((!args.write && !args.check) || !factionName || !sourceDir || !media) {
    console.error(
      "usage: node scripts/faction-twins.js --write|--check <faction> <source dir> --media <PA media dir>"
    );
    process.exit(64);
  }
  const faction = data.loadFaction(factionName);
  const result = build(faction, sourceDir, media);
  let drift = 0;
  for (const file of strayFiles(faction, result.outputs)) {
    console.log("stray pa/ai/" + file);
    drift++;
    if (args.write) {
      fs.rmSync(path.join(data.REPO_AI, file));
    }
  }
  const problems = await data.syncFiles(result.outputs, args.write);
  problems.forEach((line) => console.log(line));
  drift += problems.length;
  if (args.write || args.verbose) {
    result.log.forEach((line) => console.log(line));
  }
  if (args.check) {
    const label = faction.name + " " + faction.version;
    console.log(
      drift
        ? drift + " twin file(s) out of step with " + label
        : "twins match " + label
    );
    process.exitCode = drift ? 1 : 0;
  }
}

main().catch(function (e) {
  console.error(e.stack || e.message);
  process.exit(1);
});
