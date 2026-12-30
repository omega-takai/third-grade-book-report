import { describe, expect, it } from 'vitest';
import {
  copyTextToClipboard,
  countGraphemes,
  createDefaultKidsState,
  createDefaultParentState,
  createSafeStorage,
  DEFAULT_KIDS_TARGET_LENGTH,
  formatKidsBlueprintText,
  formatParentInterviewText,
  getParagraphAllocations,
  KIDS_STORAGE_KEY,
  PARAGRAPH_ALLOCATIONS,
  PARENTS_STORAGE_KEY,
  parseKidsState,
  parseParentState,
  pickNonRepeatingIndex,
  STEP_COUNT,
  STEP_IDS,
  type KidsStoredState,
  type ParentStoredState,
  type StorageLike,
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
  });
});

describe('localStorage 安全ラッパー（正常 / v0移行 / 破損JSON / 例外退避）', () => {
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

    const written = store.write(next);
    expect(written).toEqual({ ok: true, storageAvailable: true });

    const loaded = store.read();
    expect(loaded.storageAvailable).toBe(true);
    expect(loaded.migrated).toBe(false);
    expect(loaded.recoveredFromError).toBe(false);
    expect(loaded.value).toEqual(next);
  });

  it('versionなしの旧形式（v0）データをv1へマイグレーションできる', () => {
    const legacyV0 = JSON.stringify({
      steps: [true, false, true],
      pickedWords: ['わくわくする', 'わくわくする', '', 123],
      bookTitle: 'ごんぎつね',
      box1: 'くりを置いた場面',
    });
    const mem = createMemoryStorage({ [KIDS_STORAGE_KEY]: legacyV0 });
    const store = createSafeStorage<KidsStoredState>(
      KIDS_STORAGE_KEY,
      createDefaultKidsState,
      parseKidsState,
      mem
    );

    const loaded = store.read();
    expect(loaded.migrated).toBe(true);
    expect(loaded.storageAvailable).toBe(true);
    expect(loaded.value.version).toBe(1);
    expect(loaded.value.steps).toEqual([true, false, true, false, false]);
    expect(loaded.value.pickedWords).toEqual(['わくわくする']);
    expect(loaded.value.targetLength).toBe(800);
    expect(loaded.value.bookTitle).toBe('ごんぎつね');

    const persisted = JSON.parse(mem.getItem(KIDS_STORAGE_KEY) ?? '{}');
    expect(persisted.version).toBe(1);
  });

  it('破損JSONを検出したときはクラッシュせず既定値へ安全リセットする', () => {
    const mem = createMemoryStorage({ [PARENTS_STORAGE_KEY]: '{broken-json' });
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
    const writeRes = store.write(updated);
    expect(writeRes).toEqual({ ok: false, storageAvailable: false });

    const reloaded = store.read();
    expect(reloaded.storageAvailable).toBe(false);
    expect(reloaded.value.bookTitle).toBe('インメモリ保持テスト');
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
  it('絵文字を含む文字数をグラフェム単位で数えられる', () => {
    expect(countGraphemes('')).toBe(0);
    expect(countGraphemes('あいう')).toBe(3);
    expect(countGraphemes('📚🎉')).toBe(2);
  });

  it('pickNonRepeatingIndexは直前と同じインデックスを連続して返さない', () => {
    expect(pickNonRepeatingIndex(0, null)).toBe(-1);
    expect(pickNonRepeatingIndex(1, 0)).toBe(0);

    for (let prev = 0; prev < 5; prev += 1) {
      for (const r of [0, 0.25, 0.5, 0.75, 0.99]) {
        const next = pickNonRepeatingIndex(5, prev, () => r);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(5);
        expect(next).not.toBe(prev);
      }
    }
  });

  it('子ども向け設計図テキストに字数配分ときもちことばが反映される', () => {
    const text800 = formatKidsBlueprintText({
      ...createDefaultKidsState(),
      targetLength: 800,
      bookTitle: 'テストの本',
      pickedWords: ['ほっとした', 'くやしい'],
      box2: 'かけっこで負けた経験',
    });
    expect(text800).toContain('800字（げんこう用紙 2まい）');
    expect(text800).toContain('250字くらい');
    expect(text800).toContain('「ほっとした」「くやしい」');
    expect(text800).toContain('かけっこで負けた経験');

    const text1200 = formatKidsBlueprintText({
      ...createDefaultKidsState(),
      targetLength: 1200,
    });
    expect(text1200).toContain('1,200字（げんこう用紙 3まい）');
    expect(text1200).toContain('400字くらい');
  });

  it('保護者向けインタビューメモを構造化テキストへ整形できる', () => {
    const emptyText = formatParentInterviewText(createDefaultParentState());
    expect(emptyText).toContain('① 心に残った場面：（未記入）');

    const filledText = formatParentInterviewText({
      ...createDefaultParentState(),
      iv1: '給食の場面',
      iv3: '2年生のクラス替え',
    });
    expect(filledText).toContain('① 心に残った場面：給食の場面');
    expect(filledText).toContain('③ 自分に似た経験：2年生のクラス替え');
  });
});
