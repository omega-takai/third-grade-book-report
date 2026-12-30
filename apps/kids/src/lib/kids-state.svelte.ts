import { createDefaultKidsState } from '@bookreport/shared';
import { createKidsStateManager, type KidsStoreState } from './kids-state-core';

/** Island間で共有する子ども向けリアクティブ状態 */
export const kidsStore = $state<KidsStoreState>({
  data: createDefaultKidsState(),
  hydrated: false,
  storageWarning: false,
  recoveryReason: null,
  readOnlyMode: false,
});

const manager = createKidsStateManager(kidsStore);

export const {
  hydrateKidsState,
  flushKidsState,
  setKidsStep,
  togglePickedWord,
  removePickedWord,
  setKidsTargetLength,
  updateKidsTextField,
  clearKidsMemoFields,
} = manager;
