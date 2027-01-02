import type { KidsStoredState } from '@bookreport/shared';

/** クエストのステージID（全8ステージ） */
export type QuestStageId =
  'title' | 'fusen' | 'feelings' | 'summary' | 'box1' | 'box2' | 'box3' | 'goal';

/** 子ども向けアプリの画面ビュー */
export type KidsAppView = 'quest' | 'extras' | 'all';

/** おまけビューのタブ */
export type ExtrasTab = 'steps' | 'secrets' | 'games';

/** タグ付き例文データ */
export interface QuestExample {
  readonly tag: string;
  readonly text: string;
}

/** 1ステージ分の表示定義 */
export interface QuestStage {
  readonly index: number;
  readonly id: QuestStageId;
  readonly shortLabel: string;
  readonly badge: string;
  readonly question: string;
  readonly subline: string;
  readonly examples?: readonly QuestExample[];
  readonly examplesOpenByDefault?: boolean;
  readonly starterChips?: readonly string[];
  readonly isBoss?: boolean;
}

/** 1画面＝1ミッションの8ステージ定義 */
export const QUEST_STAGES: readonly QuestStage[] = [
  {
    index: 0,
    id: 'title',
    shortLabel: 'たいとる',
    badge: 'STAGE 1',
    question: 'どんな 本を よんだ？',
    subline: 'たいとるだけ 打てば クリア！（1ぎょう）',
    examples: [
      { tag: '🐾 どうぶつ・ぼうけん', text: 'ルドルフとイッパイアッテナ' },
      { tag: '🏫 学校・わらい', text: 'はれときどきぶた' },
      { tag: '✨ ファンタジー', text: 'マジック・ツリーハウス' },
      { tag: '🔬 かがく・ずかん', text: 'ざんねんないきもの事典' },
    ],
  },
  {
    index: 1,
    id: 'fusen',
    shortLabel: 'ふせん',
    badge: 'STAGE 2',
    question: 'ふせんは 本1さつで 3〜5まいだけ！',
    subline: 'ぜんぶの ページに はらなくて OK！',
  },
  {
    index: 2,
    id: 'feelings',
    shortLabel: 'きもち',
    badge: 'STAGE 3',
    question: 'どんな きもちに なった？',
    subline: 'タップするだけで ゲット！',
  },
  {
    index: 3,
    id: 'summary',
    shortLabel: 'お話',
    badge: 'STAGE 4',
    question: 'どんな お話？',
    subline: '1〜2行で みじかく ひとこと！',
    examples: [
      { tag: '🐾 ぼうけん', text: 'まいごになった くろねこが、ともだちと 家を さがす お話' },
      { tag: '🏫 わらい', text: 'にっきに 書いた うそが ほんとうに なって おおさわぎする お話' },
      { tag: '✨ ふしぎ', text: 'きょうだいが ふしぎな 木の家で タイムスリップする お話' },
      {
        tag: '🔬 かがく',
        text: 'どうぶつたちの ちょっと ざんねんで おもしろい ひみつが のっている 本',
      },
    ],
    starterChips: ['〇〇が 〇〇する お話', '〇〇が ぼうけんする お話', '〇〇と ともだちの お話'],
  },
  {
    index: 4,
    id: 'box1',
    shortLabel: 'はこ①',
    badge: 'STAGE 5',
    question: '王さまふせんの ばめんは？',
    subline: 'いちばん 話したい 1ばめんだけ！',
    examples: [
      {
        tag: '🏫 学校',
        text: 'しゅじんこうが てんこうした日、きゅうしょくを ひとりで たべた ばめん',
      },
      { tag: '🐾 ぼうけん', text: 'くらくて こわい もりで、あきらめずに まえへ すすんだ ばめん' },
      { tag: '😂 わらい', text: 'そらから ぶたが ふってきて、みんなが びっくりした ばめん' },
      {
        tag: '🔬 はっけん',
        text: 'ペンギンが じつは およぐのが すごく はやいと 書いてあった ページ',
      },
    ],
    starterChips: [
      '〇〇が 〇〇した ばめん',
      '「〇〇」と 言った ばめん',
      'いちばん びっくりした ばめん',
    ],
  },
  {
    index: 5,
    id: 'box2',
    shortLabel: 'BOSS',
    badge: 'BOSS戦',
    question: 'じぶんに にた けいけんは？',
    subline: 'にた けいけん・思い出したこと・もし じぶんなら、どれでも OK！',
    examples: [
      {
        tag: '🏫 クラス・友だち',
        text: '2年生の クラスがえで 4月の きゅうしょくを ひとりで たべて さびしかった',
      },
      {
        tag: '⚽ ちょうせん',
        text: 'さかあがりが できなくて くやしかったけど、まいにち れんしゅうして できた',
      },
      { tag: '🏠 おうち', text: 'いもうとと けんかして、ごめんねが なかなか 言えなかった' },
      {
        tag: '🤔 もし じぶんなら',
        text: 'にた けいけんは ないけど、ぼくが しゅじんこうだったら こわくて にげていたと 思う',
      },
      {
        tag: '🔬 まえの じぶん',
        text: 'まえに どうぶつえんで 見たとき、ずっと うごかないから のんびりだと 思っていた',
      },
    ],
    starterChips: [
      'まえに 学校で ',
      '友だちと ',
      'おうちで ',
      '「〇〇」と 言われて ',
      'もし じぶんだったら ',
    ],
    isBoss: true,
  },
  {
    index: 6,
    id: 'box3',
    shortLabel: 'はこ③',
    badge: 'STAGE 7',
    question: '本を よんで 思ったこと・これから！',
    subline: '「やってみたいこと」だけじゃ なくて OK！ 4つの タイプから 1つ えらぼう！',
    examplesOpenByDefault: true,
    examples: [
      { tag: '🌱 ちょっと やってみたい', text: 'あしたは じぶんから 友だちに あいさつしてみる' },
      {
        tag: '🌱 ちょっと やってみたい',
        text: 'にがてな ことも、さいしょの 1かいだけ チャレンジしてみたい',
      },
      {
        tag: '💬 しゅじんこうへ ひとこと',
        text: 'しゅじんこうに「あきらめないで すごいね！」と つたえたい',
      },
      {
        tag: '🤔 もし じぶんなら',
        text: 'じぶんだったら、ひとりで なやまずに すぐ 友だちに そうだんすると 思う',
      },
      {
        tag: '🔍 もっと しりたい',
        text: 'ほんものの ペンギンの ことを ずかんで もっと しらべてみたい',
      },
      {
        tag: '💡 かわった きもち',
        text: '読むまえは こわいと 思っていたけど、やさしい ところも あると わかった',
      },
    ],
    starterChips: [
      'あしたは 〇〇してみる',
      'しゅじんこうに「〇〇」と言いたい',
      'じぶんだったら 〇〇すると 思う',
      '〇〇のことを もっと しらべてみたい',
      '読むまえは 〇〇だと 思っていたけど、△△だと わかった',
      'この 本の 〇〇な ところが すごいと 思った',
    ],
  },
  {
    index: 7,
    id: 'goal',
    shortLabel: 'ゴール',
    badge: 'GOAL!',
    question: '4だんらく せっけいず かんせい！',
    subline: 'コピーしたり 印刷して つかおう！',
  },
] as const;

