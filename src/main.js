// Starts the game. For now (Stage 0) it only shows an empty scene with a debug grid.

import { createStage, createDebugGrid } from './render/scene.js';

// Level 1 is 19 tiles wide and 11 tiles high.
const WIDTH = 19;
const HEIGHT = 11;

// Add ?ortho to the address for a completely flat view.
const options = new URLSearchParams(window.location.search);

const stage = createStage(document.getElementById('game'), { ortho: options.has('ortho') });
stage.setLevelSize(WIDTH, HEIGHT);
stage.scene.add(createDebugGrid(WIDTH, HEIGHT));

function frame() {
  stage.render();
  requestAnimationFrame(frame);
}
frame();
