import { describe, expect, it, vi } from 'vitest';
import {
  copyTextToClipboard,
  countGraphemes,
  createDefaultKidsState,
  createDefaultParentState,
  createPersistedController,
  createSafeStorage,
  DEFAULT_KIDS_TARGET_LENGTH,
  DEFAULT_PARENTS_TARGET_LENGTH,
  getParagraphAllocations,
  KIDS_STORAGE_KEY,
  PARAGRAPH_ALLOCATIONS,
  PARENTS_STORAGE_KEY,
  parseKidsState,
  parseParentState,
  pickNonRepeatingIndex,
  STEP_COUNT,
  STEP_IDS,
  type DocumentVisibilityLike,
  type KidsStoredState,
  type ParentStoredState,
  type StorageEventLike,
  type StorageLike,
  type WindowEventLike,
} from '../index.ts';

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

function createThrowingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
    removeItem: () => {
      throw new Error('SecurityError');
    },
  };
}

function createReadOnlyQuotaStorage(initial: Record<string, string>): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('定数・4段落配分', () => {
  it('5ステップIDは0〜4の5件である', () => {
    expect(STEP_IDS).toEqual([0, 1, 2, 3, 4]);
    expect(STEP_COUNT).toBe(5);
  });

  it('1,200字と800字の4段落配分合計が一致し第3段落のみ主役である', () => {
    const alloc1200 = getParagraphAllocations(1200);
    const alloc800 = getParagraphAllocations(800);

    expect(alloc1200.reduce((sum, p) => sum + p.chars, 0)).toBe(1200);
    expect(alloc800.reduce((sum, p) => sum + p.chars, 0)).toBe(800);
    expect(alloc1200.filter((p) => p.isMain).map((p) => p.number)).toEqual([3]);
    expect(alloc800.filter((p) => p.isMain).map((p) => p.number)).toEqual([3]);
    expect(PARAGRAPH_ALLOCATIONS[800]).toEqual(alloc800);
    expect(DEFAULT_KIDS_TARGET_LENGTH).toBe(800);
    expect(DEFAULT_PARENTS_TARGET_LENGTH).toBe(1200);
  });
});

