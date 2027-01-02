import { describe, expect, it } from 'vitest';
import type { KidsStoredState } from '@bookreport/shared';
import {
  calcGoalGrade,
  getStageExamples,
  QUEST_STAGES,
  resolveInitialViewFromHash,
} from '../quest-stages';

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

describe('QUEST_STAGES', () => {
  it('8ステージが連番で定義されている', () => {
    expect(QUEST_STAGES).toHaveLength(8);
    expect(QUEST_STAGES.map((stage) => stage.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(QUEST_STAGES.find((stage) => stage.id === 'box2')?.isBoss).toBe(true);
    expect(QUEST_STAGES[7]?.id).toBe('goal');
  });
});

describe('resolveInitialViewFromHash', () => {
  it('保護者版からのハッシュリンクを正しいビューとステージへ解決する', () => {
    expect(resolveInitialViewFromHash('#feelings')).toEqual({
      view: 'quest',
      stageIndex: 2,
      extrasTab: 'steps',
    });
    expect(resolveInitialViewFromHash('#memo')).toEqual({
      view: 'quest',
      stageIndex: 4,
      extrasTab: 'steps',
    });
    expect(resolveInitialViewFromHash('#steps')).toEqual({
      view: 'extras',
      stageIndex: 0,
      extrasTab: 'steps',
    });
    expect(resolveInitialViewFromHash('#secrets')).toEqual({
      view: 'extras',
      stageIndex: 0,
      extrasTab: 'secrets',
    });
    expect(resolveInitialViewFromHash('#games')).toEqual({
      view: 'extras',
      stageIndex: 0,
      extrasTab: 'games',
    });
    expect(resolveInitialViewFromHash('')).toEqual({
      view: 'quest',
      stageIndex: 0,
      extrasTab: 'steps',
    });
  });
});

describe('calcGoalGrade', () => {
  it('入力とボーナスに応じてS / A / Bを返す', () => {
    expect(calcGoalGrade(createState(), 0).grade).toBe('B');
    expect(
      calcGoalGrade(createState({ bookTitle: '本', bookSummary: 'あらすじ', box1: 'ばめん' }), 0)
        .grade
    ).toBe('A');
    expect(
      calcGoalGrade(
        createState({
          bookTitle: '本',
          bookSummary: 'あらすじ',
          box1: 'ばめん',
          box2: 'けいけん',
          box3: 'こうどう',
          pickedWords: ['ほっとした'],
        }),
        1
      ).grade
    ).toBe('S');
  });

  it('入力系5ステージに複数ジャンルの例文が揃い、箱③は6件かつ初期展開である', () => {
    for (const id of ['title', 'summary', 'box1', 'box2', 'box3'] as const) {
      expect(getStageExamples(id).length).toBeGreaterThanOrEqual(4);
    }
    const box3 = QUEST_STAGES.find((stage) => stage.id === 'box3');
    expect(box3?.examples?.length).toBe(6);
    expect(box3?.examplesOpenByDefault).toBe(true);
    expect(box3?.starterChips?.length).toBe(6);
    expect(getStageExamples('goal')).toEqual([]);
  });
});
