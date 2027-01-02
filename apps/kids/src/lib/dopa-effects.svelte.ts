import { SvelteSet } from 'svelte/reactivity';
import type { KidsStoredState } from '@bookreport/shared';
import {
  evaluateLearningBonuses,
  getExplorerRank,
  getLearningBonusMeta,
  type LearningBonusId,
} from './learning-bonus';
import { playDopaSound, type DopaSoundKind } from './sound-synth';

const PREFS_KEY = 'sho3_kids_dopa_prefs_v1';
const COMBO_RESET_MS = 4000;
const CUTIN_DURATION_MS = 1900;
const COMBO_MILESTONES = new Set([10, 25, 50, 100]);

/** カットイン通知のトーン */
export type CutInTone = 'spark' | 'combo' | 'bonus' | 'celebrate';

/** 相棒キャラのムード */
export type BuddyMood = 'idle' | 'happy' | 'hype' | 'boss' | 'goal';

/** カットイン通知データ */
export interface CutInNotice {
  readonly id: number;
  readonly headline: string;
  readonly subtext: string;
  readonly tone: CutInTone;
}

/** パーティクルバースト要求 */
export interface BurstRequest {
  readonly id: number;
  readonly kind: 'spark' | 'confetti';
  readonly count: number;
  readonly xRatio: number;
  readonly yRatio: number;
}

interface StoredDopaPrefs {
  dopaEnabled?: boolean;
  soundEnabled?: boolean;
}

export const dopaStore = $state<{
  dopaEnabled: boolean;
  soundEnabled: boolean;
  combo: number;
  maxCombo: number;
  xp: number;
  awardedBonuses: LearningBonusId[];
  cutIn: CutInNotice | null;
  pulseSeq: number;
  lastBurst: BurstRequest | null;
  buddyMood: BuddyMood;
  buddyLine: string;
}>({
  dopaEnabled: true,
  soundEnabled: true,
  combo: 0,
  maxCombo: 0,
  xp: 0,
  awardedBonuses: [],
  cutIn: null,
  pulseSeq: 0,
  lastBurst: null,
  buddyMood: 'idle',
  buddyLine: 'いっしょに やろう！',
});

let hydrated = false;
let comboTimer: ReturnType<typeof setTimeout> | null = null;
let cutInTimer: ReturnType<typeof setTimeout> | null = null;
let nextSeq = 1;

function savePrefs(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const payload: StoredDopaPrefs = {
      dopaEnabled: dopaStore.dopaEnabled,
      soundEnabled: dopaStore.soundEnabled,
    };
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
  } catch {
    // ストレージ不可時はインメモリのみ
  }
}

function maybePlay(kind: DopaSoundKind, combo = dopaStore.combo): void {
  if (!dopaStore.soundEnabled) {
    return;
  }
  playDopaSound(kind, combo);
}

function queueBurst(kind: 'spark' | 'confetti', count: number, xRatio = 0.5, yRatio = 0.45): void {
  if (!dopaStore.dopaEnabled) {
    return;
  }
  dopaStore.lastBurst = {
    id: nextSeq++,
    kind,
    count,
    xRatio,
    yRatio,
  };
}

function showCutIn(headline: string, subtext: string, tone: CutInTone): void {
  if (!dopaStore.dopaEnabled) {
    return;
  }
  dopaStore.cutIn = {
    id: nextSeq++,
    headline,
    subtext,
    tone,
  };
  if (cutInTimer) {
    clearTimeout(cutInTimer);
  }
  cutInTimer = setTimeout(() => {
    dopaStore.cutIn = null;
    cutInTimer = null;
  }, CUTIN_DURATION_MS);
}

function bumpCombo(delta: number): void {
  const step = Math.max(1, Math.min(delta, 5));
  dopaStore.combo += step;
  if (dopaStore.combo > dopaStore.maxCombo) {
    dopaStore.maxCombo = dopaStore.combo;
  }
  if (comboTimer) {
    clearTimeout(comboTimer);
  }
  comboTimer = setTimeout(() => {
    dopaStore.combo = 0;
    comboTimer = null;
  }, COMBO_RESET_MS);
}

