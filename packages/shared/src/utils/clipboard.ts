/** クリップボードコピーの実行結果 */
export interface ClipboardResult {
  readonly ok: boolean;
  readonly reason?: 'empty' | 'unsupported' | 'denied';
}

/** クリップボードAPIへテキストを安全に書き込む */
export async function copyTextToClipboard(
  text: string,
  clipboard?: Pick<Clipboard, 'writeText'> | null
): Promise<ClipboardResult> {
  if (text.trim().length === 0) {
    return { ok: false, reason: 'empty' };
  }

  const target =
    clipboard !== undefined
      ? clipboard
      : typeof navigator !== 'undefined' && navigator.clipboard
        ? navigator.clipboard
        : null;

  if (!target || typeof target.writeText !== 'function') {
    return { ok: false, reason: 'unsupported' };
  }

  try {
    await target.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'denied' };
  }
}
