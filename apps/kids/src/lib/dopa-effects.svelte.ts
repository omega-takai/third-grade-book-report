import { SvelteSet } from 'svelte/reactivity';
import type { KidsStoredState } from '@bookreport/shared';
import { applyGachaPull, rollGachaCard, type GachaCard } from './dopa-gacha';
import {
  evaluateLearningBonuses,
  getExplorerRank,
  getLearningBonusMeta,
  type LearningBonusId,
} from './learning-bonus';
import { playDopaSound, type DopaSoundKind } from './sound-synth';

const PREFS_KEY = 'sho3_kids_dopa_prefs_v1';
const COMBO_RESET_MS = 4500;
const CUTIN_DURATION_MS = 1900;
const FEVER_DURATION_MS = 10000;
const GACHA_TOAST_MS = 2800;
const COMBO_MILESTONES = new Set([10, 25, 50, 100]);
const CRITICAL_WORDS = ['CRITICAL!!', '神!!', 'ヤバ!!', '天才!!', 'MAX!!'] as const;

/** カットイン通知のトーン */
export type CutInTone = 'spark' | 'combo' | 'bonus' | 'celebrate';

/** 相棒キャラのムード */
export type BuddyMood = 'idle' | 'happy' | 'hype' | 'boss' | 'goal';

/** スプリットスクリーンの中毒ミニ画面モード */
export type SplitMode = 'runner' | 'slime' | 'breakout';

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

/** 入力・演出インパクト要求（スプリット画面＆フローティング文字連動） */
export interface ImpactEvent {
  readonly id: number;
  readonly kind: 'type' | 'enter' | 'fever' | 'gacha';
  readonly label: string;
  readonly isCritical: boolean;
}

/** ガチャ結果表示データ */
export interface GachaResultNotice {
  readonly id: number;
  readonly card: GachaCard;
  readonly count: number;
  readonly isDuplicate: boolean;
}

interface StoredDopaPrefs {
  dopaEnabled?: boolean;
  soundEnabled?: boolean;
  splitMode?: SplitMode;
}

export const dopaStore = $state<{
  dopaEnabled: boolean;
  soundEnabled: boolean;
  splitMode: SplitMode;
  combo: number;
  maxCombo: number;
  xp: number;
  feverGauge: number;
  feverActive: boolean;
  shakeSeq: number;
  awardedBonuses: LearningBonusId[];
  cutIn: CutInNotice | null;
  pulseSeq: number;
  lastBurst: BurstRequest | null;
  lastImpact: ImpactEvent | null;
  buddyMood: BuddyMood;
  buddyLine: string;
  gachaCollection: Record<string, number>;
  lastGachaResult: GachaResultNotice | null;
}>({
  dopaEnabled: true,
  soundEnabled: true,
  splitMode: 'runner',
  combo: 0,
  maxCombo: 0,
  xp: 0,
  feverGauge: 0,
  feverActive: false,
  shakeSeq: 0,
  awardedBonuses: [],
  cutIn: null,
  pulseSeq: 0,
  lastBurst: null,
  lastImpact: null,
  buddyMood: 'idle',
  buddyLine: 'いっしょに やろう！',
  gachaCollection: {},
  lastGachaResult: null,
});

let hydrated = false;
let comboTimer: ReturnType<typeof setTimeout> | null = null;
let cutInTimer: ReturnType<typeof setTimeout> | null = null;
let feverTimer: ReturnType<typeof setTimeout> | null = null;
let gachaTimer: ReturnType<typeof setTimeout> | null = null;
let nextSeq = 1;

