// Everything behind the level: the window, wooden beams, props, the light shaft and the dust.
//
// It all sits at z = -2 to -6, behind the play area, and the stage's haze makes it softer and
// lower in contrast than the gameplay objects. Nothing here is ever on the grid.

import * as THREE from 'three';
import { createDustMotes, createGlow } from './effects.js';
import { Foliage, createRandom } from './foliage.js';

const WOOD = '#a37c58';
const IVY = ['#5d8468', '#6f9677', '#4d7360', '#86a885'];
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

  // A big soft bloom, as if the sun were pouring in.
  const bloom = createGlow('#e6e6dc', 14, 0.2);
  bloom.position.set(windowCentre.x, windowCentre.y, windowCentre.z + 0.6);
  root.add(bloom, growIvy(level, windowCentre));

  // Pale light falling from the window down to the left.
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
    new THREE.MeshBasicMaterial({ map: paintGarden(), fog: false, toneMapped: false }),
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

// The plants that are taking over the room: along the ceiling, down the beams, round the window.
// Thickest in the corners, and only at the top, so the middle stays calm behind the level.
function growIvy({ width, height }, windowCentre) {
  const top = height - 0.5;
  const ivy = new Foliage(createRandom(width * 13 + height), IVY);
  const { random } = ivy;
  for (let x = -5; x < width + 5; x += 0.42) {
    const corner = Math.min(Math.abs(x - width / 2) / (width / 2), 1.2); // 0 in the middle, 1 at the sides
    if (random() > 0.45 + 0.55 * corner) continue; // gaps, more of them towards the middle
    const length = random() ** 2 * (1.2 + 3 * corner ** 3);
    ivy.strand(x + random() * 0.3, top + 0.9 + random() * 0.5, -5.2 + random() * 0.6, length + 0.8, 0.34 + random() * 0.16);
  }
  for (const x of [1, width * 0.43]) {
    for (let i = 0; i < 3; i++) ivy.strand(x + (i - 1) * 0.28, top + 0.4 - random(), -5.5, 1.5 + random() * 3.5, 0.36);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      ivy.strand(windowCentre.x + side * (2.2 + random() * 0.5), windowCentre.y + 3.3, windowCentre.z + 0.5 + random() * 0.3, 2 + random() * 4, 0.42);
    }
  }
  return ivy.build();
}

// The view outside: sunny leaves, out of focus.
function paintGarden() {
  const canvas = document.createElement('canvas');
  canvas.width = 220;
  canvas.height = 300;
  const context = canvas.getContext('2d');
  const sky = context.createLinearGradient(220, 0, 0, 300);
  sky.addColorStop(0, '#fff6dc');
  sky.addColorStop(0.5, '#d3e5ea');
  sky.addColorStop(1, '#9fc0c8');
  context.fillStyle = sky;
  context.fillRect(0, 0, 220, 300);
  const random = createRandom(5);
  for (let i = 0; i < 70; i++) {
    const x = random() * 220;
    const y = 300 - random() ** 1.5 * 300; // more of them lower down
    const r = 14 + random() * 30;
    const blob = context.createRadialGradient(x, y, 0, x, y, r);
    const tone = random() < 0.6 ? '112,154,128' : '255,248,222';
    blob.addColorStop(0, `rgba(${tone},0.42)`);
    blob.addColorStop(1, `rgba(${tone},0)`);
    context.fillStyle = blob;
    context.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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
  [[4.2, 0, 0.17], [1.4, -1.3, 0.13], [2, 1.9, 0.12]].forEach(([beamWidth, sideways, opacity]) => {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(beamWidth, length),
      new THREE.MeshBasicMaterial({
        map: texture,
        color: '#eef3f2',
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
