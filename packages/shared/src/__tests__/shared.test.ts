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
  KIDS_INPUT_LIMITS,
  KIDS_STORAGE_KEY,
  PARAGRAPH_ALLOCATIONS,
  PARENTS_INPUT_LIMITS,
  PARENTS_STORAGE_KEY,
  parseKidsState,
  parseParentState,
  pickNonRepeatingIndex,
  STEP_COUNT,
  STEP_IDS,
  STORAGE_BACKUP_SUFFIX,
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

  it('1,200字・800字・400字の4段落配分合計が一致し第3段落のみ主役である', () => {
    const alloc1200 = getParagraphAllocations(1200);
    const alloc800 = getParagraphAllocations(800);
    const alloc400 = getParagraphAllocations(400);

    expect(alloc1200.reduce((sum, p) => sum + p.chars, 0)).toBe(1200);
    expect(alloc800.reduce((sum, p) => sum + p.chars, 0)).toBe(800);
    expect(alloc400.reduce((sum, p) => sum + p.chars, 0)).toBe(400);
    expect(alloc1200.filter((p) => p.isMain).map((p) => p.number)).toEqual([3]);
    expect(alloc800.filter((p) => p.isMain).map((p) => p.number)).toEqual([3]);
    expect(alloc400.filter((p) => p.isMain).map((p) => p.number)).toEqual([3]);
    expect(PARAGRAPH_ALLOCATIONS[800]).toEqual(alloc800);
    expect(PARAGRAPH_ALLOCATIONS[400]).toEqual(alloc400);
    expect(DEFAULT_KIDS_TARGET_LENGTH).toBe(800);
    expect(DEFAULT_PARENTS_TARGET_LENGTH).toBe(1200);
  });

  it('parseKidsStateはtargetLength=400を保持し不正値は既定値800へ正規化する', () => {
    expect(parseKidsState({ version: 1, targetLength: 400 }).value.targetLength).toBe(400);
    expect(parseKidsState({ version: 1, targetLength: 500 }).value.targetLength).toBe(800);
  });
});

describe('localStorage 安全ラッパー（正常 / v0移行 / 破損退避 / version>1保護 / 上限）', () => {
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
    expect(store.read()).toEqual({
      value: next,
      storageAvailable: true,
      migrated: false,
      recoveredFromError: false,
      readOnlyMode: false,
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
    expect(loaded.readOnlyMode).toBe(false);
    expect(loaded.value.bookTitle).toBe('既存データ保持テスト');
    expect(loaded.value.box1).toBe('大事な場面');
  });

  it('入力長上限を超えた保存データとpickedWordsは正規化で切り詰められる', () => {
    const longWords = Array.from({ length: 40 }, (_, i) => `ことば${i}`);
    const parsedKids = parseKidsState({
      version: 1,
      bookTitle: 'あ'.repeat(200),
      box1: 'い'.repeat(700),
      pickedWords: longWords,
    });
    expect(Array.from(parsedKids.value.bookTitle).length).toBe(KIDS_INPUT_LIMITS.bookTitle);
    expect(Array.from(parsedKids.value.box1).length).toBe(KIDS_INPUT_LIMITS.box1);
    expect(parsedKids.value.pickedWords.length).toBe(KIDS_INPUT_LIMITS.pickedWordsMax);

    const parsedParents = parseParentState({
      version: 1,
      iv1: 'う'.repeat(1500),
    });
    expect(Array.from(parsedParents.value.iv1).length).toBe(PARENTS_INPUT_LIMITS.iv1);
  });

  it('version > 1 の将来バージョンはダウングレード上書きせず読み取り専用保護する', () => {
    const futureRaw = JSON.stringify({ version: 2, bookTitle: '未来のデータ' });
    const mem = createMemoryStorage({ [KIDS_STORAGE_KEY]: futureRaw });
    const store = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      mem
    );

    const loaded = store.read();
    expect(loaded.readOnlyMode).toBe(true);
    expect(loaded.storageAvailable).toBe(false);
    expect(loaded.recoveryReason).toBe('unsupported-version');
    expect(mem.getItem(KIDS_STORAGE_KEY)).toBe(futureRaw);

    // readOnlyMode中は write() も元データを上書きしない
    const writeRes = store.write({ ...createDefaultKidsState(), bookTitle: '上書き試行' });
    expect(writeRes).toEqual({ ok: false, storageAvailable: false });
    expect(mem.getItem(KIDS_STORAGE_KEY)).toBe(futureRaw);
  });

  it('破損JSONや非オブジェクトJSONは __backup へ退避した上で既定値へ安全リセットする', () => {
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
      expect(loaded.recoveryReason).toBe('corrupted');
      expect(loaded.storageAvailable).toBe(true);
      expect(loaded.readOnlyMode).toBe(false);
      expect(loaded.value).toEqual(createDefaultParentState());
      expect(mem.getItem(`${PARENTS_STORAGE_KEY}${STORAGE_BACKUP_SUFFIX}`)).toBe(raw);
      expect(JSON.parse(mem.getItem(PARENTS_STORAGE_KEY) ?? '{}')).toEqual(
        createDefaultParentState()
      );
    }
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
    expect(brokenRes.recoveryReason).toBe('corrupted');
    expect(brokenRes.storageAvailable).toBe(false);
  });

  it('ストレージ例外発生時はインメモリへ退避してstorageAvailable=falseを返す', () => {
    const store = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      createThrowingStorage()
    );

    expect(store.read().storageAvailable).toBe(false);
    const updated: KidsStoredState = {
      ...createDefaultKidsState(),
      bookTitle: 'インメモリ保持テスト',
    };
    expect(store.write(updated)).toEqual({ ok: false, storageAvailable: false });
    expect(store.read().value.bookTitle).toBe('インメモリ保持テスト');
  });
});

