// The ending: the six friends hop in and stack up under the window, the camera follows them
// up, and the Worm climbs the stack and slips out into the sunshine.
//
// It's a short film, not a level: nothing here uses the rules. It plays by itself, and once
// isDone is true app.js carries on outdoors, with meadow.js.

import * as THREE from 'three';
import { FRIENDS } from './assets.config.js';
import { createGround } from './ground.js';
import { createWorm } from './worm.js';
import { createGlow, createParticles } from './effects.js';
import { makeMover, setOpacity, landingSpring, easeInOut } from './movers.js';

const STACK_X = 6;               // the friends stack up in this column, from y = 1
const TOP = FRIENDS.length + 1;  // the Worm stands here, on top of the stack

// The part of the room the film uses, in tiles, and the window behind the top of the stack.
const SIZE = { width: 11, height: 15 };
const WINDOW = new THREE.Vector3(STACK_X, TOP + 2.6, -1.4);

// What the camera shows: it starts on the floor and ends on the window.
const VIEW_X = STACK_X - 0.5;
const HALF_HEIGHT = 4.6;
const START_Y = 4.1;
const END_Y = TOP + 2;
const CAMERA_SPEED = 2.2;

// The timing, in ms.
const START_MS = 1500;     // a moment to look around before the first friend comes
const HOP_EVERY_MS = 720;  // a new friend sets off this often...
const HOP_MS = 800;        // ...and is in the air this long
const CLIMB_PAUSE_MS = 500;
const STEP_MS = 230;       // one step of the Worm's climb
const FLASH_MS = 1200;     // the burst of light when it slips out

const HOP_FROM = { x: STACK_X + 10, y: 1 }; // the friends come from off to the right

