import { describe, expect, it } from 'vitest';
import {
  createDefaultParentState,
  PARENTS_INPUT_LIMITS,
  PARENTS_STORAGE_KEY,
  STORAGE_BACKUP_SUFFIX,
  type StorageLike,
} from '@bookreport/shared';
import { createParentsStateManager, type ParentsStoreState } from '../parents-state-core.ts';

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

function createInitialStore(): ParentsStoreState {
  return {
    data: createDefaultParentState(),
    hydrated: false,
    storageWarning: false,
    recoveryReason: null,
    readOnlyMode: false,
  };
}

describe('parents-state-core', () => {
  it('破損JSONを退避しつつ corrupted 復旧理由を設定し、保存成功で解除する', () => {
    const mem = createMemoryStorage({ [PARENTS_STORAGE_KEY]: 'null' });
    const state = createInitialStore();
    const manager = createParentsStateManager(state, { backingStorage: mem, windowTarget: null });

    manager.hydrateParentsState();
    expect(state.recoveryReason).toBe('corrupted');
    expect(mem.getItem(`${PARENTS_STORAGE_KEY}${STORAGE_BACKUP_SUFFIX}`)).toBe('null');

    manager.setParentStep(0, true);
    expect(state.storageWarning).toBe(false);
    expect(state.recoveryReason).toBeNull();
  });

  it('version > 1 は読み取り専用保護し、上書きしない', () => {
    const future = JSON.stringify({ version: 9, iv1: '将来メモ' });
    const mem = createMemoryStorage({ [PARENTS_STORAGE_KEY]: future });
    const state = createInitialStore();
    const manager = createParentsStateManager(state, { backingStorage: mem, windowTarget: null });

    manager.hydrateParentsState();
    expect(state.readOnlyMode).toBe(true);
    expect(state.recoveryReason).toBe('unsupported-version');
    expect(state.storageWarning).toBe(true);

    manager.setParentStep(2, true);
    expect(mem.getItem(PARENTS_STORAGE_KEY)).toBe(future);
  });

  it('入力上限で切り詰め、clearInterviewFields で全欄を空にする', () => {
    const mem = createMemoryStorage();
    const state = createInitialStore();
    const manager = createParentsStateManager(state, { backingStorage: mem, windowTarget: null });

    manager.updateInterviewField('iv1', 'い'.repeat(1300));
    expect(Array.from(state.data.iv1).length).toBe(PARENTS_INPUT_LIMITS.iv1);

    manager.clearInterviewFields();
    expect(state.data.iv1).toBe('');
  });
});
