// The game's name on the start screen, in 3D: nine stitched patches floating in front of the room.
// They lean towards the mouse, and twirl when they're clicked.
//
// The page decides where they go. Each letter covers the flat patch with the same letter in
// index.html, so styles.css lays out the name for every window size. The flat ones show while the
// models load, and stay if the model is missing.

import * as THREE from 'three';
import { easeInOut } from './movers.js';

const NAME = 'PATCHWORK'; // title_letters.glb has an object for each letter, each about 1 unit wide
const DEPTH = 1.2;        // how far in front of the Worm they float
const FILL = 0.99;        // how much of its spot's width a letter takes up
const TWIRL_MS = 850;
const WAVE_MS = 95;       // how long after its neighbour each letter twirls when the screen opens
const LEAN = 0.42;        // how far they turn towards the mouse, in radians

// Returns null if the model isn't there.
export function createLogo(assets, sound) {
  if (!assets.list.some(({ name, source }) => name === 'title_letters' && source === 'model')) return null;
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const root = new THREE.Group();
  const model = assets.create('title_letters');
  const letters = [...NAME].map((name) => {
    const mesh = model.getObjectByName(name);
    mesh.position.set(0, 0, 0);
    const holder = new THREE.Group();
    holder.add(mesh);
    root.add(holder);
    return { holder, spot: null, twirl: null, lift: 0, lean: { x: 0, y: 0 } };
  });
  let mouse = null; // where it is on the page, or null before it has moved

  const isOver = ({ spot }, point) => point && spot
    && point.x > spot.left && point.x < spot.right && point.y > spot.top && point.y < spot.bottom;

  return {
    root,

    // Every letter twirls, one after the other.
    wave() {
      if (!calm) letters.forEach((letter, i) => { letter.twirl = -i * WAVE_MS; });
    },

    pointAt(x, y) {
      mouse = { x, y };
    },

    // A click or tap there on the page. True if it was on a letter.
    poke(x, y) {
      const letter = letters.find((one) => isOver(one, { x, y }));
      if (!letter) return false;
      if (letter.twirl === null) {
        letter.twirl = 0;
        sound.play('pickup');
      }
      return true;
    },

    // spots: where each letter goes on the page (from getBoundingClientRect).
    // roomPoint: turns a point on the page into a point in the room (see scene.js).
    update(ms, now, spots, roomPoint) {
      letters.forEach((letter, i) => {
        const { holder } = letter;
        const spot = letter.spot = spots[i];
        holder.visible = spot.width > 0; // the credits hide the name
        if (!holder.visible) return;

        const corner = roomPoint(spot.left, spot.top, DEPTH);
        const opposite = roomPoint(spot.right, spot.bottom, DEPTH);
        const size = FILL * (opposite.x - corner.x);

        if (letter.twirl !== null) letter.twirl += ms;
        if (letter.twirl > TWIRL_MS) letter.twirl = null;
        const turn = Math.max(letter.twirl ?? 0, 0) / TWIRL_MS;

        const soon = 1 - Math.exp(-ms / 130);
        const x = (spot.left + spot.right) / 2;
        const y = (spot.top + spot.bottom) / 2;
        const aim = mouse
          ? { x: THREE.MathUtils.clamp((mouse.x - x) / 600, -1, 1), y: THREE.MathUtils.clamp((mouse.y - y) / 600, -1, 1) }
          : { x: 0, y: 0 };
        letter.lean.x += (aim.x - letter.lean.x) * soon;
        letter.lean.y += (aim.y - letter.lean.y) * soon;
        letter.lift += ((isOver(letter, mouse) ? 1 : 0) - letter.lift) * soon;

        const bob = calm ? 0 : Math.sin(now / 900 + i * 0.8);
        holder.position.set(
          (corner.x + opposite.x) / 2,
          (corner.y + opposite.y) / 2 + size * (0.035 * bob + 0.22 * Math.sin(Math.PI * turn)),
          DEPTH,
        );
        holder.scale.setScalar(size * (1 + 0.09 * letter.lift));
        holder.rotation.set(
          0.6 * LEAN * letter.lean.y,
          LEAN * letter.lean.x + 2 * Math.PI * easeInOut(turn),
          (i % 2 === 0 ? 0.03 : -0.025) + (calm ? 0 : 0.015 * Math.sin(now / 1300 + i)),
        );
      });
    },
  };
}
