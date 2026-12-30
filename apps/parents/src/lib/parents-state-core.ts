import {
  createDefaultParentState,
  createPersistedController,
  createSafeStorage,
  PARENTS_INPUT_LIMITS,
  PARENTS_STORAGE_KEY,
  parseParentState,
  type DocumentVisibilityLike,
  type ParentStoredState,
  type RecoveryReason,
  type StepId,
  type StorageLike,
  type WindowEventLike,
} from '@bookreport/shared';

/** 保護者向けストアの状態型 */
export interface ParentsStoreState {
  data: ParentStoredState;
  hydrated: boolean;
  storageWarning: boolean;
  recoveryReason: RecoveryReason | null;
  readOnlyMode: boolean;
}

/** インタビュー入力対象フィールド */
export type InterviewField = 'iv1' | 'iv2' | 'iv3' | 'iv4';

/** テスト差し替え用オプション */
export interface ParentsStateManagerOptions {
  readonly backingStorage?: StorageLike | null;
  readonly windowTarget?: WindowEventLike | null;
  readonly documentTarget?: DocumentVisibilityLike | null;
  readonly isInputFocused?: () => boolean;
  readonly debounceMs?: number;
}

function clampString(value: string, maxLength: number): string {
  return Array.from(value).slice(0, maxLength).join('');
}

/** 保護者向け状態管理ロジック（純粋TSファクトリ） */
export function createParentsStateManager(
  state: ParentsStoreState,
  options: ParentsStateManagerOptions = {}
) {
  const storage = createSafeStorage<ParentStoredState>(
    PARENTS_STORAGE_KEY,
    createDefaultParentState,
    parseParentState,
    options.backingStorage
  );

  function snapshot(): ParentStoredState {
    return {
      version: 1,
      psteps: [...state.data.psteps],
      iv1: state.data.iv1,
      iv2: state.data.iv2,
      iv3: state.data.iv3,
      iv4: state.data.iv4,
    };
  }

  const controller = createPersistedController<ParentStoredState>({
    storageKey: PARENTS_STORAGE_KEY,
    storage,
    getSnapshot: snapshot,
    isHydrated: () => state.hydrated,
    isStorageWarning: () => state.storageWarning,
    isInputFocused: options.isInputFocused,
    debounceMs: options.debounceMs,
    windowTarget: options.windowTarget,
    documentTarget: options.documentTarget,
    onHydrated: (result) => {
      state.data = result.value;
      state.storageWarning = !result.storageAvailable;
      state.recoveryReason = result.recoveryReason ?? null;
      state.readOnlyMode = result.readOnlyMode;
      state.hydrated = true;
    },
    onStorageWarningChange: (warning) => {
      state.storageWarning = warning;
      if (!warning && !state.readOnlyMode) {
        state.recoveryReason = null;
      }
    },
    onExternalUpdate: (result) => {
      state.data = result.value;
      state.storageWarning = !result.storageAvailable;
      state.recoveryReason = result.recoveryReason ?? null;
      state.readOnlyMode = result.readOnlyMode;
    },
  });

  function flushParentsState(): void {
    controller.flush();
  }

  function hydrateParentsState(): void {
    controller.hydrate();
  }

  function setParentStep(id: StepId, checked: boolean): void {
    controller.ensureHydrated();
    state.data.psteps[id] = checked;
    controller.flush();
  }

  function updateInterviewField(field: InterviewField, value: string): void {
    controller.ensureHydrated();
    state.data[field] = clampString(value, PARENTS_INPUT_LIMITS[field]);
    controller.scheduleDebouncedSave();
  }

  function clearInterviewFields(): void {
    controller.ensureHydrated();
    state.data.iv1 = '';
    state.data.iv2 = '';
    state.data.iv3 = '';
    state.data.iv4 = '';
    controller.flush();
  }

  return {
    hydrateParentsState,
    flushParentsState,
    setParentStep,
    updateInterviewField,
    clearInterviewFields,
    hasPendingSave: () => controller.hasPendingSave(),
  };
}
