// The end scene: outside at last. The camera comes down out of the sky, the Worm crawls in past
// the house, its six friends hop in after it, and they all cheer. Then "The End" and the thank you
// appear in the sky above them (that part is in index.html and styles.css).
//
// Like ending.js, it's a short film that plays by itself. Almost everything is worked out from
// "age" alone, so skipping is just setting the age to the end.

import * as THREE from 'three';
import { FRIENDS } from './assets.config.js';
import { createParticles } from './effects.js';
import { Foliage, createRandom } from './foliage.js';
import { makeMover, landingSpring, easeInOut, easeOut } from './movers.js';
import { cloudTexture, hillTexture, houseTexture, patchTexture, skyTexture, sunTexture, treeTexture } from './quilt.js';
import { createWorm } from './worm.js';

const FLOOR = -0.5; // everyone stands at tile height 0

// What the camera shows. HALF_WIDTH keeps the whole row of friends in sight in a narrow window.
const HALF_HEIGHT = 4.2;
const HALF_WIDTH = 5.9;
const SKY_Y = 9;
const END_Y = 2.55;

// The timing, in ms.
const PAN_MS = 4200;          // down from the sky
const CRAWL_AT = 2000;
const CRAWL_MS = 4400;
const FRIENDS_AT = 5900;
const FRIEND_EVERY_MS = 420;
const HOP_MS = 300;           // one hop
const HOP_LENGTH = 1.15;
const CHEER_AT = 10700;
const DONE_AT = CHEER_AT + 1700;
const WAVE_EVERY_MS = 4200;   // afterwards, a little hop runs along the row this often

// The story, told under the picture: [from this many ms, the words].
const CAPTIONS = [
  [900, 'Outside, the whole world was stitched with sunshine.'],
  [FRIENDS_AT - 300, 'And nobody was left behind.'],
  [CHEER_AT, ''],
];

// The row at the end: three friends, the Worm (tail, middle, head), three friends.
const WORM_FROM = -10.5;
const WORM_TO = 1; // the head
const FRIEND_X = [2.3, -2.3, 3.45, -3.45, 4.6, -4.6]; // in waking order, taking turns on each side
const HOP_FROM = 11;

let pictures = null; // painted the first time, then kept for watching it again

function paintPictures() {
  return {
    sky: skyTexture(),
    sun: sunTexture(),
    ground: patchTexture(['#8fb07f', '#a3c08e', '#7da276', '#b9cf9c', '#94b89a'], { seed: 3 }),
    hills: [ // from the back to the front
      hillTexture(['#9db9cb', '#abc4d3', '#b9c6d8', '#a4bfc4', '#c3d0da'], { waves: [[70, 1.5, 0.4], [26, 4, 2]], seed: 11, tilt: 8 }),
      hillTexture(['#8fb3ad', '#a2c2b4', '#9ebfc4', '#b4cdb6', '#86aaa6'], { waves: [[60, 2, 2.6], [20, 5, 1]], seed: 12, tilt: -10 }),
      hillTexture(['#93b48a', '#a8c497', '#83a680', '#bcd09f', '#d9cf9c', '#9dbca4'], { waves: [[56, 1.5, 4.2], [16, 4, 0]], seed: 13, tilt: 14 }),
    ],
    clouds: [1, 2, 3].map(cloudTexture),
    greenTree: treeTexture(['#7fa577', '#95b888', '#6f9677', '#aac793'], 21),
    pinkTree: treeTexture(['#e0b3ab', '#e8c4b8', '#d8a3a0', '#efd3c0'], 22),
    house: houseTexture(['#8fb0c4', '#a9c3d1', '#c9a9b4', '#dfc9a0', '#9fb7ae']),
  };
}

// A flat painted picture standing up in the scene. Not lit: its light is painted on.
function cutOut(texture, width, height, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
  );
  mesh.position.set(x, y, z);
  mesh.renderOrder = z; // see-through pictures must be drawn from the back to the front
  return mesh;
}

