// All sound is synthesized live with WebAudio — no audio files, no network.
// A tiny blip synth: each effect is a short oscillator sweep plus a noise puff.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        context = Ctor ? new Ctor() : null;
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freqFrom, freqTo, seconds, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, gain, filterFreq) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(now);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    plant() { tone(300, 140, 0.12, 'triangle', 0.12); noise(0.08, 0.05, 900); },
    water() { noise(0.28, 0.1, 1400); tone(520, 240, 0.25, 'sine', 0.05); },
    harvest() { tone(520, 780, 0.12, 'triangle', 0.12); tone(780, 1040, 0.12, 'triangle', 0.1); },
    coin() { tone(880, 880, 0.07, 'square', 0.06); tone(1320, 1320, 0.14, 'square', 0.06); },
    spray() { noise(0.15, 0.09, 2600); },
    dig() { noise(0.12, 0.08, 500); tone(180, 90, 0.1, 'triangle', 0.08); },
    error() { tone(200, 120, 0.15, 'sawtooth', 0.05); },
    day() { tone(440, 660, 0.2, 'triangle', 0.09); tone(660, 880, 0.25, 'triangle', 0.07); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.3, 'triangle', 0.12), i * 140)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, f * 0.9, 0.3, 'triangle', 0.09), i * 160)); },
  };
}
