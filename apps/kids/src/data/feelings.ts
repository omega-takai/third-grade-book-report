/** きもちことば1件の定義 */
export interface FeelingWord {
  readonly word: string;
  readonly desc: string;
}

/** きもちことばカテゴリの識別子 */
export type FeelingCategoryId = 'happy' | 'sad' | 'angry' | 'scared' | 'body' | 'mixed';

/** きもちことばカテゴリ定義 */
export interface FeelingCategory {
  readonly id: FeelingCategoryId;
  readonly label: string;
  readonly words: readonly FeelingWord[];
}

/** きもちことば ずかん（6カテゴリ・非空タプル） */
export const FEELING_CATEGORIES: readonly [FeelingCategory, ...FeelingCategory[]] = [
  {
    id: 'happy',
    label: '😊 うれしい',
    words: [
      { word: 'ほっとした', desc: 'しんぱいが おわったとき' },
      { word: 'わくわくする', desc: 'これからが たのしみなとき' },
      { word: 'ほこらしい', desc: 'がんばりを みとめられたとき' },
      { word: 'じーんとした', desc: 'やさしくされて むねが あつい' },
      { word: 'すっきりした', desc: 'もやもやが とけたとき' },
      { word: 'むちゅうになった', desc: 'じかんを わすれたとき' },
    ],
  },
  {
    id: 'sad',
    label: '😢 かなしい',
    words: [
      { word: 'さびしい', desc: 'ひとりだと かんじたとき' },
      { word: 'きずついた', desc: 'ことばが むねに ささった' },
      { word: 'がっかりした', desc: 'きたいが だめになったとき' },
      { word: 'こころぼそい', desc: 'たよれる人が いないとき' },
      { word: 'ふがいない', desc: 'じぶんに がっかりしたとき' },
    ],
  },
  {
    id: 'angry',
    label: '😠 おこる・くやしい',
    words: [
      { word: 'くやしい', desc: 'まけた・できなかったとき' },
      { word: 'ずるいと思った', desc: 'ふこうへいだと思ったとき' },
      { word: 'もどかしい', desc: 'うまく つたわらないとき' },
      { word: 'イライラする', desc: 'おちつかないとき' },
      { word: 'うらぎられた気がした', desc: 'しんじていたのに…と思ったとき' },
    ],
  },
  {
    id: 'scared',
    label: '😨 こわい・はずかしい',
    words: [
      { word: 'ふあん', desc: 'このさきが わからないとき' },
      { word: 'しんぱい', desc: 'だれかが きがかりなとき' },
      { word: 'きんちょうする', desc: 'しっぱいできない とき' },
      { word: 'てれくさい', desc: 'ほめられて うれしいけど おちつかない' },
      { word: 'きまずい', desc: 'けんかの あとに あったとき' },
    ],
  },
  {
    id: 'body',
    label: '💓 からだの かんじ',
    words: [
      { word: 'むねが ぎゅーっとする', desc: 'かなしい・さびしいとき' },
      { word: 'おなかが モヤモヤする', desc: 'ふあん・きが おもいとき' },
      { word: 'かおが あつくなる', desc: 'はずかしい・おこっているとき' },
      { word: '手に ぎゅっと 力が入る', desc: 'くやしい・きんちょう' },
      { word: 'からだが ふわふわする', desc: 'うれしい・わくわく' },
    ],
  },
  {
    id: 'mixed',
    label: '🌈 まざった きもち',
    words: [
      { word: 'うれしいけど はずかしい', desc: 'みんなの前で ほめられたとき' },
      { word: 'くやしいけど やりきった', desc: 'まけたけど ぜんりょくを出せた' },
      { word: 'うらやましい', desc: 'ともだちを すなおに よろこべない' },
      { word: 'つよがってしまった', desc: 'ほんとうは さびしいのに「べつに」と言った' },
      { word: 'ほっとしたけど もうしわけない', desc: 'じぶんだけ たすかったとき' },
    ],
  },
] as const;
