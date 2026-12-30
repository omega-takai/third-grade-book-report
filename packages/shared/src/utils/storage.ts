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
export function parseKidsState(raw: unknown): { value: KidsStoredState; migrated: boolean } {
  if (!isRecord(raw)) {
    return { value: createDefaultKidsState(), migrated: false };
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
  };
}

/** 保護者向け保存データを検証・移行（v0→v1）して復元する */
export function parseParentState(raw: unknown): { value: ParentStoredState; migrated: boolean } {
  if (!isRecord(raw)) {
    return { value: createDefaultParentState(), migrated: false };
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

function probeStorage(storage: StorageLike | null, key: string): boolean {
  if (!storage) {
    return false;
  }
  const probeKey = `${key}__probe`;
  try {
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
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
  parse: (raw: unknown) => { value: T; migrated: boolean },
  backingStorage?: StorageLike | null
): SafeStorage<T> {
  let memoryFallback: T | null = null;

  const getStorage = (): StorageLike | null =>
    backingStorage !== undefined ? backingStorage : resolveBrowserStorage();

  return {
    read(): StorageReadResult<T> {
      const storage = getStorage();
      if (!probeStorage(storage, key)) {
        return {
          value: memoryFallback ?? createDefault(),
          storageAvailable: false,
          migrated: false,
          recoveredFromError: false,
        };
      }

      try {
        const rawText = storage!.getItem(key);
        if (rawText === null) {
          return {
            value: createDefault(),
            storageAvailable: true,
            migrated: false,
            recoveredFromError: false,
          };
        }
        const parsedJson: unknown = JSON.parse(rawText);
        const { value, migrated } = parse(parsedJson);
        memoryFallback = value;
        if (migrated) {
          try {
            storage!.setItem(key, JSON.stringify(value));
          } catch {
            return {
              value,
              storageAvailable: false,
              migrated: true,
              recoveredFromError: false,
            };
          }
        }
        return {
          value,
          storageAvailable: true,
          migrated,
          recoveredFromError: false,
        };
      } catch {
        const fallback = createDefault();
        memoryFallback = fallback;
        try {
          storage!.setItem(key, JSON.stringify(fallback));
        } catch {
          return {
            value: fallback,
            storageAvailable: false,
            migrated: false,
            recoveredFromError: true,
          };
        }
        return {
          value: fallback,
          storageAvailable: true,
          migrated: false,
          recoveredFromError: true,
        };
      }
    },

    write(value: T): StorageWriteResult {
      memoryFallback = value;
      const storage = getStorage();
      if (!storage) {
        return { ok: false, storageAvailable: false };
      }
      try {
        storage.setItem(key, JSON.stringify(value));
        return { ok: true, storageAvailable: true };
      } catch {
        return { ok: false, storageAvailable: false };
      }
    },
  };
}