/** 演出設定をブラウザから読み込む（prefers-reduced-motion も尊重） */
export function hydrateDopaPrefs(): void {
  if (hydrated || typeof window === 'undefined') {
    return;
  }
  hydrated = true;
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  dopaStore.dopaEnabled = !prefersReduced;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return;
    }
    const parsed = JSON.parse(raw) as StoredDopaPrefs;
    if (typeof parsed.dopaEnabled === 'boolean') {
      dopaStore.dopaEnabled = parsed.dopaEnabled;
    }
    if (typeof parsed.soundEnabled === 'boolean') {
      dopaStore.soundEnabled = parsed.soundEnabled;
    }
  } catch {
    // 破損時は既定値を使用
  }
}

/** ドパガキ演出 ON / ひかえめ を切り替える */
export function toggleDopaEnabled(): void {
  dopaStore.dopaEnabled = !dopaStore.dopaEnabled;
  if (!dopaStore.dopaEnabled) {
    dopaStore.cutIn = null;
  }
  savePrefs();
}

/** 効果音 ON / ミュート を切り替える */
export function toggleSoundEnabled(): void {
  dopaStore.soundEnabled = !dopaStore.soundEnabled;
  if (dopaStore.soundEnabled) {
    playDopaSound('chip');
  }
  savePrefs();
}

/** 現在の探検隊ランクを返す */
export function getCurrentExplorerRank() {
  return getExplorerRank(dopaStore.xp);
}

