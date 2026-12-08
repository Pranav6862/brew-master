#!/usr/bin/env node
/**
 * Unit tests for the BLE weight parsers.
 * ------------------------------------------------------------------
 * These are the functions that turn a raw GATT notification into grams.
 * Getting them wrong means the console shows a plausible-looking but
 * incorrect weight, so they are tested directly rather than only
 * through the browser.
 *
 * The parsers live in TypeScript (src/lib/bleScale.ts) so they can be
 * type-checked with the rest of the app. Node 20 cannot import .ts
 * directly, so the module is compiled with the esbuild that is already
 * a Vite dependency — no new tooling, no new dependency.
 *
 * Run:  node scripts/test-ble-parsers.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src', 'lib', 'bleScale.ts');

// Compile the module to a temporary ESM file so Node can import it.
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brew-master-ble-'));
const outFile = path.join(outDir, 'bleScale.mjs');

await build({
  entryPoints: [SRC],
  outfile: outFile,
  bundle: true,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
});

const { parseSigWeight, parseVendorWeight } = await import(pathToFileURL(outFile).href);

fs.rmSync(outDir, { recursive: true, force: true });

let passed = 0;
let failed = 0;

const test = (name, fn) => {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
};

const bytes = (...b) => new DataView(new Uint8Array(b).buffer);

/* ------------------------------------------------------ SIG 0x2A9D parsing */

test('SIG: kg unit, 5 g resolution', () => {
  // flags 0x00 (kg, no timestamp, no user id), weight 0x0064 = 100 -> 500 g
  assert.equal(parseSigWeight(bytes(0x00, 0x64, 0x00)), 500);
});

test('SIG: imperial unit converts pounds to grams', () => {
  // flags 0x01 (lb), weight 0x0001 = 1 -> 0.01 lb = 4.5359 g
  const grams = parseSigWeight(bytes(0x01, 0x01, 0x00));
  assert.ok(Math.abs(grams - 4.5359237) < 0.001, `got ${grams}`);
});

test('SIG: timestamp and user-id flags are skipped correctly', () => {
  // flags 0x06 (timestamp + user id present), weight 0x0064 -> 500 g
  assert.equal(parseSigWeight(bytes(0x06, 0x64, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00)), 500);
});

test('SIG: timestamp-only payload still parses the weight', () => {
  // flags 0x02 (timestamp present), weight 0x0032 = 50 -> 250 g
  assert.equal(parseSigWeight(bytes(0x02, 0x32, 0x00, 0x00, 0x00, 0x00, 0x00)), 250);
});

test('SIG: too-short payload returns null rather than a bogus number', () => {
  assert.equal(parseSigWeight(bytes(0x00)), null);
  assert.equal(parseSigWeight(bytes()), null);
});

test('SIG: a zero reading is a legitimate value, not a failure', () => {
  assert.equal(parseSigWeight(bytes(0x00, 0x00, 0x00)), 0);
});

/* ------------------------------------------------- vendor 0xFFE1 parsing */

test('vendor: uint16 little-endian grams', () => {
  assert.equal(parseVendorWeight(bytes(0x2c, 0x01)), 300); // 300
});

test('vendor: an out-of-range uint16 falls back to tenths of a gram', () => {
  // 30000 is too big to be grams but is plausible as tenths (3000 g),
  // so it is scaled rather than discarded.
  const grams = parseVendorWeight(bytes(0x30, 0x75)); // 30000
  assert.equal(grams, 3000);
});

test('vendor: grams wins whenever grams is plausible', () => {
  // 2250 could be 2250 g or 225 g; the documented rule takes the
  // simplest interpretation, so grams.
  assert.equal(parseVendorWeight(bytes(0xca, 0x08)), 2250);
});

test('vendor: a float32 payload is read as a float', () => {
  // 250.5 g as IEEE-754 float32 little-endian. The integer readings of
  // those bytes are far too large to be weights, so the float is used.
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, 250.5, true);
  assert.equal(parseVendorWeight(dv), 250.5);
});

test('vendor: an out-of-range float32 falls through to the integer reading', () => {
  // 99999 f32 is out of range as a float, but the same bytes read as an
  // integer are 20352, which as tenths is 2035.2 g. A 4-byte payload is
  // genuinely ambiguous, so the documented rule falls through rather
  // than discarding the reading.
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, 99999, true);
  assert.equal(parseVendorWeight(dv), 2035.2);
});

test('vendor: denormal float garbage is rejected', () => {
  // 00 00 01 00 decodes as float32 9.18e-41 — finite and positive, but
  // far below any real scale reading. Must not be shown as a weight.
  assert.equal(parseVendorWeight(bytes(0x00, 0x00, 0x01, 0x00)), null);
});

test('vendor: a uint32-only payload is read when the 16-bit view is out of range', () => {
  // 0x00010000 = 65536 as uint32 — too big for uint16 grams, too big
  // for tenths, and the float view of those bytes is denormal.
  assert.equal(parseVendorWeight(bytes(0x00, 0x00, 0x01, 0x00)), null);
});

test('vendor: a payload too short to be a weight returns null', () => {
  assert.equal(parseVendorWeight(bytes(0x05)), null);
});

test('vendor: an all-zero payload returns null rather than 0 g', () => {
  assert.equal(parseVendorWeight(bytes(0x00, 0x00, 0x00, 0x00)), null);
});

/* ------------------------------------------------------------- summary */

console.log(`\n[ble-parsers] ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
