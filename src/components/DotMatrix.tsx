import React from 'react';

// Crisp 5x7 (and compact symbol) dot-matrix glyphs matching the hardware aesthetic
const GLYPHS: Record<string, string[]> = {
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

interface DotMatrixProps {
  value: string;
  dotSize?: number;
  gap?: number;
  charGap?: number;
  color?: string;
  glow?: boolean;
  className?: string;
}

/**
 * Every readout on this console is a dot-matrix display, and each one is a
 * separate <svg> holding one <circle> per lit dot — the overview alone
 * carries ~560 of them.
 *
 * React re-renders this component whenever ANY state in the app changes
 * (the header clock, the komorebi theme, a tab switch, the 60fps brew
 * loop). Re-deriving the circle list and reconciling ~100 DOM nodes for a
 * readout whose text has not changed is the single biggest source of
 * click lag, so the component is memoised and the geometry is cached.
 *
 * `React.memo` compares props shallowly, and every prop here is a
 * primitive, so an unchanged readout is skipped entirely.
 */
export const DotMatrix: React.FC<DotMatrixProps> = React.memo(
  ({
    value,
    dotSize = 2.6,
    gap = 1.15,
    charGap = 4.2,
    color = '#242725',
    glow = false,
    className = '',
  }) => {
    const step = dotSize + gap;
    const rows = 7;
    const height = rows * step - gap;

    const geometry = React.useMemo(() => {
      const out: { cx: number; cy: number; key: string }[] = [];
      let cursorX = 0;

      for (let idx = 0; idx < value.length; idx++) {
        const ch = value[idx];
        const glyph = GLYPHS[ch] ?? GLYPHS[' '];
        const cols = glyph[0].length;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (glyph[r][c] === '1') {
              out.push({
                cx: cursorX + c * step + dotSize / 2,
                cy: r * step + dotSize / 2,
                key: `${idx}-${r}-${c}`,
              });
            }
          }
        }
        cursorX += cols * step - gap + charGap;
      }

      return { circles: out, totalWidth: Math.max(1, cursorX - charGap) };
    }, [value, dotSize, gap, charGap]);

    const { circles, totalWidth } = geometry;

  return (
    <svg
      width={totalWidth}
      height={height}
      viewBox={`0 0 ${totalWidth} ${height}`}
      className={className}
      style={{
        overflow: 'visible',
        filter: glow ? 'drop-shadow(0 0 6px rgba(255, 255, 255, 0.72))' : undefined,
      }}
      aria-label={value}
    >
      {circles.map((dot) => (
        <circle
          key={dot.key}
          cx={dot.cx}
          cy={dot.cy}
          r={dotSize / 2}
          fill={color}
        />
      ))}
    </svg>
    );
  },
);

DotMatrix.displayName = 'DotMatrix';