// The Worm's way up. It starts on the first three (tail, middle, head) and each step moves the
// head one place along; the body follows in its footsteps. The last place is out of the window,
// further back, small and faded.
const OUT = { x: STACK_X, y: TOP + 0.3, z: WINDOW.z - 0.1, size: 0.4, opacity: 0 };
const PATH = [
  { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
  { x: 4, y: 1 }, { x: STACK_X - 1, y: 1 },
  ...Array.from({ length: FRIENDS.length }, (_, i) => ({ x: STACK_X - 1, y: i + 2 })), // up the side
  { x: STACK_X, y: TOP }, // onto the top
  OUT,
];
const LAST = PATH.length - 1;
const CLIMB_STEPS = LAST; // the head starts at place 2 and stops when the tail reaches OUT

const CLIMB_AT = START_MS + (FRIENDS.length - 1) * HOP_EVERY_MS + HOP_MS + CLIMB_PAUSE_MS;
const FLASH_AT = CLIMB_AT + CLIMB_STEPS * STEP_MS;
const DONE_AT = FLASH_AT + FLASH_MS;

// The story, told under the picture: [from this many ms, the words].
const CAPTIONS = [
  [300, 'All six friends were awake.'],
  [START_MS + 2 * HOP_EVERY_MS, 'Together they made one tall, wobbly tower...'],
  [CLIMB_AT - 200, '...and the little Worm climbed up to the light.'],
];

// "sound" has play(name), from sound.js.
export function createEnding(assets, sound) {
  const root = new THREE.Group();
  const particles = createParticles();
  root.add(particles.root);

  // A long floor, wide enough that its ends are never in sight.
  root.add(createGround({ minX: -12, maxX: 22, minY: -1, maxY: 0, isSolid: (x, y) => x >= -12 && x <= 22 && y <= 0 }, assets));

  // The friends, bottom to top in the order they woke up. Hidden until they hop in.
  const friends = FRIENDS.map((name, i) => {
    const friend = makeMover(assets.create(`friend_${name}_alive`));
    friend.holder.visible = false;
    root.add(friend.holder);
    return { ...friend, to: { x: STACK_X, y: i + 1 }, landAge: null };
  });

  const worm = createWorm(assets);
  root.add(...worm.holders); // the Worm has its own materials, so it can fade on its own

  // The sunshine pouring in when the Worm gets out.
  const flash = createGlow('#fff2c4', 1, 0);
  flash.position.set(WINDOW.x, TOP + 0.6, WINDOW.z + 0.3);
  root.add(flash);

  let age = 0;
  let cameraY = START_Y;
  let headPlace = 2;   // the place on PATH the head has reached
  let flashed = false;

  placeWorm(0);

  // Puts each segment on its place along PATH. "steps" can be part-way (2.5 = half a step on).
  function placeWorm(steps) {
    worm.parts.forEach((part, i) => {
      const along = THREE.MathUtils.clamp(2 + steps - i, 0, LAST);
      const from = PATH[Math.floor(along)];
      const to = PATH[Math.min(Math.floor(along) + 1, LAST)];
      const t = easeInOut(along - Math.floor(along));
      part.holder.position.set(
        THREE.MathUtils.lerp(from.x, to.x, t),
        THREE.MathUtils.lerp(from.y, to.y, t),
        THREE.MathUtils.lerp(from.z ?? 0, to.z ?? 0, t),
      );
      part.holder.scale.setScalar(THREE.MathUtils.lerp(from.size ?? 1, to.size ?? 1, t));
      setOpacity(part.model, THREE.MathUtils.lerp(from.opacity ?? 1, to.opacity ?? 1, t));
      worm.setStretch(i, steps > 0 && steps < CLIMB_STEPS ? Math.sin(Math.PI * t) : 0);
    });
  }

  function updateFriends(ms, now) {
    let landed = 0;
    friends.forEach((friend, i) => {
      const t = (age - START_MS - i * HOP_EVERY_MS) / HOP_MS;
      if (t < 0) return;
      friend.holder.visible = true;
      if (t < 1) {
        // In the air: a smooth arc from the side up onto the stack, stretched tall.
        friend.holder.position.set(
          THREE.MathUtils.lerp(HOP_FROM.x, friend.to.x, t),
          THREE.MathUtils.lerp(HOP_FROM.y, friend.to.y, t) + 2 * 4 * t * (1 - t),
          0,
        );
        friend.squash.scale.set(0.92, 1.12, 0.92);
        return;
      }
      if (friend.landAge === null) {
        friend.landAge = 0;
        particles.puff(friend.to.x, friend.to.y - 0.5);
        sound.play('thud');
      }
      friend.landAge += ms;
      landed++;
      friend.holder.position.set(friend.to.x, friend.to.y, 0);
      // A squash on landing, then gentle breathing.
      const landing = landingSpring(friend.landAge);
      const breath = 1 + 0.02 * Math.sin(now / 700 + i * 1.3);
      friend.squash.scale.set(landing.wide / breath, landing.tall * breath, landing.wide / breath);
    });
    return landed;
  }

  function updateClimb() {
    const steps = THREE.MathUtils.clamp((age - CLIMB_AT) / STEP_MS, 0, CLIMB_STEPS);
    // Each time the head sets off for a new place it leans that way, with a soft step sound.
    const place = Math.min(2 + Math.floor(steps), LAST);
    if (age >= CLIMB_AT && place >= headPlace && steps < CLIMB_STEPS) {
      const from = PATH[headPlace];
      const to = PATH[Math.min(headPlace + 1, LAST)];
      worm.startMove({ x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) });
      if (to !== OUT) sound.play('step');
      headPlace++;
    }
    placeWorm(steps);
  }

  function updateFlash() {
    if (age < FLASH_AT) return;
    if (!flashed) {
      flashed = true;
      particles.sparkle(WINDOW.x, TOP + 0.4, 28);
      sound.play('awaken');
    }
    const t = Math.min((age - FLASH_AT) / FLASH_MS, 1);
    flash.material.opacity = 0.9 * Math.sin(Math.PI * t);
    flash.scale.setScalar(1 + 7 * t);
  }

  return {
    root,
    size: SIZE,
    windowCentre: WINDOW,

    // Where the camera should look this frame.
    get view() {
      return { x: VIEW_X, y: cameraY, halfHeight: HALF_HEIGHT };
    },

    get caption() {
      return CAPTIONS.filter(([from]) => age >= from).at(-1)?.[1] ?? '';
    },

    get isDone() {
      return age >= DONE_AT;
    },

    update(ms, now) {
      age += ms;
      const landed = updateFriends(ms, now);
      updateClimb();
      updateFlash();
      worm.tick(ms, now);
      particles.update(ms);

      // The camera rises with the stack, then with the Worm, and ends on the window.
      const head = worm.holders[0].position;
      let target = START_Y + Math.max(landed - 3, 0) * 0.55;
      if (age >= CLIMB_AT) target = Math.max(target, head.y + 1.5);
      if (age >= FLASH_AT) target = END_Y;
      target = THREE.MathUtils.clamp(target, START_Y, END_Y);
      cameraY += (target - cameraY) * (1 - Math.exp(-CAMERA_SPEED * ms / 1000));
    },
  };
}
