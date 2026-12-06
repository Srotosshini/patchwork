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

export function createGround() {
  return mesh(new THREE.BoxGeometry(1, 1, 1), '#8a6a4f');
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

export function createWormHead() {
  return group(
    mesh(new THREE.SphereGeometry(0.5, 32, 24), '#c9a9dc'),
    mesh(new THREE.SphereGeometry(0.07, 12, 12), '#2e2433', -0.17, 0.06, 0.45),
    mesh(new THREE.SphereGeometry(0.07, 12, 12), '#2e2433', 0.17, 0.06, 0.45),
  );
}

export function createWormBody() {
  return mesh(new THREE.SphereGeometry(0.45, 32, 24), '#b48fcb');
}
