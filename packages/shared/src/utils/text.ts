/** サロゲートペア・結合文字を考慮して文字数を数える */
export function countGraphemes(text: string): number {
  if (text.length === 0) {
    return 0;
  }
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });
    let count = 0;
    for (const _segment of segmenter.segment(text)) {
      count += 1;
    }
    return count;
  }
  return Array.from(text).length;
}

/** 直前と同じインデックスを連続して選ばないように抽選する */
export function pickNonRepeatingIndex(
  length: number,
  previousIndex: number | null,
  randomFn: () => number = Math.random
): number {
  if (length <= 0) {
    return -1;
  }
  if (length === 1) {
    return 0;
  }

  // 乱数関数は必ず1回だけ呼び出し、異常値を [0, 1) へ丸める
  const candidate = randomFn();
  const rawRandom = Number.isFinite(candidate) ? candidate : 0;
  const clamped = Math.min(1 - Number.EPSILON, Math.max(0, rawRandom));

  const hasValidPrev =
    previousIndex !== null &&
    Number.isInteger(previousIndex) &&
    previousIndex >= 0 &&
    previousIndex < length;

  if (!hasValidPrev) {
    return Math.min(length - 1, Math.floor(clamped * length));
  }

  const raw = Math.min(length - 2, Math.floor(clamped * (length - 1)));
  return raw >= previousIndex ? raw + 1 : raw;
}
