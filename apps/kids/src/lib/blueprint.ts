import {
  getParagraphAllocations,
  type KidsStoredState,
  type ParagraphNumber,
  type TargetLength,
} from '@bookreport/shared';

/** 子ども向け設計図の1段落データモデル（スタイルは含めない） */
export interface KidsBlueprintSection {
  readonly number: ParagraphNumber;
  readonly heading: string;
  readonly hint: string;
  readonly extra?: string;
  readonly isMain: boolean;
}

/** 子ども向け設計図の構造化モデル */
export interface KidsBlueprintModel {
  readonly targetLength: TargetLength;
  readonly sheetsLabel: string;
  readonly title: string;
  readonly feelingHint: string;
  readonly starters: readonly string[];
  readonly sections: readonly [
    KidsBlueprintSection,
    KidsBlueprintSection,
    KidsBlueprintSection,
    KidsBlueprintSection,
  ];
}

function getKidsScaleLabel(targetLength: TargetLength, number: ParagraphNumber): string {
  const sheets = targetLength === 1200 ? '3まい中' : targetLength === 800 ? '2まい中' : '1まい中';
  if (number === 1) {
    if (targetLength === 1200) {
      return `${sheets} すこし・3行まで`;
    }
    if (targetLength === 800) {
      return `${sheets} すこし・1〜2行まで`;
    }
    return `${sheets} ひとこと・1行まで`;
  }
  if (number === 2) {
    return `${sheets} ちょうどいい長さ`;
  }
  if (number === 3) {
    return `${sheets} いちばん長く！`;
  }
  return `${sheets} まとめ`;
}

/** 画面表示とコピー文面で共通利用する純粋設計図データを生成する */
export function buildKidsBlueprint(state: KidsStoredState): KidsBlueprintModel {
  const [p1, p2, p3, p4] = getParagraphAllocations(state.targetLength);

  const title = state.bookTitle.trim() || '（本の たいとる）';
  const summary = state.bookSummary.trim() || '（どんな お話か 1〜2行で 書く）';
  const box1 = state.box1.trim() || '（ふせんを はった ばめん）';
  const box2 = state.box2.trim() || '（じぶんに にた けいけん）';
  const box3 = state.box3.trim() || '（これから やってみたいこと・思ったこと）';
  const feelingHint =
    state.pickedWords.length > 0
      ? `つかえそうな きもちことば：「${state.pickedWords.join('」「')}」`
      : '上の「きもちことば ずかん」から 1つ えらぶと もっと よくなるよ！';
  const sheetsLabel =
    state.targetLength === 1200
      ? '1,200字（げんこうようし 3まい）'
      : state.targetLength === 800
        ? '800字（げんこうようし 2まい）'
        : '400字（げんこうようし 1まい）';

  const starters = [
    '「〇〇」という ことばを 読んだとき、わたしは びっくりした。',
    'ぼくも まえに、〇〇した ことが ある。',
    'もし じぶんが しゅじんこうだったら、どうするだろう？',
  ] as const;

  return {
    targetLength: state.targetLength,
    sheetsLabel,
    title,
    feelingHint,
    starters,
    sections: [
      {
        number: 1,
        heading: `① だい1だんらく：書き出し ＋ みじかい あらすじ（${p1.chars}字くらい・${getKidsScaleLabel(state.targetLength, 1)}）`,
        hint: `「${box1}」や じぶんの けいけんから 書き始めてみよう！『${title}』は、${summary}。`,
        isMain: false,
      },
      {
        number: 2,
        heading: `② だい2だんらく：心が うごいた ばめん（${p2.chars}字くらい・${getKidsScaleLabel(state.targetLength, 2)}）`,
        hint: `「しゅじんこうが ${box1} のとき、わたし（ぼく）は……」のように、本の 話と じぶんの きもちを つなげて 書こう。`,
        isMain: false,
      },
      {
        number: 3,
        heading: `③ だい3だんらく：★しゅやく！じぶんの けいけん（${p3.chars}字くらい・${getKidsScaleLabel(state.targetLength, 3)}）`,
        hint: `${box2}。`,
        extra:
          '「いつ・どこで・だれと・なにがあったか」を くわしく 書いて、「しゅじんこうは 〇〇したけど、わたし（ぼく）は △△だった」と くらべてみよう！',
        isMain: true,
      },
      {
        number: 4,
        heading: `④ だい4だんらく：これからの じぶん（${p4.chars}字くらい・${getKidsScaleLabel(state.targetLength, 4)}）`,
        hint: `${box3}。`,
        extra:
          'かわった 気持ち・しゅじんこうへの ひとこと・もっと しらべたいこと・あしたから できる 小さな こうどう から、1つ 書こう！',
        isMain: false,
      },
    ],
  };
}

/** 子ども向け4段落設計図をコピー用プレーンテキストへ整形する（ひらがな統一） */
export function formatKidsBlueprintText(state: KidsStoredState): string {
  const model = buildKidsBlueprint(state);
  const lines: string[] = [
    `【かんそうぶん せっけいず（${model.sheetsLabel}）】`,
    `本の たいとる：『${model.title}』`,
    '',
  ];

  for (const section of model.sections) {
    lines.push(section.heading);
    lines.push(`・ヒント：${section.hint}`);
    if (section.extra) {
      lines.push(`・${section.extra}`);
    }
    if (section.number === 1) {
      lines.push('・えらべる 書き出しスターター：');
      for (const starter of model.starters) {
        lines.push(`  - ${starter}`);
      }
    }
    if (section.number === 2) {
      lines.push(`・${model.feelingHint}`);
    }
    if (section.number < 4) {
      lines.push('');
    }
  }

  return lines.join('\n');
}
