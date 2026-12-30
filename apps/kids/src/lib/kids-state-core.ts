import {
  createDefaultKidsState,
  createPersistedController,
  createSafeStorage,
  KIDS_INPUT_LIMITS,
  KIDS_STORAGE_KEY,
  parseKidsState,
  type DocumentVisibilityLike,
  type KidsStoredState,
  type RecoveryReason,
  type StepId,
  type StorageLike,
  type TargetLength,
  type WindowEventLike,
} from '@bookreport/shared';

/** 子ども向けストアの状態型 */
export interface KidsStoreState {
  data: KidsStoredState;
  hydrated: boolean;
  storageWarning: boolean;
  recoveryReason: RecoveryReason | null;
  readOnlyMode: boolean;
}

/** テキスト入力対象フィールド */
export type KidsTextField = 'bookTitle' | 'bookSummary' | 'box1' | 'box2' | 'box3';

/** テスト差し替え用オプション */
export interface KidsStateManagerOptions {
  readonly backingStorage?: StorageLike | null;
  readonly windowTarget?: WindowEventLike | null;
  readonly documentTarget?: DocumentVisibilityLike | null;
  readonly isInputFocused?: () => boolean;
  readonly debounceMs?: number;
}

function clampString(value: string, maxLength: number): string {
  return Array.from(value).slice(0, maxLength).join('');
}

/** 子ども向け状態管理ロジック（純粋TSファクトリ） */
export function createKidsStateManager(
  state: KidsStoreState,
  options: KidsStateManagerOptions = {}
) {
  const storage = createSafeStorage<KidsStoredState>(
    KIDS_STORAGE_KEY,
    createDefaultKidsState,
    parseKidsState,
    options.backingStorage
  );

  function snapshot(): KidsStoredState {
    return {
      version: 1,
      steps: [...state.data.steps],
      pickedWords: [...state.data.pickedWords],
      targetLength: state.data.targetLength,
      bookTitle: state.data.bookTitle,
      bookSummary: state.data.bookSummary,
      box1: state.data.box1,
      box2: state.data.box2,
      box3: state.data.box3,
    };
  }

  const controller = createPersistedController<KidsStoredState>({
    storageKey: KIDS_STORAGE_KEY,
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

  function flushKidsState(): void {
    controller.flush();
  }

  function hydrateKidsState(): void {
    controller.hydrate();
  }

  function setKidsStep(id: StepId, checked: boolean): void {
    controller.ensureHydrated();
    state.data.steps[id] = checked;
    controller.flush();
  }

  function togglePickedWord(word: string): void {
    controller.ensureHydrated();
    const exists = state.data.pickedWords.includes(word);
    if (exists) {
      state.data.pickedWords = state.data.pickedWords.filter((w) => w !== word);
    } else if (state.data.pickedWords.length < KIDS_INPUT_LIMITS.pickedWordsMax) {
      state.data.pickedWords = [...state.data.pickedWords, word];
    }
    controller.flush();
  }

  function removePickedWord(word: string): void {
    controller.ensureHydrated();
    state.data.pickedWords = state.data.pickedWords.filter((w) => w !== word);
    controller.flush();
  }

  function setKidsTargetLength(length: TargetLength): void {
    controller.ensureHydrated();
    state.data.targetLength = length;
    controller.flush();
  }

  function updateKidsTextField(field: KidsTextField, value: string): void {
    controller.ensureHydrated();
    state.data[field] = clampString(value, KIDS_INPUT_LIMITS[field]);
    controller.scheduleDebouncedSave();
  }

  function clearKidsMemoFields(): void {
    controller.ensureHydrated();
    state.data.bookTitle = '';
    state.data.bookSummary = '';
    state.data.box1 = '';
    state.data.box2 = '';
    state.data.box3 = '';
    controller.flush();
  }

  return {
    hydrateKidsState,
    flushKidsState,
    setKidsStep,
    togglePickedWord,
    removePickedWord,
    setKidsTargetLength,
    updateKidsTextField,
    clearKidsMemoFields,
    hasPendingSave: () => controller.hasPendingSave(),
  };
}
