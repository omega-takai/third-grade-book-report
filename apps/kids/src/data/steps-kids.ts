import type { StepId } from '@bookreport/shared';

/** 3色付箋タグの定義 */
export interface FusenTag {
  readonly color: 'yellow' | 'blue' | 'pink';
  readonly label: string;
}

/** 子ども向け5ステップの1件定義 */
export interface KidsStepItem {
  readonly id: StepId;
  readonly title: string;
  readonly body: string;
  readonly fusenTags?: readonly FusenTag[];
}

/** 5ステップぼうけんマップの項目一覧 */
export const KIDS_STEPS: readonly KidsStepItem[] = [
  {
    id: 0,
    title: 'ステップ1：すきな 本を えらぼう',
    body: 'スポーツ、どうぶつ、きょうりゅう など じぶんの すきな テーマや ひょうしで えらんでOK！さいしょの 10ページを 声に出して 読んで、わからない ことばが 3回いじょう あったら べつの 本に しよう。',
  },
  {
    id: 1,
    title: 'ステップ2：読みながら ふせんを 3まい はろう',
    body: '「あっ！」「わらった」「いやだな」「じぶんなら こうしない」と思った ページに ふせんを 3まい だけ はろう。ふせんには「びっくり」「くやしい」など ひとことと ページ数を かくよ！',
    fusenTags: [
      { color: 'yellow', label: '黄：びっくり・おもしろい' },
      { color: 'blue', label: '青：なんで？・ちがうな' },
      { color: 'pink', label: 'ピンク：じぶんと おなじ！' },
    ],
  },
  {
    id: 2,
    title: 'ステップ3：おうちの人に おしゃべりしよう',
    body: 'まだ げんこうようしは ださないよ！ふせんの ページを 見ながら、友だちに 話すみたいに おうちの人に しゃべって メモを とってもらおう。',
  },
  {
    id: 3,
    title: 'ステップ4：「3つの はこメモ」から 4つの だんらくで 書こう',
    body: '下の「3つの はこメモ メーカー」を つかって、あらすじは みじかく（800字なら 1〜2行、1,200字なら 3行まで）、じぶんの けいけんを いちばん 長く 書こう！',
  },
  {
    id: 4,
    title: 'ステップ5：一ばん ねてから 声に出して 読んで なおそう',
    body: 'つぎの日に 声に出して 読んでみると、へんな ところや まちがいが すぐ 見つかるよ！さいごに いちばん つたえたい ことばで たいとるを つけたら かんせい！',
  },
] as const;
