// The background music: a slow, cozy music-box tune over soft pads, made on the spot with the
// browser's Web Audio, so there are no music files.
//
// It never repeats exactly: the chords loop every 8 bars, and the melody is picked fresh for each
// loop from notes that always fit the chord.
//
// Notes are scheduled a little ahead of time on the audio clock (not with timers), so the music
// stays steady even when the page is busy.

const TEMPO = 72;                 // beats per minute
const EIGHTH = 60 / TEMPO / 2;    // seconds
const LOOKAHEAD = 1.2;            // schedule this many seconds ahead
const CHECK_EVERY_MS = 250;

// One chord per bar, as MIDI note numbers (60 is middle C). F, Dm, Bb, C, F, Am, Bb, C.
const BARS = [
  { bass: 41, pad: [53, 57, 60, 64] },
  { bass: 38, pad: [50, 53, 57, 60] },
  { bass: 34, pad: [46, 50, 53, 57] },
  { bass: 36, pad: [48, 52, 55, 57] },
  { bass: 41, pad: [53, 57, 60, 64] },
  { bass: 33, pad: [45, 48, 52, 55] },
  { bass: 34, pad: [46, 50, 53, 57] },
  { bass: 36, pad: [48, 52, 55, 60] },
];
const SCALE = [72, 74, 76, 77, 79, 81, 84, 86]; // F major, high up, for the music box

const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

// "output" is the node the music plays into (sound.js gives it a volume knob).
export function createMusic(context, output) {
  let timer = null;
  let nextTime = 0; // when the next eighth note starts, on the audio clock
  let step = 0;     // which eighth note of the 8-bar loop comes next
  let melody = [];  // the melody for the current loop: a note or null for each eighth

  // A soft tone that rises and fades. Everything is ramped, so nothing clicks.
  function tone(note, time, { length, volume, type = 'sine', attack = 0.01 }) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency(note);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    oscillator.connect(gain).connect(output);
    oscillator.start(time);
    oscillator.stop(time + length + 0.05);
  }

  // A new melody for the next 8 bars: mostly chord notes, on some of the eighths, with rests.
  function writeMelody() {
    melody = [];
    let last = 4; // a place in SCALE; the tune moves in small steps from here
    for (let bar = 0; bar < BARS.length; bar++) {
      const chord = BARS[bar].pad.map((note) => note % 12);
      for (let eighth = 0; eighth < 8; eighth++) {
        const onBeat = eighth % 2 === 0;
        const plays = eighth === 0 || Math.random() < (onBeat ? 0.55 : 0.2);
        if (!plays || (bar % 4 === 3 && eighth > 4)) { // a breath at the end of each phrase
          melody.push(null);
          continue;
        }
        // Step up or down a little, and prefer notes in the chord.
        const choices = [-2, -1, 1, 2, 0]
          .map((move) => Math.min(Math.max(last + move, 0), SCALE.length - 1))
          .filter((place) => !onBeat || chord.includes(SCALE[place] % 12));
        last = choices.length ? choices[Math.floor(Math.random() * choices.length)] : last;
        melody.push(SCALE[last]);
      }
    }
  }

  function playEighth(index, time) {
    const bar = BARS[Math.floor(index / 8)];
    const eighth = index % 8;
    if (eighth === 0) {
      const barLength = EIGHTH * 8;
      for (const note of bar.pad) tone(note, time, { length: barLength + 0.6, volume: 0.035, attack: 0.9 });
      tone(bar.bass, time, { length: barLength * 0.55, volume: 0.09, attack: 0.05 });
    }
    if (eighth === 4) tone(bar.bass + 12, time, { length: EIGHTH * 3, volume: 0.04, attack: 0.05 });
    const note = melody[index];
    if (note) {
      tone(note, time, { length: 1.4, volume: 0.07 });
      tone(note + 12, time, { length: 0.5, volume: 0.012 }); // a little shine on top
    }
  }

  function schedule() {
    try {
      // If the clock ran ahead (the page was frozen), carry on from now instead of catching up.
      if (nextTime < context.currentTime) nextTime = context.currentTime + 0.1;
      while (nextTime < context.currentTime + LOOKAHEAD) {
        if (step === 0) writeMelody();
        playEighth(step, nextTime);
        nextTime += EIGHTH;
        step = (step + 1) % (BARS.length * 8);
      }
    } catch (error) {
      console.warn('Patchwork: the music stopped.', error);
      stop();
    }
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  return {
    start() {
      if (timer) return;
      step = 0;
      nextTime = context.currentTime + 0.1;
      schedule();
      timer = setInterval(schedule, CHECK_EVERY_MS);
    },
    stop,
  };
}
