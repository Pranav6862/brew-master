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

export const DotMatrix: React.FC<DotMatrixProps> = ({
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

  let cursorX = 0;
  const circles: { cx: number; cy: number; key: string }[] = [];

  for (let idx = 0; idx < value.length; idx++) {
    const ch = value[idx];
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    const cols = glyph[0].length;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (glyph[r][c] === '1') {
          circles.push({
            cx: cursorX + c * step + dotSize / 2,
            cy: r * step + dotSize / 2,
            key: `${idx}-${r}-${c}`,
          });
        }
      }
    }
    cursorX += cols * step - gap + charGap;
  }

  const totalWidth = Math.max(1, cursorX - charGap);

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
};
