/**
 * The tasting card, drawn on a canvas.
 * ------------------------------------------------------------------
 * This is the PNG a user downloads and shares from the Brew Diary, so
 * it is a real deliverable rather than a screenshot. It lives apart from
 * the React component for two reasons:
 *
 *   1. The drawing is a long, order-sensitive sequence of canvas calls.
 *      Extracting it keeps the component readable.
 *   2. It can be rendered outside a browser and checked. A line of text
 *      that runs off the edge of the card, or a brand string that was
 *      missed in the rename, is a defect that no type-checker catches.
 *      See scripts/test-tasting-card.mjs.
 *
 * The layout is fixed at 420x540 CSS pixels and rendered at 2x.
 */
import { ShotLog, BeanItem, CurvePoint } from '../data/kissaData';

export const CARD_WIDTH = 420;
export const CARD_HEIGHT = 540;
export const CARD_SCALE = 2;

/** The exported file name — `brew-master-tasting-<shot id>.png`. */
export const CARD_FILENAME_PREFIX = 'brew-master-tasting-';

/** The brand line printed at the top of every exported card. */
export const CARD_BRAND_LINE = 'Brew-master  ·  喫茶記録  BREW-MASTER TASTING CARD';

/** The line printed in the footer of every exported card. */
export const CARD_FOOTER_LINE = 'Brew-master · Kyoto Brewing Simulator';

/** The curve used when a shot has no profile attached. */
export const DEFAULT_CURVE: CurvePoint[] = [
  { t: 0, pressure: 2, flow: 0 },
  { t: 0.3, pressure: 8, flow: 0 },
  { t: 0.6, pressure: 10, flow: 0 },
  { t: 1, pressure: 7, flow: 0 },
];

/** Notes shown when the shot's bean carries none. */
export const DEFAULT_NOTES = ['Silky Crema', 'Yuzu', 'Sweet Cacao'];

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export interface TastingCardOptions {
  bean?: BeanItem;
  /** The profile's pressure curve. Falls back to DEFAULT_CURVE. */
  points?: CurvePoint[];
}

/**
 * Draw the tasting card. The context is expected to be scaled already —
 * the caller sets `ctx.scale(CARD_SCALE, CARD_SCALE)` so every
 * coordinate below is in CSS pixels.
 */
export function drawTastingCard(
  ctx: CanvasRenderingContext2D,
  shot: ShotLog,
  opts: TastingCardOptions = {}
): void {
  const w = CARD_WIDTH;
  const { bean } = opts;
  const pts = opts.points?.length ? opts.points : DEFAULT_CURVE;

  // Washi alabaster background
  ctx.fillStyle = '#F3F3EF';
  ctx.fillRect(0, 0, w, CARD_HEIGHT);

  // Outer subtle card border
  ctx.strokeStyle = '#DCE2DE';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w - 32, CARD_HEIGHT - 32);

  // Header
  ctx.fillStyle = '#6D7570';
  ctx.font = '500 11px Inter, sans-serif';
  ctx.fillText(CARD_BRAND_LINE, 34, 48);

  // Bean title
  ctx.fillStyle = '#1E211F';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillText(shot.beanName, 34, 86, w - 68);

  ctx.fillStyle = '#6B726D';
  ctx.font = '400 13px Inter, sans-serif';
  ctx.fillText(bean ? bean.jpName : shot.profileName, 34, 108, w - 68);

  ctx.fillStyle = '#8B918D';
  ctx.font = '400 11px Inter, sans-serif';
  ctx.fillText(`${shot.profileName}  ·  ${shot.timestamp}`, 34, 128, w - 68);

  // Sage curve box
  ctx.fillStyle = '#88A798';
  drawRoundedRect(ctx, 34, 148, w - 68, 130, 18);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '500 11px Inter, sans-serif';
  ctx.fillText(`抽出曲線 · Extraction Curve`, 50, 172);
  ctx.fillText(`Peak ${shot.peakBar.toFixed(1)} bar`, w - 125, 172);

  // Curve line
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const px = 52 + p.t * (w - 104);
    const py = 258 - (p.pressure / 14) * 66;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // 3 Metric boxes
  const metrics = [
    { label: '湯温 · Temp', val: `${shot.temp}°C` },
    { label: '時間 · Time', val: `${shot.durationSec}s` },
    { label: '抽出量 · Yield', val: `${shot.yieldGrams.toFixed(1)}g` },
  ];
  metrics.forEach((m, i) => {
    const bx = 34 + i * 120;
    ctx.fillStyle = '#E6E7E3';
    drawRoundedRect(ctx, bx, 298, 112, 74, 14);
    ctx.fill();

    ctx.fillStyle = '#737874';
    ctx.font = '400 10px Inter, sans-serif';
    ctx.fillText(m.label, bx + 12, 320);

    ctx.fillStyle = '#202321';
    ctx.font = '600 20px monospace';
    ctx.fillText(m.val, bx + 12, 352);
  });

  // Notes
  ctx.fillStyle = '#6D736F';
  ctx.font = '500 11px Inter, sans-serif';
  ctx.fillText(`香味 · Tasting Notes (${shot.ey} EY · ${shot.tds} TDS)`, 34, 404, w - 120);
  const notes = bean?.notes ?? DEFAULT_NOTES;
  ctx.fillStyle = '#2A2E2B';
  ctx.font = '400 13px Inter, sans-serif';
  ctx.fillText(notes.join('  ·  '), 34, 428, w - 120);
  ctx.fillStyle = '#536E60';
  ctx.font = '500 11px Inter, sans-serif';
  ctx.fillText(shot.tasteNote ?? '甘味調和 · Sweet & Balanced', 34, 452, w - 120);

  // Vermilion Hanko Stamp
  ctx.save();
  ctx.translate(w - 72, 456);
  ctx.rotate(-0.1);
  ctx.strokeStyle = '#C2503C';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -28, -28, 56, 56, 10);
  ctx.stroke();
  ctx.fillStyle = '#C2503C';
  ctx.font = '700 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('喫茶', 0, -4);
  ctx.fillText('完印', 0, 14);
  ctx.font = '600 7px Inter, sans-serif';
  ctx.fillText('BREWED', 0, 24);
  ctx.restore();

  // Footer
  ctx.fillStyle = '#8C928E';
  ctx.font = '400 10px Inter, sans-serif';
  ctx.fillText(CARD_FOOTER_LINE, 34, 496);
}

/** The file name a shot's card is exported under. */
export function tastingCardFilename(shotId: string): string {
  return `${CARD_FILENAME_PREFIX}${shotId}.png`;
}
