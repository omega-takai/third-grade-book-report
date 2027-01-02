/** ドパガキ演出で使う合成効果音の種類 */
export type DopaSoundKind =
  | 'type'
  | 'enter'
  | 'chip'
  | 'bonus'
  | 'combo'
  | 'step'
  | 'fanfare'
  | 'critical'
  | 'fever'
  | 'gacha'
  | 'gacha-ssr';

const PENTATONIC_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66] as const;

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
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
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
      playTone(ctx, base, 0, 0.06, 0.06, 'triangle');
      playTone(ctx, base * 2, 0, 0.035, 0.025, 'sine');
      return;
    }
    if (kind === 'critical') {
      playTone(ctx, 880, 0, 0.07, 0.075, 'triangle');
      playTone(ctx, 1318.51, 0.03, 0.11, 0.075, 'sine');
      playTone(ctx, 1760, 0.06, 0.14, 0.06, 'sine');
      return;
    }
    if (kind === 'enter') {
      playTone(ctx, 110, 0, 0.11, 0.1, 'sawtooth');
      playTone(ctx, 220, 0, 0.09, 0.08, 'square');
      playTone(ctx, 523.25, 0.02, 0.09, 0.055, 'triangle');
      return;
    }
    if (kind === 'chip') {
      playTone(ctx, 659.25, 0, 0.07, 0.06, 'sine');
      playTone(ctx, 987.77, 0.045, 0.1, 0.065, 'triangle');
      return;
    }
    if (kind === 'combo') {
      playTone(ctx, 523.25, 0, 0.08, 0.07, 'triangle');
      playTone(ctx, 659.25, 0.055, 0.08, 0.07, 'triangle');
      playTone(ctx, 783.99, 0.11, 0.14, 0.075, 'triangle');
      playTone(ctx, 1046.5, 0.16, 0.18, 0.075, 'sine');
      return;
    }
    if (kind === 'fever') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        playTone(ctx, freq, idx * 0.045, 0.16, 0.08, 'sawtooth');
      });
      return;
    }
    if (kind === 'gacha') {
      playTone(ctx, 587.33, 0, 0.06, 0.06, 'square');
      playTone(ctx, 739.99, 0.06, 0.06, 0.06, 'square');
      playTone(ctx, 880, 0.12, 0.18, 0.08, 'triangle');
      return;
    }
    if (kind === 'gacha-ssr') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        playTone(ctx, freq, idx * 0.055, idx === notes.length - 1 ? 0.4 : 0.13, 0.085, 'triangle');
      });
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
