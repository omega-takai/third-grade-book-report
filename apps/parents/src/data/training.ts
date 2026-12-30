/** 普段のトレーニングテーブル行 */
export interface TrainingRow {
  readonly timing: string;
  readonly method: string;
  readonly detail: string;
  readonly isTrialTool?: boolean;
}

/** 普段からできる低負荷なトレーニング一覧 */
export const TRAINING_ROWS: readonly TrainingRow[] = [
  {
    timing: '夕食時・会話中',
    method: '「つまり？」「たとえば？」対話 ＋ 感情語彙の選択肢渡し',
    detail:
      '「ふーん」と聞くだけでなく「つまり一言でいうと？」「たとえばどの場面？」と軽く問いかけ、感情が言葉にならないときは「くやしい？ずるい？ちがう？」と2〜3個の語彙を渡します（「ちがう」と返っても大成功）。',
  },
  {
    timing: '帰宅後・寝る前（10分以内）',
    method: '3行日記（一言日記）または 3行読書日記',
    detail:
      '「事実（あったこと）＋感想・理由」を3行だけ書きます。細かく赤ペン添削せず、読んだ反応やスタンプで返すのが継続のコツです。',
    isTrialTool: true,
  },
  {
    timing: '移動中・団らん',
    method: '言葉あそび（「楽しかったです」なしゲーム／反対ことばハンター）',
    detail:
      '大雑把な言葉を封印して具体的に言い換える遊びや、ジェスチャーから対義語（強い⇔弱い等）を当てるゲームで、語彙力と具体化力を楽しく伸ばします。',
    isTrialTool: true,
  },
  {
    timing: '週末のおうち時間',
    method: '映画・アニメ感想シェア ／ 家庭版ミニ・ビブリオバトル',
    detail:
      '本にこだわらず映像作品の感想を言い合ったり、お気に入りの1冊（図鑑でも可）を紹介し合ったりすることで、相手に伝える楽しさを体感できます。',
  },
] as const;
