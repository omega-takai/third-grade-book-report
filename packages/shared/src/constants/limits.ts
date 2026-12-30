/** 子ども向けサイトの入力上限（UI maxlength とパーサ正規化で共用） */
export const KIDS_INPUT_LIMITS = {
  bookTitle: 100,
  bookSummary: 200,
  box1: 500,
  box2: 500,
  box3: 500,
  pickedWordsMax: 30,
} as const;

/** 保護者向けサイトの入力上限（UI maxlength とパーサ正規化で共用） */
export const PARENTS_INPUT_LIMITS = {
  iv1: 1000,
  iv2: 1000,
  iv3: 1000,
  iv4: 1000,
} as const;
