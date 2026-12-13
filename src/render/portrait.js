// The new friend on the "A new friend has awakened!" card: the real 3D model, dancing on a cushion
// in front of a turning patchwork sunburst.
//
// It's a tiny scene of its own. stage.drawPortrait (in scene.js) draws it onto the card each frame.

import * as THREE from 'three';
import { makeMover, ownMaterials, easeOut } from './movers.js';
import { burstTexture } from './quilt.js';

const POP_AT = 250;      // ms before it pops up
const POP_MS = 550;
const DANCE_MS = 3600;   // one round of the dance: hop, hop, then a big jump with a twirl
const HOPS = [           // [when it starts, how long it takes, how high]
  [0, 480, 0.2],
  [560, 480, 0.2],
  [1300, 760, 0.42],     // the twirl
];
const TWIRL = HOPS[2];

let burst = null; // painted once, then kept for the next friend

function createLitScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#f2f6ff', '#9a8f9c', 2.2));
  const sun = new THREE.DirectionalLight('#ffeacb', 2.6);
  sun.position.set(2, 3, 4);
  scene.add(sun);
  return scene;
}

// The friend standing still on a plain colour, for a small picture: the friends bar, the level row.
export function createStillPortrait(assets, friendName, color) {
  const scene = createLitScene();
  scene.background = new THREE.Color(color);
  const model = assets.create(`friend_${friendName}_alive`);
  ownMaterials(model);
  scene.add(model);
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 20);
  camera.position.set(0, 0.25, 2.95);
  camera.lookAt(0, 0.02, 0);
  return { scene, camera };
}

export function createPortrait(assets, friendName) {
  burst ??= burstTexture(['#f6dd9c', '#f3c9c0', '#fbeecb', '#b9d6e6', '#f6dd9c', '#cfe0b6', '#fbeecb', '#e6cde9']);
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const scene = createLitScene();

  const rays = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 5),
    new THREE.MeshBasicMaterial({ map: burst, toneMapped: false }),
  );
  rays.position.set(0, 0.05, -2);
  scene.add(rays);

  const cushion = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 20),
    new THREE.MeshStandardMaterial({ color: '#e59f95', roughness: 1 }),
  );
  cushion.scale.set(0.72, 0.2, 0.5);
  cushion.position.y = -0.68;
  scene.add(cushion);

  const model = assets.create(`friend_${friendName}_alive`);
  ownMaterials(model); // its own copies: this scene is lit differently from the room
  const friend = makeMover(model);
  scene.add(friend.holder);

  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 20);
  camera.position.set(0, 0.3, 4.5);
  camera.lookAt(0, 0.1, 0);

  let age = 0;

  function dance(now) {
    const t = age - POP_AT;
    if (t < POP_MS) {
      // Pops up, grows a little too big, then settles.
      const grow = THREE.MathUtils.clamp(t / POP_MS, 0, 1);
      friend.holder.scale.setScalar(Math.max(easeOut(grow) + 0.35 * Math.sin(Math.PI * grow) * grow, 0.001));
      return;
    }
    friend.holder.scale.setScalar(1);
    const at = (t - POP_MS) % DANCE_MS;
    let up = 0;
    let squash = 0.02 * Math.sin(now / 500); // breathing
    for (const [start, length, height] of HOPS) {
      const part = (at - start) / length;
      if (part >= 0 && part <= 1) {
        up = height * Math.sin(Math.PI * part);
        squash = -0.1 * Math.sin(Math.PI * part); // stretched tall in the air
      } else if (part > 1 && at - start - length < 160) {
        squash = 0.14 * Math.sin(Math.PI * (at - start - length) / 160); // and flat on landing
      }
    }
    const twirl = THREE.MathUtils.clamp((at - TWIRL[0]) / TWIRL[1], 0, 1);
    friend.spin.position.y = up;
    friend.spin.rotation.y = Math.PI * 2 * twirl + 0.22 * Math.sin(now / 800);
    friend.spin.rotation.z = 0.07 * Math.sin(now / 420);
    friend.squash.scale.set(1 + squash * 0.7, 1 - squash, 1 + squash * 0.7);
  }

  return {
    scene,
    camera,
    update(ms, now) {
      age += ms;
      if (calm) return; // it simply stands there smiling
      dance(now);
      rays.rotation.z = now / 9000;
    },
  };
}
