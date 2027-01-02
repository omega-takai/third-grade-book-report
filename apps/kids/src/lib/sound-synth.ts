/** ドパガキ演出で使う合成効果音の種類 */
export type DopaSoundKind = 'type' | 'enter' | 'chip' | 'bonus' | 'combo' | 'step' | 'fanfare';

const PENTATONIC_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const;

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (typeof Ctor !== 'function') {
    return null;
  }
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {
      // 自動再生制限などで resume できない場合は無音フォールバック
    });
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  volume: number,
  type: OscillatorType
): void {
  const start = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

/** Web Audio API で外部ファイル不要の合成効果音を鳴らす */
export function playDopaSound(kind: DopaSoundKind, combo = 1): void {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  try {
    if (kind === 'type') {
      const idx = Math.max(0, combo - 1) % PENTATONIC_FREQS.length;
      const base = PENTATONIC_FREQS[idx] ?? 523.25;
      playTone(ctx, base, 0, 0.065, 0.055, 'triangle');
      return;
    }
    if (kind === 'enter') {
      playTone(ctx, 220, 0, 0.09, 0.08, 'square');
      playTone(ctx, 440, 0.015, 0.08, 0.05, 'triangle');
      return;
    }
    if (kind === 'chip') {
      playTone(ctx, 659.25, 0, 0.07, 0.06, 'sine');
      playTone(ctx, 880, 0.05, 0.1, 0.06, 'triangle');
      return;
    }
    if (kind === 'combo') {
      playTone(ctx, 523.25, 0, 0.08, 0.065, 'triangle');
      playTone(ctx, 659.25, 0.06, 0.08, 0.065, 'triangle');
      playTone(ctx, 783.99, 0.12, 0.14, 0.07, 'triangle');
      return;
    }
    if (kind === 'bonus' || kind === 'step') {
      playTone(ctx, 587.33, 0, 0.09, 0.065, 'triangle');
      playTone(ctx, 783.99, 0.07, 0.09, 0.065, 'triangle');
      playTone(ctx, 1046.5, 0.14, 0.22, 0.08, 'sine');
      return;
    }
    // fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      playTone(ctx, freq, idx * 0.065, idx === notes.length - 1 ? 0.38 : 0.14, 0.075, 'triangle');
    });
  } catch {
    // 合成失敗時は静かに無視する
  }
}
