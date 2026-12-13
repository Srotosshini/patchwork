// Starts the game and runs it: keys -> rules -> animation -> picture, many times a second.
//
// The game is always on one screen:
//   'title'     before Play, and after the ending
//   'playing'   the only one where the Worm listens to keys
//   'paused'
//   'gameover'  a little while after the Worm dies
//   'complete'  a little while after the level is won
//   'ending'    the two films after the last level, then The End and the thank you
//   'credits'   opened from the title

import { LEVELS } from './game/levels.js';
import { createGame } from './game/state.js';
import { createInput } from './input.js';
import { loadProgress, saveProgress } from './progress.js';
import { createSound } from './sound.js';
import { createStage } from './render/scene.js';
import { loadAssets } from './render/assets.js';
import { createLevelView } from './render/levelView.js';
import { createBackdrop } from './render/backdrop.js';
import { createEnding } from './render/ending.js';
import { createMeadow } from './render/meadow.js';
import { createPortrait } from './render/portrait.js';
import { createDebugOverlay } from './render/debug.js';
import { createHints } from './ui/hints.js';
import { createUI } from './ui/ui.js';

const GAME_OVER_DELAY_MS = 900; // time to see what happened before the panel appears
const COMPLETE_DELAY_MS = 500;
const WASH_MS = 900; // how long the light between the two ending films takes to fill the screen (see styles.css)

const GAME_OVER_TEXT = {
  thorns: 'Oops! Tangled up!',
  pit: 'Oops! Too far to fall!',
};

const FRIEND_ORDER = LEVELS.map((level) => level.friend);

// Extras in the address: ?ortho for a completely flat view,
// ?debug for the grid, tile coordinates and the box around each object.
const options = new URLSearchParams(window.location.search);

let screen = 'title';
let levelIndex = 0;
let game;         // the rules side of the current level
let view;         // the picture side of it
let backdrop;     // the room behind it
let ending = null; // the film that's on after the last level: first ending.js, then meadow.js
let washedFor = 0; // how long the light between the two films has been growing, in ms
let portrait = null; // the new friend dancing on the win card
let debug = null; // the ?debug overlay
let endedFor = 0; // how long ago the level was won or lost, in ms

const progress = loadProgress(); // levels done, friends awake, sound on or off
// Saved progress might come from an older version of the game, or be edited by hand:
// keep only levels and friends that exist.
progress.levelsDone = [...new Set(progress.levelsDone)].filter((i) => i >= 0 && i < LEVELS.length);
progress.friends = [...new Set(progress.friends)].filter((friend) => FRIEND_ORDER.includes(friend));
const sound = createSound({ muted: progress.muted, music: progress.music });
const canvas = document.getElementById('game');
let stage;
try {
  stage = createStage(canvas, { ortho: options.has('ortho') });
} catch (error) {
  window.showProblem?.('Patchwork needs 3D graphics (WebGL), and this browser or computer has them '
    + 'switched off. Try another browser, or turn on "hardware acceleration" in its settings.');
  throw error;
}

// The graphics card can drop the game's pictures (a driver update, too many tabs, waking from
// sleep). Pause the level so nothing happens unseen, and offer a reload: progress is saved.
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  if (screen === 'playing') setScreen('paused');
  window.showProblem?.('The graphics stopped working for a moment. Reload the page to carry on: '
    + 'your finished levels are saved.');
});
const hints = createHints();

const ui = createUI({
  play: () => startLevel(0),
  continue() {
    const index = firstLevelNotDone();
    if (index !== null) startLevel(index);
  },
  level({ level }) {
    const index = Number(level);
    if (isLevelOpen(index)) startLevel(index);
  },
  pause() {
    if (screen === 'playing') setScreen('paused');
  },
  resume() {
    if (screen === 'paused') setScreen('playing');
  },
  restart: restartLevel,
  next() {
    if (screen !== 'complete') return;
    if (levelIndex + 1 < LEVELS.length) startLevel(levelIndex + 1);
    else startEnding();
  },
  mute() {
    sound.setMuted(!sound.muted);
    progress.muted = sound.muted;
    saveProgress(progress);
    ui.setMuted(sound.muted);
  },
  music() {
    sound.setMusic(!sound.music);
    progress.music = sound.music;
    saveProgress(progress);
    ui.setMusic(sound.music);
  },
  title: backToTitle,
  skip: skipEnding,
  watchEnding() {
    if (screen === 'title' && firstLevelNotDone() === null) startEnding();
  },
  credits: () => setScreen('credits'),
  closeCredits: showTitle,
});