describe('createPersistedController', () => {
  it('警告解除・event.key===null同期・visibilitychange(visible)競合回避が動く', () => {
    vi.useFakeTimers();
    try {
      let state: KidsStoredState = createDefaultKidsState();
      let hydrated = false;
      let warning = false;
      let allowWrite = false;
      let inputFocused = false;
      let visibilityState = 'hidden';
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
        get visibilityState() {
          return visibilityState;
        },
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
        isStorageWarning: () => warning,
        isInputFocused: () => inputFocused,
        onHydrated: (result) => {
          state = result.value;
          warning = !result.storageAvailable;
          hydrated = true;
        },
        onStorageWarningChange: (next) => {
          warning = next;
        },
        onExternalUpdate: (result) => {
          state = result.value;
          warning = !result.storageAvailable;
        },
        windowTarget: winTarget,
        documentTarget: docTarget,
      });

      controller.ensureHydrated();
      expect(hydrated).toBe(true);
      expect(warning).toBe(true);

      // 保存成功で警告解除
      allowWrite = true;
      state = { ...state, bookTitle: '回復テスト' };
      controller.flush();
      expect(warning).toBe(false);

      // visibilitychange(hidden) で即時フラッシュ
      state = { ...state, bookTitle: '非表示時保存' };
      controller.scheduleDebouncedSave();
      visibilityState = 'hidden';
      for (const listener of docListeners.get('visibilitychange') ?? []) {
        listener();
      }
      expect(controller.hasPendingSave()).toBe(false);
      expect(JSON.parse(mem.getItem(KIDS_STORAGE_KEY) ?? '{}').bookTitle).toBe('非表示時保存');

      // 入力フォーカス中は visibilitychange(visible) で上書きしない
      const external1: KidsStoredState = { ...state, bookTitle: '外部更新1' };
      mem.setItem(KIDS_STORAGE_KEY, JSON.stringify(external1));
      inputFocused = true;
      visibilityState = 'visible';
      for (const listener of docListeners.get('visibilitychange') ?? []) {
        listener();
      }
      expect(state.bookTitle).toBe('非表示時保存');

      // フォーカス解除後の visibilitychange(visible) では最新を取り込む
      inputFocused = false;
      for (const listener of docListeners.get('visibilitychange') ?? []) {
        listener();
      }
      expect(state.bookTitle).toBe('外部更新1');

      // event.key === null（localStorage.clear()）でも同期する
      mem.removeItem(KIDS_STORAGE_KEY);
      for (const listener of winListeners.get('storage') ?? []) {
        listener({ key: null });
      }
      expect(state.bookTitle).toBe('');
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

  it('pickNonRepeatingIndexは乱数関数を1回だけ呼び、異常値でも範囲内かつ非重複を返す', () => {
    expect(pickNonRepeatingIndex(0, null)).toBe(-1);
    expect(pickNonRepeatingIndex(1, 0)).toBe(0);

    const spy = vi.fn(() => 0.42);
    pickNonRepeatingIndex(5, 2, spy);
    expect(spy).toHaveBeenCalledTimes(1);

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
