// WebAudio synth: every sound is built from oscillators and filtered noise at run time.

const BASS_PATTERN = [55, 55, 65.41, 49, 55, 55, 73.42, 61.74];

export function createAudio() {
  let ac = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;
  let beatClock = 0;
  let beatIndex = 0;

  function wake() {
    if (!ac) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      ac = new Ctor();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }

  function tone({ type = 'square', from, to = from, dur = 0.1, vol = 0.1, delay = 0 }) {
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise({ dur = 0.2, vol = 0.2, from = 2000, to = 300, kind = 'lowpass' }) {
    if (!ac) return;
    const t0 = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = kind;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  const voices = {
    shoot: (p) => tone({ type: 'square', from: 920 + p * 120, to: 380, dur: 0.07, vol: 0.035 }),
    boom: () => {
      noise({ dur: 0.32, vol: 0.28, from: 2400, to: 160 });
      tone({ type: 'sine', from: 150, to: 38, dur: 0.3, vol: 0.28 });
    },
    pickup: (p) => tone({ type: 'sine', from: 620 + p * 70, to: 1100 + p * 90, dur: 0.09, vol: 0.09 }),
    dash: () => {
      tone({ type: 'sawtooth', from: 180, to: 1400, dur: 0.2, vol: 0.09 });
      noise({ dur: 0.2, vol: 0.12, from: 800, to: 6000, kind: 'highpass' });
    },
    risk: () => {
      tone({ type: 'triangle', from: 1000, to: 1900, dur: 0.14, vol: 0.14 });
      tone({ type: 'triangle', from: 1500, to: 2400, dur: 0.14, vol: 0.1, delay: 0.06 });
    },
    hurt: () => {
      tone({ type: 'sawtooth', from: 240, to: 50, dur: 0.5, vol: 0.2 });
      noise({ dur: 0.45, vol: 0.28, from: 3000, to: 100 });
    },
    wave: () => {
      tone({ type: 'triangle', from: 330, to: 330, dur: 0.14, vol: 0.14 });
      tone({ type: 'triangle', from: 495, to: 495, dur: 0.14, vol: 0.14, delay: 0.12 });
      tone({ type: 'triangle', from: 660, to: 990, dur: 0.3, vol: 0.14, delay: 0.24 });
    },
    life: () => {
      [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', from: f, to: f, dur: 0.12, vol: 0.07, delay: i * 0.07 }));
    },
    gameover: () => {
      [440, 370, 311, 220, 110].forEach((f, i) =>
        tone({ type: 'sawtooth', from: f, to: f * 0.96, dur: 0.38, vol: 0.14, delay: i * 0.22 }));
      noise({ dur: 1.4, vol: 0.2, from: 1800, to: 60 });
    },
    start: () => tone({ type: 'square', from: 220, to: 880, dur: 0.25, vol: 0.1 }),
  };

  return {
    wake,
    play(name, pitch = 0) {
      if (muted || !ac) return;
      voices[name]?.(pitch);
    },
    // A quiet bass pulse whose tempo rises with the wave.
    pulse(dt, wave) {
      if (muted || !ac) return;
      beatClock -= dt;
      if (beatClock > 0) return;
      beatClock = Math.max(0.2, 0.34 - wave * 0.012);
      const f = BASS_PATTERN[beatIndex++ % BASS_PATTERN.length];
      tone({ type: 'sawtooth', from: f * 2, to: f, dur: 0.22, vol: 0.07 });
      if (beatIndex % 2 === 0) noise({ dur: 0.05, vol: 0.03, from: 7000, to: 3000, kind: 'highpass' });
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