// "sound" has play(name), from sound.js.
export function createMeadow(assets, sound) {
  pictures ??= paintPictures();
  const root = new THREE.Group();
  const particles = createParticles();
  root.add(particles.root);

  // Everything behind them.
  root.add(cutOut(pictures.sky, 90, 50, 0, 6, -7.6));
  const sun = cutOut(pictures.sun, 5.4, 5.4, 7.6, 6.5, -7.4);
  root.add(sun);
  const clouds = [[-7, 6.6, 4.6], [5.4, 9.4, 5.2], [-3, 11.4, 4], [9, 5.1, 3.4], [1.5, 13, 3.6]].map(([x, y, size], i) => {
    const cloud = cutOut(pictures.clouds[i % 3], size, size / 2, x, y, -7.3 + i * 0.04);
    cloud.userData.x = x;
    root.add(cloud);
    return cloud;
  });
  pictures.hills.forEach((hill, i) => root.add(cutOut(hill, 42, 7, (i - 1) * 2, 0.2 - i * 0.75, -6.8 + i * 1.3)));
  root.add(
    cutOut(pictures.greenTree, 2.5, 3.3, 8, 1.3, -3.6),
    cutOut(pictures.pinkTree, 2, 2.65, 6.3, 0.9, -3.4),
    cutOut(pictures.greenTree, 1.7, 2.3, -9.4, 0.8, -3.5),
    cutOut(pictures.house, 3.9, 3.9, -6.9, 1.4, -3.3),
    createField(pictures.ground),
  );

  const worm = createWorm(assets);
  root.add(...worm.holders);

  const friends = FRIENDS.map((name, i) => {
    const friend = makeMover(assets.create(`friend_${name}_alive`));
    root.add(friend.holder);
    const to = FRIEND_X[i % FRIEND_X.length];
    const from = Math.sign(to) * HOP_FROM;
    const hops = Math.round(Math.abs(to - from) / HOP_LENGTH);
    return { ...friend, from, to, hops, startAt: FRIENDS_AT + i * FRIEND_EVERY_MS, hopsDone: 0 };
  });

  const butterflies = ['#e8a9a0', '#f2d58c', '#8fb5d9', '#c9a3d6'].map(createButterfly);
  root.add(...butterflies.map((butterfly) => butterfly.root));

  let age = 0;
  let stepsDone = 0;
  let cheered = false;

  // How high someone is jumping for joy. "x" is where they stand.
  function cheerAt(x) {
    const since = age - CHEER_AT;
    const big = since - Math.abs(x) * 45; // two big jumps, spreading out from the Worm
    if (big > 0 && big < 840) return (big < 420 ? 0.85 : 0.42) * Math.abs(Math.sin(Math.PI * big / 420));
    const small = ((since - 1500) % WAVE_EVERY_MS) - (x + 5) * 90; // then a wave along the row
    return since > 1500 && small > 0 && small < 380 ? 0.3 * Math.sin(Math.PI * small / 380) : 0;
  }

  // The Worm crawls like a caterpillar: humps run along its body, and flatten as it arrives.
  function updateWorm(ms, now) {
    const t = THREE.MathUtils.clamp((age - CRAWL_AT) / CRAWL_MS, 0, 1);
    const isCrawling = t > 0 && t < 1;
    const headX = THREE.MathUtils.lerp(WORM_FROM, WORM_TO, 0.65 * t + 0.35 * easeOut(t));
    const bend = Math.min((1 - t) * 6, 1);
    if (isCrawling) worm.startMove({ x: 1, y: 0 }); // looking where it's going
    worm.tick(ms, now);
    worm.parts.forEach((part, i) => {
      const hump = bend * Math.max(Math.sin(headX * 2.6 + i * 1.5), 0);
      const x = headX - i * (1 - 0.06 * bend);
      part.holder.position.set(x, 0.24 * hump + cheerAt(x), 0);
      worm.setStretch(i, hump);
    });
    const steps = Math.floor((headX - WORM_FROM) / 1.2);
    if (isCrawling && steps > stepsDone) sound.play('step');
    stepsDone = steps;
  }

  function updateFriends(now) {
    friends.forEach((friend, i) => {
      const along = THREE.MathUtils.clamp((age - friend.startAt) / HOP_MS, 0, friend.hops); // in hops
      const hasArrived = along === friend.hops;
      const x = THREE.MathUtils.lerp(friend.from, friend.to, along / friend.hops);
      friend.holder.visible = along > 0;
      if (Math.floor(along) > friend.hopsDone) {
        friend.hopsDone = Math.floor(along);
        if (hasArrived) particles.puff(x, FLOOR);
        if (Math.abs(x) < 8) sound.play(hasArrived ? 'thud' : 'step');
      }
      if (!hasArrived) {
        const up = Math.sin(Math.PI * (along % 1));
        friend.holder.position.set(x, 0.75 * up, 0);
        friend.spin.rotation.z = Math.sign(friend.from) * 0.16 * Math.cos(Math.PI * (along % 1));
        friend.squash.scale.set(1 - 0.06 * up, 1 + 0.1 * up, 1 - 0.06 * up);
        return;
      }
      // A squash on landing, then gentle breathing and swaying, and cheering with the others.
      const landing = landingSpring(age - friend.startAt - friend.hops * HOP_MS);
      const breath = 1 + 0.02 * Math.sin(now / 700 + i * 1.3);
      friend.holder.position.set(friend.to, cheerAt(friend.to), 0);
      friend.spin.rotation.z = 0.04 * Math.sin(now / 900 + i);
      friend.squash.scale.set(landing.wide / breath, landing.tall * breath, landing.wide / breath);
    });
  }

  return {
    root,
    size: { width: 14, height: 8 }, // how much of it the sun's shadows cover
    isOutdoors: true,

    // Where the camera should look this frame.
    get view() {
      const y = THREE.MathUtils.lerp(SKY_Y, END_Y, easeInOut(Math.min(age / PAN_MS, 1)));
      return { x: 0, y, halfHeight: HALF_HEIGHT, halfWidth: HALF_WIDTH };
    },

    get caption() {
      return CAPTIONS.filter(([from]) => age >= from).at(-1)?.[1] ?? '';
    },

    get isDone() {
      return age >= DONE_AT;
    },

    skip() {
      age = Math.max(age, CHEER_AT); // they still get to cheer
      for (const friend of friends) friend.hopsDone = friend.hops; // without six landings at once
    },

    update(ms, now) {
      age += ms;
      updateWorm(ms, now);
      updateFriends(now);
      if (age >= CHEER_AT && !cheered) {
        cheered = true;
        sound.play('awaken');
        for (const x of [-4, 0, 4]) particles.confetti(x, 0.6, 34);
      }
      clouds.forEach((cloud, i) => {
        cloud.position.x = cloud.userData.x + 0.7 * Math.sin(now / 9000 + i * 1.7);
      });
      sun.rotation.z = now / 30000;
      for (const butterfly of butterflies) butterfly.update(now);
      particles.update(ms);
    },
  };
}

