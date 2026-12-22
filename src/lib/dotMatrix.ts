/**
 * The dot-matrix glyph table and the layout maths behind it.
 * ------------------------------------------------------------------
 * Two things draw these readouts: the DotMatrix component (SVG circles, for
 * the live console) and the tasting-card exporter (filled circles on a
 * canvas, for the downloaded PNG). They must agree dot for dot, otherwise
 * the PNG a user shares shows numbers that look nothing like the card on
 * screen. So the table and the geometry live here, once.
 *
 * A glyph is 7 rows of "1"/"0"; the compact symbols are narrower than 5
 * columns, which is why width is derived per glyph rather than assumed.
 */
export const DOT_MATRIX_GLYPHS: Record<string, string[]> = {
  '0': [
    '01110',
    '10001',
    '10011',
    '10101',
    '11001',
    '10001',
    '01110',
  ],
  '1': [
    '00100',
    '01100',
    '00100',
    '00100',
    '00100',
    '00100',
    '01110',
  ],
  '2': [
    '01110',
    '10001',
    '00001',
    '00110',
    '01000',
    '10000',
    '11111',
  ],
  '3': [
    '01110',
    '10001',
    '00001',
    '00110',
    '00001',
    '10001',
    '01110',
  ],
  '4': [
    '00010',
    '00110',
    '01010',
    '10010',
    '11111',
    '00010',
    '00010',
  ],
  '5': [
    '11111',
    '10000',
    '11110',
    '00001',
    '00001',
    '10001',
    '01110',
  ],
  '6': [
    '00110',
    '01000',
    '10000',
    '11110',
    '10001',
    '10001',
    '01110',
  ],
  '7': [
    '11111',
    '00001',
    '00010',
    '00100',
    '01000',
    '01000',
    '01000',
  ],
  '8': [
    '01110',
    '10001',
    '10001',
    '01110',
    '10001',
    '10001',
    '01110',
  ],
  '9': [
    '01110',
    '10001',
    '10001',
    '01111',
    '00001',
    '00010',
    '01100',
  ],
  '.': [
    '00',
    '00',
    '00',
    '00',
    '00',
    '11',
    '11',
  ],
  ':': [
    '00',
    '11',
    '11',
    '00',
    '11',
    '11',
    '00',
  ],
  '°': [
    '010',
    '101',
    '010',
    '000',
    '000',
    '000',
    '000',
  ],
  '%': [
    '11001',
    '11010',
    '00010',
    '00100',
    '01000',
    '01011',
    '10011',
  ],
  '/': [
    '00001',
    '00010',
    '00010',
    '00100',
    '01000',
    '01000',
    '10000',
  ],
  'C': [
    '01110',
    '10001',
    '10000',
    '10000',
    '10000',
    '10001',
    '01110',
  ],
  'g': [
    '00000',
    '01111',
    '10001',
    '10001',
    '01111',
    '00001',
    '01110',
  ],
  's': [
    '00000',
    '01111',
    '10000',
    '01110',
    '00001',
    '10001',
    '01110',
  ],
  '-': [
    '000',
    '000',
    '000',
    '111',
    '000',
    '000',
    '000',
  ],
  ' ': [
    '00',
    '00',
    '00',
    '00',
    '00',
    '00',
    '00',
  ],
};

export interface DotMatrixGeometry {
  /** Centre of every lit dot, in the display's own coordinate space. */
  points: { cx: number; cy: number }[];
  /** Width of the whole string, in the same units. */
  totalWidth: number;
  /** Height of the 7-row grid. */
  height: number;
}

/** Lay out `value` as dot-matrix circles. Shared by SVG and canvas drawing. */
export function dotMatrixGeometry(
  value: string,
  dotSize = 2.6,
  gap = 1.15,
  charGap = 4.2
): DotMatrixGeometry {
  const step = dotSize + gap;
  const rows = 7;
  const points: { cx: number; cy: number }[] = [];
  let cursorX = 0;

  for (const ch of value) {
    const glyph = DOT_MATRIX_GLYPHS[ch] ?? DOT_MATRIX_GLYPHS[' '];
    const cols = glyph[0].length;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (glyph[r][c] === '1') {
          points.push({ cx: cursorX + c * step + dotSize / 2, cy: r * step + dotSize / 2 });
        }
      }
    }
    cursorX += cols * step - gap + charGap;
  }

  return {
    points,
    totalWidth: Math.max(1, cursorX - charGap),
    height: rows * step - gap,
  };
}
