import React, { useState, useRef } from 'react';
import { ChevronDown, ArrowUpRight, RotateCcw } from 'lucide-react';
import { BrewProfile, CurvePoint } from '../data/kissaData';
import { DotMatrix } from './DotMatrix';
import { soundEngine } from '../audio/soundEngine';

interface BrewingCurveCardProps {
  profiles: BrewProfile[];
  activeProfile: BrewProfile;
  customPoints: CurvePoint[] | null;
  onUpdateCustomPoints: (pts: CurvePoint[] | null) => void;
  onSelectProfile: (id: string) => void;
  isBrewing: boolean;
  brewProgress: number; // 0 to 1
  brewTemp: number;
  targetTimeSec: number;
  doseGrams: number;
  brewRatio: number;
  liveYieldGrams?: number;
  onCycleRatio: () => void;
  onViewAnalytics: () => void;
  cardColor: string;
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length < 2) return '';
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const BrewingCurveCard = React.memo<BrewingCurveCardProps>(({
  profiles,
  activeProfile,
  customPoints,
  onUpdateCustomPoints,
  onSelectProfile,
  isBrewing,
  brewProgress,
  brewTemp,
  targetTimeSec,
  doseGrams,
  brewRatio,
  liveYieldGrams,
  onCycleRatio,
  onViewAnalytics,
  cardColor,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const lastHoverIdxRef = useRef<number | null>(null);
  const lastDragBarRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const activePoints = customPoints ?? activeProfile.points;
  const maxFlow = activeProfile.maxFlow || 20;

  const chartW = 240;
  const chartH = 165;
  const padL = 22;
  const padR = 22;
  const padT = 16;
  const padB = 22;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const toCoords = (points: CurvePoint[]) =>
    points.map((pt) => ({
      x: padL + pt.t * plotW,
      yP: padT + plotH - (Math.min(16, Math.max(0, pt.pressure)) / 16) * plotH,
      yF: padT + plotH - (Math.min(maxFlow, Math.max(0, pt.flow)) / maxFlow) * plotH,
      pt,
    }));

  const mapped = toCoords(activePoints);
  const pressurePath = buildSmoothPath(mapped.map((m) => ({ x: m.x, y: m.yP })));
  const flowPath = buildSmoothPath(mapped.map((m) => ({ x: m.x, y: m.yF })));
  const pressureArea = `${pressurePath} L ${mapped[mapped.length - 1].x.toFixed(1)} ${padT + plotH} L ${mapped[0].x.toFixed(1)} ${padT + plotH} Z`;

  const h1 = mapped[Math.min(mapped.length - 1, activeProfile.highlights[0].tIdx)];
  const h2 = mapped[Math.min(mapped.length - 1, activeProfile.highlights[1].tIdx)];

  const peakPressure = Math.max(...activePoints.map((p) => p.pressure));
  const predictedYieldVal = isBrewing && typeof liveYieldGrams === 'number'
    ? liveYieldGrams.toFixed(activeProfile.outputUnit === 'g' ? 1 : 0)
    : (doseGrams * brewRatio).toFixed(activeProfile.outputUnit === 'g' ? 1 : 0);

  const updatePointFromClientY = (idx: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relY = ((clientY - rect.top) / rect.height) * chartH;
    const norm = 1 - (relY - padT) / plotH;
    const clampedBar = Number(Math.max(0.4, Math.min(15.5, norm * 16)).toFixed(1));

    if (lastDragBarRef.current !== clampedBar) {
      lastDragBarRef.current = clampedBar;
      soundEngine.playDialTick(clampedBar / 16);
    }

    const updated = activePoints.map((pt, i) =>
      i === idx ? { ...pt, pressure: clampedBar } : pt
    );
    onUpdateCustomPoints(updated);
  };

  const handleMouseMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx !== null) {
      updatePointFromClientY(draggingIdx, e.clientY);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * chartW;
    let closest = 0;
    let minDist = Infinity;
    mapped.forEach((m, idx) => {
      const d = Math.abs(m.x - relX);
      if (d < minDist) {
        minDist = d;
        closest = idx;
      }
    });
    if (closest !== lastHoverIdxRef.current) {
      lastHoverIdxRef.current = closest;
      setHoverIdx(closest);
      soundEngine.playSoftTap(1.25 + closest * 0.04);
    }
  };

  // Dynamic right Y-axis labels matching maxFlow
  const flowTicks = [
    String(maxFlow),
    String(Number((maxFlow * 0.75).toFixed(1))),
    String(Number((maxFlow * 0.5).toFixed(1))),
    String(Number((maxFlow * 0.25).toFixed(1))),
    '0',
  ];

  return (
    <div
      className="relative flex flex-col justify-between rounded-[26px] p-5 text-white h-full min-h-[470px] transition-colors duration-300"
      style={{
        background: `linear-gradient(165deg, ${cardColor} 0%, #7C9A8B 100%)`,
        boxShadow: '0 20px 44px rgba(102, 130, 116, 0.24), inset 0 1px 1px rgba(255,255,255,0.35)',
      }}
    >
      {/* Header + Profile Selector */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[15px] font-medium tracking-tight text-white/95">
            Brewing Curve
          </h2>
          <div className="flex items-center gap-2">
            {customPoints && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMechanicalClick(1.05, 0.75);
                  onUpdateCustomPoints(null);
                }}
                title="Reset custom sculpted curve"
                className="px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-[9.5px] flex items-center gap-1 text-white transition-all"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset</span>
              </button>
            )}
            <span className="text-[10px] tracking-[0.12em] text-white/75">抽出曲線 · Profile</span>
          </div>
        </div>

        {/* White Pill Profile Dropdown */}
        <div className="relative z-30">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMechanicalClick(1.05, 0.75);
              setDropdownOpen((o) => !o);
            }}
            className="w-full h-10 px-4 rounded-full bg-white text-[#232624] text-[13px] font-medium flex items-center justify-between shadow-[0_6px_18px_rgba(0,0,0,0.08)] hover:bg-[#FAFBF9] active:scale-[0.985] transition-all"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="shrink-0">{activeProfile.name}</span>
              <span className="text-[10px] text-[#7D8480] font-normal hidden sm:inline min-w-0 truncate">
                {activeProfile.jpName}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#555B57] transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {dropdownOpen && (
            <div
              className="absolute left-0 right-0 mt-2 rounded-2xl bg-white/95 backdrop-blur-xl text-[#222523] p-1.5 shadow-[0_18px_40px_rgba(30,45,38,0.2)] border border-white z-40 max-h-64 overflow-y-auto"
            >
              {profiles.map((p) => {
                const selected = p.id === activeProfile.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playMechanicalClick(1.15, 0.8);
                      onSelectProfile(p.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all flex items-center justify-between ${
                      selected
                        ? 'bg-[#DCE8E2] text-[#1E2B24] font-medium'
                        : 'hover:bg-[#F2F4F2] text-[#454A47]'
                    }`}
                  >
                    <div>
                      <div>{p.name}</div>
                      <div className="text-[10px] text-[#7D8580]">{p.jpName}</div>
                    </div>
                    <span className="text-[10px] text-[#668374] font-mono">
                      {p.targetPressure}bar
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Legend + Interactive Sculpt Hint */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mt-4 mb-1 text-[11px] text-white/85">
          <div className="flex items-center gap-4 whitespace-nowrap">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-[2px] bg-white rounded-full" />
              Pressure (bar)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 border-t-2 border-dotted border-white/80" />
              Flow (ml/s)
            </span>
          </div>
          <span className="ml-auto whitespace-nowrap text-[9px] text-white/65">
            {customPoints ? 'Custom · 編集済' : 'Drag nodes · 曲線編集'}
          </span>
        </div>
      </div>

      {/* Live Interactive Sculptable SVG Dual-Curve Chart */}
      <div className="relative my-1 select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="w-full h-auto overflow-visible cursor-crosshair touch-none"
          onPointerMove={handleMouseMove}
          onPointerUp={() => setDraggingIdx(null)}
          onPointerCancel={() => setDraggingIdx(null)}
          onPointerLeave={() => {
            setHoverIdx(null);
            setDraggingIdx(null);
            lastHoverIdxRef.current = null;
          }}
        >
          <defs>
            <linearGradient id="pressureFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.0)" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal dashed gridlines + Dynamic Left/Right Y labels */}
          {[
            { frac: 0, left: '16', right: flowTicks[0] },
            { frac: 0.25, left: '12', right: flowTicks[1] },
            { frac: 0.5, left: '08', right: flowTicks[2] },
            { frac: 0.75, left: '04', right: flowTicks[3] },
            { frac: 1, left: '0', right: flowTicks[4] },
          ].map((row, idx) => {
            const y = padT + row.frac * plotH;
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={chartW - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.14)"
                  strokeDasharray="2 3"
                  strokeWidth="0.7"
                />
                <text x={0} y={y + 3} fontSize="8" fill="rgba(255,255,255,0.68)">
                  {row.left}
                </text>
                <text
                  x={chartW}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="8"
                  fill="rgba(255,255,255,0.68)"
                >
                  {row.right}
                </text>
              </g>
            );
          })}

          {/* Vertical subtle dashed guide */}
          <line
            x1={padL + plotW * 0.55}
            y1={padT}
            x2={padL + plotW * 0.55}
            y2={padT + plotH}
            stroke="rgba(255,255,255,0.18)"
            strokeDasharray="2 3"
            strokeWidth="0.7"
          />

          {/* Dynamic X Axis Labels */}
          {activeProfile.xLabels.map((lbl, i) => {
            const tFrac = i / Math.max(1, activeProfile.xLabels.length - 1);
            return (
              <text
                key={i}
                x={padL + tFrac * plotW}
                y={chartH - 4}
                textAnchor="middle"
                fontSize="7.5"
                fill="rgba(255,255,255,0.72)"
              >
                {lbl}
              </text>
            );
          })}

          {/* Pressure area fill */}
          <path d={pressureArea} fill="url(#pressureFill)" />

          {/* Dotted Flow Curve */}
          <path
            d={flowPath}
            fill="none"
            stroke="rgba(255,255,255,0.72)"
            strokeWidth="1.4"
            strokeDasharray="1.5 2.8"
            strokeLinecap="round"
          />

          {/* Solid White Pressure Curve */}
          <path
            d={pressurePath}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.65"
            strokeLinecap="round"
          />

          {/* Draggable Pressure Control Nodes */}
          {!isBrewing &&
            mapped.map((m, idx) => {
              const active = draggingIdx === idx || hoverIdx === idx;
              return (
                <g
                  key={idx}
                  className="cursor-ns-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingIdx(idx);
                    setHoverIdx(idx);
                    (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
                    soundEngine.playSoftTap(1.1);
                  }}
                  onPointerMove={(e) => {
                    if (draggingIdx === idx) {
                      updatePointFromClientY(idx, e.clientY);
                    }
                  }}
                  onPointerUp={() => setDraggingIdx(null)}
                >
                  <circle cx={m.x} cy={m.yP} r="9" fill="transparent" />
                  <circle
                    cx={m.x}
                    cy={m.yP}
                    r={active ? 3.8 : 2.1}
                    fill="#FFFFFF"
                    opacity={active ? 1 : 0.65}
                  />
                </g>
              );
            })}

          {/* Live Brew Playhead */}
          {isBrewing && (
            <g>
              <line
                x1={padL + brewProgress * plotW}
                y1={padT}
                x2={padL + brewProgress * plotW}
                y2={padT + plotH}
                stroke="#FFFFFF"
                strokeWidth="1.2"
                opacity="0.9"
              />
              <circle
                cx={padL + brewProgress * plotW}
                cy={padT + 4}
                r="3"
                fill="#FFFFFF"
              />
            </g>
          )}

          {/* Hover Scrub Crosshair */}
          {hoverIdx !== null && mapped[hoverIdx] && (
            <g className="pointer-events-none">
              <line
                x1={mapped[hoverIdx].x}
                y1={padT}
                x2={mapped[hoverIdx].x}
                y2={padT + plotH}
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="0.9"
              />
              <circle cx={mapped[hoverIdx].x} cy={mapped[hoverIdx].yF} r="2.6" fill="#DCEEE4" />
            </g>
          )}

          {/* Callout Highlight Dots */}
          <circle cx={h1.x} cy={h1.yP} r="2.8" fill="#FFFFFF" className="pointer-events-none" />
          <circle cx={h2.x} cy={h2.yP} r="2.8" fill="#FFFFFF" className="pointer-events-none" />
        </svg>

        {/* Floating Frosted Pill Callouts */}
        <div
          className="absolute px-2 py-0.5 rounded-full bg-white/25 backdrop-blur-md border border-white/25 text-[9px] text-white font-medium pointer-events-none shadow-sm"
          style={{
            left: '24%',
            top: '26%',
          }}
        >
          {hoverIdx !== null && mapped[hoverIdx]
            ? `${mapped[hoverIdx].pt.pressure.toFixed(1)}bar · ${mapped[hoverIdx].pt.flow.toFixed(1)}ml/s`
            : customPoints
            ? `Peak ${peakPressure.toFixed(1)}bar · Custom`
            : activeProfile.highlights[0].label}
        </div>

        <div
          className="absolute px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-[9px] text-white/95 font-medium pointer-events-none shadow-sm"
          style={{
            left: '48%',
            top: '56%',
          }}
        >
          {activeProfile.highlights[1].label}
        </div>
      </div>

      {/* Bottom 3 Dot-Matrix Metrics + Ratio Lock + View Analytics CTA */}
      <div>
        <div className="grid grid-cols-3 gap-2 py-3 border-t border-white/15">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMechanicalClick(1.12, 0.8);
              onCycleRatio();
            }}
            title="Click to cycle Brew Ratio (比率変更)"
            className="text-left group rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <div className="text-[10px] text-white/75 mb-1.5 flex items-center gap-1">
              <span>Yield</span>
              <span className="px-1.5 py-[1px] rounded-full bg-white/20 text-[8.5px] text-white group-hover:bg-white/30">
                1:{brewRatio.toFixed(1)}
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <DotMatrix value={`${predictedYieldVal}`} dotSize={2.1} gap={0.85} charGap={2.8} color="#FFFFFF" />
              <span className="text-[10px] text-white/80">{activeProfile.outputUnit}</span>
            </div>
          </button>
          <div>
            <div className="text-[10px] text-white/75 mb-1.5">Brew Time</div>
            <div className="flex items-baseline gap-1">
              <DotMatrix
                value={`${String(targetTimeSec).padStart(2, '0')}s`}
                dotSize={2.1}
                gap={0.85}
                charGap={2.8}
                color="#FFFFFF"
              />
            </div>
          </div>
          <div>
            <div className="text-[10px] text-white/75 mb-1.5">Peak Pressure</div>
            <div className="flex items-baseline gap-1">
              <DotMatrix
                value={`${peakPressure.toFixed(1)}`}
                dotSize={2.1}
                gap={0.85}
                charGap={2.8}
                color="#FFFFFF"
              />
              <span className="text-[9px] text-white/80">bar</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playMechanicalClick(0.95, 0.9);
            onViewAnalytics();
          }}
          className="mt-2 w-full h-11 rounded-full bg-[#191B1A] hover:bg-[#252826] active:scale-[0.985] text-white text-[13px] font-medium flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(0,0,0,0.18)] transition-all"
        >
          <span>View Analytics · 詳細分析</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-white/80" />
        </button>
      </div>
    </div>
  );
});
BrewingCurveCard.displayName = 'BrewingCurveCard';
