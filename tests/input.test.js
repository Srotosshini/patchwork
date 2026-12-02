// Checks how key presses become moves (rule 12 in the brief).

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInput } from '../src/input.js';

// A pretend keyboard, so no browser is needed.
function setUp() {
  const target = new EventTarget();
  const calls = [];
  const input = createInput(target, {
    onUndo: () => calls.push('undo'),
    onRestart: () => calls.push('restart'),
    onPause: () => calls.push('pause'),
  });
  input.setEnabled(true);
  const send = (type, code, extra) => {
    const event = Object.assign(new Event(type, { cancelable: true }), { code, ...extra });
    target.dispatchEvent(event);
    return event;
  };
  return {
    input,
    calls,
    down: (code, extra) => send('keydown', code, extra),
    up: (code) => send('keyup', code),
    blur: () => send('blur'),
  };
}

test('a tap is one move, even if the key is released before it is played', () => {
  const { input, down, up } = setUp();
  const { timeStamp } = down('KeyD');
  up('KeyD');
  assert.equal(input.next(timeStamp + 100), 'right');
  assert.equal(input.next(timeStamp + 1000), null);
});

test('two quick taps are both played, in order, and any more are ignored', () => {
  const { input, down, up } = setUp();
  for (const code of ['KeyW', 'KeyD', 'KeyA']) {
    down(code);
    up(code);
  }
  assert.equal(input.next(0), 'up');
  assert.equal(input.next(0), 'right');
  assert.equal(input.next(0), null);
});

test('WASD and the arrow keys do the same', () => {
  const { input, down, up } = setUp();
  const pairs = { KeyW: 'up', ArrowUp: 'up', KeyA: 'left', ArrowLeft: 'left', KeyS: 'down', ArrowDown: 'down', KeyD: 'right', ArrowRight: 'right' };
  for (const [code, direction] of Object.entries(pairs)) {
    down(code);
    up(code);
    assert.equal(input.next(0), direction);
  }
});

test('holding a key repeats it, but only after a short pause', () => {
  const { input, down, up } = setUp();
  const { timeStamp } = down('KeyD');
  assert.equal(input.next(timeStamp), 'right');
  assert.equal(input.next(timeStamp + 110), null, 'a slow tap must not count twice');
  assert.equal(input.next(timeStamp + 250), 'right');
  assert.equal(input.next(timeStamp + 360), 'right');
  up('KeyD');
  assert.equal(input.next(timeStamp + 470), null);
});

test('the newest held key wins, and the older one takes over when it is released', () => {
  const { input, down, up } = setUp();
  down('KeyD');
  const { timeStamp } = down('KeyW');
  input.next(timeStamp); // each press is first played once, as a tap
  input.next(timeStamp);
  assert.equal(input.next(timeStamp + 500), 'up');
  up('KeyW');
  assert.equal(input.next(timeStamp + 600), 'right');
});

test('losing focus or clearing lets go of every key', () => {
  for (const letGo of ['blur', 'clear']) {
    const keyboard = setUp();
    const { timeStamp } = keyboard.down('KeyD');
    if (letGo === 'blur') keyboard.blur();
    else keyboard.input.clear();
    assert.equal(keyboard.input.next(timeStamp + 1000), null);
  }
});

test('Z undoes and repeats when held, R restarts once', () => {
  const { calls, down } = setUp();
  down('KeyZ');
  down('KeyZ', { repeat: true });
  down('KeyR');
  down('KeyR', { repeat: true });
  assert.deepEqual(calls, ['undo', 'undo', 'restart']);
});

test('while a panel is showing, moves and undo are ignored and not remembered', () => {
  const { input, calls, down } = setUp();
  input.setEnabled(false);
  down('KeyD');
  down('KeyZ');
  input.setEnabled(true);
  assert.equal(input.next(10000), null);
  assert.deepEqual(calls, []);

  // R and Esc still reach the game, which decides what they do on each panel.
  input.setEnabled(false);
  down('KeyR');
  down('Escape');
  assert.deepEqual(calls, ['restart', 'pause']);
});

test('browser shortcuts such as Ctrl+R are left alone', () => {
  const { input, calls, down } = setUp();
  down('KeyR', { ctrlKey: true });
  down('KeyD', { ctrlKey: true });
  assert.deepEqual(calls, []);
  assert.equal(input.next(0), null);
});