// The ground they stand on: a quilt, with grass and flowers along its front edge.
function createField(texture) {
  const field = new THREE.Group();
  const cloth = (width, height, y, z, color) => {
    const geometry = new THREE.PlaneGeometry(width, height);
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 6, uv.getY(i) * height / 6);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture, color, roughness: 1 }));
    mesh.position.set(0, y, z);
    mesh.receiveShadow = true;
    field.add(mesh);
    return mesh;
  };
  const top = cloth(48, 5, FLOOR, -1.7, '#ffffff');
  top.rotation.x = -Math.PI / 2;
  cloth(48, 18, FLOOR - 9, 0.8, '#f2f4ee'); // the front, carrying on down out of sight

  const plants = new Foliage(createRandom(31), ['#7fa870', '#94bb80', '#6c9763', '#a9c98f']);
  const { random } = plants;
  const up = (spread) => Math.PI + (random() - 0.5) * spread; // a leaf pointing up is a blade of grass
  for (let x = -13; x < 13; x += 0.08) {
    const z = 0.82 + random() * 0.1;
    plants.leaf(x, FLOOR - 0.06, z, 0.14 + random() * 0.16, up(1.1));
    if (random() < 0.25) plants.leaf(x, FLOOR + 0.02, z, 0.16 + random() * 0.1, (random() - 0.5) * 1.4);
    if (random() < 0.07) plants.flower(x, FLOOR - 0.1 - random() * 0.6, z + 0.08, 0.2 + random() * 0.1);
  }
  // Taller tufts at the back.
  for (let x = -13; x < 13; x += 1) {
    const at = x + random();
    for (let i = 0; i < 5; i++) plants.leaf(at + (random() - 0.5) * 0.3, FLOOR, -3 + random() * 0.6, 0.25 + random() * 0.25, up(1.2));
    if (random() < 0.5) plants.flower(at, FLOOR + 0.32, -2.5, 0.28);
  }
  field.add(plants.build());
  return field;
}

// Two cloth wings that flap while it wanders about.
function createButterfly(color, i) {
  const root = new THREE.Group();
  const wing = new THREE.Shape();
  wing.moveTo(0, 0);
  wing.bezierCurveTo(0.06, 0.22, 0.3, 0.26, 0.26, 0.06);
  wing.bezierCurveTo(0.24, -0.02, 0.2, -0.1, 0.14, -0.18);
  wing.bezierCurveTo(0.08, -0.22, 0.02, -0.12, 0, 0);
  const geometry = new THREE.ShapeGeometry(wing, 6);
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const right = new THREE.Mesh(geometry, material);
  const left = new THREE.Mesh(geometry, material);
  root.add(right, left);
  root.scale.setScalar(1.25);
  const home = [{ x: -5.2, y: 1.5 }, { x: 2.6, y: 1.6 }, { x: 5.6, y: 1.2 }, { x: -1.4, y: 1.3 }][i];
  return {
    root,
    update(now) {
      const t = now / 1000 + i * 4.1;
      root.position.set(
        home.x + 0.9 * Math.sin(t * 0.6) + 0.3 * Math.sin(t * 1.7),
        home.y + 0.35 * Math.sin(t * 1.1) + 0.06 * Math.sin(t * 9),
        0.6,
      );
      root.rotation.z = 0.35 * Math.cos(t * 0.6);
      const flap = 0.25 + 0.95 * Math.abs(Math.sin(t * 7));
      right.rotation.y = flap;
      left.rotation.y = Math.PI - flap;
    },
  };
}