describe('localStorage 安全ラッパー（正常 / v0移行 / 破損 / 非オブジェクト / 容量超過）', () => {
  it('子ども向けデータを正常に保存・復元できる', () => {
    const mem = createMemoryStorage();
    const store = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      mem
    );

    const next: KidsStoredState = {
      ...createDefaultKidsState(),
      steps: [true, true, false, false, false],
      pickedWords: ['ほっとした', 'くやしい'],
      targetLength: 1200,
      bookTitle: 'ルドルフとイッパイアッテナ',
      box2: '2年生のクラスがえでさびしかった',
    };

    expect(store.write(next)).toEqual({ ok: true, storageAvailable: true });
    const loaded = store.read();
    expect(loaded).toEqual({
      value: next,
      storageAvailable: true,
      migrated: false,
      recoveredFromError: false,
    });
  });

  it('QuotaExceededError 下でも既存データを捨てずに読み取れる', () => {
    const saved: KidsStoredState = {
      ...createDefaultKidsState(),
      bookTitle: '既存データ保持テスト',
      box1: '大事な場面',
    };
    const store = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      createReadOnlyQuotaStorage({ [KIDS_STORAGE_KEY]: JSON.stringify(saved) })
    );

    const loaded = store.read();
    expect(loaded.storageAvailable).toBe(false);
    expect(loaded.value.bookTitle).toBe('既存データ保持テスト');
    expect(loaded.value.box1).toBe('大事な場面');
  });

  it('versionなしの旧形式（v0）データをv1へマイグレーションできる（子・親）', () => {
    const kidsMem = createMemoryStorage({
      [KIDS_STORAGE_KEY]: JSON.stringify({
        steps: [true, false, true],
        pickedWords: ['わくわくする', 'わくわくする', '', 123],
        bookTitle: 'ごんぎつね',
      }),
    });
    const kidsStore = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      kidsMem
    );
    const kidsLoaded = kidsStore.read();
    expect(kidsLoaded.migrated).toBe(true);
    expect(kidsLoaded.storageAvailable).toBe(true);
    expect(kidsLoaded.value.version).toBe(1);
    expect(kidsLoaded.value.steps).toEqual([true, false, true, false, false]);
    expect(kidsLoaded.value.pickedWords).toEqual(['わくわくする']);
    expect(kidsLoaded.value.targetLength).toBe(800);

    const parentsMem = createMemoryStorage({
      [PARENTS_STORAGE_KEY]: JSON.stringify({
        psteps: [true, true],
        iv1: '給食の場面',
      }),
    });
    const parentsStore = createSafeStorage<ParentStoredState>(
      PARENTS_STORAGE_KEY,
      createDefaultParentState,
      parseParentState,
      parentsMem
    );
    const parentsLoaded = parentsStore.read();
    expect(parentsLoaded.migrated).toBe(true);
    expect(parentsLoaded.value.version).toBe(1);
    expect(parentsLoaded.value.psteps).toEqual([true, true, false, false, false]);
    expect(parentsLoaded.value.iv1).toBe('給食の場面');
  });

  it('マイグレーション・破損リセット時の setItem 失敗でも安全にフォールバックする', () => {
    const migratedStore = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      createReadOnlyQuotaStorage({
        [KIDS_STORAGE_KEY]: JSON.stringify({ bookTitle: '旧データ' }),
      })
    );
    const migratedRes = migratedStore.read();
    expect(migratedRes.migrated).toBe(true);
    expect(migratedRes.storageAvailable).toBe(false);
    expect(migratedRes.value.bookTitle).toBe('旧データ');

    const brokenStore = createSafeStorage<ParentStoredState>(
      PARENTS_STORAGE_KEY,
      createDefaultParentState,
      parseParentState,
      createReadOnlyQuotaStorage({ [PARENTS_STORAGE_KEY]: '{broken-json' })
    );
    const brokenRes = brokenStore.read();
    expect(brokenRes.recoveredFromError).toBe(true);
    expect(brokenRes.storageAvailable).toBe(false);
    expect(brokenRes.value).toEqual(createDefaultParentState());
  });

  it('破損JSONや非オブジェクトJSONを検出したときは既定値へ安全リセット＆上書きする', () => {
    for (const raw of ['{broken-json', 'null', '[]', '123', '"text"']) {
      const mem = createMemoryStorage({ [PARENTS_STORAGE_KEY]: raw });
      const store = createSafeStorage<ParentStoredState>(
        PARENTS_STORAGE_KEY,
        createDefaultParentState,
        parseParentState,
        mem
      );
      const loaded = store.read();
      expect(loaded.recoveredFromError).toBe(true);
      expect(loaded.storageAvailable).toBe(true);
      expect(loaded.value).toEqual(createDefaultParentState());
      expect(JSON.parse(mem.getItem(PARENTS_STORAGE_KEY) ?? '{}')).toEqual(
        createDefaultParentState()
      );
    }
  });

  it('ストレージ例外発生時はインメモリへ退避してstorageAvailable=falseを返す', () => {
    const store = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      createThrowingStorage()
    );

    const initial = store.read();
    expect(initial.storageAvailable).toBe(false);
    expect(initial.value).toEqual(createDefaultKidsState());

    const updated: KidsStoredState = {
      ...createDefaultKidsState(),
      bookTitle: 'インメモリ保持テスト',
    };
    expect(store.write(updated)).toEqual({ ok: false, storageAvailable: false });

    const reloaded = store.read();
    expect(reloaded.storageAvailable).toBe(false);
    expect(reloaded.value.bookTitle).toBe('インメモリ保持テスト');
  });
});

