// Everything behind the level: the window, wooden beams, props, the light shaft and the dust.
//
// It all sits at z = -2 to -6, behind the play area, and the stage's haze makes it softer and
// lower in contrast than the gameplay objects. Nothing here is ever on the grid.

import * as THREE from 'three';
import { createDustMotes } from './effects.js';

const WOOD = '#8b6b4e';
const SHAFT_Z = -1.2; // the light shaft: behind the level, in front of the props

// Where each prop goes, measured from the level's edges (left, right, bottom, top).
// [asset, x, y, z, scale]
function propPlaces({ width, height }) {
  const left = -0.5;
  const right = width - 0.5;
  const bottom = -0.5;
  const top = height - 0.5;
  return [
    ['decor_frame', width * 0.27, top - 2.6, -5.6, 1],
    ['decor_shelf', width * 0.56, top - 1.7, -4.6, 1],
    ['decor_lamp', left + 3.5, top - 0.6, -3, 1],
    ['decor_hanging_plant', width * 0.7, top - 0.4, -3.4, 0.9],
    ['decor_hanging_plant', left + 0.6, top - 1.6, -4.2, 0.8],
    ['decor_plant', left - 1.3, bottom + 0.6, -2.5, 1.2],
    ['decor_plant', right + 1.6, bottom + 0.4, -3, 1],
  ];
  // Props stay near the top and the sides: one in the middle could show through a tunnel
  // and look like something in the Worm's way.
}

// "level" only needs a width and a height. The ending puts the window where it wants it.
export function createBackdrop(level, assets, { windowCentre: windowAt } = {}) {
  const root = new THREE.Group();
  const { width, height } = level;
  const top = height - 0.5;

  // The window the Worm wants to reach, high on the right.
  const windowCentre = windowAt ?? new THREE.Vector3(width - 3, top - 1.6, -6.5);
  root.add(createWindow(windowCentre));

  // Old wooden beams on the wall.
  for (const x of [1, width * 0.43]) root.add(box(0.5, height + 12, 0.4, WOOD, x, height / 2, -5.9));
  root.add(box(width + 16, 0.45, 0.4, WOOD, width / 2, top - 0.2, -5.8));

  for (const [name, x, y, z, scale] of propPlaces(level)) {
    const prop = assets.create(name);
    prop.position.set(x, y, z);
    prop.scale.setScalar(scale);
    // Hanging things get a cord up out of sight.
    if (name === 'decor_lamp' || name === 'decor_hanging_plant') {
      root.add(box(0.04, 8, 0.04, '#5b4a3c', x, y + 4.5, z));
    }
    root.add(prop);
  }

  // Props are only scenery: no shadows, which also keeps them soft.
  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });

  // Warm light falling from the window down to the left.
  const shaft = createLightShaft(windowCentre);
  root.add(shaft);

  const dust = createDustMotes({
    minX: width * 0.45, maxX: width + 1, minY: 0, maxY: top + 0.5, minZ: -2.2, maxZ: -0.8,
  });
  root.add(dust.root);

  return {
    root,
    update(ms, now) {
      dust.update(ms, now);
      shaft.children.forEach((beam, i) => {
        beam.material.opacity = beam.userData.opacity * (0.85 + 0.15 * Math.sin(now / 3000 + i * 2));
      });
    },
  };
}

function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  mesh.position.set(x, y, z);
  return mesh;
}

// A tall window frame with glowing panes. The panes ignore the haze, so they stay bright.
function createWindow(centre) {
  const win = new THREE.Group();
  win.position.copy(centre);
  const paneWidth = 4.4;
  const paneHeight = 6;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(paneWidth, paneHeight),
    new THREE.MeshBasicMaterial({ color: '#fff1c9', fog: false, toneMapped: false }),
  );
  win.add(glass);
  // Frame and bars.
  const frame = 0.3;
  win.add(
    box(paneWidth + frame * 2, frame, 0.3, WOOD, 0, paneHeight / 2, 0.1),
    box(paneWidth + frame * 2, frame * 1.4, 0.4, WOOD, 0, -paneHeight / 2, 0.15),
    box(frame, paneHeight, 0.3, WOOD, -paneWidth / 2, 0, 0.1),
    box(frame, paneHeight, 0.3, WOOD, paneWidth / 2, 0, 0.1),
    box(0.12, paneHeight, 0.15, WOOD, 0, 0, 0.08),
  );
  for (const y of [-1.5, 0.5, 2.2]) win.add(box(paneWidth, 0.1, 0.15, WOOD, 0, y, 0.08));
  return win;
}

// A few long see-through beams that only add light. Brightest at the window, fading out.
function createLightShaft(from) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const along = context.createLinearGradient(0, 0, 0, 256);
  along.addColorStop(0, 'rgba(255,255,255,1)');
  along.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = along;
  context.fillRect(0, 0, 64, 256);
  // Soft sides.
  context.globalCompositeOperation = 'destination-in';
  const across = context.createLinearGradient(0, 0, 64, 0);
  across.addColorStop(0, 'rgba(0,0,0,0)');
  across.addColorStop(0.5, 'rgba(0,0,0,1)');
  across.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = across;
  context.fillRect(0, 0, 64, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const shaft = new THREE.Group();
  const towardsWindow = new THREE.Vector2(0.55, 0.85).normalize();
  const length = 18;
  [[3.2, 0, 0.16], [1.6, -1.1, 0.12], [2.2, 1.3, 0.1]].forEach(([beamWidth, sideways, opacity]) => {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(beamWidth, length),
      new THREE.MeshBasicMaterial({
        map: texture,
        color: '#ffd896',
        opacity,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    );
    beam.userData.opacity = opacity;
    beam.userData.isEffect = true;
    // The picture's top (bright end) points at the window.
    beam.rotation.z = -Math.atan2(towardsWindow.x, towardsWindow.y);
    beam.position.set(
      from.x - towardsWindow.x * (length / 2 - 1) + towardsWindow.y * sideways,
      from.y - towardsWindow.y * (length / 2 - 1) - towardsWindow.x * sideways,
      SHAFT_Z,
    );
    shaft.add(beam);
  });
  return shaft;
}