/** ステージIDからタグ付き例文一覧を取得する */
export function getStageExamples(id: QuestStageId): readonly QuestExample[] {
  return QUEST_STAGES.find((stage) => stage.id === id)?.examples ?? [];
}

/** URLハッシュから初期表示ビューとステージを解決する */
export function resolveInitialViewFromHash(hash: string): {
  readonly view: KidsAppView;
  readonly stageIndex: number;
  readonly extrasTab: ExtrasTab;
} {
  const normalized = hash.replace(/^#/, '').trim();
  if (normalized === 'feelings') {
    return { view: 'quest', stageIndex: 2, extrasTab: 'steps' };
  }
  if (normalized === 'memo') {
    return { view: 'quest', stageIndex: 4, extrasTab: 'steps' };
  }
  if (normalized === 'steps') {
    return { view: 'extras', stageIndex: 0, extrasTab: 'steps' };
  }
  if (normalized === 'secrets') {
    return { view: 'extras', stageIndex: 0, extrasTab: 'secrets' };
  }
  if (normalized === 'games') {
    return { view: 'extras', stageIndex: 0, extrasTab: 'games' };
  }
  return { view: 'quest', stageIndex: 0, extrasTab: 'steps' };
}

/** ゴール画面のランク判定（S / A / B） */
export function calcGoalGrade(
  state: KidsStoredState,
  bonusCount: number
): { readonly grade: 'S' | 'A' | 'B'; readonly message: string } {
  const filledFields = [
    state.bookTitle,
    state.bookSummary,
    state.box1,
    state.box2,
    state.box3,
  ].filter((value) => value.trim().length > 0).length;

  if (filledFields >= 5 && (bonusCount >= 2 || state.pickedWords.length > 0)) {
    return { grade: 'S', message: 'でんせつ級！きみだけの すばらしい せっけいず！' };
  }
  if (filledFields >= 3) {
    return { grade: 'A', message: 'だいせいこう！このまま かけば バッチリ！' };
  }
  return { grade: 'B', message: 'いい スタート！もっと うめると ランクアップ！' };
}
