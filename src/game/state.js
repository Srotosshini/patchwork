// One play-through of a level: the current state, plus undo and restart.

import { createState, step } from './rules.js';

export function createGame(level) {
  let state = createState(level);
  let history = []; // earlier states, newest last

  return {
    get state() {
      return state;
    },
    get undoCount() {
      return history.length;
    },

    // Plays one move and returns its events.
    move(direction) {
      const result = step(state, direction);
      // step() hands back the same object when nothing changed, so there's nothing to undo.
      if (result.state !== state) {
        history.push(state);
        state = result.state;
      }
      return result.events;
    },

    // Goes back one move. Returns false if there is nothing to undo.
    undo() {
      if (history.length === 0) return false;
      state = history.pop();
      return true;
    },

    // Puts the whole level back to the start and forgets the history.
    restart() {
      state = createState(level);
      history = [];
    },
  };
}
