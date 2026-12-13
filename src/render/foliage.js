// Leaves, ivy and little white flowers. They're only decoration, never on the grid.
//
// Collect as many as you like with a Foliage, then build() draws them all in three goes, which
// keeps hundreds of leaves quick to draw.

import * as THREE from 'three';

// The same "random" numbers every time, so a level always looks the same.
export function createRandom(seed) {
  let value = (seed * 7919 + 17) % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

export class Foliage {
  constructor(random, colors = ['#5f8f5c', '#76a46c', '#8fb981', '#4e7c55']) {
    this.random = random;
    this.colors = colors;
    this.leaves = [];
    this.flowers = [];
    this.stems = [];
  }

  // One leaf. "angle" is where its tip points: 0 is down, in radians.
  leaf(x, y, z, size, angle = 0) {
    const { random } = this;
    const tilt = new THREE.Euler((random() - 0.5) * 0.9, (random() - 0.5) * 1.1, angle);
    const color = new THREE.Color(this.colors[Math.floor(random() * this.colors.length)]);
    this.leaves.push({ place: matrixFor(x, y, z, tilt, size), color });
  }

  // A loose bunch of leaves, fanning out downwards.
  bunch(x, y, z, count, size, spread = 0.35) {
    const { random } = this;
    for (let i = 0; i < count; i++) {
      const side = (random() - 0.5) * 2;
      this.leaf(x + side * spread, y - random() * spread * 0.45, z + random() * 0.06, size * (0.7 + random() * 0.6), side * 0.9);
    }
  }

  // A strand of ivy hanging down, with leaves on alternate sides, smaller towards the end.
  strand(x, y, z, length, size) {
    const { random } = this;
    const step = size * 0.4;
    const wave = random() * 6;
    for (let down = 0, i = 0; down < length; down += step, i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const sway = Math.sin(down * 2.2 + wave) * 0.08;
      const s = size * (1 - 0.5 * (down / length)) * (0.8 + random() * 0.4);
      this.leaf(x + sway + side * s * 0.12, y - down, z + random() * 0.05, s, side * (0.55 + random() * 0.5));
      // The stem, in short pieces that follow the sway.
      const next = Math.sin((down + step) * 2.2 + wave) * 0.08;
      this.stems.push({
        place: matrixFor(x + (sway + next) / 2, y - down - step / 2, z - 0.02, new THREE.Euler(0, 0, Math.atan2(next - sway, step)), size * 0.07, step * 1.15),
        color: new THREE.Color('#4f5f4c'),
      });
    }
  }

  flower(x, y, z, size) {
    const tilt = new THREE.Euler((this.random() - 0.5) * 0.5, (this.random() - 0.5) * 0.5, this.random() * 6);
    this.flowers.push({ place: matrixFor(x, y, z, tilt, size), color: new THREE.Color('#ffffff') });
  }

  build() {
    const root = new THREE.Group();
    if (this.leaves.length > 0) root.add(makeInstances(leafShape(), this.leaves));
    if (this.stems.length > 0) root.add(makeInstances(new THREE.PlaneGeometry(1, 1), this.stems, false));
    if (this.flowers.length > 0) root.add(makeInstances(flowerShape(), this.flowers));
    return root;
  }
}

function matrixFor(x, y, z, tilt, size, tall = size) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(tilt),
    new THREE.Vector3(size, tall, size),
  );
}

function makeInstances(geometry, items, vertexColors = true) {
  const material = new THREE.MeshStandardMaterial({ vertexColors, side: THREE.DoubleSide, roughness: 0.85 });
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  items.forEach(({ place, color }, i) => {
    mesh.setMatrixAt(i, place);
    mesh.setColorAt(i, color);
  });
  mesh.userData.isEffect = true; // the ?debug boxes skip it
  return mesh;
}

// A pointed oval hanging from its stem, folded a little along its middle. One unit long.
function leafShape() {
  const edge = [[0, 0], [0.34, -0.08], [0.46, -0.36], [0.28, -0.7], [0, -1]];
  const points = [];
  const shades = [];
  for (const side of [1, -1]) {
    for (let i = 0; i < edge.length - 1; i++) {
      const [x0, y0] = edge[i];
      const [x1, y1] = edge[i + 1];
      const middle = -0.45;
      points.push(0, middle, 0.08, side * x0, y0, 0, side * x1, y1, 0);
      const light = side > 0 ? 1 : 0.82; // one half catches more light
      for (const shade of [light * 0.85, light, light]) shades.push(shade, shade, shade);
    }
  }
  return shapeFrom(points, shades);
}

// Five round white petals and a yellow middle. One unit across.
function flowerShape() {
  const points = [];
  const shades = [];
  const disc = (cx, cy, z, radius, [r, g, b]) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const c = ((i + 1) / 6) * Math.PI * 2;
      points.push(cx, cy, z, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, z, cx + Math.cos(c) * radius, cy + Math.sin(c) * radius, z);
      for (let k = 0; k < 3; k++) shades.push(r, g, b);
    }
  };
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    disc(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0, 0.21, [1, 0.97, 0.88]);
  }
  disc(0, 0, 0.03, 0.13, [0.95, 0.68, 0.2]);
  return shapeFrom(points, shades);
}

function shapeFrom(points, shades) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  geometry.computeVertexNormals();
  return geometry;
}
