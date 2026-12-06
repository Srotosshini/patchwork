// Draws one level and animates its moves. It only shows what the rules decided:
// nothing in here changes the game.

import * as THREE from 'three';
import { tileAt } from '../game/rules.js';

const STEP_MS = 110;         // how long one step takes
const GRAVITY = 70;          // how fast falling speeds up, in tiles per second per second
const OUT_OF_WORLD_DROP = 5; // how much further something falls when it leaves the level

const TAIL_SCALE = 0.9;
const CARRIED_SCALE = 0.45;
const CARRIED_HEIGHT = 0.85; // how far the carried item floats above the middle of the head

// "assets" comes from loadAssets() in assets.js.
export function createLevelView(level, assets) {
  const root = new THREE.Group();

  const addAt = (object, { x, y }) => {
    object.position.set(x, y, 0);
    root.add(object);
    return object;
  };

  // Things that never move.
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const tile = tileAt(level, x, y);
      if (tile === '#') addAt(assets.create('platform_block'), { x, y });
      if (tile === '^') addAt(assets.create('thorns'), { x, y });
    }
  }
  addAt(assets.create('creation_spot'), level.goal);

  // Things that do.
  const item = addAt(assets.create(`friend_${level.friend}_object`), level.item);
  const crates = level.crates.map((place) => addAt(assets.create('crate'), place));
  const worm = [assets.create('worm_head'), assets.create('worm_body'), assets.create('worm_body')]; // head first
  worm[2].scale.setScalar(TAIL_SCALE);
  root.add(...worm);

  let isCarried = false;
  let animation = null; // the move being shown right now, or null

  // Puts everything exactly where the state says, with no animation.
  function show(state) {
    animation = null;
    const fellInPit = state.deathCause === 'pit';
    worm.forEach((segment, i) => {
      segment.position.set(state.worm[i].x, state.worm[i].y, 0);
      segment.visible = !fellInPit;
    });
    crates.forEach((crate, i) => {
      crate.position.set(state.crates[i].x, state.crates[i].y, 0);
      crate.visible = !state.crates[i].lost;
    });
    isCarried = state.hasItem;
    item.visible = !(isCarried && fellInPit);
    placeItem();
  }

  function placeItem() {
    item.scale.setScalar(isCarried ? CARRIED_SCALE : 1);
    if (isCarried) {
      item.position.set(worm[0].position.x, worm[0].position.y + CARRIED_HEIGHT, 0);
    } else {
      item.position.set(level.item.x, level.item.y, 0);
    }
  }

  // Starts showing a move: first everyone steps sideways or up, then whatever isn't held up falls.
  // "spare" is time left over from the previous move, so that walking stays smooth.
  function play(before, after, events, spare = 0) {
    if (!events.some((event) => event.type === 'moved')) return; // blocked: nothing to show

    const fallOf = (who, crate) => events.find(
      (event) => event.type === 'fell' && event.who === who && event.crate === crate,
    )?.distance ?? 0;

    const tracks = [];
    const addTrack = (object, from, end, fall, leavesWorld) => tracks.push({
      object,
      from,
      to: { x: end.x, y: end.y + fall }, // where the step ends, before falling
      fall: fall + (leavesWorld ? OUT_OF_WORLD_DROP : 0),
    });

    worm.forEach((segment, i) => {
      addTrack(segment, before.worm[i], after.worm[i], fallOf('worm'), after.deathCause === 'pit');
    });
    crates.forEach((crate, i) => {
      if (before.crates[i].lost) return;
      addTrack(crate, before.crates[i], after.crates[i], fallOf('crate', i), after.crates[i].lost);
    });

    const longestFall = Math.max(...tracks.map((track) => track.fall));
    const fallMs = 1000 * Math.sqrt((2 * longestFall) / GRAVITY);
    animation = { after, tracks, time: 0, duration: STEP_MS + fallMs };
    update(spare);
  }

  // Moves the animation forward. Returns the time that was left over, if it finished.
  function update(ms) {
    if (!animation) return 0;
    animation.time += ms;

    if (animation.time >= animation.duration) {
      const leftOver = animation.time - animation.duration;
      show(animation.after);
      return leftOver;
    }

    const stepPart = Math.min(animation.time / STEP_MS, 1);
    const fallSeconds = Math.max(animation.time - STEP_MS, 0) / 1000;
    const fallen = 0.5 * GRAVITY * fallSeconds ** 2;
    for (const { object, from, to, fall } of animation.tracks) {
      object.position.x = THREE.MathUtils.lerp(from.x, to.x, stepPart);
      object.position.y = THREE.MathUtils.lerp(from.y, to.y, stepPart) - Math.min(fallen, fall);
    }
    placeItem();
    return 0;
  }

  return {
    root,
    show,
    play,
    update,
    get isBusy() {
      return animation !== null;
    },
  };
}
