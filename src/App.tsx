import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Home,
  ShoppingBag,
  Compass,
  Settings,
  Bell,
  Plus,
  Thermometer,
  Droplets,
  Wifi,
  FileText,
  Link2,
  Wind,
  Power,
  Volume2,
  VolumeX,
  Coffee,
  Check,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Maximize2,
  Minimize2,
  Bluetooth,
} from 'lucide-react';
import { DotMatrix } from './components/DotMatrix';
import { BrewingDial, DialMode } from './components/BrewingDial';
import { BrewingCurveCard } from './components/BrewingCurveCard';
import { KissaTastingCard } from './components/KissaTastingCard';
import { KissaToriiLogo } from './components/KissaToriiLogo';
import {
  MachineAres90,
  MachineSigmaLita,
  GrinderAres,
  GrinderMonolith,
  KettleKyoto,
} from './components/HardwareIcons';
import {
  BeansView,
  ProfilesView,
  AnalyticsView,
  SettingsView,
  THEME_PALETTES,
  KomorebiMode,
} from './components/SecondaryViews';
import {
  BREW_PROFILES,
  INITIAL_EQUIPMENT,
  JAPANESE_BEANS,
  INITIAL_SHOT_LOGS,
  BeanItem,
  CurvePoint,
  EquipmentItem,
  ShotLog,
} from './data/kissaData';
import { soundEngine, AmbientMode } from './audio/soundEngine';
import { connectScale, type ScaleConnection } from './lib/bleScale';
import { MAX_PREFS_BYTES, STORAGE_KEY, migratePrefs } from './lib/prefsStorage';
import { BREW_FINISH_MS } from './lib/brewStages';

type NavTab = 'overview' | 'beans' | 'profiles' | 'analytics' | 'settings';

const StreamTempIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#5D635F]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
    <path d="M5 10.5h10v3a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-3Z" />
    <path d="M15 11.5h1.5a1.5 1.5 0 0 1 0 3H15" />
    <path d="M7.5 6.5c0-1.2 1-1.5 1-2.5M10 6.5c0-1.2 1-1.5 1-2.5M12.5 6.5c0-1.2 1-1.5 1-2.5" />
  </svg>
);

const KettleTankIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#5D635F]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 7h8l1 9H5l1-9Z" />
    <path d="M8 7V5.5a2 2 0 0 1 4 0V7" />
    <path d="M14.5 9.5H16a1.5 1.5 0 0 1 0 3h-1.2" />
    <path d="M5.5 9.5L3.5 8" />
  </svg>
);

// The localStorage key for user preferences, custom curves and shot logs,
// plus the migration that moves an existing user's data off the pre-rename
// key. See src/lib/prefsStorage.ts for the migration rules.

interface StoredPrefs {
  themeId?: string;
  komorebi?: KomorebiMode;
  volume?: number;
  crispness?: number;
  roomReverb?: number;
  activeBeanId?: string;
  customCurves?: Record<string, CurvePoint[]>;
  shotLogs?: ShotLog[];
}

function readStoredPrefs(): StoredPrefs {
  try {
    // Reads the current key and, if it is empty, migrates the pre-rename
    // key forward. A user who already used the app keeps their settings,
    // their sculpted curves and their shot log instead of silently
    // starting from defaults.
    const { raw } = migratePrefs(localStorage);
    if (!raw || raw.length > MAX_PREFS_BYTES) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const obj = parsed as Record<string, unknown>;
    const out: StoredPrefs = {};

    if (typeof obj.themeId === 'string' && THEME_PALETTES.some((t) => t.id === obj.themeId)) {
      out.themeId = obj.themeId;
    }
    if (obj.komorebi === 'morning' || obj.komorebi === 'dusk' || obj.komorebi === 'night') {
      out.komorebi = obj.komorebi;
    }
    if (typeof obj.volume === 'number' && Number.isFinite(obj.volume)) {
      out.volume = Math.max(0, Math.min(1, obj.volume));
    }
    if (typeof obj.crispness === 'number' && Number.isFinite(obj.crispness)) {
      out.crispness = Math.max(0.35, Math.min(1.25, obj.crispness));
    }
    if (typeof obj.roomReverb === 'number' && Number.isFinite(obj.roomReverb)) {
      out.roomReverb = Math.max(0, Math.min(0.5, obj.roomReverb));
    }
    if (
      typeof obj.activeBeanId === 'string' &&
      JAPANESE_BEANS.some((b) => b.id === obj.activeBeanId)
    ) {
      out.activeBeanId = obj.activeBeanId;
    }

    if (obj.customCurves && typeof obj.customCurves === 'object' && !Array.isArray(obj.customCurves)) {
      const validIds = new Set(BREW_PROFILES.map((p) => p.id));
      const cleanCurves: Record<string, CurvePoint[]> = {};
      for (const key of Object.keys(obj.customCurves)) {
        if (!validIds.has(key)) continue;
        const arr = (obj.customCurves as Record<string, unknown>)[key];
        if (!Array.isArray(arr) || arr.length < 2 || arr.length > 24) continue;
        const pts: CurvePoint[] = [];
        let valid = true;
        for (const item of arr) {
          if (
            !item ||
            typeof item !== 'object' ||
            typeof (item as CurvePoint).t !== 'number' ||
            typeof (item as CurvePoint).pressure !== 'number' ||
            typeof (item as CurvePoint).flow !== 'number' ||
            !Number.isFinite((item as CurvePoint).t) ||
            !Number.isFinite((item as CurvePoint).pressure) ||
            !Number.isFinite((item as CurvePoint).flow)
          ) {
            valid = false;
            break;
          }
          pts.push({
            t: Math.max(0, Math.min(1, (item as CurvePoint).t)),
            pressure: Math.max(0, Math.min(16, (item as CurvePoint).pressure)),
            flow: Math.max(0, Math.min(25, (item as CurvePoint).flow)),
          });
        }
        if (valid) cleanCurves[key] = pts;
      }
      out.customCurves = cleanCurves;
    }

    if (Array.isArray(obj.shotLogs)) {
      const cleanLogs: ShotLog[] = [];
      for (const item of obj.shotLogs.slice(0, 20)) {
        if (!item || typeof item !== 'object') continue;
        const l = item as Partial<ShotLog>;
        if (
          typeof l.id === 'string' &&
          typeof l.timestamp === 'string' &&
          typeof l.profileName === 'string' &&
          typeof l.beanName === 'string' &&
          typeof l.durationSec === 'number' &&
          Number.isFinite(l.durationSec) &&
          typeof l.temp === 'number' &&
          Number.isFinite(l.temp) &&
          typeof l.peakBar === 'number' &&
          Number.isFinite(l.peakBar) &&
          typeof l.yieldGrams === 'number' &&
          Number.isFinite(l.yieldGrams)
        ) {
          cleanLogs.push({
            id: l.id.slice(0, 64),
            timestamp: l.timestamp.slice(0, 48),
            profileName: l.profileName.slice(0, 64),
            beanName: l.beanName.slice(0, 64),
            durationSec: Math.max(1, Math.min(600, l.durationSec)),
            temp: Math.max(50, Math.min(105, l.temp)),
            peakBar: Math.max(0, Math.min(16, l.peakBar)),
            yieldGrams: Math.max(1, Math.min(1000, l.yieldGrams)),
            tds: typeof l.tds === 'string' ? l.tds.slice(0, 16) : '9.0%',
            ey: typeof l.ey === 'string' ? l.ey.slice(0, 16) : '20.5%',
            tasteNote: typeof l.tasteNote === 'string' ? l.tasteNote.slice(0, 64) : 'Balanced',
            rating:
              typeof l.rating === 'number' && Number.isFinite(l.rating)
                ? Math.max(1, Math.min(5, Math.round(l.rating)))
                : 5,
          });
        }
      }
      if (cleanLogs.length > 0) out.shotLogs = cleanLogs;
    }

    return out;
  } catch {
    return {};
  }
}

function computeExtractionMetrics(params: {
  doseGrams: number;
  brewRatio: number;
  brewTemp: number;
  targetTimeSec: number;
  bloomSec: number;
  grindMicrons: number;
  peakBar: number;
  outputUnit: 'g' | 'ml';
}) {
  const yieldGrams = Number((params.doseGrams * params.brewRatio).toFixed(1));
  const isFilter = params.outputUnit === 'ml' && params.brewRatio > 4;

  // Physics-inspired model: finer grind, hotter water, longer time increase extraction yield
  const tempFactor = (params.brewTemp - 88) * 0.16;
  const timeFactor = (params.targetTimeSec - 28) * 0.06 + params.bloomSec * 0.04;
  const grindFactor = ((320 - Math.min(800, params.grindMicrons)) / 100) * 0.55;
  const pressureFactor = (params.peakBar - 6) * 0.08;

  const rawEy = isFilter
    ? 19.6 + tempFactor * 0.8 + timeFactor * 0.45
    : 20.1 + tempFactor + timeFactor + grindFactor + pressureFactor;
  const eyVal = Math.max(16.5, Math.min(24.5, rawEy));

  // TDS = (Dose * EY%) / Beverage Weight
  const rawTds = (params.doseGrams * eyVal) / Math.max(10, yieldGrams);
  const tdsVal = Math.max(1.1, Math.min(13.5, rawTds));

  const tasteNote =
    eyVal < 18.8
      ? '爽やか · Bright & Acidic'
      : eyVal <= 21.4
      ? '甘味調和 · Sweet & Balanced'
      : '濃厚 · Rich & Full-Bodied';

  return {
    yieldGrams,
    ey: `${eyVal.toFixed(1)}%`,
    tds: `${tdsVal.toFixed(isFilter ? 2 : 1)}%`,
    tasteNote,
  };
}

