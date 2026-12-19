import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Sparkles,
  Coffee,
  Play,
  Square,
  Sliders,
  Award,
  Check,
  CloudRain,
  Flame,
  VolumeX,
  Sun,
  Sunset,
  Moon,
  Download,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { BeanItem, BrewProfile, ShotLog, SUPPORT_PAGE_URL, SUPPORT_PAGE_LIVE } from '../data/kissaData';
import { DotMatrix } from './DotMatrix';
import { AmbientMode, soundEngine } from '../audio/soundEngine';

export interface ThemePalette {
  id: string;
  name: string;
  jpName: string;
  accent: string;
  accentLight: string;
  cardTint: string;
}

export type KomorebiMode = 'morning' | 'dusk' | 'night';

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'matcha',
    name: 'Matcha Celadon',
    jpName: '青磁抹茶 · Celadon Green (Default)',
    accent: '#8BA99B',
    accentLight: '#B5CCC0',
    cardTint: '#DCE6E1',
  },
  {
    id: 'sakura',
    name: 'Sakura Mist',
    jpName: '桜鼠 · Soft Cherry Mist',
    accent: '#B39398',
    accentLight: '#D7C1C5',
    cardTint: '#EAE0E2',
  },
  {
    id: 'sumi',
    name: 'Kyoto Sumi Slate',
    jpName: '墨色 · Ink Stone Zen',
    accent: '#7E8884',
    accentLight: '#AEB7B3',
    cardTint: '#DFE3E1',
  },
];

interface BeansViewProps {
  beans: BeanItem[];
  activeBeanId: string;
  onSelectBean: (bean: BeanItem) => void;
}

