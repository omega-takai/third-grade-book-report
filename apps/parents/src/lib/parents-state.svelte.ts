import {
  createDefaultParentState,
  createPersistedController,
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

const controller = createPersistedController<ParentStoredState>({
  storageKey: PARENTS_STORAGE_KEY,
  storage,
  getSnapshot: snapshot,
  isHydrated: () => parentsStore.hydrated,
  onHydrated: (value, storageAvailable) => {
    parentsStore.data = value;
    parentsStore.storageWarning = !storageAvailable;
    parentsStore.hydrated = true;
  },
  onStorageWarningChange: (warning) => {
    parentsStore.storageWarning = warning;
  },
  onExternalUpdate: (value, storageAvailable) => {
    parentsStore.data = value;
    parentsStore.storageWarning = !storageAvailable;
  },
});

/** 現在の状態を即座に保存する */
export function flushParentsState(): void {
  controller.flush();
}

/** クライアントマウント時に1度だけ localStorage から復元する */
export function hydrateParentsState(): void {
  controller.hydrate();
}

/** ステップ完了状態を更新して即時保存する */
export function setParentStep(id: StepId, checked: boolean): void {
  controller.ensureHydrated();
  parentsStore.data.psteps[id] = checked;
  controller.flush();
}

type InterviewField = 'iv1' | 'iv2' | 'iv3' | 'iv4';

/** インタビューメモ欄を更新して300msデバウンス保存する */
export function updateInterviewField(field: InterviewField, value: string): void {
  controller.ensureHydrated();
  parentsStore.data[field] = value;
  controller.scheduleDebouncedSave();
}

/** インタビューメモをすべてクリアして即時保存する */
export function clearInterviewFields(): void {
  controller.ensureHydrated();
  parentsStore.data.iv1 = '';
  parentsStore.data.iv2 = '';
  parentsStore.data.iv3 = '';
  parentsStore.data.iv4 = '';
  controller.flush();
}
