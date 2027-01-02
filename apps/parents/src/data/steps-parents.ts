import type { StepId } from '@bookreport/shared';
import type { KidsSectionHash } from '../lib/kids-links';

/** 保護者向け5ステップの1件定義 */
export interface ParentStepItem {
  readonly id: StepId;
  readonly title: string;
  readonly kidsAction: string;
  readonly body: string;
  readonly trialToolNote?: string;
  readonly parentToolLink?: {
    readonly href: string;
    readonly label: string;
  };
  readonly kidsLink?: {
    readonly hash: KidsSectionHash;
    readonly label: string;
  };
}

/** 5ステップ伴走スケジュールの項目一覧（めやす3〜5日・子ども版と1対1連動） */
export const PARENT_STEPS: readonly ParentStepItem[] = [
  {
    id: 0,
    title: 'ステップ1（めやす1日目）：背伸びしない「本選び」',
    kidsAction:
      '好きなテーマ・表紙で本を選び、最初の10ページを音読（知らない言葉が3回以上あれば別の本にする）',
    body: '文字サイズは国語の教科書基準・全漢字フリガナ付きが安心。最初の10ページを音読して「知らない言葉で3回以上止まる本はまだ早い」目安です。迷ったら『マジック・ツリーハウス』をものさしに。規定に合えば絵本・図鑑や、体験（旅行・スポーツ等）からの逆算もOK。大人が2〜3冊を提示し、最終決定は子どもに任せます。',
    trialToolNote: '『マジック・ツリーハウス』基準・10ページで3語',
    parentToolLink: { href: '#questions', label: '本選びの声かけを見る' },
    kidsLink: { hash: 'steps', label: '子ども版「5ステップ」を開く' },
  },
  {
    id: 1,
    title: 'ステップ2（めやす2日目）：本1冊で合計3〜5枚の「付箋読書」',
    kidsAction:
      '「ふせんの 3つの やくそく」に沿って、1ページ1枚・本1冊ぜんぶで3〜5枚だけ貼る（6こめは入れ替え制／1色・文字なしでOK）',
    body: '読後に思い出すのではなく、読みながら心が動いたページに貼ります。ここでの「3〜5枚」は1ページごとではなく「本1冊ぜんぶで合計3〜5枚まで（全ページに貼らなくてOK・1ページ1枚まで）」という意味です。付箋の束ごと渡すと「貼ること自体」が目的化して全ページに何枚も貼り続けてしまいやすいため、最初に1色・5枚だけちぎって手元に渡し（束はしまう）、上限を超えたら前の1枚をはがして貼り替える「入れ替え制」にしてください。読み終えたら、その中から「いちばんの1枚」だけを選びます。読むのが苦手なら「おうちの人が読み聞かせ＋子どもが付箋係」の分担でもOKです。',
    trialToolNote: '付箋3〜5枚限定法（入れ替え制）',
    parentToolLink: { href: '#questions', label: '貼りすぎ・進まない時の声かけ' },
    kidsLink: { hash: 'steps', label: '子ども版「ふせんのやくそく」を開く' },
  },
  {
    id: 2,
    title: 'ステップ3（めやす3日目）：「王さまの1枚」でおしゃべり ＆ インタビューメモ',
    kidsAction:
      '付箋の中から「いちばん話したい1まい（王さまふせん）」を選び、子ども版の「きもちことば ずかん」も使いながらおしゃべりする',
    body: 'いきなり原稿用紙を出さず「しゃべるワーク」から。保護者は聞き役兼メモ係に徹し、子どもの話し言葉を要約せずそのまま下のインタビューメモ帳へ記録します。言葉に詰まったら、子ども版の「きもちことば ずかん」を一緒に指差して選んでもOKです。',
    parentToolLink: { href: '#interview', label: '3. インタビューメモ帳へ進む' },
    kidsLink: { hash: 'feelings', label: '子ども版「きもちことば ずかん」を開く' },
  },
  {
    id: 3,
    title: 'ステップ4（めやす4日目）：「3つの箱メモ」→ 4段落の設計図に沿って下書き',
    kidsAction:
      '子ども版の「3つの はこメモ メーカー」に、はこ①（王さまの場面）・はこ②（自分の経験）・はこ③（これからの行動）を入れて4段落設計図（書き出しスターター・原稿用紙ルール・A4印刷つき）を作る',
    body: 'インタビューメモを見ながら子どもと一緒に3つの箱へ整理します（入力が大変なら大人の代筆入力や音声入力もOK）。あらすじは第1段落で400字なら1行・800字なら1〜2行・1,200字なら3行まで、第3段落（はこ②：自分の経験）を最長パートにします。最初の1文が書けたらすぐ褒めて勢いをつけましょう。',
    parentToolLink: { href: '#structure', label: '4. 4段落構成ガイドを見る' },
    kidsLink: { hash: 'memo', label: '子ども版「3つの はこメモ」を開く' },
  },
  {
    id: 4,
    title: 'ステップ5（めやす5日目）：一晩おいて「音読推敲」と清書',
    kidsAction:
      '次の日に声に出して読んでおかしな所を直し、最後にいちばん伝えたい言葉でタイトルをつけて完成！',
    body: '翌日に子ども自身に声に出して読んでもらうと、誤字・句読点・不自然な表現や「本の話と自分の話のバランス」に気づけます。段落の最初1マス空け・敬体／常体の統一を確認し、最後に一番言いたいことが伝わるタイトルをつけます。',
    parentToolLink: { href: '#questions', label: '下書き・添削の声かけを見る' },
  },
] as const;
