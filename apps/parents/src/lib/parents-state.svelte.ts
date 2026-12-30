import { createDefaultParentState } from '@bookreport/shared';
import { createParentsStateManager, type ParentsStoreState } from './parents-state-core';

/** 保護者向けリアクティブ状態 */
export const parentsStore = $state<ParentsStoreState>({
  data: createDefaultParentState(),
  hydrated: false,
  storageWarning: false,
  recoveryReason: null,
  readOnlyMode: false,
});

const manager = createParentsStateManager(parentsStore);

export const {
  hydrateParentsState,
  flushParentsState,
  setParentStep,
  updateInterviewField,
  clearInterviewFields,
} = manager;
