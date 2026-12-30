import { describe, expect, it } from 'vitest';
import {
  createDefaultKidsState,
  KIDS_INPUT_LIMITS,
  KIDS_STORAGE_KEY,
  STORAGE_BACKUP_SUFFIX,
  type StorageLike,
} from '@bookreport/shared';
import { createKidsStateManager, type KidsStoreState } from '../kids-state-core.ts';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function createInitialStore(): KidsStoreState {
  return {
    data: createDefaultKidsState(),
    hydrated: false,
    storageWarning: false,
    recoveryReason: null,
    readOnlyMode: false,
  };
}

describe('kids-state-core', () => {
  it('破損JSONを退避しつつ corrupted 復旧理由を設定し、以降の保存成功で解除する', () => {
    const mem = createMemoryStorage({ [KIDS_STORAGE_KEY]: '{broken' });
    const state = createInitialStore();
    const manager = createKidsStateManager(state, { backingStorage: mem, windowTarget: null });

    manager.hydrateKidsState();
    expect(state.recoveryReason).toBe('corrupted');
    expect(mem.getItem(`${KIDS_STORAGE_KEY}${STORAGE_BACKUP_SUFFIX}`)).toBe('{broken');

    manager.setKidsStep(0, true);
    expect(state.storageWarning).toBe(false);
    expect(state.recoveryReason).toBeNull();
  });

  it('version > 1 は読み取り専用保護し、上書きしない', () => {
    const future = JSON.stringify({ version: 2, bookTitle: '将来データ' });
    const mem = createMemoryStorage({ [KIDS_STORAGE_KEY]: future });
    const state = createInitialStore();
    const manager = createKidsStateManager(state, { backingStorage: mem, windowTarget: null });

    manager.hydrateKidsState();
    expect(state.readOnlyMode).toBe(true);
    expect(state.recoveryReason).toBe('unsupported-version');
    expect(state.storageWarning).toBe(true);

    manager.setKidsStep(1, true);
    expect(mem.getItem(KIDS_STORAGE_KEY)).toBe(future);
  });

  it('入力上限切り詰めと clearKidsMemoFields 後の pickedWords 保持が動く', () => {
    const mem = createMemoryStorage();
    const state = createInitialStore();
    const manager = createKidsStateManager(state, { backingStorage: mem, windowTarget: null });

    manager.togglePickedWord('ほっとした');
    manager.updateKidsTextField('bookTitle', 'あ'.repeat(150));
    expect(Array.from(state.data.bookTitle).length).toBe(KIDS_INPUT_LIMITS.bookTitle);

    manager.clearKidsMemoFields();
    expect(state.data.bookTitle).toBe('');
    expect(state.data.pickedWords).toEqual(['ほっとした']);
  });
});