export function App() {
  const initialPrefs = useRef(readStoredPrefs()).current;

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [themeId, setThemeId] = useState<string>(initialPrefs.themeId ?? 'matcha');
  const [komorebi, setKomorebi] = useState<KomorebiMode>(initialPrefs.komorebi ?? 'morning');
  const activeTheme = THEME_PALETTES.find((t) => t.id === themeId) ?? THEME_PALETTES[0];

  const [equipment, setEquipment] = useState<EquipmentItem[]>(INITIAL_EQUIPMENT);
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'kyoto-var';
    const p = new URLSearchParams(window.location.search).get('profile');
    return p && BREW_PROFILES.some((x) => x.id === p) ? p : 'kyoto-var';
  });
  const [selectedEquipId, setSelectedEquipId] = useState<string>(() => {
    const match = INITIAL_EQUIPMENT.find((e) => e.defaultProfileId === activeProfileId);
    return match ? match.id : 'kyoto-pid';
  });
  const [activeBeanId, setActiveBeanId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const b = new URLSearchParams(window.location.search).get('bean');
      if (b && JAPANESE_BEANS.some((x) => x.id === b)) return b;
    }
    return initialPrefs.activeBeanId ?? 'arashiyama-mist';
  });
  const [customCurves, setCustomCurves] = useState<Record<string, CurvePoint[]>>(
    initialPrefs.customCurves ?? {}
  );

  const activeProfile = BREW_PROFILES.find((p) => p.id === activeProfileId) ?? BREW_PROFILES[0];
  const selectedEquip = equipment.find((e) => e.id === selectedEquipId) ?? equipment[1];
  const activeBean = JAPANESE_BEANS.find((b) => b.id === activeBeanId) ?? JAPANESE_BEANS[0];

  const [streamTemp, setStreamTemp] = useState<number>(() => activeProfile.targetTemp + 1);
  const [brewTemp, setBrewTemp] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const t = Number(new URLSearchParams(window.location.search).get('temp'));
      if (Number.isFinite(t) && t >= 70 && t <= 98) return Math.round(t);
    }
    return activeProfile.targetTemp;
  });
  const [livePressure, setLivePressure] = useState<number>(() => activeProfile.targetPressure);
  const [targetTimeSec, setTargetTimeSec] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const s = Number(new URLSearchParams(window.location.search).get('time'));
      if (Number.isFinite(s) && s >= 5 && s <= 90) return Math.round(s);
    }
    return activeProfile.targetTimeSec === 24 ? 15 : activeProfile.targetTimeSec;
  });
  const [bloomSec, setBloomSec] = useState<number>(() => activeProfile.bloomSec);
  const [doseGrams, setDoseGrams] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const d = Number(new URLSearchParams(window.location.search).get('dose'));
      if (Number.isFinite(d) && d >= 3 && d <= 28) return Number(d.toFixed(1));
    }
    return activeProfile.doseGrams;
  });
  const [brewRatio, setBrewRatio] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const r = Number(new URLSearchParams(window.location.search).get('ratio'));
      if (Number.isFinite(r) && r >= 1.2 && r <= 18) return Number(r.toFixed(2));
    }
    return activeProfile.defaultRatio;
  });
  const [grindMicrons, setGrindMicrons] = useState<number>(260);
  const [isGrinding, setIsGrinding] = useState<boolean>(false);
  const [waterTank, setWaterTank] = useState<number>(78);
  const [podsOnline, setPodsOnline] = useState<number>(9);

  const [activeArcMode, setActiveArcMode] = useState<'temp' | 'bloom' | 'dose'>('bloom');
  const [dialDisplayMode, setDialDisplayMode] = useState<DialMode>('time');

  const [isBrewing, setIsBrewing] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [liveYieldGrams, setLiveYieldGrams] = useState<number>(0);
  const [isSleeping, setIsSleeping] = useState<boolean>(false);
  const [grinderLinked, setGrinderLinked] = useState<boolean>(true);
  const [purging, setPurging] = useState<boolean>(false);

  const [muted, setMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(
    typeof initialPrefs.volume === 'number' && initialPrefs.volume > 0.02 ? initialPrefs.volume : 0.72
  );
  const [crispness, setCrispness] = useState<number>(initialPrefs.crispness ?? 0.85);
  const [roomReverb, setRoomReverb] = useState<number>(initialPrefs.roomReverb ?? 0.22);
  const [ambient, setAmbient] = useState<AmbientMode>('none');

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [bleState, setBleState] = useState<'off' | 'connecting' | 'sim' | 'connected'>('off');
  const [liveScaleGrams, setLiveScaleGrams] = useState<number>(0);
  /**
   * Where the live scale value is coming from.
   *   'none'      — no scale attached
   *   'simulated' — the built-in demo scale (clearly labelled in the UI)
   *   'hardware'  — a real Bluetooth scale is streaming weight values
   *   'hardware-pending' — paired, but no weight notification has arrived yet
   */
  const [liveScaleSource, setLiveScaleSource] = useState<
    'none' | 'simulated' | 'hardware' | 'hardware-pending'
  >('none');
  /** Holds the open GATT connection so it can be torn down on disconnect. */
  const bleConnectionRef = useRef<ScaleConnection | null>(null);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  } | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(display-mode: standalone)').matches ||
        Boolean((window.navigator as unknown as { standalone?: boolean }).standalone)
      : false
  );

  const [kyotoClock, setKyotoClock] = useState<string>(() =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())
  );

  // Update Kyoto Clock (numbers only)
  useEffect(() => {
    const updateClock = () => {
      setKyotoClock(
        new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Tokyo',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date())
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Tear down the GATT link when the app unmounts, so a paired scale is
  // not left with an open notification subscription.
  useEffect(() => {
    return () => {
      bleConnectionRef.current?.disconnect();
      bleConnectionRef.current = null;
    };
  }, []);

  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);
  const [shotLogs, setShotLogs] = useState<ShotLog[]>(initialPrefs.shotLogs ?? INITIAL_SHOT_LOGS);
  const [inspectedShot, setInspectedShot] = useState<ShotLog | null>(null);
  // The shot that has just completed. While it is set the dial plays its
  // finish; the tasting card opens when the timer further down clears it.
  const [finishedShot, setFinishedShot] = useState<ShotLog | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist user preferences, custom sculpted curves & shot logs locally
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          themeId,
          komorebi,
          volume,
          crispness,
          roomReverb,
          activeBeanId,
          customCurves,
          shotLogs: shotLogs.slice(0, 20),
        })
      );
    } catch {
      // ignore quota/private mode errors
    }
  }, [themeId, komorebi, volume, crispness, roomReverb, activeBeanId, customCurves, shotLogs]);

  // Sync initial audio parameters to sound engine
  useEffect(() => {
    soundEngine.setVolume(volume);
    soundEngine.setCrispness(crispness);
    soundEngine.setRoomReverb(roomReverb);
  }, [volume, crispness, roomReverb]);

  // Track Fullscreen & PWA installability
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
        }
      );
    };
    const onInstalled = () => {
      setIsStandalone(true);
      setDeferredInstallPrompt(null);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
    ];
    const unlock = () => {
      soundEngine.init().then(() => {
        if (soundEngine.isRunning()) {
          setAudioUnlocked(true);
          events.forEach((ev) => window.removeEventListener(ev, unlock, true));
        }
      });
    };
    events.forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, unlock, true));
    };
  }, []);

  // Live Extraction Simulation Loop (using custom sculpted curve if present!)
  //
  // The loop itself runs every animation frame, but the readouts it drives
  // are only pushed into React at READOUT_INTERVAL_MS. Two reasons:
  //
  //  - Nothing audible depends on this rate. The sound engine schedules
  //    the whole brew on the Web Audio clock (ctx.currentTime), so the
  //    hiss, the grind and the pour are unaffected by how often React
  //    re-renders.
  //  - The crema/particle visualiser inside the dial runs on its own
  //    requestAnimationFrame, so the motion stays smooth regardless.
  //
  // A 33ms cadence is ~30fps — well below what the eye can resolve off a
  // numeric dot-matrix display — and it leaves the main thread headroom so
  // that a button press during a shot is answered immediately instead of
  // queueing behind a render.
  const READOUT_INTERVAL_MS = 33;

  useEffect(() => {
    if (!isBrewing) return;

    const startTime = performance.now();
    const totalMs = targetTimeSec * 1000;
    let rafId = 0;
    let lastPush = 0;

    const activePts = customCurves[activeProfile.id] ?? activeProfile.points;

    const tick = (now: number) => {
      // The frame timestamp is the time the frame began, which can be a few
      // milliseconds earlier than the performance.now() taken above. Without
      // the clamp the first tick computes a negative curve index, throws, and
      // the loop never reschedules — the shot hangs at 0s until stopped.
      const elapsed = Math.max(0, now - startTime);
      const sec = elapsed / 1000;
      const ratio = Math.min(1, elapsed / totalMs);

      if (now - lastPush >= READOUT_INTERVAL_MS) {
        lastPush = now;

        setElapsedSec(Math.floor(sec));

        const scaled = ratio * (activePts.length - 1);
        const i0 = Math.floor(scaled);
        const i1 = Math.min(activePts.length - 1, i0 + 1);
        const frac = scaled - i0;
        const pVal =
          activePts[i0].pressure + (activePts[i1].pressure - activePts[i0].pressure) * frac;
        setLivePressure(Number(pVal.toFixed(1)));
        setStreamTemp(Math.round(brewTemp + Math.sin(sec * 1.4) * 1.1));

        const targetYield = doseGrams * brewRatio;
        const poured = Math.max(0, (ratio - 0.1) / 0.9) * targetYield;
        setLiveYieldGrams(Number(poured.toFixed(1)));

        // The simulated pour value only feeds the scale readout when the
        // scale is the DEMO scale. When a real Bluetooth scale is streaming,
        // its hardware value is authoritative and must not be overwritten by
        // the simulation.
        if (bleState === 'sim') {
          setLiveScaleGrams(Number(poured.toFixed(1)));
          setLiveScaleSource('simulated');
        }
      }

      if (elapsed >= totalMs) {
        setIsBrewing(false);
        setElapsedSec(0);
        setLiveYieldGrams(0);
        setLivePressure(activeProfile.targetPressure);
        setWaterTank((w) => Math.max(12, w - 4));
        soundEngine.stopBrewAudio(true);

        const peakBar = Math.max(...activePts.map((x) => x.pressure));
        const metrics = computeExtractionMetrics({
          doseGrams,
          brewRatio,
          brewTemp,
          targetTimeSec,
          bloomSec,
          grindMicrons,
          peakBar,
          outputUnit: activeProfile.outputUnit,
        });

        const bean = JAPANESE_BEANS.find((b) => b.id === activeBeanId);
        const newLog: ShotLog = {
          id: `log-${Date.now()}`,
          timestamp: 'Just now',
          profileName: customCurves[activeProfile.id] ? `${activeProfile.name} *` : activeProfile.name,
          beanName: bean?.name ?? 'Kyoto Blend',
          durationSec: targetTimeSec,
          temp: brewTemp,
          peakBar,
          yieldGrams: metrics.yieldGrams,
          tds: metrics.tds,
          ey: metrics.ey,
          tasteNote: metrics.tasteNote,
          rating: 5,
        };
        setShotLogs((prev) => [newLog, ...prev]);
        setFinishedShot(newLog);
        showToast(`抽出完了 · ${metrics.yieldGrams}${activeProfile.outputUnit} (${metrics.ey} EY)`);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isBrewing,
    targetTimeSec,
    activeProfile,
    customCurves,
    brewTemp,
    doseGrams,
    brewRatio,
    bloomSec,
    grindMicrons,
    bleState,
    activeBeanId,
    showToast,
  ]);

  // A completed shot is followed by the dial's finish, and the tasting card
  // opens once that has played. Clearing `finishedShot` before the timer
  // fires cancels the card; the shot is in the log either way.
  useEffect(() => {
    if (!finishedShot) return;
    const id = window.setTimeout(() => {
      setFinishedShot(null);
      setInspectedShot(finishedShot);
    }, BREW_FINISH_MS);
    return () => window.clearTimeout(id);
  }, [finishedShot]);

  const handleToggleBrew = useCallback(() => {
    if (isSleeping) {
      soundEngine.playMechanicalClick(0.95, 0.8);
      setIsSleeping(false);
      showToast('起動 · System Awake');
      return;
    }

    // A press while the finish plays belongs to the shot that has just
    // ended, so it opens that shot's card now instead of starting another.
    if (finishedShot) {
      setFinishedShot(null);
      setInspectedShot(finishedShot);
      return;
    }

    if (isBrewing) {
      soundEngine.playMechanicalClick(0.82, 0.9);
      soundEngine.stopBrewAudio(false);
      setIsBrewing(false);
      setElapsedSec(0);
      setLivePressure(activeProfile.targetPressure);
      showToast('停止 · Extraction Stopped');
    } else {
      soundEngine.playMechanicalClick(1.12, 1.0);
      soundEngine.startBrewAudio(activeProfile.audioMode);
      setElapsedSec(0);
      setIsBrewing(true);
      showToast(`抽出開始 · Brewing ${activeProfile.name}`);
    }
  }, [isSleeping, isBrewing, finishedShot, activeProfile, showToast]);

  const handleSelectProfile = useCallback(
    (id: string) => {
      const p = BREW_PROFILES.find((x) => x.id === id);
      if (!p) return;
      setActiveProfileId(p.id);
      setBrewTemp(p.targetTemp);
      setStreamTemp(p.targetTemp + 1);
      setTargetTimeSec(p.targetTimeSec);
      setBloomSec(p.bloomSec);
      setDoseGrams(p.doseGrams);
      setBrewRatio(p.defaultRatio);
      setLivePressure(p.targetPressure);
      showToast(`Profile: ${p.name} (${p.jpName})`);
    },
    [showToast]
  );

  const handleCycleRatio = useCallback(() => {
    const isEspresso = activeProfile.outputUnit === 'g';
    const steps = isEspresso ? [1.8, 2.05, 2.3, 2.6, 3.0] : [6.5, 7.3, 10.0, 12.0, 15.0];
    const idx = steps.findIndex((r) => Math.abs(r - brewRatio) < 0.15);
    const next = steps[(idx + 1) % steps.length];
    setBrewRatio(next);
    showToast(`比率変更 · Brew Ratio 1:${next.toFixed(1)}`);
  }, [activeProfile.outputUnit, brewRatio, showToast]);

  const handleToggleFullscreen = async () => {
    soundEngine.playMechanicalClick(1.05, 0.85);
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        showToast('全画面 · Countertop Mode');
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen unavailable in embedded preview');
    }
  };

  const handleConnectBleScale = async () => {
    soundEngine.playMechanicalClick(1.12, 0.85);

    // Already in any scale mode -> disconnect / fall back to off.
    if (bleState !== 'off') {
      bleConnectionRef.current?.disconnect();
      bleConnectionRef.current = null;
      setBleState('off');
      setLiveScaleGrams(0);
      setLiveScaleSource('none');
      showToast('秤解除 · Scale Disconnected');
      return;
    }

    setBleState('connecting');
    showToast('Bluetooth 接続中 · Looking for a scale…');

    const connection = await connectScale({
      onWeight: (grams) => {
        // A real hardware reading. This is the only path that sets the
        // live scale value from an external device.
        setLiveScaleGrams(grams);
        setLiveScaleSource('hardware');
      },
      onState: (next) => {
        if (next === 'off') {
          // The device dropped the GATT link on its own. Clear the stale
          // handle and the last reading so the UI cannot keep showing a
          // weight from a scale that is no longer connected.
          bleConnectionRef.current = null;
          setBleState('off');
          setLiveScaleGrams(0);
          setLiveScaleSource('none');
          showToast('秤切断 · Scale disconnected');
        }
      },
    });

    if (connection.state === 'connected') {
      bleConnectionRef.current = connection;
      setBleState('connected');
      setLiveScaleSource(connection.hasLiveWeight ? 'hardware' : 'hardware-pending');
      showToast(
        `秤接続 · ${connection.deviceName || 'Smart Scale'} · ${
          connection.transport === 'sig-2a9d' ? 'Weight Measurement' : 'Vendor weight'
        }`
      );
      return;
    }

    if (connection.state === 'off') {
      setBleState('off');
      setLiveScaleSource('none');
      showToast('接続中止 · Scale connection cancelled');
      return;
    }

    // Paired but no readable weight characteristic, or no Web Bluetooth at
    // all. Fall back to the demo scale, and say so plainly — never present
    // simulated grams as if they came from hardware.
    bleConnectionRef.current = null;
    setBleState('sim');
    setLiveScaleSource('simulated');
    showToast(
      `デモ秤 · Demo scale (simulated)${
        connection.reason ? ' — ' + connection.reason : ''
      }`
    );
  };

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    try {
      await deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      if (res.outcome === 'accepted') {
        setIsStandalone(true);
        showToast('導入完了 · Brew-master Installed');
      }
      setDeferredInstallPrompt(null);
    } catch {
      // ignore cancelled prompt
    }
  };

  const buildRecipeShareUrl = () => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams({
      profile: activeProfile.id,
      bean: activeBean.id,
      temp: String(brewTemp),
      time: String(targetTimeSec),
      dose: String(doseGrams),
      ratio: String(brewRatio),
    });
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  };

  const handleSelectEquipment = (item: EquipmentItem) => {
    soundEngine.playMachineSelect();
    setSelectedEquipId(item.id);
    if (item.type === 'grinder') {
      setGrindMicrons(item.id === 'shinano-64' ? 520 : 250);
    }
    handleSelectProfile(item.defaultProfileId);
  };

  const handleAddEquipment = () => {
    soundEngine.playMechanicalClick(1.2, 0.9);
    const exists = equipment.some((e) => e.id === 'kettle-kyoto');
    if (exists) {
      setSelectedEquipId('kettle-kyoto');
      handleSelectProfile('nel-drip');
      return;
    }
    const newItem: EquipmentItem = {
      id: 'kettle-kyoto',
      name: 'BREW-MASTER KETTLE',
      jpSub: '銅製細口 · Copper Kettle',
      type: 'kettle',
      defaultProfileId: 'nel-drip',
      streamTemp: 88,
      pressure: 1.2,
    };
    setEquipment((prev) => [...prev, newItem]);
    setSelectedEquipId(newItem.id);
    setPodsOnline((p) => Math.min(11, p + 1));
    handleSelectProfile('nel-drip');
    showToast('接続完了 · Paired Brew-master Gooseneck Kettle');
  };

  const handleAdjustDial = useCallback(
    (delta: number) => {
      if (dialDisplayMode === 'time') {
        setTargetTimeSec((v) => Math.max(5, Math.min(90, v + delta)));
      } else if (dialDisplayMode === 'temp') {
        setBrewTemp((v) => {
          const next = Math.max(70, Math.min(98, v + delta));
          setStreamTemp(next + 1);
          return next;
        });
      } else if (dialDisplayMode === 'bloom') {
        setBloomSec((v) => Math.max(0, Math.min(25, v + delta)));
      } else if (dialDisplayMode === 'dose') {
        setDoseGrams((v) => Math.max(3, Math.min(28, Number((v + delta * 0.5).toFixed(1)))));
      }
    },
    [dialDisplayMode]
  );

  // Whether focus was last moved with Tab (true) or with a pointer (false).
  // A control reached with Tab must keep its own Space behaviour.
  const tabNavigationRef = useRef(false);

  // Tactile Keyboard Shortcuts (Space = Start/Stop Brew, Arrows = Turn Dial, 1/2/3 = Arc Modes)
  useEffect(() => {
    const onPointerDown = () => {
      tabNavigationRef.current = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        tabNavigationRef.current = true;
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setInspectedShot(null);
        setFinishedShot(null);
        setNotifOpen(false);
        return;
      }
      if (inspectedShot) return;
      if (e.code === 'Space') {
        // Space on a button or link that was reached with Tab activates that
        // control, as it does everywhere else on the web. The brew shortcut
        // still applies after a click or tap, and when nothing is focused.
        if (
          tabNavigationRef.current &&
          e.target instanceof Element &&
          e.target.closest('button, a[href]')
        ) {
          return;
        }
        e.preventDefault();
        // A held key auto-repeats; without this a long press would start and
        // immediately stop the shot.
        if (!e.repeat) handleToggleBrew();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        if (!isBrewing && !isSleeping && !finishedShot) {
          e.preventDefault();
          handleAdjustDial(1);
          soundEngine.playDialTick(0.75);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        if (!isBrewing && !isSleeping && !finishedShot) {
          e.preventDefault();
          handleAdjustDial(-1);
          soundEngine.playDialTick(0.35);
        }
      } else if (e.key === '1') {
        soundEngine.playArcSlide(0);
        setActiveArcMode('temp');
        setDialDisplayMode('temp');
      } else if (e.key === '2') {
        soundEngine.playArcSlide(1);
        setActiveArcMode('bloom');
        setDialDisplayMode('bloom');
      } else if (e.key === '3') {
        soundEngine.playArcSlide(2);
        setActiveArcMode('dose');
        setDialDisplayMode('dose');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [handleToggleBrew, handleAdjustDial, isBrewing, isSleeping, inspectedShot, finishedShot]);

  const handleSelectBean = useCallback(
    (bean: BeanItem) => {
      setActiveBeanId(bean.id);
      handleSelectProfile(bean.recommendedProfileId);
      setDoseGrams(bean.dose);
      setBrewTemp(bean.temp);
      setTargetTimeSec(bean.timeSec);
      setActiveTab('overview');
      showToast(`装着 · Loaded ${bean.name} (${bean.jpName})`);
    },
    [handleSelectProfile, showToast],
  );

  // ---------------------------------------------------------------
  // Stable callback props.
  //
  // The views below are memoised so that a state change elsewhere in the
  // app does not force them to re-render. React.memo compares props by
  // identity, so an inline arrow function — a new function on every
  // render — would defeat the memo entirely. These handlers are
  // therefore declared once and passed down unchanged.
  // ---------------------------------------------------------------
  const handleUpdateCustomPoints = useCallback(
    (pts: CurvePoint[] | null) => {
      setCustomCurves((prev) => {
        const next = { ...prev };
        if (pts === null) {
          delete next[activeProfile.id];
        } else {
          next[activeProfile.id] = pts;
        }
        return next;
      });
    },
    [activeProfile.id],
  );

  const handleViewAnalytics = useCallback(() => setActiveTab('analytics'), []);
  const handleReturnOverview = useCallback(() => setActiveTab('overview'), []);
  const handleInspectShot = useCallback((shot: ShotLog) => setInspectedShot(shot), []);
  const handleSelectAndBrew = useCallback(
    (id: string) => {
      handleSelectProfile(id);
      setActiveTab('overview');
    },
    [handleSelectProfile],
  );
  const handleSelectArcMode = useCallback(
    (mode: 'temp' | 'bloom' | 'dose', forceActive?: boolean) => {
      setActiveArcMode(mode);
      setDialDisplayMode((curr) => (forceActive ? mode : curr === mode ? 'time' : mode));
    },
    [],
  );
  const handleResetToTimeMode = useCallback(() => setDialDisplayMode('time'), []);
  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }, [muted]);
  const handleVolumeChange = useCallback((v: number) => {
    setVolume(v);
    soundEngine.setVolume(v);
  }, []);
  const handleCrispnessChange = useCallback((c: number) => {
    setCrispness(c);
    soundEngine.setCrispness(c);
  }, []);
  const handleRoomReverbChange = useCallback((r: number) => {
    setRoomReverb(r);
    soundEngine.setRoomReverb(r);
  }, []);
  const handleAmbientChange = useCallback((a: AmbientMode) => {
    setAmbient(a);
    soundEngine.setAmbient(a);
  }, []);
  const handleThemeChange = useCallback((id: string) => setThemeId(id), []);
  const handleKomorebiChange = useCallback((k: KomorebiMode) => setKomorebi(k), []);

  const handleGrindDose = () => {
    if (isGrinding) return;
    setIsGrinding(true);
    soundEngine.playGrinderBurr(1.3, grindMicrons);
    showToast(`挽き中 · Grinding ${doseGrams.toFixed(1)}g at ${grindMicrons}μm`);
    setTimeout(() => {
      setIsGrinding(false);
    }, 1350);
  };

  const renderEquipIcon = (eq: EquipmentItem) => {
    const selected = eq.id === selectedEquipId && !isSleeping;
    const active =
      selected &&
      (eq.type === 'grinder' ? isGrinding : isBrewing);

    if (eq.id === 'brew-master-90') {
      return <MachineAres90 className="w-12 h-12" selected={selected} active={active} />;
    }
    if (eq.id === 'kyoto-pid') {
      return <MachineSigmaLita className="w-12 h-12" selected={selected} active={active} />;
    }
    if (eq.id === 'shinano-64') {
      return <GrinderAres className="w-12 h-12" selected={selected} active={active} />;
    }
    if (eq.id === 'kettle-kyoto') {
      return <KettleKyoto className="w-12 h-12" selected={selected} active={active} />;
    }
    return <GrinderMonolith className="w-12 h-12" selected={selected} active={active} />;
  };

  const tabTitles: Record<NavTab, { en: string; jp: string }> = {
    overview: { en: 'Brew-master', jp: `概要 · ${activeBean.name}` },
    beans: { en: 'Roastery Vault', jp: '豆蔵 · Curated Beans & Matcha' },
    profiles: { en: 'Brew Recipes', jp: '抽出譜 · Extraction Profiles' },
    analytics: { en: 'Analytics', jp: '詳細分析 · Shot History & TDS' },
    settings: { en: 'Sound & Zen', jp: '設定 · ASMR & Komorebi Light' },
  };

  // Komorebi Backdrop & Frame Tint
  const komorebiOuterBg =
    komorebi === 'morning'
      ? 'radial-gradient(circle at 28% 18%, #EDEDEB 0%, #DFDFDD 60%, #D4D6D3 100%)'
      : komorebi === 'dusk'
      ? 'radial-gradient(circle at 75% 15%, #EFE6D9 0%, #DED6CB 58%, #CFC7BC 100%)'
      : 'radial-gradient(circle at 50% 20%, #3A4240 0%, #2B3230 62%, #1E2422 100%)';

  const komorebiFrameBg =
    komorebi === 'morning'
      ? 'linear-gradient(145deg, #F5F5F3 0%, #EFEFED 55%, #EBEBE8 100%)'
      : komorebi === 'dusk'
      ? 'linear-gradient(145deg, #F6F1EA 0%, #EFEAE2 55%, #EAE4DC 100%)'
      : 'linear-gradient(145deg, #EAECEA 0%, #E2E5E3 55%, #D9DDD9 100%)';

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-5 sm:pl-[max(1.25rem,env(safe-area-inset-left))] sm:pr-[max(1.25rem,env(safe-area-inset-right))] lg:p-8 select-none transition-all duration-700 relative overflow-hidden"
      style={{ background: komorebiOuterBg }}
    >
      {/* Subtle Komorebi (Dappled Leaf Sunlight) Ambient Caustics */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-700"
        style={{
          opacity: komorebi === 'night' ? 0.14 : 0.35,
          background:
            komorebi === 'dusk'
              ? 'radial-gradient(ellipse at 18% 12%, rgba(255,212,163,0.45) 0%, transparent 45%), radial-gradient(ellipse at 82% 82%, rgba(235,190,145,0.3) 0%, transparent 50%)'
              : 'radial-gradient(ellipse at 20% 10%, rgba(255,255,255,0.6) 0%, transparent 48%), radial-gradient(ellipse at 85% 85%, rgba(165,195,180,0.22) 0%, transparent 50%)',
        }}
      />

      {/* Outer Sculpted Alabaster Tablet Frame */}
      <div
        className="relative z-10 w-full max-w-[1220px] rounded-[34px] p-4 sm:p-6 lg:p-7 transition-all duration-500"
        style={{
          background: komorebiFrameBg,
          boxShadow:
            '0 32px 80px rgba(38, 46, 42, 0.16), 0 4px 16px rgba(0,0,0,0.06), inset 0 1.5px 2px rgba(255,255,255,0.95)',
          border: '1.5px solid rgba(255,255,255,0.85)',
        }}
      >
        {/* Top Header Bar */}
        <header className="flex sm:flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3 mb-5">
          <div className="flex items-center gap-2 min-[390px]:gap-3 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMechanicalClick(1.05, 0.85);
                setActiveTab('overview');
              }}
              className="tactile-btn relative shrink-0 w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_22px_rgba(0,0,0,0.08)]"
              title="Brew-master Studio Home"
            >
              <KissaToriiLogo />
            </button>
            <div className="min-w-0">
              <h1 className="text-[20px] sm:text-[22px] font-normal tracking-tight text-[#1E211F] leading-tight">
                {tabTitles[activeTab].en}
              </h1>
              <div className="truncate text-[10px] tracking-[0.12em] text-[#78807B]">
                {tabTitles[activeTab].jp}
              </div>
            </div>
          </div>

          {/* Right Controls: Kyoto Clock + Compact Komorebi Icon + Ambient Pill + Scale + Fullscreen + Mute + Bell */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 relative shrink-0 sm:w-full lg:w-auto [&>*]:shrink-0">
            {!audioUnlocked && !muted && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.init().then(() => {
                    if (soundEngine.isRunning()) {
                      setAudioUnlocked(true);
                      soundEngine.playMechanicalClick(1.08, 0.9);
                      showToast('音響有効 · ASMR Sound Active');
                    }
                  });
                }}
                aria-label="音響待機 · Tap for Sound" className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap px-2 sm:px-3 h-9 rounded-full bg-[#DCE7E1] hover:bg-[#CFE0D6] text-[#283E33] text-[10.5px] font-medium animate-pulse border border-[#8BA99B]/40 shadow-sm"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">音響待機 · Tap for Sound</span>
                <span className="hidden md:inline xl:hidden">Tap for Sound</span>
                <span className="md:hidden max-[390px]:hidden">音響</span>
              </button>
            )}

            {/* Minimalist Kyoto Clock (Numbers Only) */}
            <div
              title="Kyoto Time"
              className="hidden sm:flex items-center justify-center px-3 h-10 rounded-full bg-[#ECECE9] border border-white/70 shadow-sm"
            >
              <DotMatrix
                value={kyotoClock}
                dotSize={1.75}
                gap={0.75}
                charGap={2.4}
                color="#2E3230"
              />
            </div>

            {/* Compact Komorebi Time-of-Day Icon Button */}
            <button
              type="button"
              onClick={() => {
                const order: KomorebiMode[] = ['morning', 'dusk', 'night'];
                const next = order[(order.indexOf(komorebi) + 1) % order.length];
                soundEngine.playArcSlide(order.indexOf(next));
                setKomorebi(next);
                showToast(
                  next === 'morning'
                    ? '朝霧 · Morning Mist Light'
                    : next === 'dusk'
                    ? '夕暮れ · Golden Dusk Light'
                    : '夜静 · Tranquil Night Light'
                );
              }}
              title={
                komorebi === 'morning'
                  ? 'Komorebi: 朝 · Morning (Click to cycle)'
                  : komorebi === 'dusk'
                  ? 'Komorebi: 夕 · Dusk (Click to cycle)'
                  : 'Komorebi: 夜 · Night (Click to cycle)'
              }
              className="tactile-btn hidden md:flex w-10 h-10 rounded-full bg-[#ECECE9] hover:bg-white border border-white/70 items-center justify-center shadow-sm"
            >
              {komorebi === 'morning' ? (
                <Sun className="w-4 h-4 text-[#5E7E6E]" />
              ) : komorebi === 'dusk' ? (
                <Sunset className="w-4 h-4 text-[#B4845C]" />
              ) : (
                <Moon className="w-4 h-4 text-[#4A5B57]" />
              )}
            </button>

            {/* Ambient Soundscape Quick Pill */}
            <div className="hidden sm:flex items-center gap-1 bg-[#E7E8E5] p-1 rounded-full border border-white/60">
              {[
                { id: 'matsukaze' as const, label: '松風 · Kettle' },
                { id: 'amaoto' as const, label: '雨音 · Rain' },
              ].map((a) => {
                const on = ambient === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      const next = on ? 'none' : a.id;
                      soundEngine.playMechanicalClick(1.1, 0.75);
                      soundEngine.setAmbient(next);
                      setAmbient(next);
                      showToast(next === 'none' ? '無音 · Ambient Paused' : `環境音 · ${a.label}`);
                    }}
                    className={`tactile-btn px-3 py-1.5 rounded-full text-[11px] whitespace-nowrap transition-all ${
                      on
                        ? 'bg-[#1B1D1C] text-white shadow-sm'
                        : 'text-[#5A605C] hover:text-[#1E211F]'
                    }`}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>

            {/* BLE Scale Toggle — real hardware when paired, demo otherwise */}
            <button
              type="button"
              onClick={handleConnectBleScale}
              title={
                bleState === 'off'
                  ? '秤接続 · Connect a Bluetooth scale'
                  : bleState === 'connected'
                  ? 'Hardware scale streaming · click to disconnect'
                  : bleState === 'connecting'
                  ? 'Connecting…'
                  : 'Demo scale (simulated values) · click to disconnect'
              }
              aria-label={
                bleState === 'connected'
                  ? 'Bluetooth scale connected, showing live hardware weight'
                  : bleState === 'sim'
                  ? 'Demo scale active, showing simulated weight'
                  : 'Connect a Bluetooth scale'
              }
              className={`tactile-btn hidden sm:flex items-center gap-1.5 px-2.5 h-10 rounded-full border text-[11px] shadow-sm transition-all ${
                bleState === 'connected'
                  ? 'bg-[#DCE7E1] border-[#8BA99B] text-[#22392D]'
                  : bleState === 'sim'
                  ? 'bg-[#F0EAD9] border-[#C9B98A] text-[#5A4C24]'
                  : bleState === 'connecting'
                  ? 'bg-[#ECECE9] border-white/70 text-[#3D423F] opacity-70'
                  : 'bg-[#ECECE9] hover:bg-white border-white/70 text-[#3D423F]'
              }`}
            >
              <Bluetooth className="w-3.5 h-3.5" />
              {bleState !== 'off' && bleState !== 'connecting' && (
                <span className="font-mono text-[10.5px]">
                  {liveScaleSource === 'hardware' && isBrewing
                    ? `${liveScaleGrams.toFixed(1)}g`
                    : `${doseGrams.toFixed(1)}g`}
                </span>
              )}
              {bleState === 'sim' && (
                <span className="font-mono text-[9px] tracking-[0.12em] opacity-80">DEMO</span>
              )}
            </button>

            {/* Fullscreen Countertop Mode */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="全画面 · Countertop Fullscreen Mode"
              className="tactile-btn hidden sm:flex w-10 h-10 rounded-full bg-[#ECECE9] hover:bg-white border border-white/70 items-center justify-center text-[#3D423F] shadow-sm"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Mute/Unmute ASMR Button */}
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                soundEngine.setMuted(next);
                if (!next) soundEngine.playMechanicalClick(1.1, 0.85);
                showToast(next ? '消音 · ASMR Audio Muted' : '再生 · ASMR Audio Active');
              }}
              title="Toggle ASMR Sound"
              className="tactile-btn w-10 h-10 rounded-full bg-[#ECECE9] hover:bg-white border border-white/70 flex items-center justify-center text-[#3D423F] shadow-sm"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#8B8F8C]" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playMechanicalClick(1.18, 0.75);
                setNotifOpen((o) => !o);
              }}
              aria-label="Notifications" className="tactile-btn relative w-10 h-10 rounded-full bg-[#ECECE9] hover:bg-white border border-white/70 flex items-center justify-center text-[#3D423F] shadow-sm"
            >
              <Bell className="w-4 h-4" strokeWidth={1.7} />
              <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#7A9E8D]" />
            </button>

            {/* Bell Popover */}
            {notifOpen && (
              <div className="absolute right-0 top-12 w-72 sm:w-80 rounded-2xl bg-white/95 backdrop-blur-xl p-3.5 shadow-[0_20px_45px_rgba(0,0,0,0.12)] border border-white z-50 animate-fadeIn">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#222523]">通知 · Lab Alerts</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftTap();
                      setNotifOpen(false);
                    }}
                    className="text-[10px] text-[#7D837F] hover:text-[#222523]"
                  >
                    閉じる · Close
                  </button>
                </div>
                <div className="space-y-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-[#F2F4F2]">
                    <div className="font-medium text-[#272B29]">軟水 · Kyoto Soft Spring Water</div>
                    <div className="text-[#6E7470] mt-0.5">
                      Tank at {waterTank}%. TDS balanced at 48 ppm for light roasts.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#EAF1ED]">
                    <div className="font-medium text-[#2B4337]">温度安定 · Boiler PID 92°C</div>
                    <div className="text-[#597265] mt-0.5">
                      Stability within ±0.1°C on KYOTO-PID S1. Shortcuts: Space (Brew), ←/→ (Dial), 1-3 (Arc).
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Workspace Grid */}
        <div className="flex flex-col md:flex-row gap-4 sm:gap-5">
          {/* Navigation Rail (Horizontal on mobile, Vertical on md+) */}
          <aside className="flex md:flex-col items-center justify-between py-1 shrink-0">
            <div className="flex md:flex-col items-center gap-2.5 sm:gap-3 md:mt-14">
              {[
                { id: 'overview' as const, icon: <Home className="w-[18px] h-[18px]" strokeWidth={1.7} />, label: '概要 · Overview' },
                { id: 'beans' as const, icon: <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.7} />, label: '豆蔵 · Beans Vault' },
                { id: 'profiles' as const, icon: <Compass className="w-[18px] h-[18px]" strokeWidth={1.7} />, label: '抽出譜 · Recipes' },
                { id: 'settings' as const, icon: <Settings className="w-[18px] h-[18px]" strokeWidth={1.7} />, label: '設定 · Settings' },
              ].map((nav) => {
                const active = activeTab === nav.id || (nav.id === 'overview' && activeTab === 'analytics');
                return (
                  <button
                    key={nav.id}
                    type="button"
                    title={nav.label}
                    onClick={() => {
                      soundEngine.playMechanicalClick(1.06, 0.82);
                      setActiveTab(nav.id);
                    }}
                    className={`tactile-btn w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      active
                        ? 'bg-[#191B1A] text-white shadow-[0_8px_20px_rgba(0,0,0,0.18)]'
                        : 'bg-[#E9EAE7] hover:bg-white text-[#525754] border border-white/60'
                    }`}
                  >
                    {nav.icon}
                  </button>
                );
              })}
            </div>

            {/* Bottom Barista Avatar Badge */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playSoftTap(1.1);
                setActiveTab('analytics');
              }}
              title="健太 · Kenta (View Shot Analytics)"
              className="tactile-btn md:mt-6 flex flex-col items-center gap-0.5 group"
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-md bg-[#D6E0DB] flex items-center justify-center text-[11px] font-medium text-[#2A3B32] group-hover:scale-105 transition-transform">
                健太
              </div>
              <span className="text-[8.5px] text-[#6D736F] hidden md:inline">Kenta</span>
            </button>
          </aside>

          {/* Right Primary Content Area */}
          <main className="flex-1 min-w-0">
            {activeTab === 'overview' ? (
              <div className="space-y-4 sm:space-y-5 animate-fadeIn">
                {/* Beginner 1-Line Orientation */}
                <p className="text-[11px] text-[#737874] px-1">
                  操作盤 · Console — Pick a machine on the left, drag the dial or side capsule, then tap <span className="font-medium text-[#3C423E]">Start Brew</span>.
                </p>

                {/* Top 5 Telemetry Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-6 lg:grid-cols-5 gap-3">
                  {/* 1. Stream Temperature */}
                  <div
                    onClick={() => soundEngine.playSoftTap(1.0)}
                    className="rounded-[18px] bg-[#E8E8E6] hover:bg-[#ECECE9] transition-colors px-4 py-3.5 border border-white/60 cursor-pointer sm:col-span-2 lg:col-span-1"
                  >
                    <div className="text-[11px] text-[#7D827E] mb-3">Stream Temperature</div>
                    <div className="flex items-center gap-2.5">
                      <StreamTempIcon />
                      <div className="flex items-baseline gap-1">
                        <DotMatrix value={`${streamTemp}°`} dotSize={2.5} gap={0.95} charGap={3.2} color="#242725" />
                        <span className="text-xs text-[#6B706C]">C</span>
                      </div>
                    </div>
                  </div>

                  {/* 2. Pressure */}
                  <div
                    onClick={() => soundEngine.playSoftTap(1.05)}
                    className="rounded-[18px] bg-[#E8E8E6] hover:bg-[#ECECE9] transition-colors px-4 py-3.5 border border-white/60 cursor-pointer sm:col-span-2 lg:col-span-1"
                  >
                    <div className="text-[11px] text-[#7D827E] mb-3">Pressure</div>
                    <div className="flex items-center gap-2.5">
                      <Droplets className="w-4 h-4 text-[#5D635F]" strokeWidth={1.5} />
                      <div className="flex items-baseline gap-1.5">
                        <DotMatrix value={livePressure.toFixed(1)} dotSize={2.5} gap={0.95} charGap={3.2} color="#242725" />
                        <span className="text-[11px] text-[#6B706C]">bar</span>
                      </div>
                    </div>
                  </div>

                  {/* 3. Brew Temperature */}
                  <div
                    onClick={() => {
                      soundEngine.playArcSlide(0);
                      setActiveArcMode('temp');
                      setDialDisplayMode('temp');
                    }}
                    className="rounded-[18px] bg-[#E8E8E6] hover:bg-[#ECECE9] transition-colors px-4 py-3.5 border border-white/60 cursor-pointer sm:col-span-2 lg:col-span-1"
                    title="Click to tune Brew Temp on dial"
                  >
                    <div className="text-[11px] text-[#7D827E] mb-3">Brew Temperature</div>
                    <div className="flex items-center gap-2.5">
                      <Thermometer className="w-4 h-4 text-[#5D635F]" strokeWidth={1.5} />
                      <div className="flex items-baseline gap-1">
                        <DotMatrix value={`${brewTemp}°`} dotSize={2.5} gap={0.95} charGap={3.2} color="#242725" />
                        <span className="text-xs text-[#6B706C]">C</span>
                      </div>
                    </div>
                  </div>

                  {/* 4. Water Tank */}
                  <div
                    onClick={() => {
                      soundEngine.playWaterPour(1.1);
                      setWaterTank(100);
                      showToast('補水完了 · Kyoto Spring Water Refilled (100%)');
                    }}
                    title="Click to refill spring water tank"
                    className={`rounded-[18px] sm:col-span-3 lg:col-span-1 transition-colors px-4 py-3.5 border cursor-pointer active:scale-[0.98] ${
                      waterTank <= 25
                        ? 'bg-[#EAE4DF] border-[#C98A7A]/60 animate-pulse'
                        : 'bg-[#E8E8E6] hover:bg-[#E2E9E5] border-white/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] text-[#7D827E]">Water Tank</span>
                      {waterTank < 85 && (
                        <span
                          className={`text-[9px] font-medium ${
                            waterTank <= 25 ? 'text-[#C2503C]' : 'text-[#698B7A]'
                          }`}
                        >
                          補充 · Refill
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <KettleTankIcon />
                      <DotMatrix value={`${waterTank}%`} dotSize={2.5} gap={0.95} charGap={3.2} color="#242725" />
                    </div>
                  </div>

                  {/* 5. Pods Online */}
                  <div
                    onClick={() => soundEngine.playMechanicalClick(1.2, 0.7)}
                    className="rounded-[18px] bg-[#E8E8E6] hover:bg-[#ECECE9] transition-colors px-4 py-3.5 border border-white/60 cursor-pointer col-span-2 sm:col-span-3 lg:col-span-1"
                  >
                    <div className="text-[11px] text-[#7D827E] mb-3">Pods Online</div>
                    <div className="flex items-center gap-2.5">
                      <Wifi className="w-4 h-4 text-[#5D635F]" strokeWidth={1.5} />
                      <DotMatrix value={`${podsOnline}/11`} dotSize={2.4} gap={0.9} charGap={2.8} color="#242725" />
                    </div>
                  </div>
                </div>

                {/* Data provenance — these numbers are generated, not measured,
                    unless a Bluetooth scale is streaming. Saying so plainly
                    costs one line and prevents the console from implying a
                    hardware link it does not have. */}
                <p className="mt-2.5 text-[10.5px] leading-relaxed text-[#8A877E]">
                  {liveScaleSource === 'hardware'
                    ? 'Scale weight is a live reading from your Bluetooth scale. Pressure, flow and temperature are simulated from the selected brew profile.'
                    : liveScaleSource === 'hardware-pending'
                    ? 'Paired with your Bluetooth scale — waiting for its first weight reading. Pressure, flow and temperature are simulated from the selected brew profile.'
                    : 'Simulated telemetry: pressure, flow, temperature and yield are generated from the selected brew profile. Connect a Bluetooth scale for live weight readings.'}
                </p>

                {/* Lower 3-Column Core Console */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  {/* Column 1: Equipment Hardware Stack */}
                  <div className="lg:col-span-2 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible pb-1">
                    <div className="relative flex lg:flex-col gap-2.5 min-w-max lg:min-w-0">
                      <button
                        type="button"
                        onClick={handleAddEquipment}
                        title="Add Kyoto Brewing Device"
                        className="tactile-btn hidden lg:flex absolute -top-2 -right-2 z-10 w-8 h-8 rounded-full bg-white text-[#232624] items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.09)] hover:scale-105"
                      >
                        <Plus className="w-4 h-4" />
                      </button>

                      {equipment.map((eq) => {
                        const selected = eq.id === selectedEquipId;
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            onClick={() => handleSelectEquipment(eq)}
                            className={`tactile-btn w-[124px] lg:w-full rounded-[18px] px-2.5 py-2.5 flex flex-col items-center justify-center transition-all border ${
                              selected
                                ? 'shadow-[0_10px_24px_rgba(122,155,139,0.18)]'
                                : 'bg-[#EAEAE8] hover:bg-[#EFEFED] border-white/60'
                            }`}
                            style={
                              selected
                                ? {
                                    backgroundColor: activeTheme.cardTint,
                                    borderColor: activeTheme.accent,
                                  }
                                : undefined
                            }
                          >
                            {renderEquipIcon(eq)}
                            <span className="mt-1 text-[9.5px] font-medium tracking-wide text-[#2A2D2B] uppercase">
                              {eq.name}
                            </span>
                            <span className="text-[8px] text-[#6E7470] text-center leading-tight mt-0.5">
                              {eq.jpSub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: Center Hero Dial + Start Brew + Bottom 5 Tactile Controls */}
                  <div className="lg:col-span-6 flex flex-col items-center justify-between py-2">
                    {/* Subtle Active Lot & Ratio Ribbon (Signature Brew-master Touch) */}
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftTap(1.08);
                        setActiveTab('beans');
                      }}
                      title="Switch Active Bean / Tea Lot"
                      className="mb-2 px-3 py-1 rounded-full bg-[#E8EAE7]/80 hover:bg-white border border-white/70 flex items-center gap-2 text-[10.5px] text-[#4C524E] transition-colors"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: activeBean.colorSwatch }}
                      />
                      <span className="font-medium text-[#2A2E2B]">{activeBean.name}</span>
                      <span className="opacity-40">·</span>
                      <span>1:{brewRatio.toFixed(1)}</span>
                    </button>

                    {/* Top Action Row: Start Brew + Optional Tasting Card Quick Pill */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleBrew}
                        className={`tactile-btn px-6 h-10 rounded-full text-[13px] font-medium flex items-center gap-2 shadow-[0_10px_24px_rgba(0,0,0,0.16)] transition-all ${
                          isBrewing
                            ? 'bg-[#2C4237] text-white ring-4 ring-[#8BA99B]/30'
                            : 'bg-[#191B1A] hover:bg-[#272A28] text-white'
                        }`}
                      >
                        <Coffee className="w-4 h-4" strokeWidth={1.8} />
                        <span>
                          {isBrewing
                            ? '停止 · Stop Brew'
                            : isSleeping
                            ? '起動 · Wake Lab'
                            : '抽出開始 · Start Brew'}
                        </span>
                      </button>

                      {shotLogs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playMechanicalClick(1.08, 0.8);
                            setInspectedShot(shotLogs[0]);
                          }}
                          title="Open Latest Japanese Tasting Card"
                          className="tactile-btn h-10 px-3.5 rounded-full bg-[#ECECE9] hover:bg-white border border-white/75 text-[11px] font-medium text-[#343936] flex items-center gap-1.5 shadow-sm"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#6D8E7E]" />
                          <span className="hidden sm:inline">喫茶票 · Card</span>
                        </button>
                      )}
                    </div>

                    {/* Inline Grinder Micron Calibration Bar when a Grinder is Selected */}
                    {selectedEquip.type === 'grinder' && !isSleeping && (
                      <div className="mt-2.5 px-3.5 py-1.5 rounded-full bg-[#E6EAE7] border border-white/80 flex items-center gap-3 text-[11px] text-[#353A37] shadow-sm animate-fadeIn">
                        <span className="text-[10px] text-[#666C68]">挽目 · Grind:</span>
                        <input
                          type="range"
                          aria-label="挽目 · Grind"
                          min={180}
                          max={900}
                          step={10}
                          value={grindMicrons}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            setGrindMicrons(val);
                            soundEngine.playDialTick((val - 180) / 720);
                          }}
                          className="w-20 accent-[#7B9B8C] cursor-pointer"
                        />
                        <span className="font-mono text-[11px] w-12">{grindMicrons}μm</span>
                        <button
                          type="button"
                          onClick={handleGrindDose}
                          className={`tactile-btn px-2.5 py-0.5 rounded-full text-[10px] font-medium transition-all ${
                            isGrinding
                              ? 'bg-[#6F8F7F] text-white animate-pulse'
                              : 'bg-[#1B1D1C] text-white hover:bg-[#2F3331]'
                          }`}
                        >
                          {isGrinding ? '挽き中 · Grinding...' : '挽く · Grind'}
                        </button>
                      </div>
                    )}

                    {/* Center Glowing Sage Dial + Right Curved Glass Arc */}
                    <div className="my-2 relative">
                      <BrewingDial
                        isBrewing={isBrewing}
                        isFinishing={finishedShot !== null}
                        isGrinding={isGrinding}
                        isSleeping={isSleeping}
                        brewAudioMode={activeProfile.audioMode}
                        finalStageAt={activeProfile.points[activeProfile.highlights[1].tIdx]?.t}
                        activeMachineName={selectedEquip.name}
                        elapsedSec={elapsedSec}
                        targetTimeSec={targetTimeSec}
                        brewTemp={brewTemp}
                        bloomSec={bloomSec}
                        doseGrams={doseGrams}
                        activeArcMode={activeArcMode}
                        dialDisplayMode={dialDisplayMode}
                        onSelectArcMode={handleSelectArcMode}
                        onResetToTimeMode={handleResetToTimeMode}
                        onAdjustValue={handleAdjustDial}
                        accentColor={activeTheme.accent}
                        accentLight={activeTheme.accentLight}
                      />

                      {purging && (
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="w-56 h-56 rounded-full bg-white/40 blur-2xl animate-ping" />
                        </div>
                      )}
                    </div>

                    {/* Bottom 5 Circular Tactile Buttons */}
                    <div className="flex items-center justify-center gap-3 sm:gap-3.5 mt-2">
                      <button
                        type="button"
                        title="設定 · ASMR & Zen Settings"
                        onClick={() => {
                          soundEngine.playMechanicalClick(1.0, 0.85);
                          setActiveTab('settings');
                        }}
                        className="tactile-btn w-11 h-11 rounded-full bg-[#ECECE9] hover:bg-white border border-white/75 flex items-center justify-center text-[#3D423F] shadow-[0_6px_14px_rgba(0,0,0,0.04)]"
                      >
                        <Settings className="w-[17px] h-[17px]" strokeWidth={1.6} />
                      </button>

                      <button
                        type="button"
                        title="記録保存 · Save Recipe & Open Card"
                        onClick={() => {
                          soundEngine.playMechanicalClick(1.12, 0.9);
                          const bean = JAPANESE_BEANS.find((b) => b.id === activeBeanId);
                          const activePts = customCurves[activeProfile.id] ?? activeProfile.points;
                          const peakBar = Math.max(...activePts.map((x) => x.pressure));
                          const metrics = computeExtractionMetrics({
                            doseGrams,
                            brewRatio,
                            brewTemp,
                            targetTimeSec,
                            bloomSec,
                            grindMicrons,
                            peakBar,
                            outputUnit: activeProfile.outputUnit,
                          });
                          const entry: ShotLog = {
                            id: `log-${Date.now()}`,
                            timestamp: 'Saved now',
                            profileName: customCurves[activeProfile.id]
                              ? `${activeProfile.name} *`
                              : activeProfile.name,
                            beanName: bean?.name ?? 'Kyoto House',
                            durationSec: targetTimeSec,
                            temp: brewTemp,
                            peakBar,
                            yieldGrams: metrics.yieldGrams,
                            tds: metrics.tds,
                            ey: metrics.ey,
                            tasteNote: metrics.tasteNote,
                            rating: 5,
                          };
                          setShotLogs((prev) => [entry, ...prev]);
                          setInspectedShot(entry);
                          showToast(`記録保存 · Saved (${metrics.ey} EY)`);
                        }}
                        className="tactile-btn w-11 h-11 rounded-full bg-[#ECECE9] hover:bg-white border border-white/75 flex items-center justify-center text-[#3D423F] shadow-[0_6px_14px_rgba(0,0,0,0.04)]"
                      >
                        <FileText className="w-[17px] h-[17px]" strokeWidth={1.6} />
                      </button>

                      <button
                        type="button"
                        title="連動 · Sync Grinder & Brewer"
                        onClick={() => {
                          const next = !grinderLinked;
                          setGrinderLinked(next);
                          soundEngine.playMechanicalClick(next ? 1.2 : 0.85, 0.85);
                          showToast(next ? '連動中 · Grinder Synced' : '解除 · Grinder Unlinked');
                        }}
                        className={`tactile-btn w-11 h-11 rounded-full border flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.04)] transition-colors ${
                          grinderLinked
                            ? 'bg-[#DCE7E1] border-[#8BA99B] text-[#283E33]'
                            : 'bg-[#ECECE9] hover:bg-white border-white/75 text-[#3D423F]'
                        }`}
                      >
                        <Link2 className="w-[17px] h-[17px]" strokeWidth={1.6} />
                      </button>

                      <button
                        type="button"
                        title="蒸気洗浄 · Steam Wand Purge"
                        onClick={() => {
                          soundEngine.playSteamPurge();
                          setPurging(true);
                          setTimeout(() => setPurging(false), 650);
                          showToast('蒸気洗浄 · Steam Wand Purged');
                        }}
                        className="tactile-btn w-11 h-11 rounded-full bg-[#ECECE9] hover:bg-white border border-white/75 flex items-center justify-center text-[#3D423F] shadow-[0_6px_14px_rgba(0,0,0,0.04)]"
                      >
                        <Wind className="w-[17px] h-[17px]" strokeWidth={1.6} />
                      </button>

                      <button
                        type="button"
                        title="静寂モード · Zen Standby Mode"
                        onClick={() => {
                          if (isBrewing) {
                            setIsBrewing(false);
                            soundEngine.stopBrewAudio(false);
                          }
                          const next = !isSleeping;
                          setIsSleeping(next);
                          soundEngine.playMechanicalClick(next ? 0.72 : 1.15, 0.95);
                          showToast(next ? '静寂 · Zen Standby' : '準備完了 · Lab Ready');
                        }}
                        className={`tactile-btn w-11 h-11 rounded-full border flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.04)] transition-colors ${
                          isSleeping
                            ? 'bg-[#191B1A] border-[#191B1A] text-white'
                            : 'bg-[#ECECE9] hover:bg-white border-white/75 text-[#3D423F]'
                        }`}
                      >
                        <Power className="w-[17px] h-[17px]" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>

                  {/* Column 3: Tall Right Sage Brewing Curve Card */}
                  <div className="w-full max-w-[460px] mx-auto lg:max-w-none lg:mx-0 lg:col-span-4">
                    <BrewingCurveCard
                      profiles={BREW_PROFILES}
                      activeProfile={activeProfile}
                      customPoints={customCurves[activeProfile.id] ?? null}
                      onUpdateCustomPoints={handleUpdateCustomPoints}
                      onSelectProfile={handleSelectProfile}
                      isBrewing={isBrewing}
                      brewProgress={isBrewing ? Math.min(1, elapsedSec / Math.max(1, targetTimeSec)) : 0}
                      brewTemp={brewTemp}
                      targetTimeSec={targetTimeSec}
                      doseGrams={doseGrams}
                      brewRatio={brewRatio}
                      liveYieldGrams={liveYieldGrams}
                      onCycleRatio={handleCycleRatio}
                      onViewAnalytics={handleViewAnalytics}
                      cardColor={activeTheme.accent}
                    />
                  </div>
                </div>
              </div>
            ) : activeTab === 'beans' ? (
              <BeansView
                beans={JAPANESE_BEANS}
                activeBeanId={activeBeanId}
                onSelectBean={handleSelectBean}
              />
            ) : activeTab === 'profiles' ? (
              <ProfilesView
                profiles={BREW_PROFILES}
                activeProfileId={activeProfileId}
                onSelectAndBrew={handleSelectAndBrew}
              />
            ) : activeTab === 'analytics' ? (
              <AnalyticsView
                logs={shotLogs}
                onReturnOverview={handleReturnOverview}
                onInspectShot={handleInspectShot}
              />
            ) : (
              <SettingsView
                muted={muted}
                volume={volume}
                crispness={crispness}
                roomReverb={roomReverb}
                ambient={ambient}
                activeThemeId={themeId}
                komorebi={komorebi}
                onToggleMute={handleToggleMute}
                onVolumeChange={handleVolumeChange}
                onCrispnessChange={handleCrispnessChange}
                onRoomReverbChange={handleRoomReverbChange}
                onAmbientChange={handleAmbientChange}
                onThemeChange={handleThemeChange}
                onKomorebiChange={handleKomorebiChange}
                canInstallPwa={Boolean(deferredInstallPrompt)}
                isStandalone={isStandalone}
                onInstallPwa={handleInstallPwa}
              />
            )}

            {/* Field Guide Strip — internal links to the crawlable static guides */}
            <nav
              aria-label="Field Guide"
              className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-0 rounded-2xl border border-white/70 bg-[#F4F2EC]/70 px-4 py-2 text-[11px] text-[#5A5F5B]"
            >
              <span className="tracking-[0.14em] text-[#8A877E]">フィールドガイド · FIELD GUIDE</span>
              {[
                { slug: 'espresso-pressure-flow-curve', jp: '圧力曲線', en: 'Espresso curves' },
                { slug: 'coffee-to-water-ratio', jp: '抽出比率', en: 'Brew ratios' },
                { slug: 'pour-over-bloom-and-pours', jp: '蒸らしと注ぎ', en: 'Bloom & pours' },
                { slug: 'matcha-usucha-koicha-ratio', jp: '抹茶の比率', en: 'Matcha ratios' },
                { slug: 'kissaten-brew-methods', jp: '喫茶店の抽出', en: 'Kissaten methods' },
              ].map((g) => (
                <a
                  key={g.slug}
                  href={`${import.meta.env.BASE_URL}guides/${g.slug}/`}
                  className="py-1 underline-offset-2 transition-colors hover:text-[#C2503C] hover:underline"
                >
                  <span className="text-[#8A877E]">{g.jp}</span>
                  <span className="mx-1.5 text-[#C2BFB6]">/</span>
                  <span>{g.en}</span>
                </a>
              ))}
              <a
                href={`${import.meta.env.BASE_URL}ambience/`}
                className="py-1 underline-offset-2 transition-colors hover:text-[#C2503C] hover:underline"
              >
                <span className="text-[#8A877E]">店内音</span>
                <span className="mx-1.5 text-[#C2BFB6]">/</span>
                <span>Ambience &amp; ASMR</span>
              </a>
              <a
                href={`${import.meta.env.BASE_URL}about/`}
                className="py-1 underline-offset-2 transition-colors hover:text-[#C2503C] hover:underline"
              >
                <span className="text-[#8A877E]">案内</span>
                <span className="mx-1.5 text-[#C2BFB6]">/</span>
                <span>About &amp; method</span>
              </a>
            </nav>
          </main>
        </div>

        {/* The same message for screen readers: a live region has to exist
            before its text changes, and the toast below is mounted on demand. */}
        <div className="sr-only" role="status" aria-live="polite">
          {toast}
        </div>

        {/* Floating Subtle Japanese-English Feedback Toast */}
        {toast && (
          <div aria-hidden="true" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] px-4 py-2 rounded-full bg-[#1B1D1C]/92 backdrop-blur-md text-white text-xs flex items-center gap-2 shadow-[0_12px_30px_rgba(0,0,0,0.2)] animate-fadeIn">
            <Check className="w-3.5 h-3.5 text-[#9CC0AE]" />
            <span>{toast}</span>
          </div>
        )}
      </div>

      {/* Japanese Hanko Stamped Tasting Card Modal */}
      {inspectedShot && (
        <KissaTastingCard
          shot={inspectedShot}
          profile={(() => {
            const base = BREW_PROFILES.find(
              (p) => p.name === inspectedShot.profileName.replace(' *', '')
            );
            if (!base) return undefined;
            const custom = customCurves[base.id];
            return custom ? { ...base, points: custom } : base;
          })()}
          bean={JAPANESE_BEANS.find((b) => b.name === inspectedShot.beanName)}
          shareUrl={buildRecipeShareUrl()}
          onClose={() => setInspectedShot(null)}
        />
      )}
    </div>
  );
}

export default App;
