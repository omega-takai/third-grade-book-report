import type { StepId } from '../types/domain.ts';

/** 5ステップの固定ID一覧 */
export const STEP_IDS = [0, 1, 2, 3, 4] as const satisfies readonly StepId[];

/** ステップ総数 */
export const STEP_COUNT = STEP_IDS.length;
