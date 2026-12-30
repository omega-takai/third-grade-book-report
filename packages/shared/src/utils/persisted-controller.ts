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
  readonly onHydrated: (value: T, storageAvailable: boolean) => void;
  readonly onStorageWarningChange: (warning: boolean) => void;
  readonly onExternalUpdate: (value: T, storageAvailable: boolean) => void;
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

/** デバウンス保存・警告復帰・ライフサイクル同期を共通化するコントローラ */
export function createPersistedController<T>(
  options: PersistedControllerOptions<T>
): PersistedController {
  const debounceMs = options.debounceMs ?? 300;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let listenersRegistered = false;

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
        // 別タブでの更新のみ同期する（未保存デバウンス中は編集中データを優先）
        if (event.key !== options.storageKey || debounceTimer !== null) {
          return;
        }
        const latest = options.storage.read();
        options.onExternalUpdate(latest.value, latest.storageAvailable);
      });
    }

    const doc = resolveDocument();
    if (doc) {
      doc.addEventListener('visibilitychange', () => {
        if (doc.visibilityState === 'hidden' && debounceTimer !== null) {
          flush();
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
    options.onHydrated(result.value, result.storageAvailable);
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
