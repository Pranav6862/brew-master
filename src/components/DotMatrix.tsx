import React from 'react';
import { DOT_MATRIX_GLYPHS as GLYPHS, dotMatrixGeometry } from '../lib/dotMatrix';

// Crisp 5x7 (and compact symbol) dot-matrix glyphs matching the hardware aesthetic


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
    const geometry = React.useMemo(
      () => dotMatrixGeometry(value, dotSize, gap, charGap),
      [value, dotSize, gap, charGap]
    );

    const { points, totalWidth, height } = geometry;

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
      {points.map((dot, i) => (
        <circle
          key={i}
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
