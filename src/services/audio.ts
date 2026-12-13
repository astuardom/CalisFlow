export type BeepVariant = "tick" | "go" | "complete" | "finish" | "tempo";

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  volume: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(ctx.destination);
  const start = ctx.currentTime + startOffsetSec;
  osc.start(start);
  osc.stop(start + durationSec);
}

export function playBeep(variant: BeepVariant = "complete", enabled: boolean = true): void {
  if (!enabled || typeof window === "undefined") return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();

    if (variant === "tick") {
      playTone(ctx, 520, 0, 0.08, 0.05);
    } else if (variant === "tempo") {
      playTone(ctx, 390, 0, 0.045, 0.03);
    } else if (variant === "go") {
      playTone(ctx, 660, 0, 0.09, 0.07);
      playTone(ctx, 920, 0.1, 0.14, 0.08);
    } else if (variant === "finish") {
      playTone(ctx, 660, 0, 0.1, 0.07);
      playTone(ctx, 880, 0.11, 0.1, 0.08);
      playTone(ctx, 1100, 0.22, 0.22, 0.09);
    } else {
      playTone(ctx, 740, 0, 0.15, 0.07);
    }

    window.setTimeout(() => {
      try {
        void ctx.close();
      } catch {
        // Ignore cleanup errors
      }
    }, 600);
  } catch {
    // Ignore autoplay or unsupported Web Audio errors
  }
}
