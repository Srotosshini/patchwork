// The opening story, about 15 seconds: everyone in the craft room is asleep except the Worm, who
// dreams of the sunshine outside the window, can't reach it, and sets off to wake some friends.
//
// Like ending.js, it's a short film that plays by itself. It's the same room and the same window,
// so the ending answers the beginning. app.js starts level 1 once isDone is true.

import * as THREE from 'three';
import { FRIENDS } from './assets.config.js';
import { createDreams, createParticles } from './effects.js';
import { createGround } from './ground.js';
import { makeMover, easeInOut } from './movers.js';
import { createWorm } from './worm.js';

const SIZE = { width: 11, height: 15 };
const WINDOW = new THREE.Vector3(6, 9.6, -1.4);

// The timing, in ms.
const WAKE_AT = 3900;
const JUMPS_AT = [9300, 9950];
const JUMP_MS = 520;
const CRAWL_AT = 10900;
const CRAWL_MS = 3600;
const DONE_AT = 14200;

// The story, told under the picture: [from this many ms, the words].
const CAPTIONS = [
  [200, 'In a forgotten craft room, everyone had fallen asleep...'],
  [3500, '...except one little Worm, sewn from leftover scraps.'],
  [6500, 'It dreamed of the sunshine outside, but the window was too high.'],
  [10700, 'So it set off to wake some friends!'],
];

// Where the camera is at each moment: [ms, x, y, half the height it shows].
const CAMERA = [
  [0, 12.4, 2, 2.5],
  [3000, 9, 2, 2.6],       // past the sleeping friends...
  [4100, 2.6, 1.9, 2.4],   // ...to the Worm
  [6400, 2.6, 2, 2.3],
  [8000, 5.4, 8.8, 4.2],   // up to the window
  [8600, 5.4, 8.9, 4.2],
  [9400, 3.6, 2.9, 3.6],   // back down, in time to see it jump
  [10800, 3.8, 2.9, 3.6],
  [DONE_AT, 9, 2.7, 3.6],  // and off it goes
];

const WORM_AT = 3;  // the head
const WORM_TO = 14;
const SLEEPERS = [7.4, 8.9, 10.3, 11.7, 13, 14.4]; // the friends, along the wall

// "sound" has play(name), from sound.js.
export function createIntro(assets, sound) {
  const root = new THREE.Group();
  const particles = createParticles();
  root.add(particles.root);
  root.add(createGround({ minX: -12, maxX: 24, minY: -1, maxY: 0, isSolid: (x, y) => x >= -12 && x <= 24 && y <= 0 }, assets));

  const worm = createWorm(assets);
  root.add(...worm.holders);

  const sleepers = FRIENDS.map((name, i) => {
    const friend = makeMover(assets.create(`friend_${name}_object`));
    const x = SLEEPERS[i % SLEEPERS.length];
    friend.holder.position.set(x, 1, i % 2 === 0 ? -1.1 : -0.8);
    const dreams = createDreams();
    root.add(friend.holder, dreams.root);
    return { ...friend, x, dreams };
  });

  let age = 0;
  let steps = 0;
  const heard = new Set(); // moments that have already made their sound

  // True just once, the first time the film passes this moment.
  function passes(moment) {
    if (age < moment || heard.has(moment)) return false;
    heard.add(moment);
    return true;
  }

  function updateWorm(ms, now) {
    const t = THREE.MathUtils.clamp((age - CRAWL_AT) / CRAWL_MS, 0, 1);
    const headX = THREE.MathUtils.lerp(WORM_AT, WORM_TO, t);
    if (t > 0) worm.startMove({ x: 1, y: 0 });
    worm.tick(ms, now);

    // A happy hop on waking, then two tries at reaching the window.
    const jump = (from, height, i) => {
      const part = (age - from - i * 60) / JUMP_MS;
      return part > 0 && part < 1 ? height * Math.sin(Math.PI * part) : 0;
    };
    worm.crawl(headX, 1, Math.min(t * 8, 1), (x, i) => (
      jump(WAKE_AT, 0.45, i) + JUMPS_AT.reduce((sum, from) => sum + jump(from, 1.3 - i * 0.35, i), 0)
    ));
    const head = worm.parts[0].spin;
    if (t === 0) {
      // Asleep at first, then looking about, then gazing up at the light.
      const isAwake = THREE.MathUtils.clamp((age - WAKE_AT) / 400, 0, 1);
      const gaze = THREE.MathUtils.clamp((age - 6000) / 500, 0, 1);
      head.rotation.y = isAwake * (1 - gaze) * 0.55 * Math.sin((age - WAKE_AT) / 330) + gaze * 0.35;
      head.rotation.x = 0.35 * (1 - isAwake) - 0.35 * gaze;
      if (isAwake === 0) for (const part of worm.parts) part.squash.scale.y *= 0.93;
    }

    if (passes(WAKE_AT)) {
      sound.play('pickup');
      particles.sparkle(WORM_AT, 1.6, 12);
    }
    for (const from of JUMPS_AT) {
      if (passes(from)) sound.play('undo');
      if (passes(from + JUMP_MS)) {
        sound.play('thud');
        particles.puff(WORM_AT, 0.5);
      }
    }
    const stepsNow = Math.floor((headX - WORM_AT) / 1.2);
    if (stepsNow > steps) sound.play('step');
    steps = stepsNow;
    return headX;
  }

  function updateSleepers(now, headX) {
    sleepers.forEach((friend, i) => {
      const breath = 1 + 0.014 * Math.sin(now / 1100 + i * 1.3);
      friend.squash.scale.set(1 / breath, breath, 1 / breath);
      // They stir in their sleep as the Worm goes by.
      const near = Math.max(1 - Math.abs(headX - friend.x) / 1.4, 0);
      friend.spin.rotation.z = 0.12 * near * Math.sin(now / 70);
      friend.dreams.update(now + i * 800, friend.x, 1);
    });
  }

  return {
    root,
    size: SIZE,
    windowCentre: WINDOW,

    // Where the camera should look this frame.
    get view() {
      const next = Math.max(CAMERA.findIndex(([ms]) => ms > age), 1);
      const to = age >= DONE_AT ? CAMERA.at(-1) : CAMERA[next];
      const from = CAMERA[CAMERA.indexOf(to) - 1];
      const t = easeInOut(THREE.MathUtils.clamp((age - from[0]) / (to[0] - from[0]), 0, 1));
      const [x, y, halfHeight] = [1, 2, 3].map((k) => THREE.MathUtils.lerp(from[k], to[k], t));
      return { x, y, halfHeight, halfWidth: 2.6 };
    },

    get caption() {
      return CAPTIONS.filter(([from]) => age >= from).at(-1)?.[1] ?? '';
    },

    // Dim and sleepy until the Worm wakes up.
    get isDim() {
      return age < WAKE_AT;
    },

    get isDone() {
      return age >= DONE_AT;
    },

    update(ms, now) {
      age += ms;
      const headX = updateWorm(ms, now);
      updateSleepers(now, headX);
      particles.update(ms);
    },
  };
}
