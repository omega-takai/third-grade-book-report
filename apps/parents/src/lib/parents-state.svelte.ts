import {
  createDefaultParentState,
  createSafeStorage,
  PARENTS_STORAGE_KEY,
  parseParentState,
  type ParentStoredState,
  type StepId,
} from '@bookreport/shared';

const storage = createSafeStorage<ParentStoredState>(
  PARENTS_STORAGE_KEY,
  createDefaultParentState,
  parseParentState
);

/** 保護者向けリアクティブ状態 */
export const parentsStore = $state<{
  data: ParentStoredState;
  hydrated: boolean;
  storageWarning: boolean;
}>({
  data: createDefaultParentState(),
  hydrated: false,
  storageWarning: false,
});

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pagehideRegistered = false;

function snapshot(): ParentStoredState {
  return {
    version: 1,
    psteps: [...parentsStore.data.psteps],
    iv1: parentsStore.data.iv1,
    iv2: parentsStore.data.iv2,
    iv3: parentsStore.data.iv3,
    iv4: parentsStore.data.iv4,
  };
}

/** 現在の状態を即座に保存する */
export function flushParentsState(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  const result = storage.write(snapshot());
  if (!result.storageAvailable) {
    parentsStore.storageWarning = true;
  }
}

function scheduleDebouncedSave(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    flushParentsState();
  }, 300);
}

/** クライアントマウント時に1度だけ localStorage から復元する */
export function hydrateParentsState(): void {
  if (parentsStore.hydrated || typeof window === 'undefined') {
    return;
  }
  const result = storage.read();
  parentsStore.data = result.value;
  parentsStore.storageWarning = !result.storageAvailable;
  parentsStore.hydrated = true;

  if (!pagehideRegistered) {
    pagehideRegistered = true;
    window.addEventListener('pagehide', () => {
      if (debounceTimer !== null) {
        flushParentsState();
      }
    });
  }
}

/** ステップ完了状態を更新して即時保存する */
export function setParentStep(id: StepId, checked: boolean): void {
  parentsStore.data.psteps[id] = checked;
  flushParentsState();
}

type InterviewField = 'iv1' | 'iv2' | 'iv3' | 'iv4';

/** インタビューメモ欄を更新して300msデバウンス保存する */
export function updateInterviewField(field: InterviewField, value: string): void {
  parentsStore.data[field] = value;
  scheduleDebouncedSave();
}

/** インタビューメモをすべてクリアして即時保存する */
export function clearInterviewFields(): void {
  parentsStore.data.iv1 = '';
  parentsStore.data.iv2 = '';
  parentsStore.data.iv3 = '';
  parentsStore.data.iv4 = '';
  flushParentsState();
}
