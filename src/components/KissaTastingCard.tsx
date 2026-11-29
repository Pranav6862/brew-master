import React, { useEffect, useState } from 'react';
import { X, Sparkles, Copy, Check, Download, Coffee, ArrowUpRight, Link2, Clock } from 'lucide-react';
import { ShotLog, BrewProfile, BeanItem, SUPPORT_PAGE_URL, SUPPORT_PAGE_LIVE } from '../data/kissaData';
import { DotMatrix } from './DotMatrix';
import { soundEngine } from '../audio/soundEngine';

interface KissaTastingCardProps {
  shot: ShotLog;
  profile?: BrewProfile;
  bean?: BeanItem;
  shareUrl?: string;
  onClose: () => void;
}

export const KissaTastingCard: React.FC<KissaTastingCardProps> = ({
  shot,
  profile,
  bean,
  shareUrl,
  onClose,
}) => {
  const [stamped, setStamped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedPngStatus, setSavedPngStatus] = useState<boolean>(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setStamped(true);
      soundEngine.playHankoStamp();
    }, 180);
    return () => window.clearTimeout(t);
  }, []);

  const handleCopySummary = async () => {
    soundEngine.playMechanicalClick(1.12, 0.85);
    const notes = (bean?.notes ?? ['Silky Crema', 'Yuzu', 'Sweet Cacao']).join(', ');
    const summary = `KISSA-01 喫茶記録 · ${shot.beanName} (${shot.profileName})\nTemp: ${shot.temp}°C | Time: ${shot.durationSec}s | Peak: ${shot.peakBar.toFixed(1)} bar | Yield: ${shot.yieldGrams.toFixed(1)}g (${shot.ey} EY · ${shot.tds} TDS)\nNotes: ${notes}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard is restricted
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleCopyLink = async () => {
    soundEngine.playMechanicalClick(1.15, 0.85);
    const url = shareUrl ?? window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const pts = profile?.points ?? [
    { t: 0, pressure: 2 },
    { t: 0.3, pressure: 8 },
    { t: 0.6, pressure: 10 },
    { t: 1, pressure: 7 },
  ];

  const svgPath = pts
    .map((p, i) => {
      const x = 10 + p.t * 220;
      const y = 52 - (p.pressure / 14) * 42;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const drawRoundedRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) => {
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
  };

  const handleDownloadPng = () => {
    soundEngine.playMechanicalClick(1.18, 0.9);
    const canvas = document.createElement('canvas');
    const scale = 2;
    const w = 420;
    const h = 540;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(scale, scale);

    // Washi alabaster background
    ctx.fillStyle = '#F3F3EF';
    ctx.fillRect(0, 0, w, h);

    // Outer subtle card border
    ctx.strokeStyle = '#DCE2DE';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    // Header
    ctx.fillStyle = '#6D7570';
    ctx.font = '500 11px Inter, sans-serif';
    ctx.fillText('KISSA-01  ·  喫茶記録  KISSA TASTING CARD', 34, 48);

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
    const notes = bean?.notes ?? ['Silky Crema', 'Yuzu', 'Sweet Cacao'];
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
    ctx.fillText('KISSA-01 Kyoto Telemetry Lab', 34, 496);

    const filename = `kissa-tasting-${shot.id}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    let href = dataUrl;
    let blobUrlToRevoke: string | null = null;

    try {
      const bin = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'image/png' });
      blobUrlToRevoke = URL.createObjectURL(blob);
      href = blobUrlToRevoke;
    } catch {
      // Fall back to direct data URL
    }

    const link = document.createElement('a');
    link.download = filename;
    link.href = href;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    window.setTimeout(() => {
      try {
        document.body.removeChild(link);
      } catch {
        // ignore
      }
      if (blobUrlToRevoke) {
        URL.revokeObjectURL(blobUrlToRevoke);
      }
    }, 60000);

    setSavedPngStatus(true);
    window.setTimeout(() => setSavedPngStatus(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-sm animate-fadeIn"
      onClick={() => {
        soundEngine.playSoftTap(0.95);
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[360px] max-h-[92vh] overflow-y-auto rounded-[28px] p-6 border border-white/85 shadow-[0_32px_70px_rgba(25,35,30,0.28)]"
        style={{
          background: 'linear-gradient(160deg, #F7F7F4 0%, #EFEFE9 100%)',
        }}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playMechanicalClick(0.95, 0.75);
            onClose();
          }}
          className="tactile-btn absolute top-4 right-4 w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-[#454A47] shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Header */}
        <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#6D7570]">
          <Sparkles className="w-3.5 h-3.5 text-[#7A9E8D]" />
          <span>喫茶記録 · Kissa Tasting Card</span>
        </div>

        <div className="mt-3 pr-8">
          <h3 className="text-[19px] font-medium text-[#1E211F] leading-snug">
            {shot.beanName}
          </h3>
          <div className="text-[11px] text-[#6B726D] mt-0.5">
            {bean ? bean.jpName : `${shot.profileName} · Kyoto Lab`}
          </div>
          <div className="text-[10px] text-[#8B918D] mt-1">
            {shot.profileName} · {shot.timestamp}
          </div>
        </div>

        {/* Mini Pressure Curve Silhouette */}
        <div className="mt-4 rounded-2xl bg-[#88A798] p-3.5 text-white relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] text-white/80 mb-1">
            <span>抽出曲線 · Extraction Curve</span>
            <span>Peak {shot.peakBar.toFixed(1)} bar</span>
          </div>
          <svg viewBox="0 0 240 60" className="w-full h-14 overflow-visible">
            <path
              d={svgPath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Dot Matrix Telemetry Grid */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[#E7E8E4] p-3">
            <div className="text-[9.5px] text-[#757A76] mb-1.5">湯温 · Temp</div>
            <DotMatrix value={`${shot.temp}°C`} dotSize={1.8} gap={0.75} charGap={2.3} color="#222523" />
          </div>
          <div className="rounded-2xl bg-[#E7E8E4] p-3">
            <div className="text-[9.5px] text-[#757A76] mb-1.5">時間 · Time</div>
            <DotMatrix value={`${shot.durationSec}s`} dotSize={1.8} gap={0.75} charGap={2.3} color="#222523" />
          </div>
          <div className="rounded-2xl bg-[#E7E8E4] p-3">
            <div className="text-[9.5px] text-[#757A76] mb-1.5">抽出量 · Yield</div>
            <DotMatrix value={`${shot.yieldGrams.toFixed(0)}g`} dotSize={1.8} gap={0.75} charGap={2.3} color="#222523" />
          </div>
        </div>

        {/* Flavor Notes + Refractometer */}
        <div className="mt-4 pt-3.5 border-t border-black/8 flex items-end justify-between gap-3">
          <div>
            <div className="text-[10px] text-[#737975] mb-1">
              香味 · Tasting Notes ({shot.ey} EY · {shot.tds} TDS)
            </div>
            <div className="text-[10.5px] font-medium text-[#466355] mb-1.5">
              {shot.tasteNote ?? '甘味調和 · Sweet & Balanced'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(bean?.notes ?? ['Silky Crema', 'Yuzu', 'Sweet Cacao']).map((n) => (
                <span
                  key={n}
                  className="px-2.5 py-0.5 rounded-full bg-white text-[#3B403D] text-[10px] border border-black/5"
                >
                  {n}
                </span>
              ))}
            </div>
          </div>

          {/* Vermilion Japanese Hanko Seal Stamp */}
          <button
            type="button"
            title="Re-stamp Hanko Seal"
            onClick={() => {
              setStamped(false);
              setTimeout(() => {
                setStamped(true);
                soundEngine.playHankoStamp();
              }, 40);
            }}
            className={`shrink-0 w-14 h-14 rounded-xl border-2 border-[#C2503C] flex flex-col items-center justify-center text-[#C2503C] transition-all duration-200 ${
              stamped ? 'scale-100 opacity-90 rotate-[-6deg]' : 'scale-125 opacity-0 rotate-0'
            }`}
            style={{
              background: 'rgba(185, 74, 62, 0.05)',
            }}
          >
            <span className="text-[13px] font-semibold tracking-widest leading-none">喫茶</span>
            <span className="text-[13px] font-semibold tracking-widest leading-none mt-0.5">完印</span>
            <span className="text-[7px] uppercase tracking-wider mt-0.5 font-medium">Brewed</span>
          </button>
        </div>

        {/* Share / Download Tasting Summary */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="tactile-btn h-9 rounded-full bg-[#191B1A] hover:bg-[#292C2A] text-white text-[10.5px] font-medium flex items-center justify-center gap-1 shadow-sm"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#9CC0AE]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? '複写 · Copied' : '記録 · Note'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            title="Copy Shareable Recipe URL"
            className="tactile-btn h-9 rounded-full bg-white/85 hover:bg-white text-[#232624] text-[10.5px] font-medium flex items-center justify-center gap-1 border border-black/5 shadow-sm"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#5D7F6E]" /> : <Link2 className="w-3.5 h-3.5 text-[#5D7F6E]" />}
            <span>{copiedLink ? '完了 · Copied' : '共有 · Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="tactile-btn h-9 rounded-full bg-[#DCE7E1] hover:bg-[#CEE0D6] text-[#22342B] text-[10.5px] font-medium flex items-center justify-center gap-1 border border-[#8BA99B]/40"
          >
            {savedPngStatus ? <Check className="w-3.5 h-3.5 text-[#3D6351]" /> : <Download className="w-3.5 h-3.5" />}
            <span>{savedPngStatus ? '保存済 · Saved' : '保存 · PNG'}</span>
          </button>
        </div>

        {/* Optional support — hosted payment page, no checkout code in-app */}
        <div className="mt-3 pt-2.5 border-t border-black/8 text-center">
          <p className="text-[10px] text-[#6E7470] mb-1.5">
            {SUPPORT_PAGE_LIVE
              ? 'Indie studio · Your coffee tip keeps KISSA-01 100% free & ad-free'
              : 'Indie studio · Support page (UPI & PayPal) launching soon'}
          </p>
          {SUPPORT_PAGE_LIVE ? (
            <a
              href={SUPPORT_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => soundEngine.playRinChime()}
              className="tactile-btn w-full h-9 rounded-full bg-white/80 hover:bg-white text-[#2A3B32] text-[11px] font-medium flex items-center justify-center gap-1.5 border border-black/5 shadow-sm transition-all"
            >
              <Coffee className="w-3.5 h-3.5 text-[#5D7F6E]" />
              <span>一杯奢る · Support ☺️</span>
              <ArrowUpRight className="w-3 h-3 opacity-65" />
            </a>
          ) : (
            <span
              aria-disabled="true"
              title="Support page launching soon — UPI & PayPal"
              className="w-full h-9 rounded-full bg-white/45 text-[#9AA19B] text-[11px] font-medium flex items-center justify-center gap-1.5 border border-black/5 shadow-sm"
            >
              <Coffee className="w-3.5 h-3.5 text-[#AFB8B1]" />
              <span>一杯奢る · 近日公開</span>
              <Clock className="w-3 h-3 opacity-55" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
