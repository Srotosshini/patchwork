// Small helpers shared by everything that moves (the Worm, crates, the item and the friend).

import * as THREE from 'three';

// Wraps a model in three nested groups, so each kind of motion has its own place:
//   holder  sits at the tile centre; the animation moves it from tile to tile
//   spin    turns and wobbles the model around its middle, and lifts it for a hop
//   squash  squashes and stretches it from its floor, so it stays standing on the ground
export function makeMover(model) {
  const holder = new THREE.Group();
  const spin = new THREE.Group();
  const squash = new THREE.Group();
  squash.position.y = -0.5; // the floor of the tile
  model.position.y = 0.5;   // so the model's origin is back at the tile centre
  squash.add(model);
  spin.add(squash);
  holder.add(spin);
  return { holder, spin, squash, model };
}

// Gives an object its own copies of its materials, so it can fade without fading other copies.
export function ownMaterials(object) {
  object.traverse((child) => {
    if (child.isMesh) child.material = Array.isArray(child.material)
      ? child.material.map((material) => material.clone())
      : child.material.clone();
  });
}

export function setOpacity(object, opacity) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    for (const material of [child.material].flat()) {
      const transparent = opacity < 1;
      if (material.transparent !== transparent) {
        material.transparent = transparent;
        material.needsUpdate = true; // Three.js builds see-through materials differently
      }
      material.opacity = opacity;
    }
  });
}

// The squash and little bounce after landing. "age" is ms since landing (null: not landing).
// Returns how much to scale its height and width, and how high to lift it.
export function landingSpring(age) {
  if (age === null || age > 400) return { tall: 1, wide: 1, hop: 0 };
  const squash = 0.22 * Math.exp(-age / 90) * Math.cos(age / 45);
  return {
    tall: 1 - squash,
    wide: 1 + squash * 0.6,
    hop: 0.07 * Math.exp(-age / 70) * Math.abs(Math.sin(age / 35)),
  };
}

export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeInOut = (t) => t * t * (3 - 2 * t);
