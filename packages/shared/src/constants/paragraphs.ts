import type { ParagraphAllocation, TargetLength } from '../types/domain.ts';

/** 子ども向けサイトのデフォルト字数モード */
export const DEFAULT_KIDS_TARGET_LENGTH: TargetLength = 800;

/** 保護者向けサイトのデフォルト字数モード */
export const DEFAULT_PARENTS_TARGET_LENGTH: TargetLength = 1200;

/** 4段落構成の字数配分マスタ（1,200字 / 800字） */
export const PARAGRAPH_ALLOCATIONS = {
  1200: [
    { number: 1, chars: 200, ratioLabel: '約17%', isMain: false },
    { number: 2, chars: 300, ratioLabel: '25%', isMain: false },
    { number: 3, chars: 400, ratioLabel: '約33%', isMain: true },
    { number: 4, chars: 300, ratioLabel: '25%', isMain: false },
  ],
  800: [
    { number: 1, chars: 150, ratioLabel: '約19%', isMain: false },
    { number: 2, chars: 200, ratioLabel: '25%', isMain: false },
    { number: 3, chars: 250, ratioLabel: '約31%', isMain: true },
    { number: 4, chars: 200, ratioLabel: '25%', isMain: false },
  ],
} as const satisfies Record<TargetLength, readonly ParagraphAllocation[]>;

/** 指定した字数モードの4段落配分を返す */
export function getParagraphAllocations(length: TargetLength): readonly ParagraphAllocation[] {
  return PARAGRAPH_ALLOCATIONS[length];
}
