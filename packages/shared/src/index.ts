export type { ParagraphAllocation, ParagraphNumber, StepId, TargetLength } from './types/domain.ts';
export type {
  KidsStoredState,
  ParentStoredState,
  StepsTuple,
  StorageReadResult,
  StorageWriteResult,
} from './types/storage.ts';
export { STEP_COUNT, STEP_IDS } from './constants/steps.ts';
export {
  DEFAULT_KIDS_TARGET_LENGTH,
  DEFAULT_PARENTS_TARGET_LENGTH,
  getParagraphAllocations,
  PARAGRAPH_ALLOCATIONS,
} from './constants/paragraphs.ts';
export {
  createDefaultKidsState,
  createDefaultParentState,
  createSafeStorage,
  KIDS_STORAGE_KEY,
  parseKidsState,
  PARENTS_STORAGE_KEY,
  parseParentState,
  type SafeStorage,
  type StorageLike,
} from './utils/storage.ts';
export { copyTextToClipboard, type ClipboardResult } from './utils/clipboard.ts';
export {
  countGraphemes,
  formatKidsBlueprintText,
  formatParentInterviewText,
  pickNonRepeatingIndex,
} from './utils/text.ts';
