import { BrewAudioMode } from '../audio/soundEngine';

// ─────────────────────────────────────────────────────────────────────────────
// SUPPORT PAGE (optional, one-time)
// ─────────────────────────────────────────────────────────────────────────────
// Brew-master links out to a HOSTED payment page — no checkout script, no API
// keys, no secrets in the bundle. Indian supporters pay via UPI; international
// supporters pay via PayPal. Razorpay serves both from one page.
//
// TO GO LIVE:
//   1. Razorpay verification completes.
//   2. Dashboard → Payment Pages → create a page (template: "Accepting
//      Donations" or a custom page). Enable PayPal under
//      Account & Settings → International Payments.
//   3. Publish it, run a real ₹1 test payment, then paste the public URL
//      below. The UI stays a muted "coming soon" until a valid Razorpay URL
//      is present — deliberately so the button is never a dead link.
//
// Leave empty until that tested link exists.
export const SUPPORT_PAGE_URL = '';

// Only allow https URLs on Razorpay's own hosts. A stray link to another
// domain cannot be published by accident.
const ALLOWED_SUPPORT_HOSTS = ['pages.razorpay.com', 'rzp.io', 'razorpay.me'];

export const SUPPORT_PAGE_LIVE = (() => {
  if (!SUPPORT_PAGE_URL) return false;
  try {
    const url = new URL(SUPPORT_PAGE_URL);
    return url.protocol === 'https:' && ALLOWED_SUPPORT_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
})();


export interface CurvePoint {
  t: number; // 0 to 1 normalized time
  pressure: number; // 0 - 16 bar
  flow: number; // 0 - maxFlow ml/s
}

export interface BrewProfile {
  id: string;
  name: string;
  jpName: string;
  audioMode: BrewAudioMode;
  targetTemp: number;
  targetTimeSec: number;
  bloomSec: number;
  doseGrams: number;
  defaultRatio: number; // e.g., 2.05 = 1:2.05
  outputUnit: 'g' | 'ml';
  targetPressure: number;
  predictedOutput: string;
  maxFlow: number; // realistic Y-axis max for flow (e.g. 5 ml/s for espresso, 16 ml/s for filter)
  xLabels: string[]; // 6 ticks along X axis
  description: string;
  points: CurvePoint[];
  highlights: [
    { tIdx: number; label: string },
    { tIdx: number; label: string }
  ];
}

export interface EquipmentItem {
  id: string;
  name: string;
  jpSub: string;
  type: 'espresso' | 'grinder' | 'kettle';
  defaultProfileId: string;
  streamTemp: number;
  pressure: number;
}

export interface BeanItem {
  id: string;
  name: string;
  jpName: string;
  roaster: string;
  origin: string;
  roastLevel: string;
  notes: string[];
  recommendedProfileId: string;
  dose: number;
  temp: number;
  timeSec: number;
  colorSwatch: string;
}

export interface ShotLog {
  id: string;
  timestamp: string;
  profileName: string;
  beanName: string;
  durationSec: number;
  temp: number;
  peakBar: number;
  yieldGrams: number;
  tds: string;
  ey: string;
  tasteNote?: string;
  rating: number;
}

export const BREW_PROFILES: BrewProfile[] = [
  {
    id: 'kyoto-var',
    name: 'Kyoto Var. 9-Bar',
    jpName: '可変圧力 · Variable Pressure',
    audioMode: 'espresso',
    targetTemp: 92,
    targetTimeSec: 28,
    bloomSec: 7,
    doseGrams: 18.5,
    defaultRatio: 2.05,
    outputUnit: 'g',
    targetPressure: 9.0,
    predictedOutput: '38.0g',
    maxFlow: 5,
    xLabels: ['0s', '6s', '12s', '18s', '24s', '28s'],
    description: 'Signature gentle pre-infusion rising to 11 bar peak, tapering to 7 bar for syrupy sweetness.',
    points: [
      { t: 0.0, pressure: 1.8, flow: 0.6 },
      { t: 0.14, pressure: 6.2, flow: 1.4 },
      { t: 0.28, pressure: 4.4, flow: 1.9 },
      { t: 0.42, pressure: 9.6, flow: 1.7 },
      { t: 0.56, pressure: 11.0, flow: 2.4 },
      { t: 0.72, pressure: 7.0, flow: 3.1 },
      { t: 0.86, pressure: 10.4, flow: 2.8 },
      { t: 1.0, pressure: 8.6, flow: 3.4 },
    ],
    highlights: [
      { tIdx: 4, label: '11bar  16s  2.4ml/s' },
      { tIdx: 5, label: '7bar  20s  3.1ml/s' },
    ],
  },
  {
    id: 'nel-drip',
    name: 'Kyoto Nel Drip',
    jpName: 'ネルドリップ · Flannel Cloth Pour',
    audioMode: 'pourover',
    targetTemp: 86,
    targetTimeSec: 45,
    bloomSec: 12,
    doseGrams: 22.0,
    defaultRatio: 7.3,
    outputUnit: 'ml',
    targetPressure: 1.2,
    predictedOutput: '160ml',
    maxFlow: 16,
    xLabels: ['0s', '15s', '30s', '45s', '1m', '90s'],
    description: 'Traditional Japanese cloth-filter low-pressure osmotic pour with velvety body and dark cacao finish.',
    points: [
      { t: 0.0, pressure: 0.6, flow: 1.8 },
      { t: 0.16, pressure: 1.4, flow: 5.2 },
      { t: 0.32, pressure: 1.1, flow: 3.6 },
      { t: 0.5, pressure: 1.8, flow: 8.4 },
      { t: 0.68, pressure: 1.5, flow: 9.6 },
      { t: 0.84, pressure: 1.2, flow: 6.8 },
      { t: 1.0, pressure: 0.9, flow: 4.4 },
    ],
    highlights: [
      { tIdx: 3, label: '1.8bar  22s  8.4ml/s' },
      { tIdx: 5, label: '1.2bar  38s  6.8ml/s' },
    ],
  },
  {
    id: 'uji-matcha',
    name: 'Uji Matcha Koicha',
    jpName: '宇治濃茶 · Ceremonial Thick Matcha',
    audioMode: 'matcha',
    targetTemp: 78,
    targetTimeSec: 20,
    bloomSec: 5,
    doseGrams: 4.0,
    defaultRatio: 11.25,
    outputUnit: 'ml',
    targetPressure: 0.8,
    predictedOutput: '45ml',
    maxFlow: 16,
    xLabels: ['0s', '4s', '8s', '12s', '16s', '20s'],
    description: 'Low-temperature 78°C soft Kyoto spring water dispersion to preserve sweet umami L-theanine.',
    points: [
      { t: 0.0, pressure: 0.4, flow: 2.2 },
      { t: 0.2, pressure: 0.9, flow: 6.8 },
      { t: 0.4, pressure: 1.2, flow: 9.8 },
      { t: 0.6, pressure: 1.0, flow: 11.4 },
      { t: 0.8, pressure: 0.7, flow: 8.0 },
      { t: 1.0, pressure: 0.5, flow: 4.0 },
    ],
    highlights: [
      { tIdx: 2, label: '78°C  08s  9.8ml/s' },
      { tIdx: 4, label: 'Umami  16s  8.0ml/s' },
    ],
  },
  {
    id: 'osaka-lever',
    name: 'Osaka 6-Bar Lever',
    jpName: '大阪レバー · Spring Lever Profile',
    audioMode: 'lever',
    targetTemp: 93,
    targetTimeSec: 34,
    bloomSec: 9,
    doseGrams: 19.0,
    defaultRatio: 2.2,
    outputUnit: 'g',
    targetPressure: 6.0,
    predictedOutput: '41.8g',
    maxFlow: 5,
    xLabels: ['0s', '7s', '14s', '21s', '28s', '34s'],
    description: 'Classic spring-lever declining profile protecting delicate floral aromatics in light Kyoto roasts.',
    points: [
      { t: 0.0, pressure: 2.2, flow: 0.5 },
      { t: 0.18, pressure: 3.4, flow: 1.1 },
      { t: 0.35, pressure: 8.8, flow: 1.9 },
      { t: 0.52, pressure: 7.4, flow: 2.5 },
      { t: 0.7, pressure: 5.9, flow: 3.0 },
      { t: 0.86, pressure: 4.5, flow: 3.4 },
      { t: 1.0, pressure: 3.2, flow: 3.6 },
    ],
    highlights: [
      { tIdx: 2, label: '8.8bar  12s  1.9ml/s' },
      { tIdx: 4, label: '5.9bar  24s  3.0ml/s' },
    ],
  },
  {
    id: 'kyoto-syphon',
    name: 'Kyoto Syphon Vacuum',
    jpName: 'サイフォン · Halogen Glass Vacuum',
    audioMode: 'syphon',
    targetTemp: 91,
    targetTimeSec: 50,
    bloomSec: 10,
    doseGrams: 20.0,
    defaultRatio: 11.0,
    outputUnit: 'ml',
    targetPressure: 1.5,
    predictedOutput: '220ml',
    maxFlow: 20,
    xLabels: ['0s', '10s', '20s', '30s', '40s', '50s'],
    description: 'Halogen-heated upper chamber immersion with clean vacuum drawdown and sparkling floral clarity.',
    points: [
      { t: 0.0, pressure: 0.5, flow: 1.8 },
      { t: 0.2, pressure: 1.9, flow: 6.2 },
      { t: 0.45, pressure: 1.5, flow: 12.5 },
      { t: 0.7, pressure: 1.1, flow: 14.0 },
      { t: 0.85, pressure: 2.8, flow: 17.5 },
      { t: 1.0, pressure: 0.6, flow: 4.5 },
    ],
    highlights: [
      { tIdx: 2, label: '91°C  25s  12.5ml/s' },
      { tIdx: 4, label: 'Vacuum  42s  17.5ml/s' },
    ],
  },
  {
    id: 'hojicha-steam',
    name: 'Hojicha Microfoam',
    jpName: 'ほうじ茶ラテ · Roasted Tea Steam',
    audioMode: 'steam',
    targetTemp: 65,
    targetTimeSec: 22,
    bloomSec: 4,
    doseGrams: 6.0,
    defaultRatio: 30.0,
    outputUnit: 'ml',
    targetPressure: 2.0,
    predictedOutput: '180ml',
    maxFlow: 20,
    xLabels: ['0s', '5s', '10s', '15s', '18s', '22s'],
    description: 'Charcoal-roasted Uji green tea folded into silky 65°C oat/dairy microfoam via vortex steam.',
    points: [
      { t: 0.0, pressure: 1.4, flow: 4.0 },
      { t: 0.25, pressure: 2.3, flow: 9.2 },
      { t: 0.5, pressure: 2.1, flow: 13.5 },
      { t: 0.75, pressure: 1.7, flow: 15.2 },
      { t: 1.0, pressure: 0.9, flow: 11.0 },
    ],
    highlights: [
      { tIdx: 1, label: '65°C  06s  9.2ml/s' },
      { tIdx: 3, label: 'Foam  17s  15.2ml/s' },
    ],
  },
];

export const INITIAL_EQUIPMENT: EquipmentItem[] = [
  {
    id: 'brew-master-90',
    name: 'BREW-MASTER-90 LEVER',
    jpSub: '単頭式 · Spring Tower',
    type: 'espresso',
    defaultProfileId: 'osaka-lever',
    streamTemp: 94,
    pressure: 6.0,
  },
  {
    id: 'kyoto-pid',
    name: 'KYOTO-PID S1',
    jpSub: '精密抽出 · Dual PID',
    type: 'espresso',
    defaultProfileId: 'kyoto-var',
    streamTemp: 93,
    pressure: 9.0,
  },
  {
    id: 'shinano-64',
    name: 'SHINANO-64 BURR',
    jpSub: '平刃 · Flat Burr',
    type: 'grinder',
    defaultProfileId: 'nel-drip',
    streamTemp: 86,
    pressure: 1.2,
  },
  {
    id: 'komorebi-mono',
    name: 'KOMOREBI-MONO',
    jpSub: '単回挽 · Zero Retention',
    type: 'grinder',
    defaultProfileId: 'uji-matcha',
    streamTemp: 78,
    pressure: 0.8,
  },
];

export const JAPANESE_BEANS: BeanItem[] = [
  {
    id: 'arashiyama-mist',
    name: 'Arashiyama Mist Lot #04',
    jpName: '嵐山霧ブレンド · Arashiyama Blend',
    roaster: 'Kiyomizu Roastery · Kyoto',
    origin: 'Ethiopia & Guatemala',
    roastLevel: '浅中煎り · Light-Medium',
    notes: ['White Peach', 'Yuzu Blossom', 'Raw Honey'],
    recommendedProfileId: 'kyoto-var',
    dose: 18.5,
    temp: 92,
    timeSec: 28,
    colorSwatch: '#92B0A0',
  },
  {
    id: 'kamogawa-light',
    name: 'Kamogawa Light Lot #08',
    jpName: '鴨川浅煎り · Kamogawa Single Origin',
    roaster: 'Aoyama Micro-Lot · Tokyo',
    origin: 'Huila, Colombia (Anaerobic)',
    roastLevel: '浅煎り · Nordic Light',
    notes: ['Sakura Cherry', 'Kyoho Grape', 'Cacao Nib'],
    recommendedProfileId: 'osaka-lever',
    dose: 19.0,
    temp: 93,
    timeSec: 34,
    colorSwatch: '#C9A8A2',
  },
  {
    id: 'gion-velvet',
    name: 'Gion Velvet Kissaten',
    jpName: '祇園深煎り · Gion Dark Roast',
    roaster: 'Higashiyama House · Kyoto',
    origin: 'Sumatra & Brazil',
    roastLevel: '深煎り · Traditional Dark',
    notes: ['Kuromitsu Syrup', 'Roasted Chestnut', 'Cedar'],
    recommendedProfileId: 'nel-drip',
    dose: 22.0,
    temp: 86,
    timeSec: 45,
    colorSwatch: '#7E7267',
  },
  {
    id: 'uji-tencha',
    name: 'Uji First-Flush Tencha',
    jpName: '宇治初摘抹茶 · Ceremonial Matcha',
    roaster: 'Uji Valley · Kyoto',
    origin: 'First Harvest Tencha',
    roastLevel: '石臼挽き · Stone-Milled',
    notes: ['Sweet Umami', 'Steamed Sea Breeze', 'Creamy Jade'],
    recommendedProfileId: 'uji-matcha',
    dose: 4.0,
    temp: 78,
    timeSec: 20,
    colorSwatch: '#729A7D',
  },
];

export const INITIAL_SHOT_LOGS: ShotLog[] = [
  {
    id: 'log-1',
    timestamp: '09:14 JST',
    profileName: 'Kyoto Var. 9-Bar',
    beanName: 'Arashiyama Mist Lot #04',
    durationSec: 28,
    temp: 92,
    peakBar: 11.0,
    yieldGrams: 38.2,
    tds: '9.4%',
    ey: '20.8%',
    tasteNote: '甘味調和 · Sweet & Syrupy',
    rating: 5,
  },
  {
    id: 'log-2',
    timestamp: '08:30 JST',
    profileName: 'Osaka 6-Bar Lever',
    beanName: 'Kamogawa Light Lot #08',
    durationSec: 34,
    temp: 93,
    peakBar: 8.8,
    yieldGrams: 41.5,
    tds: '8.9%',
    ey: '21.3%',
    tasteNote: '華やか · Floral & Silky',
    rating: 5,
  },
  {
    id: 'log-3',
    timestamp: 'Yesterday',
    profileName: 'Kyoto Nel Drip',
    beanName: 'Gion Velvet Kissaten',
    durationSec: 45,
    temp: 86,
    peakBar: 1.8,
    yieldGrams: 160.0,
    tds: '1.48%',
    ey: '19.4%',
    tasteNote: '濃厚 · Velvety Cacao',
    rating: 4,
  },
];