/** 獲得済み学習ボーナスの表示情報を返す */
export function getAwardedBonusItems() {
  return dopaStore.awardedBonuses
    .map((id) => getLearningBonusMeta(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

/** 文字入力時のコンボ・XP・火花演出 */
export function triggerTypeBurst(addedChars: number): void {
  const safeAdded = Math.max(1, addedChars);
  const prevRank = getExplorerRank(dopaStore.xp).level;
  bumpCombo(safeAdded);
  dopaStore.xp += Math.min(safeAdded * 2, 12);
  dopaStore.pulseSeq += 1;
  dopaStore.buddyMood = dopaStore.combo >= 10 ? 'hype' : 'happy';
  dopaStore.buddyLine = dopaStore.combo >= 10 ? 'すごい いきおい！' : 'おおっ！いいぞ！';

  const hitMilestone = COMBO_MILESTONES.has(dopaStore.combo);
  if (hitMilestone) {
    maybePlay('combo');
    queueBurst('confetti', 34, 0.5, 0.35);
    showCutIn(
      `${dopaStore.combo} コンボ たっせい！`,
      'そのちょうし！ことばが どんどん 出てるよ！',
      'combo'
    );
  } else {
    maybePlay('type');
    queueBurst('spark', 12, 0.35 + Math.random() * 0.3, 0.52);
  }

  const nextRank = getExplorerRank(dopaStore.xp);
  if (nextRank.level > prevRank && !hitMilestone) {
    maybePlay('bonus');
    queueBurst('confetti', 28, 0.5, 0.3);
    showCutIn(
      `レベルアップ！ Lv.${nextRank.level}`,
      `「${nextRank.title}」に なったよ！`,
      'celebrate'
    );
  }
}

/** Enter キー改行時の「ッターン！」演出 */
export function triggerEnterImpact(): void {
  dopaStore.xp += 2;
  dopaStore.pulseSeq += 1;
  dopaStore.buddyMood = 'hype';
  dopaStore.buddyLine = 'ッターン！ナイス！';
  maybePlay('enter');
  queueBurst('spark', 18, 0.5, 0.55);
  showCutIn('ッターン！', 'リズム ばっちり！', 'spark');
}

/** きもちことば追加時の演出 */
export function triggerFeelingPick(word: string): void {
  dopaStore.xp += 5;
  bumpCombo(1);
  dopaStore.buddyMood = 'happy';
  dopaStore.buddyLine = `「${word}」いいネ！`;
  maybePlay('chip');
  queueBurst('spark', 16, 0.5, 0.45);
  showCutIn(`「${word}」ゲット！`, 'ことばパワー +5P！', 'spark');
}

/** おたすけチップ押下時の演出 */
export function triggerChipInsert(chipText: string): void {
  const short = chipText.trim().slice(0, 8);
  dopaStore.xp += 4;
  bumpCombo(1);
  dopaStore.pulseSeq += 1;
  dopaStore.buddyMood = 'happy';
  dopaStore.buddyLine = 'ナイス スタート！';
  maybePlay('chip');
  queueBurst('spark', 16, 0.5, 0.5);
  showCutIn(`「${short}…」を いれたよ！`, 'つづきを すこしだけ 書いてみよう！', 'spark');
}

/** ステージ移動クリア時の演出 */
export function triggerStageClear(stageLabel: string, isBossNext = false): void {
  dopaStore.xp += 8;
  dopaStore.buddyMood = isBossNext ? 'boss' : 'happy';
  dopaStore.buddyLine = isBossNext ? 'BOSS戦！ここが しゅやく！' : 'クリア！つぎへ いこう！';
  maybePlay('step');
  queueBurst('confetti', 22, 0.5, 0.35);
  showCutIn(`✓ ${stageLabel} クリア！`, 'テンポ ばっちり！ (+8P)', 'bonus');
}

/** 相棒キャラの待機メッセージを更新する */
export function setBuddyState(mood: BuddyMood, line: string): void {
  dopaStore.buddyMood = mood;
  dopaStore.buddyLine = line;
}

/** ステップクリア時の演出 */
export function triggerStepClear(completedCount: number, total: number): void {
  dopaStore.xp += 15;
  const isAllDone = completedCount >= total;
  dopaStore.buddyMood = isAllDone ? 'goal' : 'hype';
  dopaStore.buddyLine = isAllDone ? 'ぜんぶ クリア！' : 'すごいぞ！';
  maybePlay(isAllDone ? 'fanfare' : 'step');
  queueBurst('confetti', isAllDone ? 60 : 32, 0.5, 0.3);
  showCutIn(
    isAllDone ? 'ぜんぶ クリア！ だいせいこう！' : `ステップ ${completedCount} / ${total} クリア！`,
    isAllDone ? 'かんそうぶん マスター だね！' : 'すごいぞ！ことばパワー +15P！',
    isAllDone ? 'celebrate' : 'bonus'
  );
}

/** 4段落設計図ボタン押下時のフィナーレ演出 */
export function triggerBlueprintCelebration(): void {
  dopaStore.xp += 20;
  dopaStore.buddyMood = 'goal';
  dopaStore.buddyLine = 'かんせい！さいこうだ！';
  maybePlay('fanfare');
  queueBurst('confetti', 64, 0.5, 0.28);
  showCutIn(
    '✨ 4だんらく せっけいず かんせい！ ✨',
    'じぶんの ことばで かけちゃうね！',
    'celebrate'
  );
}

/** ことばあそびのお題ガチャ演出 */
export function triggerChallengeRoll(): void {
  dopaStore.xp += 3;
  maybePlay('chip');
  queueBurst('spark', 14, 0.5, 0.45);
}

/** 入力内容から新規学習ボーナスを判定して付与する */
export function checkAndAwardLearningBonuses(state: KidsStoredState): void {
  const awardedSet = new SvelteSet(dopaStore.awardedBonuses);
  const newlyEarned = evaluateLearningBonuses(state, awardedSet);
  if (newlyEarned.length === 0) {
    return;
  }
  let totalBonusXp = 0;
  for (const bonus of newlyEarned) {
    dopaStore.awardedBonuses.push(bonus.id);
    totalBonusXp += bonus.xp;
  }
  dopaStore.xp += totalBonusXp;
  const top = newlyEarned[0];
  if (top) {
    dopaStore.buddyMood = 'hype';
    dopaStore.buddyLine = 'コツ はっけん！';
    maybePlay('bonus');
    queueBurst('confetti', 36, 0.5, 0.35);
    showCutIn(`ボーナス！ ${top.headline}`, `${top.subtext} (+${top.xp}P)`, 'bonus');
  }
}
