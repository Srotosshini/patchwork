// Checks every rule in section 4 of the brief. Run with: npm test
//
// Each test draws a tiny level, plays some keys, and checks the result.
// Every level must have one S, I and G, so tests that don't need them park them out of the way.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseLevel, createState, step } from '../src/game/rules.js';
import { LEVELS } from '../src/game/levels.js';
import { createGame } from '../src/game/state.js';

const KEYS = { W: 'up', A: 'left', S: 'down', D: 'right' };
const LEVEL_1_SOLUTION = 'DDDDDDDDDWDWWDDD';

const map = (...rows) => parseLevel({ rows });
const cells = (worm) => worm.map(({ x, y }) => [x, y]); // head first
const types = (events) => events.map((event) => event.type);

// Plays a string of keys and returns the final state and every event along the way.
function play(level, keys, state = createState(level)) {
  const events = [];
  for (const key of keys) {
    const result = step(state, KEYS[key]);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

// Checks that a move is refused and the state is left alone.
function assertBlocked(state, direction) {
  const result = step(state, direction);
  assert.equal(result.state, state, `${direction} should change nothing`);
  assert.deepEqual(result.events, [{ type: 'blocked', direction }]);
}

// ---------- Level 1 ----------

test('Level 1: the 16-move solution wins', () => {
  const level = LEVELS[0];
  assert.equal(LEVEL_1_SOLUTION.length, 16);
  assert.deepEqual([level.width, level.height], [19, 11]);

  const { state, events } = play(level, LEVEL_1_SOLUTION);
  assert.equal(state.status, 'won');
  assert.equal(events.at(-1).type, 'won');
});

test('Level 1: the drop, pickup and push happen on the moves the brief says', () => {
  const eventsOfMove = (n) => {
    const before = play(LEVELS[0], LEVEL_1_SOLUTION.slice(0, n - 1)).state;
    return types(step(before, KEYS[LEVEL_1_SOLUTION[n - 1]]).events);
  };
  for (const n of [1, 2, 3, 4]) assert.deepEqual(eventsOfMove(n), ['moved']);
  assert.deepEqual(eventsOfMove(5), ['moved', 'fell']);
  assert.deepEqual(eventsOfMove(6), ['moved', 'collected']);
  assert.deepEqual(eventsOfMove(9), ['pushed', 'moved']);
});

// ---------- Moving and climbing ----------

test('the body follows the head', () => {
  const level = map(
    '.....',
    '..S..',
    '#####',
    'I...G',
  );
  assert.deepEqual(cells(play(level, 'D').state.worm), [[3, 2], [2, 2], [1, 2]]);
  assert.deepEqual(cells(play(level, 'DW').state.worm), [[3, 3], [3, 2], [2, 2]]);
});

test('the head can move into the tile the tail is leaving', () => {
  const level = map(
    '.....',
    '..S..',
    '#####',
    'I...G',
  );
  // A 3-segment Worm can't really curl up this tightly, so the position is set by hand.
  const curled = { ...createState(level), worm: [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 1, y: 2 }] };
  assert.deepEqual(cells(step(curled, 'left').state.worm), [[1, 2], [2, 2], [2, 3]]);
});

test('ground, the level edges and the middle segment block the Worm', () => {
  const boxedIn = createState(map(
    '..S#',
    '####',
    'I..G',
  ));
  assertBlocked(boxedIn, 'right'); // ground
  assertBlocked(boxedIn, 'down'); // ground
  assertBlocked(boxedIn, 'up'); // top of the level
  assertBlocked(boxedIn, 'left'); // its own middle segment

  const open = map(
    '.....',
    '..S..',
    '#####',
    'I...G',
  );
  assertBlocked(play(open, 'DD').state, 'right'); // right edge
  assertBlocked(play(open, 'WAA').state, 'left'); // left edge
});

test('a 2-high wall can be climbed', () => {
  const level = map(
    '......',
    '......',
    '...###',
    '..S###',
    '######',
    'I....G',
  );
  assert.deepEqual(cells(play(level, 'WWD').state.worm), [[3, 4], [2, 4], [2, 3]]);
});

test("a 3-high wall can't be climbed without a crate, but can with one", () => {
  const withoutCrate = map(
    '.......',
    '.......',
    '.......',
    '....###',
    '....###',
    '..S.###',
    '#######',
    'I.....G',
  );
  // Try every position the Worm can possibly reach. None may be on top of the wall.
  const seen = new Set();
  const toTry = [createState(withoutCrate)];
  while (toTry.length > 0) {
    const state = toTry.pop();
    const key = JSON.stringify(state.worm);
    if (seen.has(key)) continue;
    seen.add(key);
    assert.ok(state.worm[0].x < 4, `the Worm got onto the wall: ${key}`);
    for (const direction of Object.values(KEYS)) toTry.push(step(state, direction).state);
  }
  assert.ok(seen.size > 5, 'the search should have explored something');

  const withCrate = map(
    '.......',
    '.......',
    '.......',
    '.....##',
    '.....##',
    '..S.C##',
    '#######',
    'I.....G',
  );
  assert.deepEqual(cells(play(withCrate, 'DWDWWD').state.worm)[0], [5, 5]);
});

// ---------- Gravity ----------

test('a Worm with one supported segment hangs over an edge', () => {
  const level = map(
    '..S...',
    '###...',
    '......',
    'I....G',
  );
  const sideways = play(level, 'DD');
  assert.deepEqual(cells(sideways.state.worm), [[4, 3], [3, 3], [2, 3]]);
  assert.deepEqual(types(sideways.events), ['moved', 'moved']);

  const headDown = play(level, 'DS');
  assert.deepEqual(cells(headDown.state.worm), [[3, 2], [3, 3], [2, 3]]);
  assert.deepEqual(types(headDown.events), ['moved', 'moved']);
});

test('the Worm falls as one piece, and its own body is not support', () => {
  const level = map(
    '..S...',
    '###...',
    '......',
    '......',
    '######',
    'I....G',
  );
  // Crawling down off the ledge: on the last move the tail lets go and all of it drops.
  const { state, events } = play(level, 'DSS');
  assert.deepEqual(cells(state.worm), [[3, 2], [3, 3], [3, 4]]);
  assert.deepEqual(events.at(-1), { type: 'fell', who: 'worm', distance: 1 });
});

test('a crate falls off a ledge', () => {
  const level = map(
    '..SC...',
    '####...',
    '.......',
    '.......',
    '#######',
    'I.....G',
  );
  const { state, events } = play(level, 'D');
  assert.deepEqual(state.crates, [{ x: 4, y: 2, lost: false }]);
  assert.deepEqual(events.at(-1), { type: 'fell', who: 'crate', crate: 0, distance: 3, lost: false });
  assert.deepEqual(state.worm[0], { x: 3, y: 5 }, 'the Worm stays on the ledge');
});

test('a crate that falls out of the world is flagged as lost', () => {
  const level = map(
    '..SC..',
    '####..',
    'I....G',
  );
  const { state, events } = play(level, 'D');
  assert.equal(state.crates[0].lost, true);
  assert.equal(events.at(-1).lost, true);
  assert.equal(state.status, 'playing', 'losing a crate is not a game over');
});

test('a crate can rest on the Worm, and drops when the Worm leaves', () => {
  const level = map(
    '...C..',
    '......',
    '..S...',
    '######',
    'I....G',
  );
  const onHead = play(level, 'D').state;
  assert.deepEqual(onHead.crates[0], { x: 3, y: 3, lost: false });
  assertBlocked(onHead, 'up'); // can't lift it

  const onTail = play(level, 'DD', onHead).state;
  assert.deepEqual(onTail.crates[0], { x: 3, y: 3, lost: false });

  const gone = play(level, 'W', onTail).state;
  assert.deepEqual(gone.crates[0], { x: 3, y: 2, lost: false });
});

// ---------- Crates ----------

test('crates are pushed sideways, right and left', () => {
  const right = play(map('..SC..', '######', 'I....G'), 'D');
  assert.deepEqual(types(right.events), ['pushed', 'moved']);
  assert.equal(right.state.crates[0].x, 4);

  // The Worm always starts facing right, so it is turned around by hand here.
  const facingLeft = {
    ...createState(map('.C..S.', '######', 'I....G')),
    worm: [{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }],
  };
  assert.equal(step(facingLeft, 'left').state.crates[0].x, 0);
});

test('crates are never pushed up or down', () => {
  assertBlocked(createState(map(
    '....',
    '..C.',
    '..S.',
    '####',
    'I..G',
  )), 'up');

  assertBlocked(createState(map(
    '..S.',
    '..C.',
    '....',
    '####',
    'I..G',
  )), 'down');
});

test('a blocked push changes nothing', () => {
  assertBlocked(createState(map('..SC#.', '######', 'I....G')), 'right'); // ground behind it
  assertBlocked(createState(map('..SCC.', '######', 'I....G')), 'right'); // another crate behind it
  assertBlocked(createState(map('..SC', '####', 'I..G')), 'right'); // the level edge behind it

  // A Worm segment behind it. Also a position set by hand.
  assertBlocked({
    ...createState(map('.....', '..S.C', '#####', 'I...G')),
    worm: [{ x: 1, y: 2 }, { x: 1, y: 3 }, { x: 3, y: 2 }],
    crates: [{ x: 2, y: 2, lost: false }],
  }, 'right');
});

// ---------- Dying ----------

test('resting on thorns is deadly, for any segment', () => {
  const head = play(map('..S^..', '######', 'I....G'), 'D');
  assert.equal(head.state.status, 'dead');
  assert.equal(head.state.deathCause, 'thorns');
  assert.deepEqual(head.events.at(-1), { type: 'died', cause: 'thorns' });

  // Here only the tail lands on the thorns.
  const tail = play(map(
    '..S...',
    '###...',
    '......',
    '...^..',
    '######',
    'I....G',
  ), 'DDD');
  assert.deepEqual(cells(tail.state.worm), [[5, 2], [4, 2], [3, 2]]);
  assert.equal(tail.state.deathCause, 'thorns');
});

test('falling past thorns is safe, because only the resting place counts', () => {
  const { state } = play(map(
    '..S...',
    '###...',
    '...^^^',
    '......',
    '######',
    'I....G',
  ), 'DDD');
  assert.equal(state.status, 'playing');
  assert.equal(state.worm[0].y, 2);
});

test('a covered thorn is safe', () => {
  const { state } = play(map(
    '......',
    '..SC^.',
    '######',
    'I....G',
  ), 'DWDD');
  assert.deepEqual(state.crates[0], { x: 4, y: 2, lost: false }, 'the crate sits on the thorns');
  assert.deepEqual(cells(state.worm), [[5, 3], [4, 3], [3, 3]], 'the Worm is on top of the crate');
  assert.equal(state.status, 'playing');
});

test('falling into the pit is deadly', () => {
  const { state, events } = play(map('..S...', '###...', 'I....G'), 'DDD');
  assert.equal(state.status, 'dead');
  assert.equal(state.deathCause, 'pit');
  assert.ok(state.worm.every((segment) => segment.y < 0));
  assert.deepEqual(events.at(-1), { type: 'died', cause: 'pit' });
});

test('nothing moves after the level has ended', () => {
  const won = play(LEVELS[0], LEVEL_1_SOLUTION).state;
  assert.deepEqual(step(won, 'left'), { state: won, events: [] });
});

// ---------- Item and goal ----------

test('the goal does nothing without the item', () => {
  const { state, events } = play(map('..SG..', '######', 'I.....'), 'D');
  assert.deepEqual(state.worm[0], state.level.goal);
  assert.equal(state.status, 'playing');
  assert.deepEqual(types(events), ['moved']);
});

test('only the head wins, not the rest of the body', () => {
  // The head picks up the item while the tail is on the goal.
  const { state } = play(map('..SG.I', '######', '......'), 'DDD');
  assert.equal(state.hasItem, true);
  assert.deepEqual(state.worm[2], state.level.goal);
  assert.equal(state.status, 'playing');
});

test('any segment can collect the item', () => {
  // The Worm drops, and its tail lands on the item.
  const { state, events } = play(map(
    '..S...',
    '###...',
    '......',
    '...I..',
    '######',
    '.....G',
  ), 'DDD');
  assert.deepEqual(state.worm[2], state.level.item);
  assert.equal(state.hasItem, true);
  assert.equal(events.at(-1).type, 'collected');
});

test('falling past the item does not collect it', () => {
  const { state } = play(map(
    '..S...',
    '###...',
    '...I..',
    '......',
    '######',
    '.....G',
  ), 'DDD');
  assert.equal(state.worm[0].y, 2);
  assert.equal(state.hasItem, false);
});

// ---------- Undo and restart ----------

test('undo restores the Worm, crates and item exactly, all the way back', () => {
  const game = createGame(LEVELS[0]);
  const snapshots = [];
  for (const key of LEVEL_1_SOLUTION) {
    const { level, ...changing } = game.state; // the level itself never changes
    snapshots.push({ level, ...structuredClone(changing) });
    game.move(KEYS[key]);
  }
  assert.equal(game.state.status, 'won');
  assert.equal(game.undoCount, 16);

  while (snapshots.length > 0) {
    assert.equal(game.undo(), true);
    assert.deepEqual(game.state, snapshots.pop());
  }
  assert.equal(game.undo(), false, 'nothing left to undo');
});

test('undo brings back a lost crate and a dead Worm', () => {
  const crateGame = createGame(map('..SC..', '####..', 'I....G'));
  crateGame.move('right');
  assert.equal(crateGame.state.crates[0].lost, true);
  crateGame.undo();
  assert.deepEqual(crateGame.state.crates[0], { x: 3, y: 2, lost: false });

  const wormGame = createGame(map('..S^..', '######', 'I....G'));
  wormGame.move('right');
  assert.equal(wormGame.state.status, 'dead');
  wormGame.undo();
  assert.equal(wormGame.state.status, 'playing');
  assert.equal(wormGame.state.deathCause, null);
});

test('moves that change nothing add no undo entry', () => {
  const game = createGame(map(
    '......',
    '......',
    '......',
    '...###',
    '..S###',
    '######',
    'I....G',
  ));
  game.move('right'); // into the wall
  assert.equal(game.undoCount, 0);

  game.move('up');
  game.move('up'); // now standing straight up
  assert.equal(game.undoCount, 2);

  const before = game.state;
  const events = game.move('up'); // too high: it climbs, then slides back
  assert.deepEqual(types(events), ['moved', 'fell']);
  assert.equal(game.state, before);
  assert.equal(game.undoCount, 2);
});

test('restart resets the whole level', () => {
  const game = createGame(LEVELS[0]);
  for (const key of LEVEL_1_SOLUTION) game.move(KEYS[key]);
  game.restart();
  assert.deepEqual(game.state, createState(LEVELS[0]));
  assert.equal(game.undoCount, 0);
});

// ---------- Mistakes in a map ----------

test('a broken map gives a clear error', () => {
  assert.throws(() => map('..S.', '###', 'I..G'), /Row 2 is 3 tiles wide/);
  assert.throws(() => map('..S.', '####', '...G'), /exactly one I/);
  assert.throws(() => map('..S?', '####', 'I..G'), /Unknown symbol/);
  assert.throws(() => map('.S..', '####', 'I..G'), /empty tiles to the left/);
});
