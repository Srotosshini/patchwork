// Simple coloured shapes that stand in for the real 3D models.
//
// Each one is sized like its model will be (the table in section 5 of the brief), and its
// origin is the centre of its tile. So an object on tile (x, y) just goes to position (x, y, 0).

import * as THREE from 'three';

const FLOOR = -0.5; // the bottom of a tile, measured from its centre

const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });

function mesh(geometry, color, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, material(color));
  result.position.set(x, y, z);
  return result;
}

function group(...parts) {
  const result = new THREE.Group();
  result.add(...parts);
  return result;
}

// Weathered wood, with a faint darker edge so neighbouring blocks read as separate blocks.
export function createGround() {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(box),
    new THREE.LineBasicMaterial({ color: '#6b4f39' }),
  );
  return group(mesh(box, '#8a6a4f'), edges);
}

// Lighter wood than the ground, with a dark outline, so it clearly looks movable.
export function createCrate() {
  const size = 0.94;
  const box = new THREE.BoxGeometry(size, size, size);
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(box),
    new THREE.LineBasicMaterial({ color: '#7a5432' }),
  );
  const crate = group(mesh(box, '#e0b878'), outline);
  // A diagonal plank across the front.
  const plank = mesh(new THREE.BoxGeometry(1.1, 0.12, 0.04), '#c2935a', 0, 0, size / 2);
  plank.rotation.z = Math.PI / 4;
  crate.add(plank);
  crate.position.y = FLOOR + size / 2;
  return group(crate);
}

// Sharp green spikes with red tips.
export function createThorns() {
  const thorns = new THREE.Group();
  [-0.36, -0.12, 0.12, 0.36].forEach((x, i) => {
    const height = i % 2 === 0 ? 0.6 : 0.48;
    const tip = height * 0.4;
    thorns.add(
      mesh(new THREE.ConeGeometry(0.12, height, 8), '#4f7044', x, FLOOR + height / 2),
      // Slightly wider than the green cone at the same height, so the red shows.
      mesh(new THREE.ConeGeometry(0.06, tip, 8), '#c8402f', x, FLOOR + height - tip / 2 + 0.01),
    );
  });
  return thorns;
}

// An embroidery hoop on two legs.
export function createCreationSpot() {
  const hoopY = FLOOR + 0.9;
  const face = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 32), '#fff3d6', 0, hoopY);
  face.rotation.x = Math.PI / 2;
  const leftLeg = mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), '#b98a4e', -0.3, FLOOR + 0.24);
  const rightLeg = mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), '#b98a4e', 0.3, FLOOR + 0.24);
  leftLeg.rotation.z = -0.3;
  rightLeg.rotation.z = 0.3;
  return group(
    mesh(new THREE.TorusGeometry(0.53, 0.07, 12, 40), '#f0bb45', 0, hoopY),
    face,
    leftLeg,
    rightLeg,
  );
}

// A round blue button with four holes, facing the camera.
function createButton() {
  const radius = 0.45;
  const disc = mesh(new THREE.CylinderGeometry(radius, radius, 0.16, 32), '#5f86c4');
  disc.rotation.x = Math.PI / 2;
  const button = group(disc, mesh(new THREE.TorusGeometry(radius - 0.06, 0.06, 10, 32), '#7fa3d9', 0, 0, 0.08));
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const hole = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), '#2f4672', x * 0.11, y * 0.11, 0.085);
    hole.rotation.x = Math.PI / 2;
    button.add(hole);
  }
  button.position.y = FLOOR + radius;
  return group(button);
}

// A simple shape for each friend's craft object, sitting on the floor of its tile.
const FRIEND_SHAPES = {
  button: createButton,
  spool: () => group(
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), '#c99a6b', 0, FLOOR + 0.06),
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.66, 24), '#d27a8c', 0, FLOOR + 0.45),
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), '#c99a6b', 0, FLOOR + 0.84),
  ),
  ribbon: () => group(
    mesh(new THREE.BoxGeometry(0.8, 0.5, 0.2), '#e07a8a', 0, FLOOR + 0.45),
    mesh(new THREE.BoxGeometry(0.22, 0.9, 0.24), '#c95f71', 0, FLOOR + 0.45),
  ),
  safetypin: () => group(
    mesh(new THREE.CapsuleGeometry(0.1, 0.6, 6, 12), '#b9c2c9', -0.15, FLOOR + 0.45),
    mesh(new THREE.CapsuleGeometry(0.1, 0.6, 6, 12), '#b9c2c9', 0.15, FLOOR + 0.45),
    mesh(new THREE.BoxGeometry(0.46, 0.16, 0.24), '#e3b65a', 0, FLOOR + 0.82),
  ),
  bead: () => mesh(new THREE.SphereGeometry(0.42, 24, 16), '#8fbf9a', 0, FLOOR + 0.43),
  thimble: () => mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.86, 24), '#c8b07a', 0, FLOOR + 0.43),
};

