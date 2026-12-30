export type { ParagraphAllocation, ParagraphNumber, StepId, TargetLength } from './types/domain.ts';
export type {
  KidsStoredState,
  ParentStoredState,
  RecoveryReason,
  StepsTuple,
  StorageReadResult,
  StorageWriteResult,
} from './types/storage.ts';
export { STEP_COUNT, STEP_IDS } from './constants/steps.ts';
export { KIDS_INPUT_LIMITS, PARENTS_INPUT_LIMITS } from './constants/limits.ts';
export {
  DEFAULT_KIDS_TARGET_LENGTH,
  DEFAULT_PARENTS_TARGET_LENGTH,
  getParagraphAllocations,
  PARAGRAPH_ALLOCATIONS,
  type ParagraphAllocationsTuple,
} from './constants/paragraphs.ts';
export {
  createDefaultKidsState,
  createDefaultParentState,
  createSafeStorage,
  KIDS_STORAGE_KEY,
  parseKidsState,
  PARENTS_STORAGE_KEY,
  parseParentState,
  STORAGE_BACKUP_SUFFIX,
  type ParsedStateResult,
  type SafeStorage,
  type StorageLike,
} from './utils/storage.ts';
export {
  createPersistedController,
  type DocumentVisibilityLike,
  type PersistedController,
  type PersistedControllerOptions,
  type StorageEventLike,
  type WindowEventLike,
} from './utils/persisted-controller.ts';
export { copyTextToClipboard, type ClipboardResult } from './utils/clipboard.ts';
export { countGraphemes, pickNonRepeatingIndex } from './utils/text.ts';
