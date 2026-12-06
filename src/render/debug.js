// The ?debug overlay: the grid, each tile's coordinates, and a box around every object.

import * as THREE from 'three';
import { createDebugGrid } from './scene.js';

const PIXELS_PER_TILE = 64;
const LABEL_Z = 0.52; // just in front of the tiles

// "objects" are the things to draw a box around.
export function createDebugOverlay(level, objects) {
  const root = new THREE.Group();
  root.add(createDebugGrid(level.width, level.height), createLabels(level));

  const boxes = objects.map((object) => new THREE.BoxHelper(object, '#e0457b'));
  root.add(...boxes);

  return {
    root,
    // Moving objects need their boxes moved too.
    update() {
      for (const box of boxes) box.update();
    },
  };
}

// One flat picture with "x,y" written in the corner of every tile.
function createLabels({ width, height }) {
  const canvas = document.createElement('canvas');
  canvas.width = width * PIXELS_PER_TILE;
  canvas.height = height * PIXELS_PER_TILE;
  const context = canvas.getContext('2d');
  context.font = `${PIXELS_PER_TILE * 0.22}px sans-serif`;
  context.fillStyle = '#3d2c1e';
  context.textBaseline = 'top';
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const row = height - 1 - y; // the picture starts at the top
      context.fillText(`${x},${y}`, x * PIXELS_PER_TILE + 4, row * PIXELS_PER_TILE + 4);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const labels = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  labels.position.set((width - 1) / 2, (height - 1) / 2, LABEL_Z);
  return labels;
}
