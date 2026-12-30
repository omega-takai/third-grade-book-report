import { DEFAULT_KIDS_TARGET_LENGTH } from '../constants/paragraphs.ts';
import type { TargetLength } from '../types/domain.ts';
import type {
  KidsStoredState,
  ParentStoredState,
  StepsTuple,
  StorageReadResult,
  StorageWriteResult,
} from '../types/storage.ts';

/** 子ども向けサイトの localStorage キー */
export const KIDS_STORAGE_KEY = 'sho3_kids_bookreport_v1';

/** 保護者向けサイトの localStorage キー */
export const PARENTS_STORAGE_KEY = 'sho3_parent_guide_v1';

/** 最小限の Storage インターフェース（テスト差し替え用） */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** パース結果（invalid は非オブジェクトJSON等の不正形式を表す） */
export interface ParsedStateResult<T> {
  readonly value: T;
  readonly migrated: boolean;
  readonly invalid: boolean;
}

/** 子ども向け状態の初期値を生成する */
export function createDefaultKidsState(): KidsStoredState {
  return {
    version: 1,
    steps: [false, false, false, false, false],
    pickedWords: [],
    targetLength: DEFAULT_KIDS_TARGET_LENGTH,
    bookTitle: '',
    bookSummary: '',
    box1: '',
    box2: '',
    box3: '',
  };
}

/** 保護者向け状態の初期値を生成する */
export function createDefaultParentState(): ParentStoredState {
  return {
    version: 1,
    psteps: [false, false, false, false, false],
    iv1: '',
    iv2: '',
    iv3: '',
    iv4: '',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeSteps(value: unknown): StepsTuple {
  if (!Array.isArray(value)) {
    return [false, false, false, false, false];
  }
  return [
    Boolean(value[0]),
    Boolean(value[1]),
    Boolean(value[2]),
    Boolean(value[3]),
    Boolean(value[4]),
  ];
}

function normalizeString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizePickedWords(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result;
}

function normalizeTargetLength(value: unknown): TargetLength {
  return value === 1200 ? 1200 : 800;
}

/** 子ども向け保存データを検証・移行（v0→v1）して復元する */
export function parseKidsState(raw: unknown): ParsedStateResult<KidsStoredState> {
  if (!isRecord(raw)) {
    return { value: createDefaultKidsState(), migrated: false, invalid: true };
  }
  const migrated = raw.version !== 1;
  return {
    value: {
      version: 1,
      steps: normalizeSteps(raw.steps),
      pickedWords: normalizePickedWords(raw.pickedWords),
      targetLength: normalizeTargetLength(raw.targetLength),
      bookTitle: normalizeString(raw.bookTitle),
      bookSummary: normalizeString(raw.bookSummary),
      box1: normalizeString(raw.box1),
      box2: normalizeString(raw.box2),
      box3: normalizeString(raw.box3),
    },
    migrated,
    invalid: false,
  };
}

/** 保護者向け保存データを検証・移行（v0→v1）して復元する */
export function parseParentState(raw: unknown): ParsedStateResult<ParentStoredState> {
  if (!isRecord(raw)) {
    return { value: createDefaultParentState(), migrated: false, invalid: true };
  }
  const migrated = raw.version !== 1;
  return {
    value: {
      version: 1,
      psteps: normalizeSteps(raw.psteps),
      iv1: normalizeString(raw.iv1),
      iv2: normalizeString(raw.iv2),
      iv3: normalizeString(raw.iv3),
      iv4: normalizeString(raw.iv4),
    },
    migrated,
    invalid: false,
  };
}

function resolveBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 書き込み可能かどうかだけを判定する（読み取り自体は阻害しない） */
function probeStorageWritable(storage: StorageLike, key: string): boolean {
  const probeKey = `${key}__probe`;
  try {
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

function tryPersist(storage: StorageLike, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** 例外時にインメモリへ安全退避するストレージラッパー */
export interface SafeStorage<T> {
  read(): StorageReadResult<T>;
  write(value: T): StorageWriteResult;
}

export function createSafeStorage<T>(
  key: string,
  createDefault: () => T,
  parse: (raw: unknown) => ParsedStateResult<T>,
  backingStorage?: StorageLike | null
): SafeStorage<T> {
  let memoryFallback: T | null = null;

  const getStorage = (): StorageLike | null =>
    backingStorage !== undefined ? backingStorage : resolveBrowserStorage();

  return {
    read(): StorageReadResult<T> {
      const storage = getStorage();
      if (!storage) {
        return {
          value: memoryFallback ?? createDefault(),
          storageAvailable: false,
          migrated: false,
          recoveredFromError: false,
        };
      }

      // 容量超過下でも既存データの読み取りは先に試みる
      let rawText: string | null;
      try {
        rawText = storage.getItem(key);
      } catch {
        return {
          value: memoryFallback ?? createDefault(),
          storageAvailable: false,
          migrated: false,
          recoveredFromError: false,
        };
      }

      if (rawText === null) {
        const writable = probeStorageWritable(storage, key);
        return {
          value: memoryFallback ?? createDefault(),
          storageAvailable: writable,
          migrated: false,
          recoveredFromError: false,
        };
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        const fallback = createDefault();
        memoryFallback = fallback;
        const writable = tryPersist(storage, key, fallback);
        return {
          value: fallback,
          storageAvailable: writable,
          migrated: false,
          recoveredFromError: true,
        };
      }

      const { value, migrated, invalid } = parse(parsedJson);
      if (invalid) {
        const fallback = createDefault();
        memoryFallback = fallback;
        const writable = tryPersist(storage, key, fallback);
        return {
          value: fallback,
          storageAvailable: writable,
          migrated: false,
          recoveredFromError: true,
        };
      }

      memoryFallback = value;
      if (migrated) {
        const writable = tryPersist(storage, key, value);
        return {
          value,
          storageAvailable: writable,
          migrated: true,
          recoveredFromError: false,
        };
      }

      const writable = probeStorageWritable(storage, key);
      return {
        value,
        storageAvailable: writable,
        migrated: false,
        recoveredFromError: false,
      };
    },

    write(value: T): StorageWriteResult {
      memoryFallback = value;
      const storage = getStorage();
      if (!storage) {
        return { ok: false, storageAvailable: false };
      }
      const ok = tryPersist(storage, key, value);
      return { ok, storageAvailable: ok };
    },
  };
}
