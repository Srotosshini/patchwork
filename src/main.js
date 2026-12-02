// Starts the game and runs it: keys -> rules -> animation -> picture, many times a second.

import { LEVELS } from './game/levels.js';
import { createGame } from './game/state.js';
import { createInput } from './input.js';
import { createStage, createDebugGrid } from './render/scene.js';
import { createLevelView } from './render/levelView.js';

// Extras in the address: ?ortho for a completely flat view, ?debug to show the grid.
const options = new URLSearchParams(window.location.search);
const level = LEVELS[0];
const game = createGame(level);

const stage = createStage(document.getElementById('game'), { ortho: options.has('ortho') });
stage.setLevelSize(level.width, level.height);
if (options.has('debug')) stage.scene.add(createDebugGrid(level.width, level.height));

const view = createLevelView(level);
stage.scene.add(view.root);
view.show(game.state);

const input = createInput(window, {
  onUndo() {
    if (!game.undo()) return;
    input.clear();
    view.show(game.state);
  },
  onRestart() {
    game.restart();
    input.clear();
    view.show(game.state);
  },
});

// A plain message for now. The real panels come in Stage 3.
const message = document.getElementById('message');

function messageFor(state) {
  if (state.status === 'won') return 'You did it! Press R to play again.';
  if (state.deathCause === 'thorns') return 'Oops! Tangled up! Press Z to undo or R to restart.';
  if (state.deathCause === 'pit') return 'Oops! Too far to fall! Press Z to undo or R to restart.';
  if (state.crates.some((crate) => crate.lost)) return 'Press Z to undo.';
  return '';
}

let lastTime = performance.now();

function frame(now) {
  // After a hiccup (like switching tabs), carry on instead of jumping ahead.
  const ms = Math.min(Math.max(now - lastTime, 0), 50);
  lastTime = now;

  const spare = view.update(ms);
  if (!view.isBusy) {
    const direction = input.next(now);
    if (direction) {
      const before = game.state;
      const events = game.move(direction);
      view.play(before, game.state, events, spare);
    }
  }
  if (!view.isBusy) message.textContent = messageFor(game.state);

  stage.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
