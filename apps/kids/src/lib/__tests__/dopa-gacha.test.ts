import { describe, expect, it } from 'vitest';
import { applyGachaPull, GACHA_CARDS, rollGachaCard } from '../dopa-gacha';

describe('dopa-gacha', () => {
  it('全12枚のカードがユニークIDで定義されている', () => {
    expect(GACHA_CARDS).toHaveLength(12);
    const uniqueIds = new Set(GACHA_CARDS.map((card) => card.id));
    expect(uniqueIds.size).toBe(12);
  });

  it('確率境界と異常値（負数・NaN・1以上）を安全に処理する', () => {
    expect(rollGachaCard(() => 0.05).rarity).toBe('SSR');
    expect(rollGachaCard(() => 0.2).rarity).toBe('SR');
    expect(rollGachaCard(() => 0.5).rarity).toBe('R');
    expect(rollGachaCard(() => 0.9).rarity).toBe('N');
    expect(rollGachaCard(() => -5).rarity).toBe('SSR');
    expect(rollGachaCard(() => Number.NaN).rarity).toBe('SSR');
    expect(rollGachaCard(() => 1.5).rarity).toBe('N');
  });

  it('重複引きでカウントが増加し isDuplicate が true になる', () => {
    const card = GACHA_CARDS[0];
    expect(card).toBeDefined();
    if (!card) {
      return;
    }
    const first = applyGachaPull({}, card);
    expect(first.count).toBe(1);
    expect(first.isDuplicate).toBe(false);

    const second = applyGachaPull(first.nextCollection, card);
    expect(second.count).toBe(2);
    expect(second.isDuplicate).toBe(true);
  });
});
