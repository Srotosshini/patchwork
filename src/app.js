// Starts the game and runs it: keys -> rules -> animation -> picture, many times a second.
//
// The game is always on one screen:
//   'title'     the start screen: before Play, and after the ending
//   'playing'   the only one where the Worm listens to keys
//   'paused'
//   'gameover'  a little while after the Worm dies
//   'complete'  a little while after the level is won
//   'film'      the opening story before level 1, and the two ending films, then The End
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
import { loadWoodPictures } from './render/ground.js';
import { createIntro } from './render/intro.js';
import { createLogo } from './render/logo.js';
import { createTitleScene } from './render/titleScene.js';
import { createPortrait, createStillPortrait } from './render/portrait.js';
import { createDebugOverlay } from './render/debug.js';
import { createHints } from './ui/hints.js';
import { createUI } from './ui/ui.js';

const GAME_OVER_DELAY_MS = 900; // time to see what happened before the panel appears
const COMPLETE_DELAY_MS = 500;
const WASH_MS = 900; // how long the light at the end of a film takes to fill the screen (see styles.css)

const GAME_OVER_TEXT = {
  thorns: 'Oops! Tangled up!',
  pit: 'Oops! Too far to fall!',
};

const FRIEND_ORDER = LEVELS.map((level) => level.friend);
const PICTURE_COLORS = ['#f6dd9c', '#cfe0b6', '#b9d6e6', '#f3c9c0', '#fbe3b4', '#b9d6e6']; // behind each friend's picture

// Extras in the address: ?ortho for a completely flat view,
// ?debug for the grid, tile coordinates and the box around each object.
const options = new URLSearchParams(window.location.search);

let screen = 'title';
let levelIndex = 0;
let game;         // the rules side of the current level
let view;         // the picture side of it
let backdrop;     // the room behind it
let titleScene = null; // the room on the start screen, while that's on
let logo = null;       // the 3D name on it (or null without its model: the page shows a flat one)
let film = null;  // the film that's on: intro.js, ending.js or meadow.js
let afterFilm = null; // what to do once the film is over and light has filled the screen
let washedFor = 0; // how long that light has been growing, in ms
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
  play: startIntro,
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
  skip: skipFilm,
  watchEnding() {
    if (screen === 'title' && firstLevelNotDone() === null) startEnding();
  },
  credits: () => setScreen('credits'),
  closeCredits: () => setScreen('title'),
});

const input = createInput(window, {
  onUndo: undo,
  onRestart() {
    if (screen === 'playing' || screen === 'gameover') restartLevel();
  },
  onPause() {
    if (screen === 'playing') setScreen('paused');
    else if (screen === 'paused') setScreen('playing');
    else if (screen === 'film') skipFilm();
  },
});

window.addEventListener('keydown', (event) => {
  if (screen === 'playing' && !event.repeat) hints.keyPressed();
});

// On the start screen the Worm watches the mouse, and everyone reacts to a click.
window.addEventListener('pointermove', (event) => {
  if (screen !== 'title') return;
  titleScene?.pointAt(stage.roomPoint(event.clientX, event.clientY));
  logo?.pointAt(event.clientX, event.clientY);
});
window.addEventListener('pointerdown', (event) => {
  if (screen !== 'title' || event.target.closest('button, .card')) return;
  if (logo?.poke(event.clientX, event.clientY)) return;
  titleScene?.poke(stage.roomPoint(event.clientX, event.clientY));
});

