/** OK/NG声かけの場面カテゴリ */
export type QaCategory = 'all' | 'select' | 'stuck' | 'deep' | 'edit';

/** フィルターボタン定義 */
export interface QaFilterOption {
  readonly id: QaCategory;
  readonly label: string;
}

/** OK/NG声かけカード1件の定義 */
export interface QaItem {
  readonly id: string;
  readonly cat: Exclude<QaCategory, 'all'>;
  readonly scene: string;
  readonly ng: string;
  readonly ok: string;
}

/** 場面別フィルター選択肢 */
export const QA_FILTER_OPTIONS: readonly QaFilterOption[] = [
  { id: 'all', label: 'すべて' },
  { id: 'select', label: '本選び・読書' },
  { id: 'stuck', label: '「面白かった」「わからない」' },
  { id: 'deep', label: '体験につなぐ' },
  { id: 'edit', label: '下書き・添削' },
] as const;

/** 開いた質問＆OK/NG声かけ一覧 */
export const QA_ITEMS: readonly QaItem[] = [
  {
    id: 'select-book',
    cat: 'select',
    scene: '本選びのとき',
    ng: '「この名作にしなさい」「もっと長い本じゃないとダメ」',
    ok: '「この3冊だと、表紙やタイトルでどれが気になる？」（候補を絞って最終決定は子どもに任せる）',
  },
  {
    id: 'select-reading',
    cat: 'select',
    scene: '読書が進まないとき',
    ng: '「早く全部読みなさい！」「今日中に終わらせるよ」',
    ok: '「今日は付箋を貼るところまでにしよう」「わたしが読むから、心が動いたところに付箋を貼る係をお願い！」',
  },
  {
    id: 'select-too-many-notes',
    cat: 'select',
    scene: '付箋を貼りすぎて止まらない・選べないとき',
    ng: '「貼りすぎ！全部やり直し」「それじゃ感想文にまとまらないよ」',
    ok: '「たくさん見つけたね！付箋タイムはここまでにして、この中から『友だちに1こだけ話すなら？』の王さま1枚を一緒に選ぼう」（迷うなら大人が2〜3枚に絞って選ばせる）',
  },
  {
    id: 'stuck-fun',
    cat: 'stuck',
    scene: '「面白かった」で止まったとき',
    ng: '「それだけじゃダメ。なんで面白かったの？どこが？」',
    ok: '「いちばん心に残ったのはどのページ？」「そのとき、うれしい・びっくり・それともどんな気持ちだった？」',
  },
  {
    id: 'stuck-idk',
    cat: 'stuck',
    scene: '「わからない」と言ったとき',
    ng: '「ちゃんと読んだの？もっと考えなさい」',
    ok: '「じゃあ最初に思い出す場面を一緒に開いてみようか。わたしはここがドキドキしたな、〇〇はどうだった？」',
  },
  {
    id: 'deep-experience',
    cat: 'deep',
    scene: '自分の体験につなぐとき',
    ng: '「主人公すごかったね？見習いたいって書こうね」',
    ok: '「もし〇〇が主人公だったらどうしてた？」「同じようなこと、前に学校や家でもなかった？」',
  },
  {
    id: 'deep-compare',
    cat: 'deep',
    scene: '考えを比べさせるとき',
    ng: '「この本、好きだった？（はい・いいえで終わる）」',
    ok: '「前に読んだ本とどこがちがった？」「主人公と自分の行動で、いちばんちがうところはどこ？」',
  },
  {
    id: 'edit-draft',
    cat: 'edit',
    scene: '下書きを見直す・添削するとき',
    ng: '「ここは変だから全部消して書き直しなさい」',
    ok: '「はじめの1文が書けたね！」「ここはどんなことが言いたかったの？こういう言い方もあるよ（選択肢を示す）」',
  },
] as const;
