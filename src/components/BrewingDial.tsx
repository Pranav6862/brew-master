import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Thermometer, Sparkles } from 'lucide-react';
import { DotMatrix } from './DotMatrix';
import { BrewAudioMode, soundEngine } from '../audio/soundEngine';
import { getBrewStages, stageIndexAt } from '../lib/brewStages';

export type DialMode = 'time' | 'temp' | 'bloom' | 'dose';

interface BrewingDialProps {
  isBrewing: boolean;
  /** The shot has just completed and its finish is playing. */
  isFinishing?: boolean;
  isGrinding?: boolean;
  isSleeping: boolean;
  brewAudioMode: BrewAudioMode;
  /** Fraction of the brew (0–1) at which the last stage begins. */
  finalStageAt?: number;
  activeMachineName?: string;
  elapsedSec: number;
  targetTimeSec: number;
  brewTemp: number;
  bloomSec: number;
  doseGrams: number;
  activeArcMode: 'temp' | 'bloom' | 'dose';
  dialDisplayMode: DialMode;
  onSelectArcMode: (mode: 'temp' | 'bloom' | 'dose', forceActive?: boolean) => void;
  onResetToTimeMode: () => void;
  onAdjustValue: (delta: number) => void;
  accentColor: string;
  accentLight: string;
}

const BeanIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="12" cy="12" rx="7" ry="9" transform="rotate(-28 12 12)" />
    <path d="M8.5 6.5C10.5 9.5 13.5 14.5 15.5 17.5" />
    <path d="M9.5 11.5C11.5 11 12.5 13 14.5 12.5" opacity="0.6" />
  </svg>
);

