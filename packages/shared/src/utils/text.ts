import { getParagraphAllocations } from '../constants/paragraphs.ts';
import type { KidsStoredState, ParentStoredState } from '../types/storage.ts';

/** サロゲートペア・結合文字を考慮して文字数を数える */
export function countGraphemes(text: string): number {
  if (text.length === 0) {
    return 0;
  }
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });
    let count = 0;
    for (const _segment of segmenter.segment(text)) {
      count += 1;
    }
    return count;
  }
  return Array.from(text).length;
}

/** 直前と同じインデックスを連続して選ばないように抽選する */
export function pickNonRepeatingIndex(
  length: number,
  previousIndex: number | null,
  randomFn: () => number = Math.random
): number {
  if (length <= 0) {
    return -1;
  }
  if (length === 1) {
    return 0;
  }
  const hasValidPrev =
    previousIndex !== null &&
    Number.isInteger(previousIndex) &&
    previousIndex >= 0 &&
    previousIndex < length;

  if (!hasValidPrev) {
    return Math.min(length - 1, Math.floor(randomFn() * length));
  }

  const raw = Math.min(length - 2, Math.floor(randomFn() * (length - 1)));
  return raw >= previousIndex ? raw + 1 : raw;
}

/** 子ども向けの4段落設計図をコピー用プレーンテキストへ整形する */
export function formatKidsBlueprintText(state: KidsStoredState): string {
  const allocations = getParagraphAllocations(state.targetLength);
  const p1 = allocations[0]!;
  const p2 = allocations[1]!;
  const p3 = allocations[2]!;
  const p4 = allocations[3]!;

  const title = state.bookTitle.trim() || '（本の たいとる）';
  const summary = state.bookSummary.trim() || '（どんな お話か 1文で 書く）';
  const b1 = state.box1.trim() || '（ふせんを はった ばめん）';
  const b2 = state.box2.trim() || '（じぶんに にた けいけん）';
  const b3 = state.box3.trim() || '（これから やってみたい 小さな こうどう）';
  const feelText =
    state.pickedWords.length > 0
      ? `つかえそうな きもちことば：「${state.pickedWords.join('」「')}」`
      : 'きもちことば ずかんから 1つ えらぶと もっと よくなるよ！';
  const sheetsLabel =
    state.targetLength === 1200 ? '1,200字（げんこう用紙 3まい）' : '800字（げんこう用紙 2まい）';

  return [
    `【かんそうぶん 設計図（${sheetsLabel}）】`,
    `本の たいとる：『${title}』`,
    '',
    `① 第1だんらく：書き出し ＋ みじかい あらすじ（${p1.chars}字くらい・${p1.ratioLabel}・3行まで）`,
    `・ヒント：「${b1}」や じぶんの けいけんから 書き始めてみよう！『${title}』は、${summary}。`,
    '',
    `② 第2だんらく：心が うごいた ばめん（${p2.chars}字くらい・${p2.ratioLabel}）`,
    `・ヒント：「主人公が ${b1} のとき、わたし（ぼく）は……」のように、本の 話と じぶんの きもちを つなげて 書こう。`,
    `・${feelText}`,
    '',
    `③ 第3だんらく：★しゅやく！じぶんの けいけん（${p3.chars}字くらい・${p3.ratioLabel}・いちばん長く！）`,
    `・ヒント：${b2}。`,
    '・「いつ・どこで・だれと・なにがあったか」を くわしく 書いて、「主人公は 〇〇したけど、わたし（ぼく）は △△だった」と くらべてみよう！',
    '',
    `④ 第4だんらく：これからの じぶん（${p4.chars}字くらい・${p4.ratioLabel}）`,
    `・ヒント：${b3}。`,
    '・本を 読む前と 読んだあとで かわった ことと、あしたから できる 小さな こうどうを 1つ 書こう！',
  ].join('\n');
}

/** 保護者向けの親子インタビューメモをコピー用プレーンテキストへ整形する */
export function formatParentInterviewText(state: ParentStoredState): string {
  return [
    '【親子インタビューメモ】',
    `① 心に残った場面：${state.iv1.trim() || '（未記入）'}`,
    `② そのときの気持ち：${state.iv2.trim() || '（未記入）'}`,
    `③ 自分に似た経験：${state.iv3.trim() || '（未記入）'}`,
    `④ 主人公との違い・これから：${state.iv4.trim() || '（未記入）'}`,
  ].join('\n');
}
