#!/usr/bin/env node
/**
 * Unit tests for the brew stages shown on the dial.
 * ------------------------------------------------------------------
 * While a shot runs, the dial names the stage it is in (Bloom, Pour,
 * Drawdown, …). The stage boundaries are computed from three numbers the
 * user can change at any time — brew time, bloom time and the profile —
 * so the arithmetic has to hold for every combination the dial allows,
 * not just the defaults: a 5-second brew with a 25-second bloom must
 * still produce stages that are in order and add up to the brew.
 *
 * The module is TypeScript (src/lib/brewStages.ts) and is compiled with
 * the esbuild that is already a Vite dependency, like the other tests.
 *
 * Run:  node scripts/test-brew-stages.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Compile the two modules to temporary ESM files so Node can import them.
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brew-master-stages-'));

async function load(relPath) {
  const outFile = path.join(outDir, `${path.basename(relPath, '.ts')}.mjs`);
  await build({
    entryPoints: [path.join(ROOT, relPath)],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
  return import(pathToFileURL(outFile).href);
}

const { getBrewStages, stageIndexAt, DEFAULT_FINAL_STAGE_AT } = await load('src/lib/brewStages.ts');
const { BREW_PROFILES } = await load('src/data/kissaData.ts');

fs.rmSync(outDir, { recursive: true, force: true });

/* ------------------------------------------------------------- harness */

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  ✗ ${name}`);
    console.error(`    ${err && err.message ? err.message : err}`);
  }
}

const MODES = ['espresso', 'lever', 'pourover', 'matcha', 'syphon', 'steam'];

/** Stages must start at 0, touch each other, and end with the brew. */
function assertTimeline(stages, total, context) {
  assert.ok(stages.length >= 1 && stages.length <= 3, `${context}: 1 to 3 stages, got ${stages.length}`);
  assert.equal(stages[0].startSec, 0, `${context}: first stage starts at 0`);
  assert.equal(stages[stages.length - 1].endSec, total, `${context}: last stage ends with the brew`);
  stages.forEach((stage, i) => {
    assert.ok(stage.endSec > stage.startSec, `${context}: stage ${i} has a positive length`);
    if (i > 0) assert.equal(stage.startSec, stages[i - 1].endSec, `${context}: stage ${i} follows stage ${i - 1}`);
    assert.ok(stage.jp.length > 0 && stage.en.length > 0, `${context}: stage ${i} has both labels`);
  });
}

/* --------------------------------------------------------------- tests */

test('every brew method has three named stages', () => {
  for (const mode of MODES) {
    const stages = getBrewStages(mode, 30, 8, 0.8);
    assert.equal(stages.length, 3, `${mode}: three stages`);
    assert.equal(new Set(stages.map((s) => s.en)).size, 3, `${mode}: three different names`);
  }
});

test('the first stage lasts for the bloom time set on the dial', () => {
  const stages = getBrewStages('espresso', 28, 7, 0.72);
  assert.deepEqual(
    stages.map((s) => [s.en, s.startSec, s.endSec]),
    [['Pre-Infusion', 0, 7], ['Extraction', 7, 20], ['Finish', 20, 28]],
  );
});

test('every shipped profile splits into three stages at its second landmark', () => {
  assert.ok(BREW_PROFILES.length >= 6, 'profiles are loaded');
  for (const profile of BREW_PROFILES) {
    const landmark = profile.points[profile.highlights[1].tIdx];
    assert.ok(landmark, `${profile.id}: the second landmark points at a curve point`);
    const total = profile.targetTimeSec;
    const stages = getBrewStages(profile.audioMode, total, profile.bloomSec, landmark.t);
    assertTimeline(stages, total, profile.id);
    assert.equal(stages.length, 3, `${profile.id}: three stages`);
    assert.equal(stages[0].endSec, profile.bloomSec, `${profile.id}: first stage is the bloom time`);
    assert.ok(
      Math.abs(stages[2].startSec - total * landmark.t) <= 0.5,
      `${profile.id}: last stage starts at the landmark (${stages[2].startSec}s vs ${total * landmark.t}s)`,
    );
  }
});

test('every combination the dial allows gives a valid timeline', () => {
  // Brew time 5–90 s and bloom 0–25 s are the limits enforced in App.tsx.
  for (const mode of MODES) {
    for (let total = 5; total <= 90; total += 1) {
      for (let bloom = 0; bloom <= 25; bloom += 1) {
        for (const at of [0.7, 0.72, 0.75, 0.8, 0.84, 0.85]) {
          assertTimeline(getBrewStages(mode, total, bloom, at), total, `${mode} ${total}s bloom ${bloom}s at ${at}`);
        }
      }
    }
  }
});

test('a bloom time of zero drops the first stage', () => {
  const stages = getBrewStages('pourover', 45, 0, 0.84);
  assert.deepEqual(stages.map((s) => s.en), ['Pour', 'Drawdown']);
  assert.equal(stages[0].startSec, 0);
});

test('the first stage never takes more than half of the brew', () => {
  const stages = getBrewStages('pourover', 10, 25, 0.84);
  assert.equal(stages[0].endSec, 5);
  assertTimeline(stages, 10, '10s brew, 25s bloom');
});

test('the shortest brew still has stages in order', () => {
  const stages = getBrewStages('espresso', 5, 7, 0.72);
  assert.deepEqual(stages.map((s) => [s.startSec, s.endSec]), [[0, 2], [2, 4], [4, 5]]);
});

test('a missing or out-of-range landmark falls back to a sane split', () => {
  const fallback = getBrewStages('syphon', 50, 10);
  assert.equal(fallback[2].startSec, Math.round(50 * DEFAULT_FINAL_STAGE_AT));
  assert.equal(getBrewStages('syphon', 50, 10, Number.NaN)[2].startSec, fallback[2].startSec);
  assert.equal(getBrewStages('syphon', 50, 10, 0.1)[2].startSec, 25, 'clamped up to half of the brew');
  assert.equal(getBrewStages('syphon', 50, 10, 4)[2].startSec, 48, 'clamped below the end');
});

test('non-finite inputs do not throw', () => {
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -3]) {
    assert.ok(getBrewStages('matcha', bad, bad, bad).length >= 1);
  }
  assert.ok(getBrewStages('unknown-mode', 30, 8).length === 3, 'an unknown method uses the default labels');
});

test('the running stage changes exactly on its first second', () => {
  const stages = getBrewStages('espresso', 28, 7, 0.72);
  assert.equal(stageIndexAt(stages, 0), 0);
  assert.equal(stageIndexAt(stages, 6), 0);
  assert.equal(stageIndexAt(stages, 7), 1);
  assert.equal(stageIndexAt(stages, 19), 1);
  assert.equal(stageIndexAt(stages, 20), 2);
  assert.equal(stageIndexAt(stages, 28), 2);
  assert.equal(stageIndexAt(stages, 400), 2, 'past the end stays on the last stage');
  assert.equal(stageIndexAt([], 3), 0, 'no stages is not an error');
});

/* ------------------------------------------------------------- summary */

console.log(`\n[brew-stages] ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
