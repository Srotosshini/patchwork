// The start screen's picture: the Worm waiting in the craft room with the six friends around it.
// Friends the player hasn't woken yet are still lifeless things, fast asleep. The Worm watches the
// mouse, and everyone reacts to a click. It's only for fun: no rules here.

import * as THREE from 'three';
import { FRIENDS } from './assets.config.js';
import { createDreams, createParticles } from './effects.js';
import { createGround } from './ground.js';
import { makeMover, landingSpring } from './movers.js';
import { createWorm } from './worm.js';

const MIDDLE = 8;
const STEP = { left: 2, right: 14 }; // the floor is one tile higher out here
const SIZE = { width: 17, height: 9 };

// Where each friend sits, in waking order: [x, y, how far back]
const SEATS = [[4.4, 1, 0], [11.6, 1, 0], [1.4, 2, 0], [14.6, 2, 0], [5.75, 1, -0.5], [12.9, 1, -0.5]];
const WORM_HEAD_X = MIDDLE + 1;

// What the camera shows. HALF_WIDTH keeps the Worm and its neighbours in sight in a narrow window.
const VIEW = { x: MIDDLE, y: 3.05, halfHeight: 4.4, halfWidth: 4.6 };

const HOP_MS = 420;
const LOOK = { x: 0.55, y: 0.3 }; // how far the head turns towards the mouse, in radians

// awake: the names of the friends woken so far. "sound" has play(name), from sound.js.
export function createTitleScene(assets, sound, awake) {
  const root = new THREE.Group();
  const particles = createParticles();
  root.add(particles.root);
  root.add(createGround({
    minX: -14, maxX: 30, minY: -9, maxY: 1, seed: 5,
    isSolid: (x, y) => x >= -14 && x <= 30 && y <= (x <= STEP.left || x >= STEP.right ? 1 : 0),
  }, assets));

  const worm = createWorm(assets);
  root.add(...worm.holders);
  let wormHop = null; // ms since it was clicked, or null
  const look = { x: 0, y: 0 };
  let lookAt = null;  // where the mouse is in the room, or null before it has moved

  const friends = FRIENDS.map((name, i) => {
    const isAwake = awake.includes(name);
    const friend = makeMover(assets.create(`friend_${name}_${isAwake ? 'alive' : 'object'}`));
    const [x, y, z] = SEATS[i % SEATS.length];
    friend.holder.position.set(x, y, z);
    root.add(friend.holder);
    const dreams = isAwake ? null : createDreams();
    if (dreams) root.add(dreams.root);
    return { ...friend, x, y, isAwake, dreams, hop: null, nextHop: 1800 + i * 1300 };
  });

  // How high a hop is, "age" ms after it began, and the squash when it lands.
  function hopAt(age, height) {
    if (age === null || age < 0) return { up: 0, tall: 1, wide: 1 };
    if (age < HOP_MS) return { up: height * Math.sin(Math.PI * age / HOP_MS), tall: 1.08, wide: 0.95 };
    const landing = landingSpring(age - HOP_MS);
    return { up: landing.hop, tall: landing.tall, wide: landing.wide };
  }

  function updateWorm(ms, now) {
    worm.tick(ms, now);
    if (wormHop !== null) wormHop += ms;
    worm.parts.forEach((part, i) => {
      const { up } = hopAt(wormHop === null ? null : wormHop - i * 90, 0.55); // head first, then the rest
      part.holder.position.set(WORM_HEAD_X - i, 1 + up, 0);
    });
    if (wormHop > 1200) wormHop = null;
    // It turns to look at the mouse, or gazes around by itself until the mouse moves.
    const to = lookAt
      ? { x: THREE.MathUtils.clamp((lookAt.x - WORM_HEAD_X) / 5, -1, 1), y: THREE.MathUtils.clamp((lookAt.y - 1) / 4, -0.6, 1) }
      : { x: Math.sin(now / 1900), y: 0.4 * Math.sin(now / 2700) };
    const follow = 1 - Math.exp(-ms / 160);
    look.x += (to.x - look.x) * follow;
    look.y += (to.y - look.y) * follow;
    worm.parts[0].spin.rotation.set(-LOOK.y * look.y, LOOK.x * look.x, 0);
  }

  function updateFriends(ms, now) {
    friends.forEach((friend, i) => {
      if (friend.hop !== null) {
        friend.hop += ms;
        if (friend.hop > HOP_MS + 500) friend.hop = null;
      }
      const breath = 1 + (friend.isAwake ? 0.02 : 0.012) * Math.sin(now / (friend.isAwake ? 650 : 1100) + i * 1.3);
      if (friend.isAwake) {
        friend.nextHop -= ms;
        if (friend.nextHop < 0) {
          friend.nextHop = 4500 + Math.random() * 5000;
          friend.hop ??= 0;
        }
        const { up, tall, wide } = hopAt(friend.hop, 0.5);
        friend.spin.position.y = up;
        friend.spin.rotation.z = 0.05 * Math.sin(now / 800 + i);
        friend.squash.scale.set(wide / breath, tall * breath, wide / breath);
        return;
      }
      // Asleep: a click only makes it stir.
      friend.spin.rotation.z = friend.hop === null ? 0 : 0.16 * Math.sin(friend.hop / 45) * Math.exp(-friend.hop / 260);
      friend.squash.scale.set(1 / breath, breath, 1 / breath);
      friend.dreams.update(now + i * 800, friend.x, friend.y);
    });
  }

  return {
    root,
    size: SIZE,
    view: VIEW,

    // The mouse or finger is over this point of the room.
    pointAt(point) {
      lookAt = point;
    },

    // A click or tap there. Whoever is there reacts.
    poke({ x, y }) {
      if (Math.abs(x - MIDDLE) < 1.6 && Math.abs(y - 1) < 0.8) {
        if (wormHop !== null) return;
        wormHop = 0;
        particles.sparkle(WORM_HEAD_X, 1.5, 10);
        sound.play('pickup');
        return;
      }
      const friend = friends.find((one) => Math.abs(x - one.x) < 0.65 && Math.abs(y - one.y) < 0.75);
      if (!friend || friend.hop !== null) return;
      friend.hop = 0;
      if (friend.isAwake) particles.sparkle(friend.x, friend.y + 0.4, 8);
      sound.play(friend.isAwake ? 'pickup' : 'step');
    },

    update(ms, now) {
      updateWorm(ms, now);
      updateFriends(ms, now);
      particles.update(ms);
    },
  };
}