// A friend's craft object, or (alive) the same shape with a face.
export function createFriend(name, alive = false) {
  const friend = group(FRIEND_SHAPES[name]());
  if (alive) {
    friend.add(
      mesh(new THREE.SphereGeometry(0.06, 12, 12), '#2e2433', -0.14, 0, 0.47),
      mesh(new THREE.SphereGeometry(0.06, 12, 12), '#2e2433', 0.14, 0, 0.47),
    );
  }
  return friend;
}

// The eyes are named "eye" so the Worm can blink (only the placeholder can: a model's eyes
// are part of its texture).
export function createWormHead() {
  const eyes = [-0.17, 0.17].map((x) => {
    const eye = mesh(new THREE.SphereGeometry(0.07, 12, 12), '#2e2433', x, 0.06, 0.45);
    eye.name = 'eye';
    return eye;
  });
  return group(
    mesh(new THREE.SphereGeometry(0.5, 32, 24), '#c9a9dc'),
    ...eyes,
    // Soft pink cheeks.
    mesh(new THREE.SphereGeometry(0.06, 12, 12), '#eaa3b2', -0.27, -0.08, 0.41),
    mesh(new THREE.SphereGeometry(0.06, 12, 12), '#eaa3b2', 0.27, -0.08, 0.41),
  );
}

export function createWormBody() {
  return mesh(new THREE.SphereGeometry(0.45, 32, 24), '#b48fcb');
}

// ---------- Decor: background props, always soft and rounded, never spiky ----------
// Each is centred on its origin, about the size of its fit box in assets.config.js.

const LEAF = '#8ea476';
const POT = '#c98f72';

// A round, soft leaf: a flattened ball.
function leaf(x, y, z, size = 0.32) {
  const result = mesh(new THREE.SphereGeometry(size, 12, 8), LEAF, x, y, z);
  result.scale.set(1, 0.6, 0.45);
  return result;
}

export function createDecorPlant() {
  const plant = group(
    mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.7, 20), POT, 0, -0.55),
    mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 20), '#b67d62', 0, -0.2),
  );
  [[0, 0.5], [-0.38, 0.25], [0.38, 0.3], [-0.2, 0.75], [0.25, 0.8], [0, 0.15]].forEach(([x, y], i) => {
    const l = leaf(x, y, (i % 2) * 0.1, 0.34);
    l.rotation.z = x * 1.2;
    plant.add(l);
  });
  return plant;
}

export function createDecorHangingPlant() {
  const plant = group(
    mesh(new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), POT, 0, 0.55),
    mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 20), '#b67d62', 0, 0.55),
  );
  // Trailing strands of round leaves.
  for (const x of [-0.3, 0, 0.3]) {
    for (let i = 0; i < 4; i++) plant.add(leaf(x + (i % 2) * 0.08, 0.35 - i * 0.3 - Math.abs(x), 0.1, 0.2));
  }
  return plant;
}

export function createDecorShelf() {
  const shelf = group(mesh(new THREE.BoxGeometry(3, 0.14, 0.8), '#8a6a4f', 0, -0.73));
  // Jars and spools of thread.
  const things = [
    [-1.15, new THREE.CylinderGeometry(0.22, 0.22, 0.6, 16), '#a9c3c0'],
    [-0.6, new THREE.CylinderGeometry(0.18, 0.18, 0.45, 16), '#d9a5a0'],
    [-0.1, new THREE.CylinderGeometry(0.24, 0.24, 0.75, 16), '#c7c09a'],
    [0.5, new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), '#b3c3d6'],
    [1.05, new THREE.CylinderGeometry(0.26, 0.26, 0.4, 16), '#e0c48e'],
  ];
  for (const [x, geometry, color] of things) {
    geometry.computeBoundingBox();
    const height = geometry.boundingBox.max.y * 2;
    shelf.add(mesh(geometry, color, x, -0.66 + height / 2));
  }
  shelf.add(leaf(1.3, -0.4, 0.2, 0.28), leaf(-1.4, -0.5, 0.25, 0.24));
  return shelf;
}

export function createDecorLamp() {
  const shade = mesh(
    new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4),
    '#5f7a5c', 0, -0.1,
  );
  shade.material.side = THREE.DoubleSide;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffe7b0' }),
  );
  bulb.position.y = -0.22;
  return group(shade, bulb, mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 12), '#4a5a45', 0, 0.55));
}

export function createDecorFrame() {
  const frame = group(
    mesh(new THREE.BoxGeometry(1.4, 1.8, 0.1), '#9b7552'),
    mesh(new THREE.BoxGeometry(1.15, 1.55, 0.04), '#f1e6cf', 0, 0, 0.05),
  );
  // A simple embroidered flower on the cloth.
  frame.add(
    mesh(new THREE.BoxGeometry(0.05, 0.6, 0.02), '#7e9a6a', 0, -0.25, 0.08),
    leaf(-0.15, -0.3, 0.08, 0.14),
    leaf(0.15, -0.2, 0.08, 0.14),
    mesh(new THREE.SphereGeometry(0.16, 12, 8), '#e2a7a7', 0, 0.12, 0.08),
  );
  return frame;
}
