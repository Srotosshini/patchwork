// Turns key presses into moves.
//
// - A tap is one move. Taps that come while a move is still being shown wait their turn.
// - Holding a key repeats the move, after a short pause so that a tap is never counted twice.

const REPEAT_DELAY_MS = 200;
const MAX_WAITING_TAPS = 2; // more than this and the Worm would keep walking after you stop

// These are key positions on the keyboard, so they work whatever language it is set to.
const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyA: 'left', ArrowLeft: 'left',
  KeyS: 'down', ArrowDown: 'down',
  KeyD: 'right', ArrowRight: 'right',
};

export function createInput(target, { onUndo, onRestart }) {
  let waitingTaps = []; // directions of taps that haven't been played yet, oldest first
  let held = [];        // move keys being held down, newest last

  function clear() {
    waitingTaps = [];
    held = [];
  }

  target.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // leave Ctrl+R and friends alone

    const direction = MOVE_KEYS[event.code];
    if (direction) {
      event.preventDefault(); // the arrow keys would scroll the page
      if (event.repeat) return; // we do our own repeating
      if (waitingTaps.length < MAX_WAITING_TAPS) waitingTaps.push(direction);
      held = held.filter((key) => key.code !== event.code);
      held.push({ code: event.code, direction, since: event.timeStamp });
    } else if (event.code === 'KeyZ') {
      onUndo(); // holding Z keeps undoing
    } else if (event.code === 'KeyR' && !event.repeat) {
      onRestart();
    }
  });

  target.addEventListener('keyup', (event) => {
    held = held.filter((key) => key.code !== event.code);
  });

  // If the window loses focus we never hear the key being released.
  target.addEventListener('blur', clear);

  return {
    clear,

    // The next move to play, or null. "now" is the time in ms, on the same clock as key events.
    next(now) {
      if (waitingTaps.length > 0) return waitingTaps.shift();
      const newest = held.at(-1);
      return newest && now - newest.since >= REPEAT_DELAY_MS ? newest.direction : null;
    },
  };
}