const input = createInput(window, {
  onUndo: undo,
  onRestart() {
    if (screen === 'playing' || screen === 'gameover') restartLevel();
  },
  onPause() {
    if (screen === 'playing') setScreen('paused');
    else if (screen === 'paused') setScreen('playing');
    else if (screen === 'ending') skipEnding();
  },
});

window.addEventListener('keydown', (event) => {
  if (screen === 'playing' && !event.repeat) hints.keyPressed();
});

// Switching to another tab or app pauses the level, so the Worm is never left mid-puzzle unseen.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'playing') setScreen('paused');
});

function setScreen(name) {
  screen = name;
  input.setEnabled(name === 'playing');
  ui.showScreen(name);
}

// ---------- Levels ----------

function loadLevel(index) {
  if (view) stage.scene.remove(view.root, backdrop.root);
  levelIndex = index;
  const level = LEVELS[index];
  game = createGame(level);
  view = createLevelView(level, assets, sound, stage);
  backdrop = createBackdrop(level, assets);
  if (options.has('debug')) {
    debug = createDebugOverlay(level, view.objects);
    view.root.add(debug.root);
  }
  stage.scene.add(backdrop.root, view.root);
  stage.setLevelSize(level.width, level.height);
  hints.clear();
  showNow();
}

function startLevel(index) {
  loadLevel(index);
  setScreen('playing');
  ui.showLevelBanner(index + 1, LEVELS[index].itemName);
}

// Back to the very start of the level: Worm, crates, item, undo history and panels.
function restartLevel() {
  ui.fadeIn(); // a quick soft blink hides everything jumping back
  game.restart();
  showNow();
  setScreen('playing');
}

function undo() {
  if (game.state.status === 'won' || !game.undo()) return;
  input.clear();
  showNow();
  view.rewind();
  sound.play('undo');
}

// Shows the current state at once, without animation.
function showNow() {
  endedFor = 0;
  view.show(game.state);
  updateCards();
}

function updateCards() {
  const { level, hasItem, crates } = game.state;
  ui.setObjective(hasItem
    ? `Bring the ${level.itemName} to the Creation Spot.`
    : `Find the ${level.itemName} and bring it to the Creation Spot.`);
  ui.setHint(crates.some((crate) => crate.lost) ? 'Press Z to undo.' : hints.text);
}

// One small slice of playing time.
function updatePlaying(ms, now) {
  hints.update(ms);
  const spare = view.update(ms);
  if (view.isBusy) return;

  if (game.state.status !== 'playing') {
    endedFor += ms;
    if (game.state.status === 'won' && endedFor >= COMPLETE_DELAY_MS) completeLevel();
    if (game.state.status === 'dead' && endedFor >= GAME_OVER_DELAY_MS) {
      ui.setGameOverText(GAME_OVER_TEXT[game.state.deathCause]);
      setScreen('gameover');
    }
    return;
  }

  updateCards();

  const direction = input.next(now);
  if (direction) {
    const before = game.state;
    const events = game.move(direction);
    view.play(before, game.state, events, spare);
  } else {
    hints.choose(game.state);
  }
}

function completeLevel() {
  const { friend, itemName } = game.state.level;
  if (!progress.levelsDone.includes(levelIndex)) progress.levelsDone.push(levelIndex);
  if (!progress.friends.includes(friend)) progress.friends.push(friend);
  saveProgress(progress);
  showFriends();
  portrait = createPortrait(assets, friend);
  ui.setNewFriend({ name: itemName, awake: progress.friends.length, total: FRIEND_ORDER.length, isLastLevel: levelIndex + 1 === LEVELS.length });
  setScreen('complete');
  sound.play('celebrate');
}

