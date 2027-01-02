import { countGraphemes, type KidsStoredState } from '@bookreport/shared';

/** 学習ボーナスID */
export type LearningBonusId =
  'feeling-used' | 'concrete-detail' | 'quote-used' | 'experience-rich' | 'next-step';

/** 学習ボーナス定義 */
export interface LearningBonus {
  readonly id: LearningBonusId;
  readonly badge: string;
  readonly headline: string;
  readonly subtext: string;
  readonly xp: number;
}

/** 探検隊ランク情報 */
export interface ExplorerRank {
  readonly level: number;
  readonly title: string;
  readonly nextThreshold: number | null;
}

const CONCRETE_WORDS = [
  '学校',
  'がっこう',
  '家',
  'いえ',
  'うち',
  'クラス',
  '友だち',
  'ともだち',
  'きゅうしょく',
  '給食',
  'せんせい',
  '先生',
  '夏',
  '冬',
  '春',
  '秋',
  '朝',
  '夜',
  '日',
  '月',
  'とき',
  'まえ',
  'あと',
  'こうえん',
  'きょうしつ',
] as const;

const NEXT_STEP_WORDS = [
  'してみる',
  'したい',
  'やる',
  'がんばる',
  'いう',
  'つたえる',
  '読む',
  'よむ',
  'きく',
  'あそぶ',
  'あいさつ',
  'ためす',
  'つづける',
  'まもる',
] as const;

const ALL_BONUSES: readonly LearningBonus[] = [
  {
    id: 'feeling-used',
    badge: '💬 きもちことば',
    headline: 'きもちことば つかったね！',
    subtext: 'ずかんの ことばで 心の うごきが よく つたわるよ！',
    xp: 20,
  },
  {
    id: 'concrete-detail',
    badge: '🔍 いつ・どこ',
    headline: 'いつ・どこが わかりやすい！',
    subtext: 'ぐたいてきな ばめんを かくと 読み手が イメージしやすいよ！',
    xp: 15,
  },
  {
    id: 'quote-used',
    badge: '✨ セリフ名人',
    headline: 'セリフを いれると リアルだね！',
    subtext: '「」をつかうと、そのばめんが パッと うかぶよ！',
    xp: 15,
  },
  {
    id: 'experience-rich',
    badge: '⭐ じぶんのけいけん',
    headline: 'じぶんの けいけん ばっちり！',
    subtext: 'ここが かんそうぶんの いちばん だいじな しゅやくだよ！',
    xp: 25,
  },
  {
    id: 'next-step',
    badge: '🚀 あしたのいっぽ',
    headline: 'あしたの いっぽ すばらしい！',
    subtext: 'さいごの だんらくで つかうと かっこよく しまるよ！',
    xp: 20,
  },
] as const;

/** IDから学習ボーナス定義を返す */
export function getLearningBonusMeta(id: LearningBonusId): LearningBonus | undefined {
  return ALL_BONUSES.find((item) => item.id === id);
}

/** 現在の入力状態から、新しく達成された学習ボーナスを判定して返す */
export function evaluateLearningBonuses(
  state: KidsStoredState,
  awarded: ReadonlySet<LearningBonusId>
): LearningBonus[] {
  const newlyEarned: LearningBonus[] = [];
  const allBoxes = `${state.box1} ${state.box2} ${state.box3}`;

  const pushIfNew = (id: LearningBonusId, condition: boolean): void => {
    if (!condition || awarded.has(id)) {
      return;
    }
    const meta = getLearningBonusMeta(id);
    if (meta) {
      newlyEarned.push(meta);
    }
  };

  const usedPickedWord = state.pickedWords.some(
    (word) => word.length > 0 && allBoxes.includes(word)
  );
  pushIfNew('feeling-used', usedPickedWord);

  const hasConcreteWord = CONCRETE_WORDS.some((word) => state.box2.includes(word));
  pushIfNew('concrete-detail', hasConcreteWord);

  const hasQuote = allBoxes.includes('「') && allBoxes.includes('」');
  pushIfNew('quote-used', hasQuote);

  const hasRichExperience = countGraphemes(state.box2.trim()) >= 15;
  pushIfNew('experience-rich', hasRichExperience);

  const hasNextStep = NEXT_STEP_WORDS.some((word) => state.box3.includes(word));
  pushIfNew('next-step', hasNextStep);

  return newlyEarned;
}

/** ことばパワー（XP）から探検隊ランクを返す */
export function getExplorerRank(xp: number): ExplorerRank {
  if (xp >= 250) {
    return { level: 5, title: 'でんせつの さっか', nextThreshold: null };
  }
  if (xp >= 150) {
    return { level: 4, title: 'かんそうぶん ヒーロー', nextThreshold: 250 };
  }
  if (xp >= 80) {
    return { level: 3, title: 'きもち マスター', nextThreshold: 150 };
  }
  if (xp >= 30) {
    return { level: 2, title: 'ことば ハンター', nextThreshold: 80 };
  }
  return { level: 1, title: 'みならい たんけんたい', nextThreshold: 30 };
}
