/** ガチャカードのレア度 */
export type GachaRarity = 'N' | 'R' | 'SR' | 'SSR';

/** ドパ・ガチャのカード定義 */
export interface GachaCard {
  readonly id: string;
  readonly rarity: GachaRarity;
  readonly emoji: string;
  readonly name: string;
  readonly tip: string;
}

/** 感想文のコツにちなんだ全12種の称号カード */
export const GACHA_CARDS: readonly GachaCard[] = [
  {
    id: 'n-hon-hunter',
    rarity: 'N',
    emoji: '📖',
    name: 'ほんえらび ルーキー',
    tip: '10ページ読んで ぴったりな 本を 見つけた！',
  },
  {
    id: 'n-fusen-keeper',
    rarity: 'N',
    emoji: '📌',
    name: 'ふせん キーパー',
    tip: '本1さつで 3〜5まいの やくそくを まもった！',
  },
  {
    id: 'n-hitokoto-memo',
    rarity: 'N',
    emoji: '✏️',
    name: 'ひとこと メモたい',
    tip: 'みじかい ことばだけでも ちゃんと つたわるよ！',
  },
  {
    id: 'n-voice-ok',
    rarity: 'N',
    emoji: '🎤',
    name: 'おしゃべり スタート',
    tip: 'まずは 話してから 書くのが ラクチン！',
  },
  {
    id: 'r-kimochi-sniper',
    rarity: 'R',
    emoji: '💬',
    name: 'きもち スナイパー',
    tip: '「うれしい」以外の きもちことばを ねらいうち！',
  },
  {
    id: 'r-when-where',
    rarity: 'R',
    emoji: '🔍',
    name: 'いつ・どこ たんてい',
    tip: 'ばめんが うかぶ ぐたいてきな ことばを いれた！',
  },
  {
    id: 'r-king-fusen',
    rarity: 'R',
    emoji: '👑',
    name: '王さまふせん せんたく',
    tip: 'いちばん 話したい 1ばめんに しぼれたね！',
  },
  {
    id: 'r-next-step',
    rarity: 'R',
    emoji: '🚀',
    name: 'あしたの いっぽ',
    tip: 'ちいさな こうどうを 1つ かけると カッコいい！',
  },
  {
    id: 'sr-serifu-bomb',
    rarity: 'SR',
    emoji: '💥',
    name: 'セリフ ばくだん',
    tip: '「」で セリフを いれると ばめんが いきいきする！',
  },
  {
    id: 'sr-exp-hero',
    rarity: 'SR',
    emoji: '⚡',
    name: 'けいけん ヒーロー',
    tip: 'はこ②の じぶんの 話が かんそうぶんの しゅやく！',
  },
  {
    id: 'ssr-kamikotoba',
    rarity: 'SSR',
    emoji: '🌈',
    name: 'かみことば マスター',
    tip: 'じぶんだけの すばらしい ひょうげんを うみだした！',
  },
  {
    id: 'ssr-bungou',
    rarity: 'SSR',
    emoji: '🏆',
    name: 'でんせつの ぶんごう',
    tip: 'きもち・けいけん・これからの 3びょうし カンペキ！',
  },
] as const;

/** レア度ごとの表示スタイル情報 */
export function getRarityBadgeText(rarity: GachaRarity): string {
  if (rarity === 'SSR') return '🌈 SSR';
  if (rarity === 'SR') return '✨ SR';
  if (rarity === 'R') return '💎 R';
  return '⭐ N';
}

function clampUnitRandom(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (value < 0) {
    return 0;
  }
  if (value >= 1) {
    return 0.999999;
  }
  return value;
}

/** 確率（SSR 12% / SR 23% / R 35% / N 30%）でカードを1枚引く */
export function rollGachaCard(randomFn: () => number = Math.random): GachaCard {
  const rarityRoll = clampUnitRandom(randomFn());
  let rarity: GachaRarity = 'N';
  if (rarityRoll < 0.12) {
    rarity = 'SSR';
  } else if (rarityRoll < 0.35) {
    rarity = 'SR';
  } else if (rarityRoll < 0.7) {
    rarity = 'R';
  }

  const pool = GACHA_CARDS.filter((card) => card.rarity === rarity);
  const pickRoll = clampUnitRandom(randomFn());
  const index = Math.floor(pickRoll * pool.length);
  return (
    pool[index] ??
    pool[0] ??
    GACHA_CARDS[0] ?? {
      id: 'n-fallback',
      rarity: 'N',
      emoji: '⭐',
      name: 'たんけん スタート',
      tip: 'ひとことから はじめよう！',
    }
  );
}

/** ガチャ結果をコレクションに反映する */
export function applyGachaPull(
  collection: Record<string, number>,
  card: GachaCard
): {
  readonly nextCollection: Record<string, number>;
  readonly count: number;
  readonly isDuplicate: boolean;
} {
  const prev = collection[card.id] ?? 0;
  const count = prev + 1;
  return {
    nextCollection: {
      ...collection,
      [card.id]: count,
    },
    count,
    isDuplicate: prev > 0,
  };
}