// ---------- Progress and the title ----------

// The friends bar, in level order.
function showFriends() {
  ui.setFriends(FRIEND_ORDER.filter((friend) => progress.friends.includes(friend)));
}

// Level 1 is always open; any other level once the one before it is done.
function isLevelOpen(index) {
  return Number.isInteger(index) && index >= 0 && index < LEVELS.length
    && (index === 0 || progress.levelsDone.includes(index - 1));
}

// Where Continue goes: the first level not done yet, or null when they all are.
function firstLevelNotDone() {
  const index = LEVELS.findIndex((_, i) => !progress.levelsDone.includes(i));
  return index === -1 ? null : index;
}

function showTitle() {
  ui.setTitle({ friends: FRIEND_ORDER, done: progress.levelsDone, continueAt: firstLevelNotDone() });
  setScreen('title');
}

// ---------- The ending ----------

function startEnding() {
  stage.scene.remove(view.root, backdrop.root);
  ending = createEnding(assets, sound);
  washedFor = 0;
  backdrop = createBackdrop(ending.size, assets, { windowCentre: ending.windowCentre });
  stage.scene.add(backdrop.root);
  showFilm();
  setScreen('ending');
}

// Out of the window: the room is taken away and the meadow put in its place.
function goOutdoors() {
  stage.scene.remove(ending.root, backdrop.root);
  ending = createMeadow(assets, sound);
  ui.setOutdoors(true);
  showFilm();
}

function showFilm() {
  stage.scene.add(ending.root);
  stage.setLevelSize(ending.size.width, ending.size.height);
  stage.setView(ending.view);
}

function updateEnding(ms, now) {
  ending.update(ms, now);
  if (!ending.isDone) {
    ui.setCaption(ending.caption);
  } else if (ending.isOutdoors) {
    ui.showTheEnd();
  } else {
    // The room's film is over. Sunlight fills the screen, and when it clears we're outside.
    if (washedFor === 0) ui.washWithLight();
    washedFor += ms;
    if (washedFor >= WASH_MS) goOutdoors();
  }
  stage.setView(ending.view);
}

// Straight to the last cheer, then The End.
function skipEnding() {
  if (!ending || (ending.isOutdoors && ending.isDone)) return;
  if (!ending.isOutdoors) goOutdoors();
  ui.fadeIn();
  ending.skip();
}

function backToTitle() {
  if (!ending) return;
  stage.scene.remove(ending.root);
  ending = null;
  ui.setOutdoors(false);
  ui.fadeIn();
  stage.setView(null);
  loadLevel(0); // the room behind the title; this also takes the ending's backdrop away
  showTitle();
}

// ---------- Every frame ----------

let lastTime = performance.now();

function frame(now) {
  try {
    update(now);
  } catch (error) {
    // Stop here rather than repeat the same error many times a second.
    console.error(error);
    window.showProblem?.('Something went wrong and the game stopped. Reload the page to carry on: '
      + 'your finished levels are saved.');
    return;
  }
  requestAnimationFrame(frame);
}

function update(now) {
  // After a hiccup (like switching tabs), carry on instead of jumping ahead.
  const ms = Math.min(Math.max(now - lastTime, 0), 50);
  lastTime = now;

  if (screen === 'ending') {
    updateEnding(ms, now);
  } else {
    if (screen === 'playing') updatePlaying(ms, now);
    // The room keeps living on every screen: breathing, glows, dust and the camera drift.
    view.tick(ms, now);
  }
  backdrop.update(ms, now);
  stage.update(ms, now, screen === 'title' || screen === 'ending' ? null : view.focus);
  if (screen === 'complete') {
    portrait.update(ms, now);
    stage.drawPortrait(portrait, ui.portraitCanvas);
  }
  debug?.update();
  stage.render();
}

// The title shows straight away. Play can be pressed once the models have loaded.
setScreen('title');
ui.setMuted(sound.muted);
ui.setMusic(sound.music);
showFriends();
const assets = await loadAssets();
loadLevel(0);
ui.setReady();
showTitle();
requestAnimationFrame(frame);
