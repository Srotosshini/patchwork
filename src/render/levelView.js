// Draws one level and animates its moves. It only shows what the rules decided:
// nothing in here changes the game.
//
//   update(ms)     plays the current move (and the awakening at the end). Only while playing.
//   tick(ms, now)  everything that just lives: breathing, glows, swaying, dust. Every frame.

import * as THREE from 'three';
import { tileAt } from '../game/rules.js';
import { createWorm } from './worm.js';
import { createGlow, createParticles } from './effects.js';
import { makeMover, ownMaterials, setOpacity, landingSpring, easeOut, easeInOut } from './movers.js';

const STEP_MS = 110;         // how long one step takes
const SEGMENT_LAG = 0.12;    // each segment starts its step this much (of a step) after the one in front
const GRAVITY = 70;          // how fast falling speeds up, in tiles per second per second
const OUT_OF_WORLD_DROP = 5; // how much further something falls when it leaves the level

const CARRIED_SCALE = 0.45;
const CARRIED_HEIGHT = 0.85; // how far the carried item floats above the middle of the head
const PICKUP_MS = 320;

// The awakening, in ms from its start.
const AWAKE = { grow: 300, squash: 480, land: 1000, end: 1350 };

const MOSS = '#7f9a5c';

// "assets" comes from loadAssets() in assets.js, and "sound" (with play(name)) from sound.js.
// "camera" shakes and zooms for big moments (the stage from scene.js does that).
export function createLevelView(level, assets, sound = { play() {} }, camera = { shake() {}, punch() {} }) {
  const root = new THREE.Group();
  const objects = []; // every model, for the ?debug boxes
  const particles = createParticles();
  root.add(particles.root);

  const addAt = (object, { x, y }) => {
    object.position.set(x, y, 0);
    root.add(object);
    return object;
  };

  // Things that never move. Ground with open air above gets a soft moss top, so the surfaces
  // you can walk on read clearly.
  const thorns = [];
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const tile = tileAt(level, x, y);
      if (tile === '#') {
        objects.push(addAt(assets.create('platform_block'), { x, y }));
        if (y === level.height - 1 || tileAt(level, x, y + 1) !== '#') {
          const moss = new THREE.Mesh(
            new THREE.BoxGeometry(1.02, 0.1, 1.02),
            new THREE.MeshStandardMaterial({ color: MOSS, roughness: 1 }),
          );
          moss.receiveShadow = true;
          addAt(moss, { x, y: y + 0.48 });
        }
      }
      if (tile === '^') {
        // Swaying from its base, not its middle.
        const model = assets.create('thorns');
        const sway = new THREE.Group();
        model.position.y = 0.5;
        sway.add(model);
        addAt(sway, { x, y: y - 0.5 });
        thorns.push(sway);
        objects.push(model);
      }
    }
  }

  // The Creation Spot, with a warm glow and a little light of its own.
  objects.push(addAt(assets.create('creation_spot'), level.goal));
  const spotGlow = addAt(createGlow('#ffcf7a', 2.4, 0.5), { x: level.goal.x, y: level.goal.y + 0.4 });
  spotGlow.position.z = -0.45;
  const spotLight = new THREE.PointLight('#ffc874', 1.5, 4, 1.5);
  spotLight.position.set(level.goal.x, level.goal.y + 0.4, 1.6);
  root.add(spotLight);

  // Things that move.
  const itemModel = assets.create(`friend_${level.friend}_object`);
  ownMaterials(itemModel);
  const item = makeMover(itemModel);
  const itemGlow = createGlow('#ffe09a', 1.5, 0.4);
  itemGlow.position.z = -0.4;
  item.holder.add(itemGlow);
  root.add(item.holder);
  objects.push(itemModel);

  const friend = makeMover(assets.create(`friend_${level.friend}_alive`));
  root.add(friend.holder);

  const crates = level.crates.map((place) => {
    const crate = makeMover(assets.create('crate'));
    addAt(crate.holder, place);
    objects.push(crate.model);
    return crate;
  });
  const crateLandAge = crates.map(() => null);

  const worm = createWorm(assets);
  root.add(...worm.holders);
  objects.push(...worm.models);

  let state = null;       // the state being shown (at the end of the current move)
  let animation = null;   // the move being shown right now, or null
  let pickupAge = null;   // ms since the item was picked up, or null
  let pickupFrom = null;
  let awakeAge = null;    // ms since the awakening started, or null
  let awakeFrom = null;
  let sparkleMs = 0;      // counts towards the next glint or spark

  // Puts everything exactly where the state says, at once, and stops every effect.
  // Used when a level starts, and for undo and restart.
  function show(newState) {
    animation = null;
    pickupAge = null;
    awakeAge = null;
    particles.clear();
    worm.reset();
    crates.forEach((crate, i) => {
      crateLandAge[i] = null;
      crate.spin.rotation.set(0, 0, 0);
    });
    item.holder.visible = true;
    item.spin.position.set(0, 0, 0);
    item.squash.scale.set(1, 1, 1);
    setOpacity(itemModel, 1);
    friend.holder.visible = false;
    place(newState);
  }

  // Moves everything to where a state says, without touching the effects.
  function place(newState) {
    state = newState;
    const fellInPit = state.deathCause === 'pit';
    worm.holders.forEach((holder, i) => {
      holder.position.set(state.worm[i].x, state.worm[i].y, 0);
      holder.visible = !fellInPit;
    });
    crates.forEach((crate, i) => {
      crate.holder.position.set(state.crates[i].x, state.crates[i].y, 0);
      crate.holder.visible = !state.crates[i].lost;
    });
    if (state.hasItem && fellInPit) item.holder.visible = false;
  }

  // Starts showing a move: first everyone steps sideways or up, then whatever isn't held up falls.
  // "spare" is time left over from the previous move, so that walking stays smooth.
  function play(before, after, events, spare = 0) {
    if (!events.some((event) => event.type === 'moved')) return; // blocked: nothing to show
    const pushed = events.some((event) => event.type === 'pushed');
    sound.play(pushed ? 'push' : 'step');

    const fallOf = (who, crate) => events.find(
      (event) => event.type === 'fell' && event.who === who && event.crate === crate,
    )?.distance ?? 0;

    const tracks = [];
    const addTrack = (mover, from, end, fall, leavesWorld, extra) => {
      const total = fall + (leavesWorld ? OUT_OF_WORLD_DROP : 0);
      tracks.push({
        mover,
        from,
        to: { x: end.x, y: end.y + fall }, // where the step ends, before falling
        fall: total,
        landAt: fall > 0 && !leavesWorld ? STEP_MS + 1000 * Math.sqrt((2 * fall) / GRAVITY) : null,
        landed: false,
        ...extra,
      });
    };

    worm.holders.forEach((holder, i) => {
      addTrack({ holder }, before.worm[i], after.worm[i], fallOf('worm'), after.deathCause === 'pit', { segment: i });
    });
    crates.forEach((crate, i) => {
      if (before.crates[i].lost) return;
      const pushed = before.crates[i].x !== after.crates[i].x;
      if (pushed) {
        const side = Math.sign(before.crates[i].x - after.crates[i].x); // dust flies out behind
        particles.scrape(before.crates[i].x, before.crates[i].y - 0.5, side);
      }
      addTrack(crate, before.crates[i], after.crates[i], fallOf('crate', i), after.crates[i].lost, { crate: i, pushed });
    });

    const head = after.worm[0];
    const back = before.worm[0];
    worm.startMove({ x: Math.sign(head.x - back.x), y: Math.sign(head.y + fallOf('worm') - back.y) });

    const longestFall = Math.max(...tracks.map((track) => track.fall));
    const fallMs = 1000 * Math.sqrt((2 * longestFall) / GRAVITY);
    animation = { after, events, tracks, time: 0, duration: STEP_MS + fallMs, wormLanded: false };
    return update(spare);
  }

  // Moves the animation forward. Returns the time that was left over, if it finished.
  function update(ms) {
    if (awakeAge !== null) {
      updateAwakening(ms);
      return 0;
    }
    if (!animation) return 0;
    animation.time += ms;
    const time = Math.min(animation.time, animation.duration);

    const fallSeconds = Math.max(time - STEP_MS, 0) / 1000;
    const fallen = 0.5 * GRAVITY * fallSeconds ** 2;
    for (const track of animation.tracks) {
      // The head (and a crate it pushes) steps first; the body follows a moment later.
      const lag = (track.segment ?? 0) * SEGMENT_LAG;
      const part = THREE.MathUtils.clamp((time / STEP_MS - lag) / (1 - 2 * SEGMENT_LAG), 0, 1);
      const eased = easeInOut(part);
      track.mover.holder.position.x = THREE.MathUtils.lerp(track.from.x, track.to.x, eased);
      track.mover.holder.position.y = THREE.MathUtils.lerp(track.from.y, track.to.y, eased) - Math.min(fallen, track.fall);

      if (track.segment !== undefined) worm.setStretch(track.segment, Math.sin(Math.PI * part));
      if (track.pushed) track.mover.spin.rotation.z = 0.05 * Math.sin(part * Math.PI * 3) * (1 - part);

      if (track.landAt !== null && !track.landed && time >= track.landAt) {
        track.landed = true;
        landed(track);
      }
    }

    if (animation.time < animation.duration) return 0;

    // The move is over.
    const { after, events } = animation;
    const leftOver = animation.time - animation.duration;
    animation = null;
    [0, 1, 2].forEach((i) => worm.setStretch(i, 0));
    place(after);
    if (events.some((event) => event.type === 'collected')) {
      sound.play('pickup');
      pickupAge = 0;
      pickupFrom = item.holder.position.clone();
      particles.sparkle(pickupFrom.x, pickupFrom.y);
      camera.punch(0.03, 250);
    }
    const died = events.find((event) => event.type === 'died');
    if (died) sound.play('gameover');
    if (died?.cause === 'thorns') {
      worm.die();
      const head = after.worm[0];
      particles.tangle(head.x, head.y);
      camera.shake(0.12);
    }
    if (events.some((event) => event.type === 'won')) {
      awakeAge = 0;
      awakeFrom = { position: item.holder.position.clone(), scale: item.holder.scale.x };
    }
    return leftOver;
  }

  // Something just hit the ground: a squash, a bounce and a puff of dust.
  function landed(track) {
    if (track.segment !== undefined) {
      if (animation.wormLanded) return; // the whole Worm lands at once
      animation.wormLanded = true;
      sound.play('thud');
      worm.land();
      // Bigger falls bump the camera; a one-tile drop doesn't.
      if (track.fall >= 2) camera.shake(Math.min(0.03 * track.fall, 0.15));
      // Dust under each segment that came down on something.
      for (const { x, y } of animation.after.worm) {
        if (isSolidBelow(x, y)) particles.puff(x, y - 0.5);
      }
    } else {
      sound.play('thud');
      if (track.fall >= 2) camera.shake(Math.min(0.025 * track.fall, 0.12));
      crateLandAge[track.crate] = 0;
      const { x, y } = animation.after.crates[track.crate];
      particles.puff(x, y - 0.5);
    }
  }

  function isSolidBelow(x, y) {
    if (tileAt(level, x, y - 1) === '#') return true;
    return animation.after.crates.some((crate) => !crate.lost && crate.x === x && crate.y === y - 1);
  }

  // The item flies into place on the Worm's head, wakes up as a friend, and hops.
  function updateAwakening(ms) {
    awakeAge += ms;
    const head = worm.holders[0].position;
    const seat = new THREE.Vector3(head.x, head.y + 1, 0); // standing on top of the head

    if (awakeAge < AWAKE.squash) {
      const grow = easeOut(Math.min(awakeAge / AWAKE.grow, 1));
      item.holder.position.lerpVectors(awakeFrom.position, seat, grow);
      item.holder.scale.setScalar(THREE.MathUtils.lerp(awakeFrom.scale, 1, grow));
      // Gathering itself up before waking.
      const gather = THREE.MathUtils.clamp((awakeAge - AWAKE.grow) / (AWAKE.squash - AWAKE.grow), 0, 1);
      item.squash.scale.set(1 + 0.2 * gather, 1 - 0.3 * gather, 1 + 0.2 * gather);
    } else if (item.holder.visible) {
      // Wake up!
      item.holder.visible = false;
      friend.holder.visible = true;
      friend.holder.position.copy(seat);
      particles.sparkle(seat.x, seat.y + 0.45, 16);
      particles.confetti(seat.x, seat.y + 0.45);
      camera.punch(0.07, 900);
      sound.play('awaken');
    }

    if (awakeAge >= AWAKE.squash) {
      friend.holder.position.copy(seat);
      const hop = THREE.MathUtils.clamp((awakeAge - AWAKE.squash) / (AWAKE.land - AWAKE.squash), 0, 1);
      if (hop < 1) {
        friend.spin.position.y = 0.7 * Math.sin(Math.PI * hop);
        friend.squash.scale.set(0.9, 1.18, 0.9); // stretched tall while in the air
      } else {
        const landing = landingSpring(awakeAge - AWAKE.land);
        friend.spin.position.y = landing.hop;
        friend.squash.scale.set(landing.wide, landing.tall, landing.wide);
      }
    }

    if (awakeAge >= AWAKE.end) awakeAge = null; // done: the friend stays where it is
  }

  // Everything that just lives, whether a move is playing or not.
  function tick(ms, now) {
    worm.tick(ms, now);
    particles.update(ms);

    thorns.forEach((sway, i) => {
      sway.rotation.z = 0.035 * Math.sin(now / 900 + i * 1.7);
    });

    crates.forEach((crate, i) => {
      if (crateLandAge[i] === null) return;
      crateLandAge[i] += ms;
      const landing = landingSpring(crateLandAge[i]);
      crate.squash.scale.set(landing.wide, 1 - (1 - landing.tall) * 0.5, landing.wide);
    });

    // The Creation Spot glows brighter while the friend wakes up. While the item is being
    // carried it glows a little more and sends up sparks, so you can see where to go.
    const flash = awakeAge === null ? 0 : Math.sin(Math.PI * Math.min(awakeAge / AWAKE.end, 1));
    const calling = state?.hasItem && state.status === 'playing' ? 1 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(now / (calling ? 400 : 700));
    spotGlow.material.opacity = 0.35 + 0.2 * pulse + 0.15 * calling + 0.5 * flash;
    spotGlow.scale.setScalar(2.3 + 0.2 * pulse + 0.4 * calling + 1.2 * flash);
    spotLight.intensity = 1.2 + 0.5 * pulse + 0.6 * calling + 1.5 * flash;

    // Glints trailing the carried item, and sparks rising from the Creation Spot.
    sparkleMs += ms;
    if (sparkleMs >= 90) {
      sparkleMs = 0;
      if (calling && item.holder.visible && worm.opacity > 0.5) {
        particles.glint(item.holder.position.x, item.holder.position.y);
        if (Math.random() < 0.5) particles.rise(level.goal.x, level.goal.y - 0.3);
      }
    }
    itemGlow.material.opacity = (0.3 + 0.2 * Math.sin(now / 550)) * (state?.hasItem ? worm.opacity : 1);

    if (awakeAge === null && item.holder.visible && state) placeItem(ms, now);
  }

  // The item rests on its tile, or floats above the head once carried. Picking it up pops it
  // up in an arc.
  function placeItem(ms, now) {
    const bob = 0.05 * Math.sin(now / 500);
    if (!state.hasItem) {
      item.holder.position.set(level.item.x, level.item.y + 0.05 + bob, 0);
      item.holder.scale.setScalar(1);
      return;
    }
    const head = worm.holders[0].position;
    const carried = new THREE.Vector3(head.x, head.y + CARRIED_HEIGHT + bob, 0);
    if (pickupAge !== null) {
      pickupAge += ms;
      const t = Math.min(pickupAge / PICKUP_MS, 1);
      item.holder.position.lerpVectors(pickupFrom, carried, easeOut(t));
      item.holder.position.y += 0.6 * Math.sin(Math.PI * t);
      item.holder.scale.setScalar(THREE.MathUtils.lerp(1, CARRIED_SCALE, easeOut(t)) * (1 + 0.3 * Math.sin(Math.PI * Math.min(t * 2, 1))));
      if (t >= 1) pickupAge = null;
    } else {
      item.holder.position.copy(carried);
      item.holder.scale.setScalar(CARRIED_SCALE);
    }
    setOpacity(itemModel, worm.opacity);
  }

  return {
    root,
    objects,
    show,
    play,
    // A shimmer around the Worm's head, after an undo.
    rewind() {
      const head = worm.holders[0].position;
      particles.rewind(head.x, head.y);
    },
    update,
    tick,
    get focus() {
      return worm.holders[0].position;
    },
    get isBusy() {
      return animation !== null || awakeAge !== null;
    },
  };
}
