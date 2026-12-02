// Starts the game. For now it only shows an empty scene with a grid the size of Level 1.
// Drawing and playing the level comes in Stage 2.

import { LEVELS } from './game/levels.js';
import { createStage, createDebugGrid } from './render/scene.js';

// Add ?ortho to the address for a completely flat view.
const options = new URLSearchParams(window.location.search);
const level = LEVELS[0];

const stage = createStage(document.getElementById('game'), { ortho: options.has('ortho') });
stage.setLevelSize(level.width, level.height);
stage.scene.add(createDebugGrid(level.width, level.height));

function frame() {
  stage.render();
  requestAnimationFrame(frame);
}
frame();
