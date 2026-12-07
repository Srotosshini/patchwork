// Soft little sounds, made on the spot with the browser's Web Audio, so there are no sound files.
//
// Browsers only allow sound after the player has done something, so nothing starts until the
// first click (pressing Play counts, also with Enter).

const VOLUME = 0.5;

export function createSound({ muted = false } = {}) {
  let context = null;
  let master = null;
  let noiseBuffer = null;
  let isMuted = muted;

  window.addEventListener('click', function start() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return; // a browser without sound: stay quiet
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = isMuted ? 0 : VOLUME;
    master.connect(context.destination);
    window.removeEventListener('click', start);
  });

  // A volume that rises quickly and fades away, so nothing clicks.
  function envelope(time, length, volume) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    gain.connect(master);
    return gain;
  }

  // One soft note that slides from "freq" to "to" (in Hz). "delay" and "length" are in seconds.
  function note({ freq, to = freq, type = 'sine', delay = 0, length = 0.15, volume = 0.15 }) {
    const time = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + length);
    oscillator.connect(envelope(time, length, volume));
    oscillator.start(time);
    oscillator.stop(time + length + 0.05);
  }

  // A puff of filtered hiss, for scrapes and bumps. "around" is the pitch it centres on.
  function hiss({ around, delay = 0, length = 0.1, volume = 0.1 }) {
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const time = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = around;
    filter.Q.value = 0.8;
    source.connect(filter).connect(envelope(time, length, volume));
    source.start(time);
    source.stop(time + length + 0.05);
  }

  const SOUNDS = {
    step: () => note({ freq: 200 + Math.random() * 40, to: 140, length: 0.08, volume: 0.05 }),
    push: () => hiss({ around: 450, length: 0.16, volume: 0.14 }),
    thud() {
      note({ freq: 120, to: 55, length: 0.18, volume: 0.2 });
      hiss({ around: 250, length: 0.08, volume: 0.07 });
    },
    pickup() {
      note({ freq: 660, type: 'triangle', length: 0.2, volume: 0.1 });
      note({ freq: 990, type: 'triangle', delay: 0.09, length: 0.3, volume: 0.1 });
    },
    awaken() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        note({ freq, type: 'triangle', delay: i * 0.11, length: 0.4, volume: 0.1 });
      });
    },
    gameover() {
      note({ freq: 392, to: 370, type: 'triangle', length: 0.3, volume: 0.1 });
      note({ freq: 294, to: 262, type: 'triangle', delay: 0.24, length: 0.5, volume: 0.1 });
    },
  };

  return {
    // name: 'step', 'push', 'thud', 'pickup', 'awaken' or 'gameover'
    play(name) {
      if (!context || isMuted) return;
      if (context.state === 'suspended') context.resume();
      SOUNDS[name]();
    },
    get muted() {
      return isMuted;
    },
    setMuted(value) {
      isMuted = value;
      if (master) master.gain.value = value ? 0 : VOLUME;
    },
  };
}
