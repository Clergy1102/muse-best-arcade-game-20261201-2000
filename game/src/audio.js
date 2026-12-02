// Synthesised sound effects: every blip is an oscillator, no audio files, no
// network. The context only starts after a real gesture (click or key), so the
// game stays silent — and error-free — in headless screenshots.
const NOTES = {
  collect: [880, 1174.66, 1567.98],
  wave: [523.25, 659.25, 783.99, 1046.5],
  hit: [220, 164.81],
  over: [392, 311.13, 261.63, 196],
};

export function makeAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, startAt, duration, type, gainValue) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
    gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + startAt);
    oscillator.stop(ctx.currentTime + startAt + duration + 0.05);
  }

  function arpeggio(name, type, gainValue, stepSeconds) {
    const notes = NOTES[name];
    notes.forEach((frequency, index) => {
      tone(frequency, index * stepSeconds, 0.22, type, gainValue);
    });
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    collect(combo) {
      // Higher combo, higher pitch: the streak is audible.
      const lift = 1 + (Math.min(combo, 5) - 1) * 0.09;
      tone(880 * lift, 0, 0.14, 'sine', 0.12);
      tone(1318.5 * lift, 0.05, 0.16, 'sine', 0.08);
    },
    sunSpark() {
      arpeggio('collect', 'triangle', 0.12, 0.06);
    },
    wave() {
      arpeggio('wave', 'triangle', 0.1, 0.09);
    },
    hit() {
      tone(220, 0, 0.3, 'sawtooth', 0.14);
      tone(164.81, 0.08, 0.32, 'sawtooth', 0.1);
    },
    over() {
      arpeggio('over', 'sine', 0.11, 0.16);
    },
  };
}
