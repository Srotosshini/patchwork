// Checks the one-time hint cards.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createHints } from '../src/ui/hints.js';
import { LEVELS } from '../src/game/levels.js';
import { createGame } from '../src/game/state.js';

const LONG_ENOUGH = 2000;

// Walks right in Level 1, reading and putting away every hint on the way.
function walkAndRead(moves, hints = createHints()) {
  const game = createGame(LEVELS[0]);
  const shown = [];
  for (let i = 0; i <= moves; i++) {
    if (i > 0) game.move('right');
    for (;;) {
      hints.choose(game.state);
      if (!hints.text) break;
      shown.push(hints.text);
      hints.update(LONG_ENOUGH);
      hints.keyPressed();
    }
  }
  return { shown, hints };
}

test('Level 1 has at most 3 hints, each at the right moment', () => {
  assert.ok(LEVELS[0].hints.length <= 3);
  assert.deepEqual(walkAndRead(6).shown, ['Tap D to walk. The worm follows its head.']);
  assert.deepEqual(walkAndRead(7).shown.slice(1), ['Walk into the crate to push it.']);
  assert.deepEqual(walkAndRead(8).shown.slice(2), ['Thorns hurt. Something heavy might cover them.']);
});

test('a hint is only ever shown once, even after a restart', () => {
  const { hints } = walkAndRead(9);
  assert.deepEqual(walkAndRead(9, hints).shown, []);
});

test('a hint stays up long enough to read, whatever is pressed', () => {
  const hints = createHints();
  const { state } = createGame(LEVELS[0]);
  hints.choose(state);
  hints.update(500);
  hints.keyPressed();
  assert.notEqual(hints.text, '');
  hints.update(LONG_ENOUGH);
  hints.keyPressed();
  assert.equal(hints.text, '');
});

test('the thorns hint is skipped once the thorns are covered', () => {
  const game = createGame(LEVELS[0]);
  for (let i = 0; i < 9; i++) game.move('right');
  assert.equal(LEVELS[0].hints[2].when(game.state), false);
});