function savePrefs(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const payload: StoredDopaPrefs = {
      dopaEnabled: dopaStore.dopaEnabled,
      soundEnabled: dopaStore.soundEnabled,
      splitMode: dopaStore.splitMode,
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

function emitImpact(kind: ImpactEvent['kind'], label: string, isCritical = false): void {
  if (!dopaStore.dopaEnabled) {
    return;
  }
  dopaStore.shakeSeq += 1;
  dopaStore.lastImpact = {
    id: nextSeq++,
    kind,
    label,
    isCritical,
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

function addXp(rawPoints: number): number {
  const earned = dopaStore.feverActive ? rawPoints * 2 : rawPoints;
  dopaStore.xp += earned;
  return earned;
}

function addFever(amount: number): void {
  if (!dopaStore.dopaEnabled || dopaStore.feverActive) {
    return;
  }
  dopaStore.feverGauge = Math.min(100, dopaStore.feverGauge + amount);
  if (dopaStore.feverGauge < 100) {
    return;
  }
  dopaStore.feverActive = true;
  dopaStore.buddyMood = 'hype';
  dopaStore.buddyLine = 'FEVER ばくそう！';
  maybePlay('fever');
  queueBurst('confetti', 68, 0.5, 0.3);
  emitImpact('fever', 'FEVER x2!!', true);
  showCutIn('🔥 FEVER TIME!! 🔥', '10びょうかん パワー2ばい！！', 'celebrate');
  if (feverTimer) {
    clearTimeout(feverTimer);
  }
  feverTimer = setTimeout(() => {
    dopaStore.feverActive = false;
    dopaStore.feverGauge = 0;
    feverTimer = null;
  }, FEVER_DURATION_MS);
}

function syncDocumentTheme(enabled: boolean): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.dataset.theme = enabled ? 'dopagaki' : 'calm';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', enabled ? '#070B1A' : '#FF8A3D');
  }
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
    if (raw) {
      const parsed = JSON.parse(raw) as StoredDopaPrefs;
      if (typeof parsed.dopaEnabled === 'boolean') {
        dopaStore.dopaEnabled = parsed.dopaEnabled;
      }
      if (typeof parsed.soundEnabled === 'boolean') {
        dopaStore.soundEnabled = parsed.soundEnabled;
      }
      if (
        parsed.splitMode === 'runner' ||
        parsed.splitMode === 'slime' ||
        parsed.splitMode === 'breakout'
      ) {
        dopaStore.splitMode = parsed.splitMode;
      }
    }
  } catch {
    // 破損時は既定値を使用
  }
  syncDocumentTheme(dopaStore.dopaEnabled);
}

/** ドパガキ演出 ON / ひかえめ を切り替える */
export function toggleDopaEnabled(): void {
  dopaStore.dopaEnabled = !dopaStore.dopaEnabled;
  if (!dopaStore.dopaEnabled) {
    dopaStore.cutIn = null;
    dopaStore.feverActive = false;
    dopaStore.lastGachaResult = null;
  }
  syncDocumentTheme(dopaStore.dopaEnabled);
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

/** スプリットスクリーンの中毒ミニ画面モードを切り替える */
export function setSplitMode(mode: SplitMode): void {
  dopaStore.splitMode = mode;
  savePrefs();
  maybePlay('chip');
  emitImpact('type', mode === 'runner' ? 'TURBO!' : mode === 'slime' ? 'POP!' : 'LASER!', false);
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

/** ガチャで集めたユニークカード枚数を返す */
export function getCollectedUniqueCount(): number {
  return Object.keys(dopaStore.gachaCollection).length;
}

/** 文字入力時のコンボ・XP・シェイク・フローティング文字・火花演出 */
export function triggerTypeBurst(addedChars: number): void {
  const safeAdded = Math.max(1, addedChars);
  const prevRank = getExplorerRank(dopaStore.xp).level;
  bumpCombo(safeAdded);
  const baseXp = Math.min(safeAdded * 4, 24);
  const gainedXp = addXp(baseXp);
  dopaStore.pulseSeq += 1;

  const isCritical = dopaStore.combo % 5 === 0 || Math.random() < 0.2;
  const critWord = CRITICAL_WORDS[dopaStore.combo % CRITICAL_WORDS.length] ?? 'CRITICAL!!';
  const floatLabel = isCritical ? `${critWord} +${gainedXp}` : `+${gainedXp}!`;

  dopaStore.buddyMood = dopaStore.combo >= 10 || dopaStore.feverActive ? 'hype' : 'happy';
  dopaStore.buddyLine = dopaStore.feverActive
    ? 'FEVER さいこう！'
    : isCritical
      ? '神コンボ！'
      : 'おおっ！いいぞ！';

  emitImpact('type', floatLabel, isCritical);
  addFever(Math.min(18, safeAdded * 8));

  const hitMilestone = COMBO_MILESTONES.has(dopaStore.combo);
  if (hitMilestone) {
    maybePlay('combo');
    queueBurst('confetti', 40, 0.5, 0.32);
    showCutIn(`${dopaStore.combo} コンボ たっせい！`, '脳汁ぶっしゃー！そのちょうし！', 'combo');
  } else if (isCritical) {
    maybePlay('critical');
    queueBurst('spark', 20, 0.35 + Math.random() * 0.3, 0.48);
  } else {
    maybePlay('type');
    queueBurst('spark', 14, 0.35 + Math.random() * 0.3, 0.52);
  }

  const nextRank = getExplorerRank(dopaStore.xp);
  if (nextRank.level > prevRank && !hitMilestone) {
    maybePlay('bonus');
    queueBurst('confetti', 34, 0.5, 0.3);
    showCutIn(
      `レベルアップ！ Lv.${nextRank.level}`,
      `「${nextRank.title}」に なったよ！`,
      'celebrate'
    );
  }
}

/** Enter キー改行時の「ッターン！」演出 */
export function triggerEnterImpact(): void {
  addXp(5);
  dopaStore.pulseSeq += 1;
  dopaStore.buddyMood = 'hype';
  dopaStore.buddyLine = 'ッターン！ナイス！';
  maybePlay('enter');
  emitImpact('enter', 'ッターン!!', true);
  addFever(12);
  queueBurst('spark', 22, 0.5, 0.52);
  showCutIn('ッターン！！', 'リズム ばっちり！', 'spark');
}

/** きもちことば追加時の演出 */
export function triggerFeelingPick(word: string): void {
  const gained = addXp(10);
  bumpCombo(1);
  dopaStore.buddyMood = 'happy';
  dopaStore.buddyLine = `「${word}」いいネ！`;
  maybePlay('critical');
  emitImpact('type', `+${gained}!`, true);
  addFever(14);
  queueBurst('spark', 22, 0.5, 0.45);
  showCutIn(`「${word}」ゲット！`, `パワー +${gained}P！`, 'spark');
}

/** おたすけチップ押下時の演出 */
export function triggerChipInsert(chipText: string): void {
  const short = chipText.trim().slice(0, 8);
  const gained = addXp(8);
  bumpCombo(1);
  dopaStore.pulseSeq += 1;
  dopaStore.buddyMood = 'happy';
  dopaStore.buddyLine = 'ナイス スタート！';
  maybePlay('chip');
  emitImpact('type', `+${gained}!`, false);
  addFever(10);
  queueBurst('spark', 18, 0.5, 0.5);
  showCutIn(`「${short}…」を いれたよ！`, 'つづきを すこしだけ 書いてみよう！', 'spark');
}

/** ステージクリア時のガチャを1回引く */
export function pullStageGacha(): GachaCard {
  const card = rollGachaCard();
  const result = applyGachaPull(dopaStore.gachaCollection, card);
  dopaStore.gachaCollection = result.nextCollection;
  dopaStore.lastGachaResult = {
    id: nextSeq++,
    card,
    count: result.count,
    isDuplicate: result.isDuplicate,
  };
  if (card.rarity === 'SSR') {
    maybePlay('gacha-ssr');
    queueBurst('confetti', 72, 0.5, 0.35);
    emitImpact('gacha', '🌈 SSR!!', true);
  } else {
    maybePlay('gacha');
    queueBurst('confetti', card.rarity === 'SR' ? 40 : 20, 0.5, 0.35);
    emitImpact('gacha', `${card.rarity} GET!`, card.rarity === 'SR');
  }
  if (gachaTimer) {
    clearTimeout(gachaTimer);
  }
  gachaTimer = setTimeout(() => {
    dopaStore.lastGachaResult = null;
    gachaTimer = null;
  }, GACHA_TOAST_MS);
  return card;
}

/** ステージ移動クリア時の演出 */
export function triggerStageClear(stageLabel: string, isBossNext = false): void {
  const gained = addXp(15);
  dopaStore.buddyMood = isBossNext ? 'boss' : 'happy';
  dopaStore.buddyLine = isBossNext ? 'BOSS戦！ここが しゅやく！' : 'クリア！ガチャまわったよ！';
  maybePlay('step');
  addFever(16);
  showCutIn(`✓ ${stageLabel} クリア！`, `パワー +${gained}P！`, 'bonus');
  pullStageGacha();
}

/** 相棒キャラの待機メッセージを更新する */
export function setBuddyState(mood: BuddyMood, line: string): void {
  dopaStore.buddyMood = mood;
  dopaStore.buddyLine = line;
}

/** ステップクリア時の演出 */
export function triggerStepClear(completedCount: number, total: number): void {
  addXp(25);
  const isAllDone = completedCount >= total;
  dopaStore.buddyMood = isAllDone ? 'goal' : 'hype';
  dopaStore.buddyLine = isAllDone ? 'ぜんぶ クリア！' : 'すごいぞ！';
  maybePlay(isAllDone ? 'fanfare' : 'step');
  addFever(20);
  queueBurst('confetti', isAllDone ? 65 : 34, 0.5, 0.3);
  showCutIn(
    isAllDone ? 'ぜんぶ クリア！ だいせいこう！' : `ステップ ${completedCount} / ${total} クリア！`,
    isAllDone ? 'かんそうぶん マスター だね！' : 'すごいぞ！パワー +25P！',
    isAllDone ? 'celebrate' : 'bonus'
  );
}

/** 4段落設計図ボタン押下時のフィナーレ演出 */
export function triggerBlueprintCelebration(): void {
  addXp(40);
  dopaStore.buddyMood = 'goal';
  dopaStore.buddyLine = 'かんせい！さいこうだ！';
  maybePlay('fanfare');
  queueBurst('confetti', 80, 0.5, 0.28);
  emitImpact('fever', 'GOAL!!', true);
  showCutIn(
    '✨ 4だんらく せっけいず かんせい！ ✨',
    'じぶんの ことばで かけちゃうね！',
    'celebrate'
  );
  pullStageGacha();
}

/** ことばあそびのお題ガチャ演出 */
export function triggerChallengeRoll(): void {
  addXp(6);
  maybePlay('chip');
  emitImpact('type', 'ROLL!', false);
  queueBurst('spark', 16, 0.5, 0.45);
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
  addXp(totalBonusXp);
  const top = newlyEarned[0];
  if (top) {
    dopaStore.buddyMood = 'hype';
    dopaStore.buddyLine = 'コツ はっけん！';
    maybePlay('bonus');
    addFever(22);
    queueBurst('confetti', 40, 0.5, 0.35);
    emitImpact('gacha', `BONUS +${top.xp}!`, true);
    showCutIn(`ボーナス！ ${top.headline}`, `${top.subtext} (+${top.xp}P)`, 'bonus');
  }
}
