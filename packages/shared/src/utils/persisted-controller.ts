import type { StorageReadResult } from '../types/storage.ts';
import type { SafeStorage } from './storage.ts';

/** テスト差し替え可能なウィンドウ互換インターフェース */
export interface WindowEventLike {
  addEventListener(type: string, listener: (event: StorageEventLike) => void): void;
}

/** Storage イベントの最小互換インターフェース */
export interface StorageEventLike {
  readonly key?: string | null;
}

/** テスト差し替え可能なドキュメント互換インターフェース */
export interface DocumentVisibilityLike {
  readonly visibilityState: string;
  addEventListener(type: string, listener: () => void): void;
}

/** 永続化コントローラの設定 */
export interface PersistedControllerOptions<T> {
  readonly storageKey: string;
  readonly storage: SafeStorage<T>;
  readonly getSnapshot: () => T;
  readonly isHydrated: () => boolean;
  readonly isStorageWarning: () => boolean;
  readonly isInputFocused?: () => boolean;
  readonly onHydrated: (result: StorageReadResult<T>) => void;
  readonly onStorageWarningChange: (warning: boolean) => void;
  readonly onExternalUpdate: (result: StorageReadResult<T>) => void;
  readonly debounceMs?: number;
  readonly windowTarget?: WindowEventLike | null;
  readonly documentTarget?: DocumentVisibilityLike | null;
}

/** 永続化コントローラの公開API */
export interface PersistedController {
  hydrate(): void;
  ensureHydrated(): void;
  flush(): void;
  scheduleDebouncedSave(): void;
  hasPendingSave(): boolean;
}

function defaultIsInputFocused(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const active = document.activeElement;
  if (!active) {
    return false;
  }
  const tag = active.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return active instanceof HTMLElement && active.isContentEditable;
}

/** デバウンス保存・警告復帰・ライフサイクル同期を共通化するコントローラ */
export function createPersistedController<T>(
  options: PersistedControllerOptions<T>
): PersistedController {
  const debounceMs = options.debounceMs ?? 300;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let listenersRegistered = false;
  let readOnlyMode = false;

  const isInputFocused = options.isInputFocused ?? defaultIsInputFocused;

  function resolveWindow(): WindowEventLike | null {
    if (options.windowTarget !== undefined) {
      return options.windowTarget;
    }
    return typeof window !== 'undefined' ? window : null;
  }

  function resolveDocument(): DocumentVisibilityLike | null {
    if (options.documentTarget !== undefined) {
      return options.documentTarget;
    }
    return typeof document !== 'undefined' ? document : null;
  }

  function clearPendingTimer(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  function flush(): void {
    clearPendingTimer();
    const result = options.storage.write(options.getSnapshot());
    options.onStorageWarningChange(!result.storageAvailable);
  }

  function scheduleDebouncedSave(): void {
    clearPendingTimer();
    debounceTimer = setTimeout(() => {
      flush();
    }, debounceMs);
  }

  function registerListeners(): void {
    if (listenersRegistered) {
      return;
    }
    listenersRegistered = true;

    const win = resolveWindow();
    if (win) {
      win.addEventListener('pagehide', () => {
        if (debounceTimer !== null) {
          flush();
        }
      });

      win.addEventListener('storage', (event) => {
        // 対象キーまたは localStorage.clear()（key === null）を同期。未保存中・保護中は上書きしない
        const matchesKey = event.key === options.storageKey || event.key === null;
        if (!matchesKey || debounceTimer !== null || readOnlyMode) {
          return;
        }
        const latest = options.storage.read();
        readOnlyMode = latest.readOnlyMode;
        options.onExternalUpdate(latest);
      });
    }

    const doc = resolveDocument();
    if (doc) {
      doc.addEventListener('visibilitychange', () => {
        if (doc.visibilityState === 'hidden') {
          if (debounceTimer !== null) {
            flush();
          }
          return;
        }
        if (
          doc.visibilityState === 'visible' &&
          debounceTimer === null &&
          !options.isStorageWarning() &&
          !readOnlyMode &&
          !isInputFocused()
        ) {
          const latest = options.storage.read();
          readOnlyMode = latest.readOnlyMode;
          options.onExternalUpdate(latest);
        }
      });
    }
  }

  function hydrate(): void {
    if (options.isHydrated()) {
      return;
    }
    if (options.windowTarget === undefined && typeof window === 'undefined') {
      return;
    }
    const result = options.storage.read();
    readOnlyMode = result.readOnlyMode;
    options.onHydrated(result);
    registerListeners();
  }

  function ensureHydrated(): void {
    if (!options.isHydrated()) {
      hydrate();
    }
  }

  return {
    hydrate,
    ensureHydrated,
    flush,
    scheduleDebouncedSave,
    hasPendingSave: () => debounceTimer !== null,
  };
}
