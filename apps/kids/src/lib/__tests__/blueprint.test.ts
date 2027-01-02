import { describe, expect, it } from 'vitest';
import { createDefaultKidsState } from '@bookreport/shared';
import { buildKidsBlueprint, formatKidsBlueprintText } from '../blueprint.ts';

describe('子ども向け設計図生成（表示・コピー共通モデル）', () => {
  it('800字モードでは1〜2行まで・2まい中表現・ひらがな統一で生成される', () => {
    const state = {
      ...createDefaultKidsState(),
      targetLength: 800 as const,
      bookTitle: 'テストの本',
      pickedWords: ['ほっとした', 'くやしい'],
      box2: 'かけっこで負けた経験',
    };
    const model = buildKidsBlueprint(state);
    expect(model.sheetsLabel).toBe('800字（げんこうようし 2まい）');
    expect(model.sections[0].heading).toContain('1〜2行まで');
    expect(model.sections[0].heading).toContain('2まい中');
    expect(model.sections[2].heading).toContain('250字くらい');
    expect(model.feelingHint).toContain('「ほっとした」「くやしい」');
    expect(model.starters.length).toBe(3);

    const text = formatKidsBlueprintText(state);
    expect(text).toContain('せっけいず');
    expect(text).toContain('800字（げんこうようし 2まい）');
    expect(text).toContain('1〜2行まで');
    expect(text).toContain('250字くらい');
    expect(text).toContain('「ほっとした」「くやしい」');
    expect(text).toContain('えらべる 書き出しスターター');
  });

  it('1,200字モードでは3行まで・400字くらいで生成される', () => {
    const text = formatKidsBlueprintText({
      ...createDefaultKidsState(),
      targetLength: 1200,
    });
    expect(text).toContain('1,200字（げんこうようし 3まい）');
    expect(text).toContain('3行まで');
    expect(text).toContain('400字くらい');
  });

  it('400字モードでは1行まで・1まい中・140字くらいで生成される', () => {
    const model = buildKidsBlueprint({
      ...createDefaultKidsState(),
      targetLength: 400,
    });
    expect(model.sheetsLabel).toBe('400字（げんこうようし 1まい）');
    expect(model.sections[0].heading).toContain('1行まで');
    expect(model.sections[0].heading).toContain('1まい中');
    expect(model.sections[2].heading).toContain('140字くらい');

    const text = formatKidsBlueprintText({
      ...createDefaultKidsState(),
      targetLength: 400,
    });
    expect(text).toContain('400字（げんこうようし 1まい）');
    expect(text).toContain('1行まで');
    expect(text).toContain('140字くらい');
  });
});