describe('createPersistedController', () => {
  it('保存成功時に警告を解除し、visibilitychange・storageイベント・未hydrateガードが動く', () => {
    vi.useFakeTimers();
    try {
      let state: KidsStoredState = createDefaultKidsState();
      let hydrated = false;
      let warning = false;
      let allowWrite = false;
      const winListeners = new Map<string, Array<(event: StorageEventLike) => void>>();
      const docListeners = new Map<string, Array<() => void>>();

      const mem = createMemoryStorage();
      const flakyStorage: StorageLike = {
        getItem: (k) => mem.getItem(k),
        setItem: (k, v) => {
          if (!allowWrite) {
            throw new Error('QuotaExceededError');
          }
          mem.setItem(k, v);
        },
        removeItem: (k) => mem.removeItem(k),
      };

      const docTarget: DocumentVisibilityLike = {
        visibilityState: 'hidden',
        addEventListener: (type, listener) => {
          const list = docListeners.get(type) ?? [];
          list.push(listener);
          docListeners.set(type, list);
        },
      };
      const winTarget: WindowEventLike = {
        addEventListener: (type, listener) => {
          const list = winListeners.get(type) ?? [];
          list.push(listener);
          winListeners.set(type, list);
        },
      };

      const controller = createPersistedController<KidsStoredState>({
        storageKey: KIDS_STORAGE_KEY,
        storage: createSafeStorage(
          KIDS_STORAGE_KEY,
          createDefaultKidsState,
          parseKidsState,
          flakyStorage
        ),
        getSnapshot: () => state,
        isHydrated: () => hydrated,
        onHydrated: (value, available) => {
          state = value;
          warning = !available;
          hydrated = true;
        },
        onStorageWarningChange: (next) => {
          warning = next;
        },
        onExternalUpdate: (value, available) => {
          state = value;
          warning = !available;
        },
        windowTarget: winTarget,
        documentTarget: docTarget,
      });

      // 未 hydrate 状態から ensureHydrated を呼ぶと初回復元される
      controller.ensureHydrated();
      expect(hydrated).toBe(true);
      expect(warning).toBe(true);

      // 書き込み可能に戻ったあと flush すると warning が false に戻る
      allowWrite = true;
      state = { ...state, bookTitle: '回復テスト' };
      controller.flush();
      expect(warning).toBe(false);
      expect(JSON.parse(mem.getItem(KIDS_STORAGE_KEY) ?? '{}').bookTitle).toBe('回復テスト');

      // デバウンス中に visibilitychange(hidden) が来ると即時フラッシュする
      state = { ...state, bookTitle: '非表示時保存' };
      controller.scheduleDebouncedSave();
      expect(controller.hasPendingSave()).toBe(true);
      for (const listener of docListeners.get('visibilitychange') ?? []) {
        listener();
      }
      expect(controller.hasPendingSave()).toBe(false);
      expect(JSON.parse(mem.getItem(KIDS_STORAGE_KEY) ?? '{}').bookTitle).toBe('非表示時保存');

      // 他タブの storage イベントで最新状態を取り込む
      const externalState: KidsStoredState = { ...state, bookTitle: '別タブ更新' };
      mem.setItem(KIDS_STORAGE_KEY, JSON.stringify(externalState));
      for (const listener of winListeners.get('storage') ?? []) {
        listener({ key: KIDS_STORAGE_KEY });
      }
      expect(state.bookTitle).toBe('別タブ更新');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('クリップボードユーティリティ', () => {
  it('正常コピー・空文字・非対応・拒否を判定できる', async () => {
    let copied = '';
    const okRes = await copyTextToClipboard('テスト本文', {
      writeText: async (t) => {
        copied = t;
      },
    });
    expect(okRes).toEqual({ ok: true });
    expect(copied).toBe('テスト本文');

    expect(await copyTextToClipboard('   ', null)).toEqual({ ok: false, reason: 'empty' });
    expect(await copyTextToClipboard('本文', null)).toEqual({ ok: false, reason: 'unsupported' });

    const deniedRes = await copyTextToClipboard('本文', {
      writeText: async () => {
        throw new Error('NotAllowedError');
      },
    });
    expect(deniedRes).toEqual({ ok: false, reason: 'denied' });
  });
});

describe('テキスト整形と純粋関数', () => {
  it('絵文字（ZWJ結合含む）の文字数を数え、Intl.Segmenter非対応時もフォールバックできる', () => {
    expect(countGraphemes('')).toBe(0);
    expect(countGraphemes('あいう')).toBe(3);
    expect(countGraphemes('📚🎉')).toBe(2);
    expect(countGraphemes('👨‍👩‍👧')).toBe(1);

    const originalSegmenter = Intl.Segmenter;
    try {
      Object.defineProperty(Intl, 'Segmenter', {
        value: undefined,
        configurable: true,
        writable: true,
      });
      expect(countGraphemes('📚🎉')).toBe(2);
    } finally {
      Object.defineProperty(Intl, 'Segmenter', {
        value: originalSegmenter,
        configurable: true,
        writable: true,
      });
    }
  });

  it('pickNonRepeatingIndexは負数・1以上の異常値でも範囲内かつ非重複を返す', () => {
    expect(pickNonRepeatingIndex(0, null)).toBe(-1);
    expect(pickNonRepeatingIndex(1, 0)).toBe(0);

    for (let prev = 0; prev < 5; prev += 1) {
      for (const r of [-0.5, 0, 0.25, 0.5, 0.75, 0.99, 1, 1.5, Number.NaN]) {
        const next = pickNonRepeatingIndex(5, prev, () => r);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(5);
        expect(next).not.toBe(prev);
      }
    }
  });
});
