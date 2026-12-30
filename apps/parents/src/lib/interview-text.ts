import type { ParentStoredState } from '@bookreport/shared';

/** 保護者向けの親子インタビューメモをコピー用プレーンテキストへ整形する */
export function formatParentInterviewText(state: ParentStoredState): string {
  return [
    '【親子インタビューメモ】',
    `① 心に残った場面：${state.iv1.trim() || '（未記入）'}`,
    `② そのときの気持ち：${state.iv2.trim() || '（未記入）'}`,
    `③ 自分に似た経験：${state.iv3.trim() || '（未記入）'}`,
    `④ 主人公との違い・これから：${state.iv4.trim() || '（未記入）'}`,
  ].join('\n');
}
