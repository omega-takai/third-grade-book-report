import type { TargetLength } from './domain.ts';

/** 5ステップの完了状態タプル */
export type StepsTuple = [boolean, boolean, boolean, boolean, boolean];

/** ストレージ復元時の異常・保護理由 */
export type RecoveryReason = 'corrupted' | 'unsupported-version';

/** 子ども向けサイトの保存状態（スキーマv1） */
export interface KidsStoredState {
  version: 1;
  steps: StepsTuple;
  pickedWords: string[];
  targetLength: TargetLength;
  bookTitle: string;
  bookSummary: string;
  box1: string;
  box2: string;
  box3: string;
}

/** 保護者向けサイトの保存状態（スキーマv1） */
export interface ParentStoredState {
  version: 1;
  psteps: StepsTuple;
  iv1: string;
  iv2: string;
  iv3: string;
  iv4: string;
}

/** 安全ストレージ読み込み結果 */
export interface StorageReadResult<T> {
  readonly value: T;
  readonly storageAvailable: boolean;
  readonly migrated: boolean;
  readonly recoveredFromError: boolean;
  readonly readOnlyMode: boolean;
  readonly recoveryReason?: RecoveryReason;
}

/** 安全ストレージ書き込み結果 */
export interface StorageWriteResult {
  readonly ok: boolean;
  readonly storageAvailable: boolean;
}
