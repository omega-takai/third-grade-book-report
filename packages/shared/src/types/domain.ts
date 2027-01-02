/** 5ステップの識別子（0始まり） */
export type StepId = 0 | 1 | 2 | 3 | 4;

/** 目標字数モード（原稿用紙1枚=400字 / 2枚=800字 / 3枚=1,200字） */
export type TargetLength = 400 | 800 | 1200;

/** 4段落構成の段落番号 */
export type ParagraphNumber = 1 | 2 | 3 | 4;

/** 各段落の字数・割合配分 */
export interface ParagraphAllocation {
  readonly number: ParagraphNumber;
  readonly chars: number;
  readonly ratioLabel: string;
  readonly isMain: boolean;
}
