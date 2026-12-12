// Starts the game and runs it: keys -> rules -> animation -> picture, many times a second.
//
// The game is always on one screen:
//   'title'     before Play, and after the ending
//   'playing'   the only one where the Worm listens to keys
//   'paused'
//   'gameover'  a little while after the Worm dies
//   'complete'  a little while after the level is won
//   'ending'    the film after the last level, then its card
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
import { createDebugOverlay } from './render/debug.js';
import { createHints } from './ui/hints.js';
import { createUI } from './ui/ui.js';

const GAME_OVER_DELAY_MS = 900; // time to see what happened before the panel appears
const COMPLETE_DELAY_MS = 500;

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
let ending = null; // the film after the last level, while it's on
let debug = null; // the ?debug overlay
let endedFor = 0; // how long ago the level was won or lost, in ms

const progress = loadProgress(); // levels done, friends awake, sound on or off
const sound = createSound({ muted: progress.muted });
const stage = createStage(document.getElementById('game'), { ortho: options.has('ortho') });
const hints = createHints();

const ui = createUI({
  play: () => startLevel(0),
  continue: () => startLevel(firstLevelNotDone()),
  level: ({ level }) => startLevel(Number(level)),
  pause: () => setScreen('paused'),
  resume: () => setScreen('playing'),
  restart: restartLevel,
  next() {
    if (levelIndex + 1 < LEVELS.length) startLevel(levelIndex + 1);
    else startEnding();
  },
  mute() {
    sound.setMuted(!sound.muted);
    progress.muted = sound.muted;
    saveProgress(progress);
    ui.setMuted(sound.muted);
  },
  title: backToTitle,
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
  },
});

window.addEventListener('keydown', (event) => {
  if (screen === 'playing' && !event.repeat) hints.keyPressed();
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
  view = createLevelView(level, assets, sound);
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
}

// Back to the very start of the level: Worm, crates, item, undo history and panels.
function restartLevel() {
  game.restart();
  showNow();
  setScreen('playing');
}

function undo() {
  if (game.state.status === 'won' || !game.undo()) return;
  input.clear();
  showNow();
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
  const { friend } = game.state.level;
  if (!progress.levelsDone.includes(levelIndex)) progress.levelsDone.push(levelIndex);
  if (!progress.friends.includes(friend)) progress.friends.push(friend);
  saveProgress(progress);
  showFriends();
  ui.setNewFriend(friend, levelIndex + 1 === LEVELS.length);
  setScreen('complete');
}

// ---------- Progress and the title ----------

// The friends bar, in level order.
function showFriends() {
  ui.setFriends(FRIEND_ORDER.filter((friend) => progress.friends.includes(friend)));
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
  backdrop = createBackdrop(ending.size, assets, { windowCentre: ending.windowCentre });
  stage.scene.add(backdrop.root, ending.root);
  stage.setLevelSize(ending.size.width, ending.size.height);
  stage.setView(ending.view);
  setScreen('ending');
}

function updateEnding(ms, now) {
  const wasDone = ending.isDone;
  ending.update(ms, now);
  stage.setView(ending.view);
  if (ending.isDone && !wasDone) ui.showEndingCard(FRIEND_ORDER);
}

function backToTitle() {
  stage.scene.remove(ending.root);
  ending = null;
  stage.setView(null);
  loadLevel(0); // the room behind the title; this also takes the ending's backdrop away
  showTitle();
}

// ---------- Every frame ----------

let lastTime = performance.now();

function frame(now) {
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
  debug?.update();
  stage.render();
  requestAnimationFrame(frame);
}

// The title shows straight away. Play can be pressed once the models have loaded.
setScreen('title');
ui.setMuted(sound.muted);
showFriends();
const assets = await loadAssets();
loadLevel(0);
ui.setReady();
showTitle();
requestAnimationFrame(frame);
