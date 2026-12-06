// The solver must agree with the hand-checked Level 1 solution, and every level must be solvable.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../src/game/rules.js';
import { LEVELS } from '../src/game/levels.js';
import { solve } from '../src/tools/solver.js';

test('the solver finds the 16-move solution to Level 1', () => {
  const result = solve(LEVELS[0]);
  assert.equal(result.solvable, true);
  assert.equal(result.solution.length, 16);
});

test('the solver says so when a level cannot be won', () => {
  // The goal is on top of a wall 3 tiles high, which the Worm can't climb.
  const level = parseLevel({
    friend: 'button',
    rows: [
      '.......G',
      '.......#',
      '.......#',
      '..S..I.#',
      '########',
    ],
  });
  assert.equal(solve(level).solvable, false);
});

LEVELS.forEach((level, i) => {
  test(`Level ${i + 1} (${level.friend}) is solvable`, () => {
    assert.equal(solve(level).solvable, true);
  });
});
