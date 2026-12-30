import {
  createDefaultKidsState,
  createPersistedController,
  createSafeStorage,
  KIDS_STORAGE_KEY,
  parseKidsState,
  type KidsStoredState,
  type StepId,
  type TargetLength,
} from '@bookreport/shared';

const storage = createSafeStorage<KidsStoredState>(
  KIDS_STORAGE_KEY,
  createDefaultKidsState,
  parseKidsState
);

/** Island間で共有する子ども向けリアクティブ状態 */
export const kidsStore = $state<{
  data: KidsStoredState;
  hydrated: boolean;
  storageWarning: boolean;
}>({
  data: createDefaultKidsState(),
  hydrated: false,
  storageWarning: false,
});

function snapshot(): KidsStoredState {
  return {
    version: 1,
    steps: [...kidsStore.data.steps],
    pickedWords: [...kidsStore.data.pickedWords],
    targetLength: kidsStore.data.targetLength,
    bookTitle: kidsStore.data.bookTitle,
    bookSummary: kidsStore.data.bookSummary,
    box1: kidsStore.data.box1,
    box2: kidsStore.data.box2,
    box3: kidsStore.data.box3,
  };
}

const controller = createPersistedController<KidsStoredState>({
  storageKey: KIDS_STORAGE_KEY,
  storage,
  getSnapshot: snapshot,
  isHydrated: () => kidsStore.hydrated,
  onHydrated: (value, storageAvailable) => {
    kidsStore.data = value;
    kidsStore.storageWarning = !storageAvailable;
    kidsStore.hydrated = true;
  },
  onStorageWarningChange: (warning) => {
    kidsStore.storageWarning = warning;
  },
  onExternalUpdate: (value, storageAvailable) => {
    kidsStore.data = value;
    kidsStore.storageWarning = !storageAvailable;
  },
});

/** 現在の状態を即座に保存する */
export function flushKidsState(): void {
  controller.flush();
}

/** クライアントマウント時に1度だけ localStorage から復元する */
export function hydrateKidsState(): void {
  controller.hydrate();
}

/** ステップ完了状態をトグルして即時保存する */
export function setKidsStep(id: StepId, checked: boolean): void {
  controller.ensureHydrated();
  kidsStore.data.steps[id] = checked;
  controller.flush();
}

/** きもちことばを追加または削除して即時保存する */
export function togglePickedWord(word: string): void {
  controller.ensureHydrated();
  const exists = kidsStore.data.pickedWords.includes(word);
  if (exists) {
    kidsStore.data.pickedWords = kidsStore.data.pickedWords.filter((w) => w !== word);
  } else {
    kidsStore.data.pickedWords = [...kidsStore.data.pickedWords, word];
  }
  controller.flush();
}

/** きもちことばを削除して即時保存する */
export function removePickedWord(word: string): void {
  controller.ensureHydrated();
  kidsStore.data.pickedWords = kidsStore.data.pickedWords.filter((w) => w !== word);
  controller.flush();
}

/** 目標字数（800 / 1200）を切り替えて即時保存する */
export function setKidsTargetLength(length: TargetLength): void {
  controller.ensureHydrated();
  kidsStore.data.targetLength = length;
  controller.flush();
}

type KidsTextField = 'bookTitle' | 'bookSummary' | 'box1' | 'box2' | 'box3';

/** メモ欄のテキストを更新して300msデバウンス保存する */
export function updateKidsTextField(field: KidsTextField, value: string): void {
  controller.ensureHydrated();
  kidsStore.data[field] = value;
  controller.scheduleDebouncedSave();
}

/** 3つの箱メモ入力欄をすべてクリアして即時保存する（pickedWords は保持） */
export function clearKidsMemoFields(): void {
  controller.ensureHydrated();
  kidsStore.data.bookTitle = '';
  kidsStore.data.bookSummary = '';
  kidsStore.data.box1 = '';
  kidsStore.data.box2 = '';
  kidsStore.data.box3 = '';
  controller.flush();
}
