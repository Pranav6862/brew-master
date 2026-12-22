#!/usr/bin/env node
/**
 * Renders the tasting card and checks the result.
 * ------------------------------------------------------------------
 * The tasting card is a PNG the user downloads and shares, so it is a
 * deliverable in its own right. Two things can go wrong that nothing
 * else in this repo would notice:
 *
 *   1. A line of text runs past the edge of the card. The brand rename
 *      made the header longer, which is exactly the kind of change that
 *      pushes a label off the canvas.
 *   2. A brand string was missed in the rename — the old name ends up
 *      in a PNG, where no grep on the source will ever find it.
 *
 * The card is drawn with node-canvas, which implements the same 2D
 * context API the browser does, so this exercises the real drawing code
 * in src/lib/tastingCardCanvas.ts rather than a copy of it.
 *
 * node-canvas is a dev-only dependency and is NOT required for the
 * build. If it is not installed, the test skips with a note.
 *
 * Run:  node scripts/test-tasting-card.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src', 'lib', 'tastingCardCanvas.ts');

/* -------------------------------------------------- optional dependency */

// node-canvas is a native module and is not worth adding to the install
// graph for a test. When it is missing, the render checks are skipped —
// the brand checks below still run, because they are plain string checks.
let createCanvas = null;
try {
  ({ createCanvas } = await import('canvas'));
} catch {
  console.log('[tasting-card] node-canvas is not installed — the render checks will be skipped.');
  console.log('[tasting-card] (npm install --no-save canvas  to enable them)');
}

/* ------------------------------------------------- compile the module */

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brew-master-card-'));
const outFile = path.join(outDir, 'tastingCardCanvas.mjs');
const dotsFile = path.join(outDir, 'dotMatrix.mjs');

const compile = (src, out) =>
  build({
    entryPoints: [src],
    outfile: out,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });

await compile(SRC, outFile);
await compile(path.join(ROOT, 'src', 'lib', 'dotMatrix.ts'), dotsFile);

const card = await import(pathToFileURL(outFile).href);
const dots = await import(pathToFileURL(dotsFile).href);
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

/* --------------------------------------------------------- fixtures */

const SHOT = {
  id: 'shot-042',
  timestamp: '21 Nov 2026 · 07:42',
  profileName: 'Kyoto Var. 9-Bar',
  beanName: 'Gion Velvet Kissaten',
  durationSec: 28,
  temp: 93,
  peakBar: 9.2,
  yieldGrams: 36.4,
  tds: '1.35',
  ey: '18.6',
  tasteNote: 'Cocoa & Stone Fruit',
  rating: 4,
};

const BEAN = {
  id: 'gion-velvet',
  name: 'Gion Velvet Kissaten',
  jpName: '祇園ベルベット · Gion Velvet',
  roaster: 'Kiyomizu Roastery · Kyoto',
  origin: 'Ethiopia',
  roastLevel: '浅煎り · Light',
  notes: ['White Peach', 'Yuzu Blossom', 'Raw Honey'],
  recommendedProfileId: 'kyoto-var',
  dose: 18,
  temp: 93,
  timeSec: 28,
  colorSwatch: '#6b3f2a',
};

/** Wrap a 2D context so every draw call can be inspected. */
function recordingContext(ctx) {
  const texts = [];
  const realFillText = ctx.fillText.bind(ctx);
  ctx.fillText = (text, x, y, maxWidth) => {
    texts.push({ text, x, y, maxWidth });
    return realFillText(text, x, y, maxWidth);
  };
  return { ctx, texts };
}

/* ------------------------------------------------------------ tests */