export const BeansView = React.memo<BeansViewProps>(({ beans, activeBeanId, onSelectBean }) => {
  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex-1 min-w-[200px]">
          <h2 className="text-lg font-medium text-[#232624]">
            豆蔵 · Japanese Roastery & Tea Vault
          </h2>
          <p className="text-xs text-[#737874] mt-0.5">
            Beans &amp; Tea — Pick a lot below and temperature, dose, and curve auto-tune for your brew.
          </p>
        </div>
        <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full bg-[#E5E6E3] text-[11px] text-[#555A57]">
          {beans.length} 銘柄 · Curated Lots
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {beans.map((bean) => {
          const isSelected = bean.id === activeBeanId;
          return (
            <button
              key={bean.id}
              type="button"
              onClick={() => {
                soundEngine.playMachineSelect();
                onSelectBean(bean);
              }}
              className={`text-left rounded-[22px] p-5 transition-all duration-200 active:scale-[0.985] border ${
                isSelected
                  ? 'bg-[#DDE7E2] border-[#8BA99B] shadow-[0_12px_28px_rgba(123,155,140,0.18)]'
                  : 'bg-[#ECECE9] border-white/60 hover:bg-[#E7EAE8] shadow-[0_6px_18px_rgba(0,0,0,0.03)]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: bean.colorSwatch }}
                    />
                    <span className="text-[11px] tracking-wider text-[#666C68] uppercase font-medium">
                      {bean.roaster}
                    </span>
                  </div>
                  <h3 className="text-[16px] font-medium text-[#1F2220] mt-1">{bean.name}</h3>
                  <div className="text-[11px] text-[#6B716D]">{bean.jpName}</div>
                </div>
                {isSelected && (
                  <span className="min-[360px]:shrink-0 min-[360px]:whitespace-nowrap px-2.5 py-1 rounded-full bg-[#1C1E1D] text-white text-[10px] flex items-center gap-1">
                    <Check className="w-3 h-3" /> 装着済 · Loaded
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {bean.notes.map((n) => (
                  <span
                    key={n}
                    className="px-2.5 py-0.5 rounded-full bg-white/65 text-[#424744] text-[10px]"
                  >
                    {n}
                  </span>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between text-xs text-[#555A57]">
                <span>{bean.roastLevel}</span>
                <div className="flex items-center gap-3">
                  <DotMatrix value={`${bean.temp}°`} dotSize={1.7} gap={0.7} charGap={2.2} color="#2B2E2C" />
                  <DotMatrix value={`${bean.dose.toFixed(1)}g`} dotSize={1.7} gap={0.7} charGap={2.2} color="#2B2E2C" />
                  <DotMatrix value={`${bean.timeSec}s`} dotSize={1.7} gap={0.7} charGap={2.2} color="#2B2E2C" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});
BeansView.displayName = 'BeansView';

interface ProfilesViewProps {
  profiles: BrewProfile[];
  activeProfileId: string;
  onSelectAndBrew: (profileId: string) => void;
}

export const ProfilesView = React.memo<ProfilesViewProps>(({
  profiles,
  activeProfileId,
  onSelectAndBrew,
}) => {
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      soundEngine.stopBrewAudio(false);
    };
  }, []);

  const handleTogglePreview = (p: BrewProfile) => {
    if (previewingId === p.id) {
      soundEngine.playMechanicalClick(0.9, 0.75);
      soundEngine.stopBrewAudio(false);
      setPreviewingId(null);
      return;
    }
    soundEngine.playMechanicalClick(1.08, 0.8);
    setPreviewingId(p.id);
    soundEngine.previewBrewAudio(p.audioMode, 2200, () => {
      setPreviewingId((curr) => (curr === p.id ? null : curr));
    });
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      <div>
        <h2 className="text-lg font-medium text-[#232624]">
          抽出譜 · Japanese Extraction Recipes
        </h2>
        <p className="text-xs text-[#737874] mt-0.5">
          Brew Presets — Tap Preview to hear the extraction sound, or Load to send it straight to the dial.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {profiles.map((p) => {
          const active = p.id === activeProfileId;
          const isPreviewing = previewingId === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-[22px] p-5 border transition-all ${
                active
                  ? 'bg-[#DDE7E2] border-[#8BA99B]'
                  : 'bg-[#ECECE9] border-white/60'
              }`}
            >
              <div className="flex flex-wrap lg:flex-nowrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#6B736E]">{p.jpName}</div>
                  <h3 className="text-[16px] font-medium text-[#1E201F] mt-0.5">{p.name}</h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  <button
                    type="button"
                    onClick={() => handleTogglePreview(p)}
                    title="Preview ASMR Extraction Sound (2.2s)"
                    className={`tactile-btn px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 border transition-all ${
                      isPreviewing
                        ? 'bg-[#6F8F7F] border-[#6F8F7F] text-white shadow-sm animate-pulse'
                        : 'bg-white/85 hover:bg-white border-black/5 text-[#2C312E]'
                    }`}
                  >
                    {isPreviewing ? (
                      <>
                        <Square className="w-2.5 h-2.5 fill-white" />
                        <span>試聴中 · Playing</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-[#2C312E]" />
                        <span>試聴 · Preview</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.stopBrewAudio(false);
                      setPreviewingId(null);
                      soundEngine.playMechanicalClick(1.1, 0.9);
                      onSelectAndBrew(p.id);
                    }}
                    className="tactile-btn px-3.5 py-1.5 rounded-full bg-[#191B1A] hover:bg-[#2A2D2B] text-white text-xs flex items-center gap-1 transition-all"
                  >
                    <span>選択 · Load</span>
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#5E6460] mt-2.5 leading-relaxed">{p.description}</p>
              <div className="mt-4 pt-3 border-t border-black/5 grid grid-cols-4 gap-2 text-[10px] text-[#6D736F]">
                <div>
                  <div>湯温 · Temp</div>
                  <div className="mt-1">
                    <DotMatrix value={`${p.targetTemp}°`} dotSize={1.6} gap={0.7} charGap={2} color="#232624" />
                  </div>
                </div>
                <div>
                  <div>蒸らし · Bloom</div>
                  <div className="mt-1">
                    <DotMatrix value={`${p.bloomSec}s`} dotSize={1.6} gap={0.7} charGap={2} color="#232624" />
                  </div>
                </div>
                <div>
                  <div>時間 · Time</div>
                  <div className="mt-1">
                    <DotMatrix value={`${p.targetTimeSec}s`} dotSize={1.6} gap={0.7} charGap={2} color="#232624" />
                  </div>
                </div>
                <div>
                  <div>抽出量 · Yield</div>
                  <div className="mt-1 font-mono text-xs font-medium text-[#232624]">
                    {p.predictedOutput}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
ProfilesView.displayName = 'ProfilesView';

interface AnalyticsViewProps {
  logs: ShotLog[];
  onReturnOverview: () => void;
  onInspectShot: (shot: ShotLog) => void;
}

export const AnalyticsView = React.memo<AnalyticsViewProps>(({
  logs,
  onReturnOverview,
  onInspectShot,
}) => {
  const avgEy =
    logs.length > 0
      ? (
          logs.reduce((sum, l) => sum + (parseFloat(l.ey) || 20), 0) / logs.length
        ).toFixed(1)
      : '20.5';
  const avgTds =
    logs.length > 0
      ? (
          logs.reduce((sum, l) => sum + (parseFloat(l.tds) || 9.0), 0) / logs.length
        ).toFixed(1)
      : '9.1';

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex-1 min-w-[200px]">
          <h2 className="text-lg font-medium text-[#232624]">
            詳細分析 · Extraction Telemetry & Shot Log
          </h2>
          <p className="text-xs text-[#737874] mt-0.5">
            Brew Diary — Every finished shot is saved here. Tap any row to view or share its Brew-master Card.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playMechanicalClick(1.0, 0.8);
            onReturnOverview();
          }}
          className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full bg-[#191B1A] text-white text-xs hover:bg-[#2A2D2B] active:scale-95 transition-all"
        >
          ← Back to Dial
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Avg Extraction Yield', val: `${avgEy}%`, sub: '収率 · Optimal Sweet' },
          { label: 'Avg TDS', val: `${avgTds}%`, sub: '濃度 · Syrupy Clarity' },
          { label: 'Shots Logged', val: `${logs.length}`, sub: '本日 · Today in Lab' },
          { label: 'Thermal Stability', val: '99.4%', sub: '温度安定性 · ±0.2°C' },
        ].map((stat, idx) => (
          <div key={idx} className="rounded-[20px] bg-[#ECECE9] p-4 border border-white/60">
            <div className="text-[11px] text-[#707571]">{stat.label}</div>
            <div className="mt-2">
              <DotMatrix value={stat.val} dotSize={2.3} gap={0.9} charGap={3} color="#232624" />
            </div>
            <div className="text-[10px] text-[#838985] mt-2">{stat.sub}</div>
          </div>
        ))}
      </div>

      <div className="rounded-[22px] bg-[#ECECE9] p-4 border border-white/60 overflow-x-auto">
        <div className="text-xs font-medium text-[#343835] mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-[#6B8B7C]" /> 抽出履歴 · Recent Extractions (Click for Tasting Card)
        </div>
        <div className="space-y-2">
          {logs.map((log) => (
            <button
              key={log.id}
              type="button"
              onClick={() => {
                soundEngine.playMechanicalClick(1.05, 0.85);
                onInspectShot(log);
              }}
              className="w-full text-left rounded-2xl bg-white/75 hover:bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors cursor-pointer active:scale-[0.995]"
            >
              <div>
                <div className="text-xs font-medium text-[#1F2220]">{log.beanName}</div>
                <div className="text-[10px] text-[#737874]">
                  {log.profileName} · {log.timestamp}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 whitespace-nowrap text-xs text-[#454A47]">
                <span>{log.temp}°C</span>
                <span>{log.durationSec}s</span>
                <span>{log.peakBar.toFixed(1)} bar</span>
                <span className="font-medium text-[#4E7160]">EY {log.ey}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCE7E1] text-[#2B4337] text-[10px] font-medium">
                  {log.yieldGrams.toFixed(1)}g · 喫茶票 Card
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
});
AnalyticsView.displayName = 'AnalyticsView';

interface SettingsViewProps {
  muted: boolean;
  volume: number;
  crispness: number;
  roomReverb: number;
  ambient: AmbientMode;
  activeThemeId: string;
  komorebi: KomorebiMode;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onCrispnessChange: (v: number) => void;
  onRoomReverbChange: (v: number) => void;
  onAmbientChange: (a: AmbientMode) => void;
  onThemeChange: (id: string) => void;
  onKomorebiChange: (k: KomorebiMode) => void;
  canInstallPwa?: boolean;
  isStandalone?: boolean;
  onInstallPwa?: () => void;
}

export const SettingsView = React.memo<SettingsViewProps>(({
  muted,
  volume,
  crispness,
  roomReverb,
  ambient,
  activeThemeId,
  komorebi,
  onToggleMute,
  onVolumeChange,
  onCrispnessChange,
  onRoomReverbChange,
  onAmbientChange,
  onThemeChange,
  onKomorebiChange,
  canInstallPwa,
  isStandalone,
  onInstallPwa,
}) => {
  return (
    <div className="space-y-4 animate-fadeIn">
      <div>
        <h2 className="text-lg font-medium text-[#232624]">
          設定 · ASMR Sound Engine & Wabi-Sabi Atmosphere
        </h2>
        <p className="text-xs text-[#737874] mt-0.5">
          Studio Preferences — Adjust ASMR sound feel, background rain or kettle, lighting, and glaze color.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ASMR Audio Mixer */}
        <div className="rounded-[22px] bg-[#ECECE9] p-5 border border-white/60 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#232624]">
              <Sliders className="w-4 h-4 text-[#6B8B7C]" /> 音響調整 · ASMR Tactile Mixer
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.init().then(() => {
                  onToggleMute();
                  soundEngine.playMechanicalClick(1.0, 0.85);
                });
              }}
              className={`min-[360px]:shrink-0 min-[360px]:whitespace-nowrap px-3 py-1 rounded-full text-xs flex items-center gap-1.5 transition-all ${
                muted ? 'bg-[#D8DAD7] text-[#4C514E]' : 'bg-[#191B1A] text-white'
              }`}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {muted ? '消音 · Muted' : '再生中 · Audio On'}
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#5F6461] mb-1.5">
              <span>音量 · Master Volume</span>
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="音量 · Master Volume"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => {
                onVolumeChange(parseFloat(e.target.value));
                soundEngine.playDialTick(parseFloat(e.target.value));
              }}
              className="w-full accent-[#7E9E8E] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#5F6461] mb-1.5">
              <span>打鍵感 · Switch Crispness (Wood ↔ Ceramic)</span>
              <span>{Math.round(crispness * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="打鍵感 · Switch Crispness (Wood ↔ Ceramic)"
              min={0.35}
              max={1.25}
              step={0.05}
              value={crispness}
              onChange={(e) => {
                onCrispnessChange(parseFloat(e.target.value));
                soundEngine.playMechanicalClick(1.0, 0.85);
              }}
              className="w-full accent-[#7E9E8E] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#5F6461] mb-1.5">
              <span>空間響き · Kyoto Cedar Room Reverb</span>
              <span>{Math.round((roomReverb / 0.5) * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="空間響き · Kyoto Cedar Room Reverb"
              min={0}
              max={0.5}
              step={0.02}
              value={roomReverb}
              onChange={(e) => {
                onRoomReverbChange(parseFloat(e.target.value));
                soundEngine.playSoftTap(1.05);
              }}
              className="w-full accent-[#7E9E8E] cursor-pointer"
            />
          </div>

          <div className="pt-2">
            <div className="text-[11px] text-[#707571] mb-2">試聴パッド · ASMR Sound Test Pad (0ms Latency)</div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Keycap Click', fn: () => soundEngine.playMechanicalClick(1.0, 1.0) },
                { label: 'Glass Arc', fn: () => soundEngine.playArcSlide(1) },
                { label: 'Grinder Burr', fn: () => soundEngine.playGrinderBurr(1.1, 260) },
                { label: 'Ceramic Pour', fn: () => soundEngine.playWaterPour(0.9) },
                { label: 'Steam Purge', fn: () => soundEngine.playSteamPurge() },
                { label: 'Shishi-odoshi (鹿威し)', fn: () => soundEngine.playShishiOdoshi(0.9) },
                { label: 'Rin Bell (鈴)', fn: () => soundEngine.playRinChime() },
                { label: 'Hanko Seal (印)', fn: () => soundEngine.playHankoStamp() },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.fn}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#DCE7E1] active:scale-95 text-[11px] text-[#2A2D2B] shadow-sm transition-all"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Kyoto Ambient + Komorebi + Theme */}
        <div className="space-y-4">
          <div className="rounded-[22px] bg-[#ECECE9] p-5 border border-white/60">
            <div className="flex items-center gap-2 text-sm font-medium text-[#232624] mb-3">
              <Sparkles className="w-4 h-4 text-[#6B8B7C]" /> 環境音 · Kyoto Ambient Soundscape
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'none' as const, label: 'Silence', jp: '無音 · Quiet', icon: <VolumeX className="w-4 h-4" /> },
                { id: 'matsukaze' as const, label: 'Kettle', jp: '松風 · Simmer', icon: <Flame className="w-4 h-4" /> },
                { id: 'amaoto' as const, label: 'Kyoto Rain', jp: '雨音 · Rain', icon: <CloudRain className="w-4 h-4" /> },
              ].map((item) => {
                const active = ambient === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playMechanicalClick(1.08, 0.8);
                      onAmbientChange(item.id);
                    }}
                    className={`rounded-2xl p-3 flex flex-col items-center gap-1 transition-all active:scale-95 ${
                      active
                        ? 'bg-[#191B1A] text-white shadow-md'
                        : 'bg-white/75 hover:bg-white text-[#353936]'
                    }`}
                  >
                    {item.icon}
                    <span className="text-xs font-medium">{item.label}</span>
                    <span className="text-[10px] opacity-75">{item.jp}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Komorebi Dappled Sunlight Mode */}
          <div className="rounded-[22px] bg-[#ECECE9] p-5 border border-white/60">
            <div className="flex items-center gap-2 text-sm font-medium text-[#232624] mb-3">
              <Sun className="w-4 h-4 text-[#6B8B7C]" /> 木漏れ日 · Komorebi Light Atmosphere
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'morning' as const, label: 'Morning', jp: '朝霧 · Mist', icon: <Sun className="w-4 h-4" /> },
                { id: 'dusk' as const, label: 'Dusk', jp: '夕暮れ · Amber', icon: <Sunset className="w-4 h-4" /> },
                { id: 'night' as const, label: 'Night', jp: '夜静 · Indigo', icon: <Moon className="w-4 h-4" /> },
              ].map((k) => {
                const active = komorebi === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playArcSlide(1);
                      onKomorebiChange(k.id);
                    }}
                    className={`rounded-2xl p-2.5 flex flex-col items-center gap-1 transition-all active:scale-95 ${
                      active
                        ? 'bg-[#191B1A] text-white shadow-md'
                        : 'bg-white/75 hover:bg-white text-[#353936]'
                    }`}
                  >
                    {k.icon}
                    <span className="text-xs font-medium">{k.label}</span>
                    <span className="text-[10px] opacity-75">{k.jp}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[22px] bg-[#ECECE9] p-5 border border-white/60">
            <div className="flex items-center gap-2 text-sm font-medium text-[#232624] mb-3">
              <Coffee className="w-4 h-4 text-[#6B8B7C]" /> 釉薬色 · Ceramic Glaze Palette
            </div>
            <div className="space-y-2">
              {THEME_PALETTES.map((t) => {
                const active = t.id === activeThemeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playArcSlide(2);
                      onThemeChange(t.id);
                    }}
                    className={`w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between transition-all ${
                      active ? 'bg-white shadow-sm ring-1 ring-[#8BA99B]' : 'bg-white/55 hover:bg-white/85'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-5 h-5 rounded-full border border-white shadow-inner"
                        style={{ backgroundColor: t.accent }}
                      />
                      <div className="text-left">
                        <div className="text-xs font-medium text-[#222523]">{t.name}</div>
                        <div className="text-[10px] text-[#757A76]">{t.jpName}</div>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#5D7F6E]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Install Countertop Web App + Calm Independent Support */}
          <div className="rounded-[22px] bg-[#ECECE9] p-5 border border-white/60 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[#232624]">
                <Download className="w-4 h-4 text-[#6B8B7C]" /> 卓上導入 · Countertop Web App
              </div>
              {isStandalone ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCE7E1] text-[#2B4337] text-[10px] font-medium">
                  導入済 · Installed
                </span>
              ) : canInstallPwa && onInstallPwa ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMechanicalClick(1.12, 0.85);
                    onInstallPwa();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#191B1A] hover:bg-[#2A2D2B] text-white text-[11px] font-medium active:scale-95 transition-all"
                >
                  導入 · Install App
                </button>
              ) : (
                <span className="text-[10px] text-[#737874]">Chrome / Safari Dock Ready</span>
              )}
            </div>
            <p className="text-[11px] text-[#666C68] leading-relaxed">
              {isStandalone
                ? 'Running in standalone countertop mode with offline support.'
                : canInstallPwa
                ? 'Install Brew-master directly to your Mac, Windows, or tablet dock for instant fullscreen brewing offline.'
                : 'On iPad/iPhone Safari, tap Share → Add to Home Screen. On desktop Chrome/Edge, click the install icon in the address bar.'}
            </p>

            <div className="pt-2.5 border-t border-black/8 flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-[11px] text-[#5B615D]">
                {SUPPORT_PAGE_LIVE
                  ? 'Indie & ad-free forever · Your coffee tip funds new roasters & ASMR sounds.'
                  : 'Indie & ad-free forever · Optional support page (UPI & PayPal) launching soon.'}
              </p>
              {SUPPORT_PAGE_LIVE ? (
                <a
                  href={SUPPORT_PAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundEngine.playRinChime()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#DCE7E1] text-[#22342B] text-[11px] font-medium border border-black/5 shadow-sm transition-all active:scale-95"
                >
                  <Coffee className="w-3.5 h-3.5 text-[#5D7F6E]" />
                  <span>一杯奢る · Support ☺️</span>
                  <ArrowUpRight className="w-3 h-3 opacity-65" />
                </a>
              ) : (
                <span
                  aria-disabled="true"
                  title="Support page launching soon — UPI & PayPal"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/55 text-[#9AA19B] text-[11px] font-medium border border-black/5 shadow-sm"
                >
                  <Coffee className="w-3.5 h-3.5 text-[#AFB8B1]" />
                  <span>一杯奢る · 近日公開</span>
                  <Clock className="w-3 h-3 opacity-55" />
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
SettingsView.displayName = 'SettingsView';
