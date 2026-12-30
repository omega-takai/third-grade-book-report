/** ことばあそびのお題定義 */
export interface ChallengeItem {
  readonly id: string;
  readonly prompt: string;
}

/** 「たのしかった」禁止チャレンジのお題一覧 */
export const WORD_CHALLENGES: readonly ChallengeItem[] = [
  { id: 'school', prompt: 'きょう 学校で いちばん 心にのこった こと' },
  { id: 'tv', prompt: 'さいきん 見た テレビや アニメの 1ばめん' },
  { id: 'game', prompt: 'すきな あそびや ゲームで ドキドキした とき' },
  { id: 'food', prompt: 'きょう 食べた ごはんの おいしかった ところ' },
  { id: 'book', prompt: 'さいきん 読んだ 本で「えっ！」と思った ばめん' },
] as const;
