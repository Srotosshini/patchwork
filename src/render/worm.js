// The Worm's soft, squishy look: leaning into moves, blinking, breathing, stretching while it
// steps, a bounce when it lands, and the recoil and fade when it gets tangled in thorns.
//
// levelView.js decides where the segments go. This file only adds the life on top.

import * as THREE from 'three';
import { makeMover, ownMaterials, setOpacity, landingSpring } from './movers.js';

const TAIL_SCALE = 0.9;
const LEAN = THREE.MathUtils.degToRad(30); // how far the head turns towards a move
const LEAN_HOLD_MS = 110;                  // it stays turned for one step...
const LEAN_EASE_MS = 220;                  // ...then eases back
const BREATH = 0.025;                      // how much it swells while breathing
const BLINK_MS = 130;
const RECOIL_MS = 280;                     // thorns: jump back...
const FADE_START_MS = 250;                 // ...then fade away
const FADE_MS = 450;

export function createWorm(assets) {
  const parts = ['worm_head', 'worm_body1', 'worm_body2'].map((name) => {
    const model = assets.create(name);
    ownMaterials(model); // its own copies, so fading it doesn't fade anything else
    return makeMover(model);
  });
  parts[2].model.scale.setScalar(TAIL_SCALE);

  const eyes = [];
  parts[0].model.traverse((child) => {
    if (child.name === 'eye') eyes.push(child);
  });

  let leanDirection = { x: 0, y: 0 };
  let leanAge = Infinity;
  let stretch = [0, 0, 0];  // 0..1 for each segment, set while stepping
  let landAge = null;       // ms since landing, or null
  let deathAge = null;      // ms since the thorns, or null
  let nextBlink = 2500;

  return {
    parts,
    holders: parts.map((part) => part.holder),
    models: parts.map((part) => part.model),

    startMove(direction) {
      leanDirection = direction;
      leanAge = 0;
    },
    setStretch(index, amount) {
      stretch[index] = amount;
    },
    // For the films: puts the Worm on the ground with its head at headX, crawling like a
    // caterpillar, with humps running along its body. bend: 0 lies flat, 1 is the full hump.
    // upAt(x, i) can lift each part higher, for a jump.
    crawl(headX, y, bend, upAt = () => 0) {
      parts.forEach((part, i) => {
        const hump = bend * Math.max(Math.sin(headX * 2.6 + i * 1.5), 0);
        const x = headX - i * (1 - 0.06 * bend);
        part.holder.position.set(x, y + 0.24 * hump + upAt(x, i), 0);
        stretch[i] = hump;
      });
    },
    land() {
      landAge = 0;
    },
    die() {
      deathAge = 0;
    },
    reset() {
      leanAge = Infinity;
      stretch = [0, 0, 0];
      landAge = null;
      deathAge = null;
      for (const part of parts) {
        part.spin.position.set(0, 0, 0);
        part.spin.rotation.set(0, 0, 0);
        part.squash.scale.set(1, 1, 1);
        setOpacity(part.model, 1);
      }
    },

    tick(ms, now) {
      // Lean towards the move, then ease back.
      leanAge += ms;
      const lean = leanAge < LEAN_HOLD_MS ? 1 : Math.exp(-(leanAge - LEAN_HOLD_MS) / LEAN_EASE_MS);
      parts[0].spin.rotation.y = LEAN * leanDirection.x * lean;
      parts[0].spin.rotation.x = -LEAN * leanDirection.y * lean;

      // Blink now and then.
      nextBlink -= ms;
      if (nextBlink < -BLINK_MS) nextBlink = 2000 + Math.random() * 3500;
      for (const eye of eyes) eye.scale.y = nextBlink < 0 ? 0.15 : 1;

      if (landAge !== null) landAge += ms;
      const landing = landingSpring(landAge);

      parts.forEach((part, i) => {
        // Breathing: a slow swell that runs along the body like a wave.
        const breath = 1 + BREATH * Math.sin(now / 650 - i * 0.9);
        // Stretching along the move: sideways moves stretch wide, up and down moves stretch tall.
        const s = 0.14 * stretch[i];
        const wide = leanDirection.x !== 0;
        let sx = breath * (wide ? 1 + s : 1 - s / 2) * landing.wide;
        let sy = (1 / breath) * (wide ? 1 - s / 2 : 1 + s) * landing.tall;
        part.squash.scale.set(sx, sy, sx);
        part.spin.position.set(0, landing.hop, 0);
      });

      // Tangled in thorns: jump back a little, shake, then fade away.
      if (deathAge !== null) {
        deathAge += ms;
        const recoil = Math.sin(Math.PI * Math.min(deathAge / RECOIL_MS, 1));
        const shake = 0.05 * Math.sin(deathAge / 18) * Math.exp(-deathAge / 300);
        const opacity = 1 - THREE.MathUtils.clamp((deathAge - FADE_START_MS) / FADE_MS, 0, 1);
        for (const part of parts) {
          part.spin.position.set(shake, 0.3 * recoil, 0);
          setOpacity(part.model, opacity);
        }
      }
    },

    // The thorns fade, so the carried item can fade with it.
    get opacity() {
      if (deathAge === null) return 1;
      return 1 - THREE.MathUtils.clamp((deathAge - FADE_START_MS) / FADE_MS, 0, 1);
    },
  };
}
