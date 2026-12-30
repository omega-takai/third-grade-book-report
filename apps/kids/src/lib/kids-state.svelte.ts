import {
  createDefaultKidsState,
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

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pagehideRegistered = false;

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

/** 現在の状態を即座に保存する */
export function flushKidsState(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  const result = storage.write(snapshot());
  if (!result.storageAvailable) {
    kidsStore.storageWarning = true;
  }
}

function scheduleDebouncedSave(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    flushKidsState();
  }, 300);
}

/** クライアントマウント時に1度だけ localStorage から復元する */
export function hydrateKidsState(): void {
  if (kidsStore.hydrated || typeof window === 'undefined') {
    return;
  }
  const result = storage.read();
  kidsStore.data = result.value;
  kidsStore.storageWarning = !result.storageAvailable;
  kidsStore.hydrated = true;

  if (!pagehideRegistered) {
    pagehideRegistered = true;
    window.addEventListener('pagehide', () => {
      if (debounceTimer !== null) {
        flushKidsState();
      }
    });
  }
}

/** ステップ完了状態をトグルして即時保存する */
export function setKidsStep(id: StepId, checked: boolean): void {
  kidsStore.data.steps[id] = checked;
  flushKidsState();
}

/** きもちことばを追加または削除して即時保存する */
export function togglePickedWord(word: string): void {
  const exists = kidsStore.data.pickedWords.includes(word);
  if (exists) {
    kidsStore.data.pickedWords = kidsStore.data.pickedWords.filter((w) => w !== word);
  } else {
    kidsStore.data.pickedWords = [...kidsStore.data.pickedWords, word];
  }
  flushKidsState();
}

/** きもちことばを削除して即時保存する */
export function removePickedWord(word: string): void {
  kidsStore.data.pickedWords = kidsStore.data.pickedWords.filter((w) => w !== word);
  flushKidsState();
}

/** 目標字数（800 / 1200）を切り替えて即時保存する */
export function setKidsTargetLength(length: TargetLength): void {
  kidsStore.data.targetLength = length;
  flushKidsState();
}

type KidsTextField = 'bookTitle' | 'bookSummary' | 'box1' | 'box2' | 'box3';

/** メモ欄のテキストを更新して300msデバウンス保存する */
export function updateKidsTextField(field: KidsTextField, value: string): void {
  kidsStore.data[field] = value;
  scheduleDebouncedSave();
}

/** 3つの箱メモ入力欄をすべてクリアして即時保存する */
export function clearKidsMemoFields(): void {
  kidsStore.data.bookTitle = '';
  kidsStore.data.bookSummary = '';
  kidsStore.data.box1 = '';
  kidsStore.data.box2 = '';
  kidsStore.data.box3 = '';
  flushKidsState();
}
