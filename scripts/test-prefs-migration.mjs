#!/usr/bin/env node
/**
 * Unit tests for the localStorage migration that follows the brand rename.
 * ------------------------------------------------------------------
 * The app moved its preferences from `kissa-01-prefs-v1` to
 * `brew-master-prefs-v1`. If that migration is wrong, an existing user
 * silently loses their settings, their sculpted curves and their shot log
 * — which is exactly the kind of bug nobody notices until it is too late.
 *
 * The migration lives in TypeScript (src/lib/prefsStorage.ts) so it is
 * type-checked with the rest of the app. Node 20 cannot import .ts
 * directly, so the module is compiled with the esbuild that is already a
 * Vite dependency — no new tooling, no new dependency.
 *
 * Run:  node scripts/test-prefs-migration.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src', 'lib', 'prefsStorage.ts');

// Compile the module to a temporary ESM file so Node can import it.
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brew-master-prefs-'));
const outFile = path.join(outDir, 'prefsStorage.mjs');

await build({
  entryPoints: [SRC],
  outfile: outFile,
  bundle: true,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
});

const { STORAGE_KEY, LEGACY_STORAGE_KEY, migratePrefs } =
  await import(pathToFileURL(outFile).href);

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

/** A Storage that behaves like localStorage, with injectable failures. */
class FakeStorage {
  constructor(initial = {}, opts = {}) {
    this.map = new Map(Object.entries(initial));
    this.throwOnSet = opts.throwOnSet ?? false;
    this.throwOnGet = opts.throwOnGet ?? false;
    this.throwOnRemove = opts.throwOnRemove ?? false;
    /** Simulates a browser that silently drops the write (private mode). */
    this.swallowWrites = opts.swallowWrites ?? false;
  }
  getItem(key) {
    if (this.throwOnGet) throw new DOMException('denied', 'SecurityError');
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    if (this.throwOnSet) throw new DOMException('quota', 'QuotaExceededError');
    if (this.swallowWrites) return;
    this.map.set(key, String(value));
  }
  removeItem(key) {
    if (this.throwOnRemove) throw new DOMException('denied', 'SecurityError');
    this.map.delete(key);
  }
  has(key) {
    return this.map.has(key);
  }
}

const LEGACY_PAYLOAD = JSON.stringify({
  themeId: 'sumi',
  komorebi: 'dusk',
  volume: 0.42,
  crispness: 0.7,
  roomReverb: 0.15,
  activeBeanId: 'kagoshima-01',
  customCurves: { 'nel-drip': [{ t: 0, p: 0 }, { t: 60, p: 9 }] },
  shotLogs: [{ id: 'a', date: '2026-01-01', weight: 18.2 }],
});

/* --------------------------------------------------------------- tests */

test('the current key is used when it already holds a value', () => {
  const store = new FakeStorage({ [STORAGE_KEY]: '{"volume":0.9}' });
  const res = migratePrefs(store);
  assert.equal(res.raw, '{"volume":0.9}');
  assert.equal(res.migrated, false);
  assert.equal(store.getItem(STORAGE_KEY), '{"volume":0.9}');
});

test('a fresh visitor gets nothing and nothing is written', () => {
  const store = new FakeStorage();
  const res = migratePrefs(store);
  assert.equal(res.raw, null);
  assert.equal(res.migrated, false);
  assert.equal(res.cleanedUp, false);
  assert.equal(store.map.size, 0);
});

test('a legacy user keeps their data and it moves to the new key', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD });
  const res = migratePrefs(store);

  // The data itself must survive byte for byte.
  assert.equal(res.raw, LEGACY_PAYLOAD);
  assert.equal(store.getItem(STORAGE_KEY), LEGACY_PAYLOAD);
  assert.equal(res.migrated, true);
});

test('the legacy key is removed once the copy is verified', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD });
  const res = migratePrefs(store);
  assert.equal(res.cleanedUp, true);
  assert.equal(store.has(LEGACY_STORAGE_KEY), false);
  assert.equal(store.getItem(STORAGE_KEY), LEGACY_PAYLOAD);
});

test('a failed write keeps the legacy key so nothing is lost', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD }, { throwOnSet: true });
  const res = migratePrefs(store);

  // The session still sees the user's settings...
  assert.equal(res.raw, LEGACY_PAYLOAD);
  // ...but the original is still there for the next attempt.
  assert.equal(store.has(LEGACY_STORAGE_KEY), true);
  assert.equal(res.migrated, false);
  assert.equal(res.cleanedUp, false);
});

test('a silently dropped write keeps the legacy key', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD }, { swallowWrites: true });
  const res = migratePrefs(store);
  assert.equal(res.raw, LEGACY_PAYLOAD);
  assert.equal(store.has(LEGACY_STORAGE_KEY), true);
  assert.equal(res.migrated, false);
});

test('the current key wins when both keys hold data', () => {
  const store = new FakeStorage({
    [STORAGE_KEY]: '{"volume":0.11}',
    [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD,
  });
  const res = migratePrefs(store);
  assert.equal(res.raw, '{"volume":0.11}');
  assert.equal(res.migrated, false);
  // The stale legacy copy is cleaned up.
  assert.equal(store.has(LEGACY_STORAGE_KEY), false);
  assert.equal(store.getItem(STORAGE_KEY), '{"volume":0.11}');
});

test('an empty current key is treated as absent', () => {
  const store = new FakeStorage({
    [STORAGE_KEY]: '',
    [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD,
  });
  const res = migratePrefs(store);
  assert.equal(res.raw, LEGACY_PAYLOAD);
  assert.equal(res.migrated, true);
});

test('a storage that throws on read does not crash the app', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD }, { throwOnGet: true });
  const res = migratePrefs(store);
  assert.equal(res.raw, null);
  assert.equal(res.migrated, false);
});

test('a storage that throws on removal still keeps the migrated data', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD }, { throwOnRemove: true });
  const res = migratePrefs(store);
  assert.equal(store.getItem(STORAGE_KEY), LEGACY_PAYLOAD);
  assert.equal(res.migrated, true);
  // Cleanup could not happen, but the data is safe in both places.
  assert.equal(store.has(LEGACY_STORAGE_KEY), true);
});

test('the migration is idempotent', () => {
  const store = new FakeStorage({ [LEGACY_STORAGE_KEY]: LEGACY_PAYLOAD });
  const first = migratePrefs(store);
  const second = migratePrefs(store);
  const third = migratePrefs(store);
  assert.equal(first.raw, LEGACY_PAYLOAD);
  assert.equal(second.raw, LEGACY_PAYLOAD);
  assert.equal(third.raw, LEGACY_PAYLOAD);
  assert.equal(store.getItem(STORAGE_KEY), LEGACY_PAYLOAD);
  assert.equal(store.has(LEGACY_STORAGE_KEY), false);
});

test('the new key is the one the app writes back to', () => {
  // The app's save effect must use the current key, otherwise every save
  // would land back on the legacy key and the migration would never stick.
  const app = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.ok(app.includes('STORAGE_KEY,'), 'App.tsx should write to STORAGE_KEY');
  assert.ok(
    !/localStorage\.setItem\(\s*['"`]kissa-01/.test(app),
    'App.tsx must not write to the legacy key directly',
  );
});

/* ------------------------------------------------------------- summary */

console.log(`\n[prefs-migration] ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
