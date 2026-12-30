import { getParagraphAllocations, type KidsStoredState } from '@bookreport/shared';

/** 子ども向け設計図の1段落表示モデル */
export interface KidsBlueprintSection {
  readonly number: 1 | 2 | 3 | 4;
  readonly heading: string;
  readonly hint: string;
  readonly extra?: string;
  readonly borderClass: string;
  readonly bgClass: string;
  readonly headingClass: string;
  readonly bodyClass: string;
}

/** 子ども向け設計図の構造化モデル */
export interface KidsBlueprintModel {
  readonly targetLength: 800 | 1200;
  readonly sheetsLabel: string;
  readonly title: string;
  readonly feelingHint: string;
  readonly sections: readonly [
    KidsBlueprintSection,
    KidsBlueprintSection,
    KidsBlueprintSection,
    KidsBlueprintSection,
  ];
}

function getKidsScaleLabel(targetLength: 800 | 1200, number: 1 | 2 | 3 | 4): string {
  const sheets = targetLength === 1200 ? '3まい中' : '2まい中';
  if (number === 1) {
    const lineLimit = targetLength === 1200 ? '3行まで' : '1〜2行まで';
    return `${sheets} すこし・${lineLimit}`;
  }
  if (number === 2) {
    return `${sheets} ちょうどいい長さ`;
  }
  if (number === 3) {
    return `${sheets} いちばん長く！`;
  }
  return `${sheets} まとめ`;
}

/** 画面表示とコピー文面で共通利用する設計図データを生成する */
export function buildKidsBlueprint(state: KidsStoredState): KidsBlueprintModel {
  const [p1, p2, p3, p4] = getParagraphAllocations(state.targetLength);

  const title = state.bookTitle.trim() || '（本の たいとる）';
  const summary = state.bookSummary.trim() || '（どんな お話か 1文で 書く）';
  const box1 = state.box1.trim() || '（ふせんを はった ばめん）';
  const box2 = state.box2.trim() || '（じぶんに にた けいけん）';
  const box3 = state.box3.trim() || '（これから やってみたい 小さな こうどう）';
  const feelingHint =
    state.pickedWords.length > 0
      ? `つかえそうな きもちことば：「${state.pickedWords.join('」「')}」`
      : '上の「きもちことば ずかん」から 1つ えらぶと もっと よくなるよ！';
  const sheetsLabel =
    state.targetLength === 1200 ? '1,200字（げんこう用紙 3まい）' : '800字（げんこう用紙 2まい）';

  return {
    targetLength: state.targetLength,
    sheetsLabel,
    title,
    feelingHint,
    sections: [
      {
        number: 1,
        heading: `① 第1だんらく：書き出し ＋ みじかい あらすじ（${p1.chars}字くらい・${getKidsScaleLabel(state.targetLength, 1)}）`,
        hint: `「${box1}」や じぶんの けいけんから 書き始めてみよう！『${title}』は、${summary}。`,
        borderClass: 'border-[#64748B]',
        bgClass: 'bg-white',
        headingClass: 'text-[#1F2937]',
        bodyClass: 'text-[#374151]',
      },
      {
        number: 2,
        heading: `② 第2だんらく：心が うごいた ばめん（${p2.chars}字くらい・${getKidsScaleLabel(state.targetLength, 2)}）`,
        hint: `「しゅじんこうが ${box1} のとき、わたし（ぼく）は……」のように、本の 話と じぶんの きもちを つなげて 書こう。`,
        borderClass: 'border-[#0EA5E9]',
        bgClass: 'bg-white',
        headingClass: 'text-[#1F2937]',
        bodyClass: 'text-[#374151]',
      },
      {
        number: 3,
        heading: `③ 第3だんらく：★しゅやく！じぶんの けいけん（${p3.chars}字くらい・${getKidsScaleLabel(state.targetLength, 3)}）`,
        hint: `${box2}。`,
        extra:
          '「いつ・どこで・だれと・なにがあったか」を くわしく 書いて、「しゅじんこうは 〇〇したけど、わたし（ぼく）は △△だった」と くらべてみよう！',
        borderClass: 'border-[#2563EB]',
        bgClass: 'bg-[#EFF6FF]',
        headingClass: 'text-[#1F2937]',
        bodyClass: 'text-[#1F2937]',
      },
      {
        number: 4,
        heading: `④ 第4だんらく：これからの じぶん（${p4.chars}字くらい・${getKidsScaleLabel(state.targetLength, 4)}）`,
        hint: `${box3}。`,
        extra:
          '本を 読む前と 読んだあとで かわった ことと、あしたから できる 小さな こうどうを 1つ 書こう！',
        borderClass: 'border-[#10B981]',
        bgClass: 'bg-white',
        headingClass: 'text-[#1F2937]',
        bodyClass: 'text-[#374151]',
      },
    ],
  };
}

/** 子ども向け4段落設計図をコピー用プレーンテキストへ整形する */
export function formatKidsBlueprintText(state: KidsStoredState): string {
  const model = buildKidsBlueprint(state);
  const lines: string[] = [
    `【かんそうぶん 設計図（${model.sheetsLabel}）】`,
    `本の たいとる：『${model.title}』`,
    '',
  ];

  for (const section of model.sections) {
    lines.push(section.heading);
    lines.push(`・ヒント：${section.hint}`);
    if (section.extra) {
      lines.push(`・${section.extra}`);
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
