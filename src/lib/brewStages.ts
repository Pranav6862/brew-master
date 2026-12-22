import type { BrewAudioMode } from '../audio/soundEngine';

/**
 * The stages of a brew, shown on the dial while a shot runs.
 *
 * A stage is a step of the brew programme, not a measurement. The first one
 * lasts for the bloom / pre-infusion time set on the dial. The last one
 * begins at the profile's second curve landmark — the point the chart
 * itself labels, for example "Vacuum 42s" on the syphon profile.
 */
export interface BrewStage {
  jp: string;
  en: string;
  /** Second at which the stage begins, counted from the start of the brew. */
  startSec: number;
  /** Second at which the stage ends: the next one begins, or the brew is done. */
  endSec: number;
}

type StageLabels = readonly [
  first: readonly [jp: string, en: string],
  main: readonly [jp: string, en: string],
  last: readonly [jp: string, en: string],
];

const STAGE_LABELS: Record<BrewAudioMode, StageLabels> = {
  espresso: [['蒸らし', 'Pre-Infusion'], ['抽出', 'Extraction'], ['仕上げ', 'Finish']],
  lever: [['蒸らし', 'Pre-Infusion'], ['抽出', 'Extraction'], ['減圧', 'Taper']],
  pourover: [['蒸らし', 'Bloom'], ['注ぎ', 'Pour'], ['落ちきり', 'Drawdown']],
  // The matcha profile is koicha, which is kneaded rather than whisked.
  matcha: [['注ぎ', 'Pour'], ['練り', 'Knead'], ['仕上げ', 'Finish']],
  syphon: [['上昇', 'Rise'], ['浸漬', 'Immersion'], ['下降', 'Drawdown']],
  steam: [['蒸らし', 'Bloom'], ['スチーム', 'Steam'], ['泡立て', 'Foam']],
};

/** Where the last stage begins when a profile gives no landmark. */
export const DEFAULT_FINAL_STAGE_AT = 0.8;

/**
 * How long the dial's finish plays before the tasting card opens. The
 * `brew-finish-*` animations in src/index.css are timed to end within it.
 */
export const BREW_FINISH_MS = 1500;

/**
 * Split a brew of `totalSec` seconds into its stages.
 *
 * @param finalStageAt Fraction of the brew (0–1) at which the last stage begins.
 */
export function getBrewStages(
  mode: BrewAudioMode,
  totalSec: number,
  bloomSec: number,
  finalStageAt: number = DEFAULT_FINAL_STAGE_AT
): BrewStage[] {
  const labels = STAGE_LABELS[mode] ?? STAGE_LABELS.espresso;
  const total = Math.max(1, Math.round(Number.isFinite(totalSec) ? totalSec : 1));
  const bloom = Number.isFinite(bloomSec) ? Math.round(bloomSec) : 0;

  // The first stage never takes more than half of the brew.
  const firstEnd = Math.max(0, Math.min(bloom, Math.floor(total / 2)));

  // The last stage starts after at least one second of the main stage and
  // leaves at least one second for itself.
  const fraction = Number.isFinite(finalStageAt)
    ? Math.min(0.95, Math.max(0.5, finalStageAt))
    : DEFAULT_FINAL_STAGE_AT;
  const lastStart = Math.min(total - 1, Math.max(firstEnd + 1, Math.round(total * fraction)));

  const stages: BrewStage[] = [];
  const push = (label: readonly [string, string], startSec: number, endSec: number) => {
    stages.push({ jp: label[0], en: label[1], startSec, endSec });
  };

  if (firstEnd > 0) push(labels[0], 0, firstEnd);
  if (lastStart > firstEnd && lastStart < total) {
    push(labels[1], firstEnd, lastStart);
    push(labels[2], lastStart, total);
  } else {
    // Too short to split further: one stage runs to the end.
    push(labels[1], firstEnd, total);
  }
  return stages;
}

/** Index of the stage that is running `elapsedSec` seconds into the brew. */
export function stageIndexAt(stages: readonly BrewStage[], elapsedSec: number): number {
  let index = 0;
  for (let i = 0; i < stages.length; i += 1) {
    if (elapsedSec >= stages[i].startSec) index = i;
  }
  return index;
}
