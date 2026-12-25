/**
 * Audio chime for new incoming orders and waiter calls
 * Uses Web Audio API to produce an authentic brass restaurant service bell chime
 */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playOrderBellChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Harmonic frequencies simulating a brass order bell (E6 ~ 1318Hz, B6 ~ 1975Hz, E7 ~ 2637Hz)
    const freqs = [1318.51, 1975.53, 2637.02];
    const gains = [0.4, 0.25, 0.15];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(gains[i], now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 1.3);
    });

    // Secondary strike 140ms later for classic "ding-ding"
    setTimeout(() => {
      try {
        if (!ctx) return;
        const strikeTime = ctx.currentTime;
        freqs.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 1.05, strikeTime);

          gain.gain.setValueAtTime(gains[i] * 0.8, strikeTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, strikeTime + 1.4);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(strikeTime);
          osc.stop(strikeTime + 1.5);
        });
      } catch (e) {
        console.warn('Audio chime secondary failed:', e);
      }
    }, 140);
  } catch (err) {
    console.warn('Audio chime playback error:', err);
  }
}
