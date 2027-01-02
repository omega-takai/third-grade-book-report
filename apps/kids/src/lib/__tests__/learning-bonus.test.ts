import { describe, expect, it } from 'vitest';
import type { KidsStoredState } from '@bookreport/shared';
import { evaluateLearningBonuses, getExplorerRank, type LearningBonusId } from '../learning-bonus';

function createState(overrides: Partial<KidsStoredState> = {}): KidsStoredState {
  return {
    version: 1,
    steps: [false, false, false, false, false],
    pickedWords: [],
    targetLength: 800,
    bookTitle: '',
    bookSummary: '',
    box1: '',
    box2: '',
    box3: '',
    ...overrides,
  };
}

describe('evaluateLearningBonuses', () => {
  it('5種類の学習ボーナスをそれぞれ正しく検知できる', () => {
    const state = createState({
      pickedWords: ['ほっとした'],
      box1: '「だいじょうぶ？」と声をかけた場面',
      box2: '2年生の学校できゅうしょくをひとりで食べたとき、ほっとした',
      box3: 'あしたは自分からあいさつしてみる',
    });

    const earned = evaluateLearningBonuses(state, new Set<LearningBonusId>());
    expect(earned.map((item) => item.id).sort()).toEqual([
      'concrete-detail',
      'experience-rich',
      'feeling-used',
      'next-step',
      'quote-used',
    ]);
  });

  it('付与済みのボーナスは重複して返さない', () => {
    const state = createState({
      pickedWords: ['ほっとした'],
      box1: '「だいじょうぶ？」',
      box2: '2年生の学校できゅうしょくをひとりで食べたとき、ほっとした',
      box3: 'あしたはあいさつしてみる',
    });

    const awarded = new Set<LearningBonusId>([
      'feeling-used',
      'quote-used',
      'concrete-detail',
      'experience-rich',
    ]);
    const earned = evaluateLearningBonuses(state, awarded);
    expect(earned.map((item) => item.id)).toEqual(['next-step']);
  });

  it('空入力やかぎかっこ片方のみではボーナスを付与しない', () => {
    const state = createState({
      pickedWords: ['わくわく'],
      box1: '「はじまりだけ',
      box2: 'たのしかった',
      box3: 'おわり',
    });
    expect(evaluateLearningBonuses(state, new Set<LearningBonusId>())).toEqual([]);
  });
});

describe('getExplorerRank', () => {
  it('XPに応じてLv.1〜Lv.5のランクを返す', () => {
    expect(getExplorerRank(0).level).toBe(1);
    expect(getExplorerRank(30).level).toBe(2);
    expect(getExplorerRank(80).level).toBe(3);
    expect(getExplorerRank(150).level).toBe(4);
    expect(getExplorerRank(250)).toEqual({
      level: 5,
      title: 'でんせつの さっか',
      nextThreshold: null,
    });
  });
});