test('the card renders to a non-blank PNG at the expected size', () => {
  if (!createCanvas) return;
  const canvas = createCanvas(card.CARD_WIDTH * card.CARD_SCALE, card.CARD_HEIGHT * card.CARD_SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(card.CARD_SCALE, card.CARD_SCALE);
  card.drawTastingCard(ctx, SHOT, { bean: BEAN });

  const png = canvas.toBuffer('image/png');
  assert.ok(png.length > 5000, `PNG looks empty (${png.length} bytes)`);
  assert.equal(canvas.width, 840);
  assert.equal(canvas.height, 1080);
});

test('every text run fits inside the card', () => {
  if (!createCanvas) return;
  const canvas = createCanvas(card.CARD_WIDTH * card.CARD_SCALE, card.CARD_HEIGHT * card.CARD_SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(card.CARD_SCALE, card.CARD_SCALE);
  const { texts } = recordingContext(ctx);
  card.drawTastingCard(ctx, SHOT, { bean: BEAN });

  assert.ok(texts.length > 10, `expected many text runs, saw ${texts.length}`);

  for (const t of texts) {
    if (t.text === 'BREWED' || t.text === '喫茶' || t.text === '完印') continue; // centred on the stamp
    const measured = ctx.measureText(t.text).width;
    const limit = t.maxWidth ?? card.CARD_WIDTH;
    assert.ok(
      measured <= limit + 0.5,
      `"${t.text}" measures ${measured.toFixed(1)}px but only ${limit}px is available`,
    );
    assert.ok(
      t.x + measured <= card.CARD_WIDTH,
      `"${t.text}" ends at ${(t.x + measured).toFixed(1)}px, past the ${card.CARD_WIDTH}px card`,
    );
  }
});

test('the brand line and the footer carry the new brand', () => {
  // The card on screen is upper-cased by CSS; the PNG has to carry the same
  // words, so the guard is case-insensitive rather than exact.
  assert.match(card.CARD_BRAND_LINE, /brew-master/i);
  assert.match(card.CARD_BRAND_LINE, /BREW-MASTER TASTING CARD/);
  assert.match(card.CARD_FOOTER_LINE, /^Brew-master/);
  assert.doesNotMatch(card.CARD_BRAND_LINE, /KISSA/i);
  assert.doesNotMatch(card.CARD_FOOTER_LINE, /KISSA/i);
});

test('the PNG says what the card on screen says', () => {
  // The complaint this guards: a downloaded card that does not match the one
  // on screen. Both are built from the same ShotLog, so every string the
  // canvas prints has to be the string the component prints.
  const card_src = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'KissaTastingCard.tsx'),
    'utf8',
  );
  assert.ok(
    card_src.includes('{shot.yieldGrams.toFixed(0)}g'),
    'the card on screen prints the yield with no decimals; the PNG must too',
  );
  assert.deepEqual(card.cardMetricValues(SHOT), ['93°C', '28s', '36g']);
  assert.ok(card_src.includes('${shot.temp}°C') && card_src.includes('${shot.durationSec}s'));

  // header line: the component renders it upper-cased through CSS
  const domHeader = /喫茶記録 · ([A-Za-z ·-]+)</.exec(card_src);
  assert.ok(domHeader, 'could not read the header line from the card component');
  assert.equal(card.CARD_BRAND_LINE, `喫茶記録 · ${domHeader[1].trim().toUpperCase()}`);

  // no-bean subtitle, and the order of the tasting lines
  assert.ok(card_src.includes('· Kyoto Lab'), 'the component keeps the Kyoto Lab fallback');
});

test('the balance line is drawn above the bean notes', () => {
  if (!createCanvas) return;
  const canvas = createCanvas(card.CARD_WIDTH * card.CARD_SCALE, card.CARD_HEIGHT * card.CARD_SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(card.CARD_SCALE, card.CARD_SCALE);
  const { texts } = recordingContext(ctx);
  card.drawTastingCard(ctx, SHOT, { bean: BEAN });
  const balance = texts.find((t) => t.text === SHOT.tasteNote);
  const notes = texts.find((t) => t.text === BEAN.notes.join('  ·  '));
  assert.ok(balance && notes, `expected both lines, saw ${texts.map((t) => t.text)}`);
  assert.ok(balance.y < notes.y, `balance line at y=${balance.y} sits below the notes at y=${notes.y}`);
});

test('the dot-matrix readouts fit inside their boxes', () => {
  for (const value of card.cardMetricValues(SHOT)) {
    const g = dots.dotMatrixGeometry(value, 1.9, 1.2, 2.4);
    assert.ok(
      g.totalWidth <= 112 - 24 + 0.5,
      `"${value}" is ${g.totalWidth.toFixed(1)}px wide, the metric box leaves 88px`,
    );
    assert.ok(g.height <= 74 - 26, `"${value}" is ${g.height.toFixed(1)}px tall`);
  }
  // the shared table is what the component uses, so the two cannot drift
  assert.ok(dots.DOT_MATRIX_GLYPHS['0'] && dots.DOT_MATRIX_GLYPHS['°'].length === 7);
});

test('the exported file name carries the new brand', () => {
  assert.equal(card.tastingCardFilename('shot-042'), 'brew-master-tasting-shot-042.png');
});

test('the card renders with no bean and no profile curve', () => {
  if (!createCanvas) return;
  const canvas = createCanvas(card.CARD_WIDTH * card.CARD_SCALE, card.CARD_HEIGHT * card.CARD_SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(card.CARD_SCALE, card.CARD_SCALE);
  assert.doesNotThrow(() => card.drawTastingCard(ctx, { ...SHOT, tasteNote: undefined }));
  assert.ok(canvas.toBuffer('image/png').length > 5000);
});

/* ------------------------------------------------------------ summary */

if (createCanvas) {
  const preview = path.join(os.tmpdir(), 'brew-master-tasting-card.png');
  const canvas = createCanvas(card.CARD_WIDTH * card.CARD_SCALE, card.CARD_HEIGHT * card.CARD_SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(card.CARD_SCALE, card.CARD_SCALE);
  card.drawTastingCard(ctx, SHOT, { bean: BEAN });
  fs.writeFileSync(preview, canvas.toBuffer('image/png'));
  console.log(`\n[tasting-card] preview written to ${preview}`);
}

console.log(`\n[tasting-card] ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
