import type { ParagraphNumber, TargetLength } from '@bookreport/shared';

/** 各段落の説明コピー */
export interface ParagraphGuideCopy {
  readonly number: ParagraphNumber;
  readonly title: string;
  readonly kidsSource: string;
  readonly desc: string;
}

/** 1,200字・800字・400字ごとの保護者向け4段落説明コピー */
export const PARAGRAPH_GUIDE_COPY: Record<TargetLength, readonly ParagraphGuideCopy[]> = {
  1200: [
    {
      number: 1,
      title: '書き出し＋最小限のあらすじ',
      kidsSource: '子ども版：本のたいとる＋あらすじ',
      desc: '定型文を避け、付箋の場面・体験のワンシーン・問いかけから入る。あらすじは3行まで。',
    },
    {
      number: 2,
      title: '心が動いた本の場面',
      kidsSource: '子ども版：はこ①＋きもちことば',
      desc: '1場面に絞り、「主人公が〜したとき、わたしは〜」の形で本の話と気持ちをつなぐ。',
    },
    {
      number: 3,
      title: '自分の経験と比較（最長）',
      kidsSource: '子ども版：はこ② ★いちばん大事',
      desc: 'いつ・どこで・だれと・何があったか＋気持ち＋「主人公は〜だけど自分は〜だった」と書く。',
    },
    {
      number: 4,
      title: '思ったこと・これからの自分',
      kidsSource: '子ども版：はこ③（だから 思ったこと）',
      desc: '読む前後の考えの変化や小さな行動で結ぶ。行動宣言が浮かばない場合は、主人公へのひとこと・もっと調べたいことでもOK。',
    },
  ],
  800: [
    {
      number: 1,
      title: '書き出し＋最小限のあらすじ',
      kidsSource: '子ども版：本のたいとる＋あらすじ',
      desc: '書き出しは印象的な場面や問いから。あらすじは1〜2行（全体の2割以内）にとどめる。',
    },
    {
      number: 2,
      title: '心が動いた本の場面',
      kidsSource: '子ども版：はこ①＋きもちことば',
      desc: '付箋を貼った1場面だけに絞り、その場面のどこに心が動いたかを具体的に書く。',
    },
    {
      number: 3,
      title: '自分の経験と比較（最長）',
      kidsSource: '子ども版：はこ② ★いちばん大事',
      desc: '一番詳しく思い出せる自分の体験談と、主人公との違いを書く。ここが感想文の核。',
    },
    {
      number: 4,
      title: '思ったこと・これからの自分',
      kidsSource: '子ども版：はこ③（だから 思ったこと）',
      desc: '試してみたい小さな行動で結ぶ。浮かばない場合は、主人公へのひとこと・調べたいこと・変わった気持ちでもOK。',
    },
  ],
  400: [
    {
      number: 1,
      title: '書き出し＋最小限のあらすじ',
      kidsSource: '子ども版：本のたいとる＋あらすじ',
      desc: '書き出しは1文から。あらすじは1行（1文）だけにとどめる。',
    },
    {
      number: 2,
      title: '心が動いた本の場面',
      kidsSource: '子ども版：はこ①＋きもちことば',
      desc: '付箋を貼った1場面と気持ちを短くつなぐ。',
    },
    {
      number: 3,
      title: '自分の経験と比較（最長）',
      kidsSource: '子ども版：はこ② ★いちばん大事',
      desc: '一番詳しく思い出せる自分の体験と主人公との違いを書く。ここが感想文の核。',
    },
    {
      number: 4,
      title: '思ったこと・これからの自分',
      kidsSource: '子ども版：はこ③（だから 思ったこと）',
      desc: '試してみたい行動・主人公へのひとこと・調べたいこと・読む前との考えの変化のどれか1文で結ぶ。',
    },
  ],
};
