import { describe, expect, it } from 'vitest';
import { createDefaultParentState } from '@bookreport/shared';
import { formatParentInterviewText } from '../interview-text.ts';

describe('保護者向けインタビューメモ整形', () => {
  it('未記入の項目は（未記入）で出力される', () => {
    const emptyText = formatParentInterviewText(createDefaultParentState());
    expect(emptyText).toContain('① 心に残った場面：（未記入）');
    expect(emptyText).toContain('④ 主人公との違い・これから：（未記入）');
  });

  it('入力済みの内容を構造化テキストへ整形できる', () => {
    const filledText = formatParentInterviewText({
      ...createDefaultParentState(),
      iv1: '給食の場面',
      iv3: '2年生のクラス替え',
    });
    expect(filledText).toContain('① 心に残った場面：給食の場面');
    expect(filledText).toContain('③ 自分に似た経験：2年生のクラス替え');
  });
});