export const BrewingDial = React.memo<BrewingDialProps>(({
  isBrewing,
  isFinishing = false,
  isGrinding = false,
  isSleeping,
  brewAudioMode,
  finalStageAt,
  activeMachineName,
  elapsedSec,
  targetTimeSec,
  brewTemp,
  bloomSec,
  doseGrams,
  activeArcMode,
  dialDisplayMode,
  onSelectArcMode,
  onResetToTimeMode,
  onAdjustValue,
  accentColor,
  accentLight,
}) => {
  const dialRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDraggingRef = useRef(false);
  const lastAngleRef = useRef<number | null>(null);
  const accumAngleRef = useRef(0);
  const [rippleKey, setRippleKey] = useState(0);

  // Draggable right-side frosted glass capsule state
  const arcPointerRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    lastZone: 'temp' | 'bloom' | 'dose';
  }>({ active: false, moved: false, startX: 0, startY: 0, lastZone: activeArcMode });
  const suppressButtonClickRef = useRef(false);
  const [dragArcAngle, setDragArcAngle] = useState<number | null>(null);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // While the finish plays the dial keeps showing the shot that has just
  // ended: the full time, the full ring, and no dial adjustment.
  const showsShot = isBrewing || isFinishing;
  const finishing = isFinishing && !isSleeping;

  // The stages of the running brew (see src/lib/brewStages.ts).
  const stages = useMemo(
    () => getBrewStages(brewAudioMode, targetTimeSec, bloomSec, finalStageAt),
    [brewAudioMode, targetTimeSec, bloomSec, finalStageAt]
  );
  const stageIndex = stageIndexAt(stages, elapsedSec);
  const stage = stages[stageIndex];
  const brewTotalSec = stages[stages.length - 1].endSec;

  let modeLabel = 'Time';
  let modeJp = '抽出時間 · Extraction Time';
  let readout = formatTime(isBrewing ? elapsedSec : targetTimeSec);
  let progressRatio = isBrewing
    ? Math.min(1, elapsedSec / Math.max(1, targetTimeSec))
    : isFinishing
    ? 1
    : targetTimeSec / 60;

  if (!showsShot) {
    if (dialDisplayMode === 'temp') {
      modeLabel = 'Brew Temp';
      modeJp = '抽出温度 · Water Temp';
      readout = `${brewTemp}°C`;
      progressRatio = (brewTemp - 70) / 28;
    } else if (dialDisplayMode === 'bloom') {
      modeLabel = 'Bloom';
      modeJp = '蒸らし · Pre-Infusion';
      readout = `00:${String(bloomSec).padStart(2, '0')}`;
      progressRatio = bloomSec / 25;
    } else if (dialDisplayMode === 'dose') {
      modeLabel = 'Dose';
      modeJp = '豆量 · Ground Weight';
      readout = `${doseGrams.toFixed(1)}g`;
      progressRatio = (doseGrams - 3) / 25;
    }
  }

  // Live 60fps Crema / Matcha / Pour-Over / Burr Grinder Canvas Visualizer inside the dial
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if ((!showsShot && !isGrinding) || isSleeping) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    const particles = Array.from({ length: 28 }).map((_, idx) => ({
      angle: (idx / 28) * Math.PI * 2,
      radius: 25 + Math.random() * 88,
      speed: isGrinding
        ? 0.045 + Math.random() * 0.03
        : (0.004 + Math.random() * 0.009) * (brewAudioMode === 'matcha' ? 1.8 : 1),
      size: isGrinding ? 1.5 + Math.random() * 2.4 : 2 + Math.random() * 5,
      alpha: 0.2 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      yFall: Math.random() * 292,
      xFall: 60 + Math.random() * 172,
    }));

    const render = (time: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const t = time * 0.001;

      if (isGrinding) {
        // Spinning burr teeth ring + falling roasted coffee grounds
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 4.5);
        for (let tooth = 0; tooth < 16; tooth++) {
          const a = (tooth / 16) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 86, Math.sin(a) * 86);
          ctx.lineTo(Math.cos(a + 0.08) * 102, Math.sin(a + 0.08) * 102);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();

        particles.forEach((p) => {
          p.yFall = (p.yFall + 3.4) % h;
          ctx.beginPath();
          ctx.arc(p.xFall + Math.sin(t * 8 + p.phase) * 3, p.yFall, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(92, 62, 38, ${p.alpha})`;
          ctx.fill();
        });
      } else {
        // Soft swirling crema / matcha ribbons
        for (let ring = 0; ring < 2; ring++) {
          ctx.beginPath();
          const baseR = 62 + ring * 26 + Math.sin(t * 1.8 + ring) * 5;
          ctx.arc(cx, cy, baseR, t * (ring === 0 ? 0.6 : -0.4), t * (ring === 0 ? 0.6 : -0.4) + Math.PI * 1.25);
          ctx.strokeStyle =
            brewAudioMode === 'espresso'
              ? `rgba(255, 245, 228, ${0.24 - ring * 0.06})`
              : brewAudioMode === 'lever'
              ? `rgba(255, 232, 198, ${0.22 - ring * 0.06})`
              : brewAudioMode === 'matcha'
              ? `rgba(235, 255, 238, ${0.3 - ring * 0.08})`
              : `rgba(255, 255, 255, ${0.24 - ring * 0.06})`;
          ctx.lineWidth = ring === 0 ? 3 : 1.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Drifting crema / steam micro-bubbles
        particles.forEach((p) => {
          p.angle += p.speed;
          const wobble = Math.sin(t * 2 + p.phase) * 7;
          const px = cx + Math.cos(p.angle) * (p.radius + wobble);
          const py = cy + Math.sin(p.angle) * (p.radius + wobble);

          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fillStyle =
            brewAudioMode === 'espresso' || brewAudioMode === 'lever'
              ? `rgba(255, 244, 224, ${p.alpha})`
              : `rgba(255, 255, 255, ${p.alpha})`;
          ctx.fill();
        });
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [showsShot, isGrinding, isSleeping, brewAudioMode]);

  const getAngleFromCenter = (clientX: number, clientY: number) => {
    if (!dialRef.current) return 0;
    const rect = dialRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (showsShot || isSleeping) return;
    isDraggingRef.current = true;
    lastAngleRef.current = getAngleFromCenter(e.clientX, e.clientY);
    accumAngleRef.current = 0;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    soundEngine.playSoftTap(1.0);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || lastAngleRef.current === null) return;
    const current = getAngleFromCenter(e.clientX, e.clientY);
    let delta = current - lastAngleRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastAngleRef.current = current;
    accumAngleRef.current += delta;

    const threshold = 11;
    if (Math.abs(accumAngleRef.current) >= threshold) {
      const steps = Math.trunc(accumAngleRef.current / threshold);
      accumAngleRef.current -= steps * threshold;
      onAdjustValue(steps);
      soundEngine.playDialTick(Math.max(0, Math.min(1, progressRatio)));
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    lastAngleRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (showsShot || isSleeping) return;
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onAdjustValue(dir);
    soundEngine.playDialTick(Math.max(0, Math.min(1, progressRatio)));
  };

  useEffect(() => {
    if (isBrewing) {
      setRippleKey((k) => k + 1);
    }
  }, [isBrewing]);

  const totalDots = 60;
  const activeDots = Math.round(Math.max(0.05, Math.min(1, progressRatio)) * totalDots);

  const arcIndex = activeArcMode === 'temp' ? 0 : activeArcMode === 'bloom' ? 1 : 2;
  const arcAngles = [-33, 0, 33];
  const thumbAngle = dragArcAngle !== null ? dragArcAngle : arcAngles[arcIndex];
  const arcCx = -96;
  const arcCy = 125;
  const arcR = 144;

  const getArcPoint = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: arcCx + arcR * Math.cos(rad),
      y: arcCy + arcR * Math.sin(rad),
    };
  };

  const getArcAngleFromPointer = (clientX: number, clientY: number) => {
    if (!arcRef.current) return 0;
    const rect = arcRef.current.getBoundingClientRect();
    const localX = ((clientX - rect.left) / Math.max(1, rect.width)) * 92;
    const localY = ((clientY - rect.top) / Math.max(1, rect.height)) * 250;
    const rawDeg = Math.atan2(localY - arcCy, localX - arcCx) * (180 / Math.PI);
    return Math.max(-36, Math.min(36, rawDeg));
  };

  const zoneFromAngle = (deg: number): 'temp' | 'bloom' | 'dose' => {
    if (deg < -15) return 'temp';
    if (deg > 15) return 'dose';
    return 'bloom';
  };

  const handleArcPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSleeping) return;
    arcPointerRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastZone: activeArcMode,
    };
  };

  const handleArcPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = arcPointerRef.current;
    if (!state.active || isSleeping) return;

    const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
    if (!state.moved && dist > 4) {
      state.moved = true;
      suppressButtonClickRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if already captured
      }
    }
    if (!state.moved) return;

    const deg = getArcAngleFromPointer(e.clientX, e.clientY);
    setDragArcAngle(deg);

    const zone = zoneFromAngle(deg);
    if (zone !== state.lastZone || dialDisplayMode !== zone) {
      state.lastZone = zone;
      const idx = zone === 'temp' ? 0 : zone === 'bloom' ? 1 : 2;
      soundEngine.playArcSlide(idx);
      onSelectArcMode(zone, true);
    }
  };

  const handleArcPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = arcPointerRef.current;
    if (!state.active) return;
    const wasDragged = state.moved;
    state.active = false;
    state.moved = false;
    setDragArcAngle(null);

    if (wasDragged) {
      window.setTimeout(() => {
        suppressButtonClickRef.current = false;
      }, 60);
    }

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    // If tapped on the arc track (outside the 3 buttons), snap directly to that zone
    if (!wasDragged && !isSleeping && e.target === e.currentTarget) {
      const deg = getArcAngleFromPointer(e.clientX, e.clientY);
      const zone = zoneFromAngle(deg);
      const idx = zone === 'temp' ? 0 : zone === 'bloom' ? 1 : 2;
      soundEngine.playArcSlide(idx);
      onSelectArcMode(zone, true);
    }
  };

  const pTop = getArcPoint(-33);
  const pBot = getArcPoint(33);
  const pMid = getArcPoint(0);
  const thumbPos = getArcPoint(thumbAngle);

  return (
    <div className="relative flex items-center justify-center select-none py-1 sm:py-2 scale-[0.84] sm:scale-100 origin-center">
      {/* Main Frosted Circular Dial */}
      <div
        ref={dialRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        title={
          isBrewing
            ? 'Extraction active'
            : isFinishing
            ? 'Extraction complete'
            : 'Drag radially or scroll to adjust'
        }
        className={`relative touch-none w-[264px] h-[264px] sm:w-[292px] sm:h-[292px] rounded-full flex items-center justify-center transition-all duration-500 ${
          showsShot ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        }`}
        style={{
          background: isSleeping
            ? 'radial-gradient(circle at 40% 35%, #55615B 0%, #3E4743 60%, #313835 100%)'
            : `radial-gradient(circle at 42% 36%, #E5EFE9 0%, ${accentLight} 38%, ${accentColor} 88%, #779887 100%)`,
          boxShadow: isSleeping
            ? '0 18px 40px rgba(0,0,0,0.12), inset 0 2px 10px rgba(255,255,255,0.12)'
            : showsShot
            ? `0 22px 54px rgba(120, 158, 139, 0.45), 0 0 0 8px rgba(145, 178, 161, 0.14), inset 0 4px 18px rgba(255, 255, 255, 0.65)`
            : '0 22px 45px rgba(126, 155, 140, 0.28), inset 0 4px 18px rgba(255, 255, 255, 0.7), inset 0 -10px 24px rgba(72, 102, 87, 0.2)',
        }}
      >
        {/* Live Crema / Matcha / Mist Canvas */}
        <canvas
          ref={canvasRef}
          width={292}
          height={292}
          className="absolute inset-0 w-full h-full rounded-full pointer-events-none"
        />

        {/* Subtle inner frosted atmosphere ring */}
        <div
          className="absolute inset-[18px] rounded-full pointer-events-none"
          style={{
            background: isSleeping
              ? 'radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 72%)'
              : 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 68%, transparent 100%)',
          }}
        />

        {/* Animated brewing crema/steam pulse rings */}
        {isBrewing && !isSleeping && (
          <div key={rippleKey} className="absolute inset-4 rounded-full pointer-events-none overflow-hidden">
            <div className="absolute inset-0 rounded-full border border-white/40 animate-ping" style={{ animationDuration: '2.4s' }} />
            <div className="absolute inset-6 rounded-full border border-white/25 animate-pulse" style={{ animationDuration: '1.6s' }} />
          </div>
        )}

        {/* One ripple each time the brew moves on to its next stage */}
        {isBrewing && !isSleeping && stageIndex > 0 && (
          <div key={stageIndex} className="absolute inset-4 rounded-full pointer-events-none overflow-hidden">
            <div className="brew-stage-ripple absolute inset-0 rounded-full border-2 border-white/70" />
          </div>
        )}

        {/* Finish: a glow inside the dial and two rings leaving its rim */}
        {finishing && (
          <>
            <div className="brew-finish-flash absolute inset-0 rounded-full pointer-events-none" />
            <div className="brew-finish-halo absolute inset-0 rounded-full pointer-events-none" />
            <div
              className="brew-finish-halo absolute inset-0 rounded-full pointer-events-none"
              style={{ animationDelay: '240ms' }}
            />
          </>
        )}

        {/* 60 Radial Luminous Dot-Matrix Perimeter Ring */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 300 300">
          {Array.from({ length: totalDots }).map((_, i) => {
            const angleDeg = -90 + (i / totalDots) * 360;
            const rad = (angleDeg * Math.PI) / 180;
            const r = 136;
            const cx = 150 + r * Math.cos(rad);
            const cy = 150 + r * Math.sin(rad);
            const isLit = isSleeping ? i % 5 === 0 : i < activeDots;
            const isHead = isBrewing && i === activeDots - 1;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={isHead ? 2.8 : isLit ? 1.7 : 1.3}
                fill={isLit ? '#FFFFFF' : 'rgba(255,255,255,0.32)'}
                opacity={isSleeping ? 0.25 : isLit ? 0.95 : 0.4}
                className={finishing ? 'brew-finish-dot' : undefined}
                style={finishing ? { animationDelay: `${i * 11}ms` } : undefined}
              />
            );
          })}
          {/* A ring around the dot the head reaches when the next stage begins */}
          {isBrewing &&
            !isSleeping &&
            stages.slice(1).map((s) => {
              const dot = Math.max(0, Math.round((s.startSec / brewTotalSec) * totalDots) - 1);
              const rad = ((-90 + (dot / totalDots) * 360) * Math.PI) / 180;
              return (
                <circle
                  key={s.startSec}
                  cx={150 + 136 * Math.cos(rad)}
                  cy={150 + 136 * Math.sin(rad)}
                  r={4.2}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={1}
                  opacity={elapsedSec >= s.startSec ? 0.95 : 0.6}
                />
              );
            })}
        </svg>

        {/* Center Readout Stack */}
        {isSleeping ? (
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="text-[11px] tracking-[0.2em] uppercase text-white/60 font-light">
              静寂 · Standby
            </span>
            <div className="mt-2 opacity-60">
              <DotMatrix value="--:--" dotSize={3.6} gap={1.8} charGap={6} color="#FFFFFF" />
            </div>
            <span className="mt-2 text-[10px] text-white/45">Press Power to wake</span>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center text-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playSoftTap(1.1);
                onResetToTimeMode();
              }}
              className="group flex flex-col items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span className="text-[15px] font-normal tracking-wide text-white/95 drop-shadow-sm">
                {modeLabel}
              </span>
              <span className="text-[10px] tracking-[0.12em] text-white/80 mt-0.5 mb-2">
                {modeJp}
              </span>
            </button>

            <div className={`my-0.5 transition-transform duration-150${finishing ? ' brew-finish-readout' : ''}`}>
              <DotMatrix
                value={readout}
                dotSize={4.2}
                gap={1.7}
                charGap={6.5}
                color="#FFFFFF"
                glow
              />
            </div>

            {isGrinding ? (
              <div className="mt-3 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/25 backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                <span className="text-[10px] tracking-widest text-white uppercase font-medium">
                  挽き中 · Grinding
                </span>
              </div>
            ) : isFinishing ? (
              <div className="mt-3 flex flex-col items-center">
                <div className="brew-finish-pill flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/30 backdrop-blur-sm">
                  <svg viewBox="0 0 12 12" className="w-3 h-3 text-white" aria-hidden="true">
                    <path
                      className="brew-finish-check"
                      d="M2.4 6.5 5 9 9.7 3.6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                    />
                  </svg>
                  <span className="text-[10px] tracking-widest text-white uppercase font-medium whitespace-nowrap">
                    抽出完了 · Complete
                  </span>
                </div>
                <div className="mt-1.5 flex w-[84px] items-center gap-[3px]" aria-hidden="true">
                  {stages.map((s) => (
                    <span
                      key={s.startSec}
                      className="h-[2px] min-w-[5px] rounded-full bg-white"
                      style={{ flexGrow: s.endSec - s.startSec, flexBasis: 0 }}
                    />
                  ))}
                </div>
              </div>
            ) : !isBrewing ? (
              <div className="mt-3 flex items-center gap-2 opacity-85 hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdjustValue(-1);
                    soundEngine.playDialTick(0.3);
                  }}
                  className="relative after:absolute after:-inset-2 w-6 h-6 rounded-full bg-white/20 hover:bg-white/35 active:scale-90 text-white text-xs flex items-center justify-center backdrop-blur-sm transition-all"
                >
                  −
                </button>
                <span className="text-[9.5px] text-white/90 tracking-wider uppercase font-medium px-1">
                  {activeMachineName ? activeMachineName : dialDisplayMode === 'time' ? 'Drag Dial' : 'Tune'}
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdjustValue(1);
                    soundEngine.playDialTick(0.75);
                  }}
                  className="relative after:absolute after:-inset-2 w-6 h-6 rounded-full bg-white/20 hover:bg-white/35 active:scale-90 text-white text-xs flex items-center justify-center backdrop-blur-sm transition-all"
                >
                  +
                </button>
              </div>
            ) : (
              <div className="mt-3 flex flex-col items-center" aria-live="polite">
                {/* Keyed by stage so the label animates in on every change */}
                <div
                  key={stageIndex}
                  className="brew-stage-pill flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  <span className="brew-stage-label text-[10px] tracking-widest text-white uppercase font-medium whitespace-nowrap">
                    {stage.jp} · {stage.en}
                  </span>
                </div>
                {/* One segment per stage, as long as the stage; the current one fills */}
                <div className="mt-1.5 flex w-[84px] items-center gap-[3px]" aria-hidden="true">
                  {stages.map((s, i) => {
                    const length = s.endSec - s.startSec;
                    const filled =
                      i < stageIndex
                        ? 1
                        : i > stageIndex
                        ? 0
                        : (Math.min(s.endSec, elapsedSec + 1) - s.startSec) / length;
                    return (
                      <span
                        key={s.startSec}
                        className="h-[2px] min-w-[5px] overflow-hidden rounded-full bg-white/30"
                        style={{ flexGrow: length, flexBasis: 0 }}
                      >
                        <span
                          className="block h-full rounded-full bg-white"
                          style={{
                            width: `${Math.max(0, Math.min(1, filled)) * 100}%`,
                            transition: i === stageIndex ? 'width 1s linear' : undefined,
                          }}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Curved Frosted Sage Arc Control (Draggable + Tappable) */}
      <div
        ref={arcRef}
        onPointerDown={handleArcPointerDown}
        onPointerMove={handleArcPointerMove}
        onPointerUp={handleArcPointerUp}
        onPointerCancel={handleArcPointerUp}
        title="Drag capsule or tap to switch Temp / Bloom / Dose"
        className={`relative -ml-3 sm:-ml-1 w-[92px] h-[250px] flex items-center justify-center shrink-0 touch-none ${
          isSleeping ? 'cursor-default' : dragArcAngle !== null ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
          viewBox="0 0 92 250"
          className="w-full h-full overflow-visible pointer-events-none drop-shadow-[0_12px_22px_rgba(116,149,133,0.22)]"
        >
          <defs>
            <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accentLight} />
              <stop offset="50%" stopColor={accentColor} />
              <stop offset="100%" stopColor="#7E9E8E" />
            </linearGradient>
          </defs>
          <path
            d={`M ${pTop.x.toFixed(1)} ${pTop.y.toFixed(1)} A ${arcR} ${arcR} 0 0 1 ${pBot.x.toFixed(1)} ${pBot.y.toFixed(1)}`}
            fill="none"
            stroke="url(#arcGrad)"
            strokeWidth="44"
            strokeLinecap="round"
            opacity={isSleeping ? 0.35 : 0.94}
          />
          <path
            d={`M ${pTop.x.toFixed(1)} ${pTop.y.toFixed(1)} A ${arcR} ${arcR} 0 0 1 ${pBot.x.toFixed(1)} ${pBot.y.toFixed(1)}`}
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="42"
            strokeLinecap="round"
            style={{ mixBlendMode: 'overlay' }}
          />
        </svg>

        {/* Smooth Gliding Frosted Glass Capsule Thumb */}
        <div
          className={`absolute pointer-events-none ${
            dragArcAngle !== null
              ? 'transition-none scale-105'
              : 'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
          style={{
            left: `${thumbPos.x}px`,
            top: `${thumbPos.y}px`,
            width: '56px',
            height: '64px',
            transform: `translate(-50%, -50%) rotate(${thumbAngle}deg)`,
          }}
        >
          <div
            className="w-full h-full rounded-[20px] border border-white/65 backdrop-blur-md"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.48) 0%, rgba(210,228,218,0.32) 55%, rgba(255,255,255,0.24) 100%)',
              boxShadow:
                '0 10px 24px rgba(55, 78, 67, 0.2), inset 0 1.5px 4px rgba(255,255,255,0.85)',
            }}
          />
        </div>

        {/* 3 Interactive Arc Buttons Positioned Along the Arc */}
        {[
          { id: 'temp' as const, label: '湯温 · Temperature', pos: pTop, icon: <Thermometer className="w-[18px] h-[18px]" strokeWidth={1.7} /> },
          { id: 'bloom' as const, label: '蒸らし · Bloom', pos: pMid, icon: <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.7} /> },
          { id: 'dose' as const, label: '豆量 · Bean Dose', pos: pBot, icon: <BeanIcon className="w-[18px] h-[18px]" /> },
        ].map((item, idx) => {
          const active = activeArcMode === item.id && dialDisplayMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={isSleeping}
              title={item.label}
              onClick={() => {
                if (suppressButtonClickRef.current) return;
                soundEngine.playArcSlide(idx);
                onSelectArcMode(item.id);
              }}
              style={{
                left: `${item.pos.x}px`,
                top: `${item.pos.y}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                active ? 'text-white scale-110' : 'text-white/80 hover:text-white hover:scale-105'
              }`}
            >
              {item.icon}
            </button>
          );
        })}
      </div>
    </div>
  );
});
BrewingDial.displayName = 'BrewingDial';
