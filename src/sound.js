// Soft little sounds and the background music, made on the spot with the browser's Web Audio,
// so there are no sound files.
//
// Browsers only allow sound after the player has done something, so nothing starts until the
// first click, tap or key press.
//
// Sound is never allowed to break the game: if the browser has no Web Audio, blocks it, or
// something goes wrong while playing, the game simply carries on quietly.

import { createMusic } from './music.js';

const VOLUME = 0.5;        // everything
const MUSIC_VOLUME = 0.8;  // the music, under that
const FADE = 0.6;          // seconds, when the music is switched on or off

export function createSound({ muted = false, music = true } = {}) {
  let context = null;
  let master = null;    // everything goes through here; Mute sets it to 0
  let musicBus = null;  // the music goes through here; the Music switch fades it
  let musicPlayer = null;
  let noiseBuffer = null;
  let isMuted = muted;
  let musicOn = music;

  const FIRST_ACTIONS = ['pointerdown', 'keydown', 'touchend'];

  // Makes the audio parts the first time the player does something.
  function wakeUp() {
    if (context) {
      resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return stopListening(); // a browser without sound: stay quiet
    try {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = isMuted ? 0 : VOLUME;
      master.connect(context.destination);
      musicBus = context.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(master);
      musicPlayer = createMusic(context, musicBus);
      updateMusic();
    } catch (error) {
      console.warn('Patchwork: sound is not available.', error);
      context = null;
      stopListening();
    }
  }

  function stopListening() {
    for (const name of FIRST_ACTIONS) window.removeEventListener(name, wakeUp, true);
  }

  // The listeners stay on: some browsers (phones especially) pause the sound when another app
  // takes over, and it may only come back after the next tap.
  for (const name of FIRST_ACTIONS) window.addEventListener(name, wakeUp, true);

  function resume() {
    if (context && context.state !== 'running' && !document.hidden) {
      context.resume().catch(() => {}); // it will try again on the next tap
    }
  }

  // Quiet while the tab is hidden, back when it's shown again.
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) context.suspend().catch(() => {});
    else resume();
  });

  // Starts or stops the music, fading so it never clicks.
  function updateMusic() {
    if (!musicPlayer) return;
    const now = context.currentTime;
    const gain = musicBus.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    if (musicOn) {
      musicPlayer.start();
      gain.linearRampToValueAtTime(MUSIC_VOLUME, now + FADE * 2);
    } else {
      gain.linearRampToValueAtTime(0, now + FADE);
      setTimeout(() => { if (!musicOn) musicPlayer.stop(); }, FADE * 1000 + 100);
    }
  }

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
    // A happy little fanfare, for the new friend's card.
    celebrate() {
      [[784, 0], [784, 0.14], [784, 0.28], [1047, 0.42], [988, 0.66], [1047, 0.8]].forEach(([freq, delay]) => {
        note({ freq, type: 'triangle', delay, length: 0.3, volume: 0.07 });
        note({ freq: freq / 2, delay, length: 0.3, volume: 0.05 });
      });
    },
    // A soft little "whoop" going down, like taking something back.
    undo: () => note({ freq: 700, to: 420, type: 'triangle', length: 0.12, volume: 0.05 }),
    gameover() {
      note({ freq: 392, to: 370, type: 'triangle', length: 0.3, volume: 0.1 });
      note({ freq: 294, to: 262, type: 'triangle', delay: 0.24, length: 0.5, volume: 0.1 });
    },
  };

  return {
    // name: 'step', 'push', 'thud', 'pickup', 'awaken', 'celebrate', 'undo' or 'gameover'
    play(name) {
      if (!context || isMuted || context.state !== 'running' || !SOUNDS[name]) return;
      try {
        SOUNDS[name]();
      } catch (error) {
        console.warn(`Patchwork: the "${name}" sound didn't play.`, error);
      }
    },
    get muted() {
      return isMuted;
    },
    setMuted(value) {
      isMuted = value;
      if (master) master.gain.setTargetAtTime(value ? 0 : VOLUME, context.currentTime, 0.05);
    },
    get music() {
      return musicOn;
    },
    setMusic(value) {
      musicOn = value;
      updateMusic();
    },
  };
}