// Clicking the room mustn't take the keyboard away from Play, so Enter still works afterwards.
window.addEventListener('mousedown', (event) => {
  if (screen === 'title' && !event.target.closest('button')) event.preventDefault();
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

// Puts these in the 3D scene, in place of whatever was there.
let onStage = [];

function putOnStage(...roots) {
  for (const root of onStage) stage.scene.remove(root);
  onStage = roots;
  stage.scene.add(...roots);
}

// ---------- Levels ----------

function loadLevel(index) {
  levelIndex = index;
  titleScene = null;
  film = null;
  const level = LEVELS[index];
  game = createGame(level);
  view = createLevelView(level, assets, sound, stage);
  backdrop = createBackdrop(level, assets);
  if (options.has('debug')) {
    debug = createDebugOverlay(level, view.objects);
    view.root.add(debug.root);
  }
  putOnStage(backdrop.root, view.root);
  stage.setView(null);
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

// A small picture of every friend's model, for the friends bar and the level row.
function takeFriendPictures() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 144;
  return Object.fromEntries(LEVELS.map(({ friend, itemName }, i) => {
    stage.drawPortrait(createStillPortrait(assets, friend, PICTURE_COLORS[i % PICTURE_COLORS.length]), canvas);
    return [friend, { url: canvas.toDataURL(), name: itemName }];
  }));
}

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
  film = null;
  titleScene = createTitleScene(assets, sound, progress.friends);
  backdrop = createBackdrop(titleScene.size, assets);
  putOnStage(backdrop.root, titleScene.root);
  if (logo) {
    stage.scene.add(logo.root);
    onStage.push(logo.root);
    logo.wave();
  }
  stage.setLevelSize(titleScene.size.width, titleScene.size.height);
  stage.setView(titleScene.view);
  ui.setTitle({ friends: FRIEND_ORDER, done: progress.levelsDone, continueAt: firstLevelNotDone() });
  setScreen('title');
}

// ---------- The films ----------

// Shows a film. When it's over, light fills the screen and then next() is called.
// Without a next, it stays on and shows The End.
function startFilm(newFilm, next = null) {
  titleScene = null;
  film = newFilm;
  afterFilm = next;
  washedFor = 0;
  if (film.windowCentre) { // indoors
    backdrop = createBackdrop(film.size, assets, { windowCentre: film.windowCentre });
    putOnStage(backdrop.root, film.root);
  } else {
    putOnStage(film.root);
  }
  stage.setLevelSize(film.size.width, film.size.height);
  stage.setView(film.view);
  setScreen('film');
}

function startIntro() {
  startFilm(createIntro(assets, sound), () => startLevel(0));
}

function startEnding() {
  startFilm(createEnding(assets, sound), goOutdoors);
}

// Out of the window: the room is taken away and the meadow put in its place.
function goOutdoors() {
  startFilm(createMeadow(assets, sound));
  ui.setOutdoors(true);
}

function updateFilm(ms, now) {
  film.update(ms, now);
  stage.setView(film.view);
  ui.setDim(film.isDim ?? false);
  if (!film.isDone) {
    ui.setCaption(film.caption);
  } else if (afterFilm) {
    if (washedFor === 0) ui.washWithLight();
    washedFor += ms;
    if (washedFor >= WASH_MS) afterFilm();
  } else {
    ui.showTheEnd();
  }
}

// The opening story skips to level 1, and the ending skips to the last cheer and The End.
function skipFilm() {
  if (!film || (!afterFilm && film.isDone)) return;
  ui.setDim(false);
  if (afterFilm && afterFilm !== goOutdoors) {
    afterFilm();
    return;
  }
  if (afterFilm) goOutdoors();
  ui.fadeIn();
  film.skip();
}

function backToTitle() {
  if (!film) return;
  ui.setOutdoors(false);
  ui.fadeIn();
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

  if (film) {
    updateFilm(ms, now);
  } else if (titleScene) {
    titleScene.update(ms, now);
    logo?.update(ms, now, ui.logoSpots(), stage.roomPoint);
  } else {
    if (screen === 'playing') updatePlaying(ms, now);
    // The room keeps living on every screen: breathing, glows, dust and the camera drift.
    view.tick(ms, now);
  }
  backdrop.update(ms, now);
  stage.update(ms, now, titleScene || film ? null : view.focus);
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
const [assets] = await Promise.all([loadAssets(), loadWoodPictures()]);
ui.setFriendPictures(takeFriendPictures());
showFriends();
logo = createLogo(assets, sound);
ui.setReady({ has3DLogo: logo !== null });
showTitle();
requestAnimationFrame(frame);
