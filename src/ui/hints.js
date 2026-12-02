// The small one-time hint cards. Each level lists its own hints in src/game/levels.js.
//
// A hint never stops you from playing. The next key you press puts it away, but only once
// it has been up long enough to read.

const MIN_TIME_MS = 1500;

export function createHints() {
  const seen = new Set();
  let current = null;
  let shownFor = 0;

  return {
    // Call this all the time while playing, to count how long the hint has been up.
    update(ms) {
      shownFor += ms;
    },

    // Call this when the Worm is standing still. Shows a hint if the moment is right.
    choose(state) {
      if (current) return;
      current = (state.level.hints ?? []).find((hint) => !seen.has(hint) && hint.when(state)) ?? null;
      if (current) {
        seen.add(current);
        shownFor = 0;
      }
    },

    keyPressed() {
      if (shownFor >= MIN_TIME_MS) current = null;
    },

    // Puts the hint away at once, for example when a new level starts.
    clear() {
      current = null;
    },

    get text() {
      return current?.text ?? '';
    },
  };
}
