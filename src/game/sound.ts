import type {SoundCue} from './types';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playGameSound(cue: SoundCue | undefined, enabled: boolean): void {
  if (!enabled || !cue) return;
  const ctx = getContext();
  if (!ctx) return;

  switch (cue) {
    case 'dice':
      playTone(ctx, 240, 0, 0.05, 'square', 0.04);
      playTone(ctx, 310, 0.055, 0.05, 'square', 0.04);
      playTone(ctx, 420, 0.11, 0.07, 'triangle', 0.06);
      break;
    case 'step':
      playTone(ctx, 520, 0, 0.032, 'triangle', 0.045);
      break;
    case 'buy':
      playTone(ctx, 523.25, 0, 0.09, 'triangle', 0.08);
      playTone(ctx, 659.25, 0.08, 0.14, 'triangle', 0.08);
      break;
    case 'rent':
      playTone(ctx, 392, 0, 0.08, 'sine', 0.07);
      playTone(ctx, 311.13, 0.08, 0.14, 'sine', 0.07);
      break;
    case 'card':
      playTone(ctx, 440, 0, 0.07, 'triangle', 0.06);
      playTone(ctx, 554.37, 0.06, 0.1, 'triangle', 0.06);
      break;
    case 'build':
      playTone(ctx, 330, 0, 0.06, 'triangle', 0.07);
      playTone(ctx, 440, 0.06, 0.07, 'triangle', 0.07);
      playTone(ctx, 587.33, 0.12, 0.11, 'triangle', 0.07);
      break;
    case 'jail':
      playTone(ctx, 220, 0, 0.14, 'sawtooth', 0.05);
      playTone(ctx, 164.81, 0.13, 0.22, 'sawtooth', 0.05);
      break;
    case 'trade':
      playTone(ctx, 493.88, 0, 0.08, 'sine', 0.07);
      playTone(ctx, 587.33, 0.07, 0.08, 'sine', 0.07);
      playTone(ctx, 783.99, 0.14, 0.14, 'sine', 0.07);
      break;
    case 'undo':
      playTone(ctx, 420, 0, 0.06, 'sine', 0.05);
      playTone(ctx, 340, 0.05, 0.08, 'sine', 0.05);
      break;
    case 'bankrupt':
      playTone(ctx, 261.63, 0, 0.14, 'sawtooth', 0.05);
      playTone(ctx, 207.65, 0.14, 0.14, 'sawtooth', 0.05);
      playTone(ctx, 155.56, 0.28, 0.26, 'sawtooth', 0.05);
      break;
    case 'win':
      playTone(ctx, 523.25, 0, 0.12, 'triangle', 0.09);
      playTone(ctx, 659.25, 0.11, 0.12, 'triangle', 0.09);
      playTone(ctx, 783.99, 0.22, 0.14, 'triangle', 0.09);
      playTone(ctx, 1046.5, 0.35, 0.32, 'triangle', 0.1);
      break;
  }
}
