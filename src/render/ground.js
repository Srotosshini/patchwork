// The ground: what the Worm walks on, built to look like old carpentry instead of a grid.
//
//   corners       the platform_block model, with its iron brackets
//   open edges    long wooden beams: on top, down the sides and underneath
//   the inside    calm dark panels, darker the deeper they are, so the edges stand out
//   on top        soft moss, with ivy hanging over the front
//
// The wood pictures in textures/ were cut from the platform_block model, so they match it.
// Everything except the corners is joined into a few big shapes, which is quick to draw.

import * as THREE from 'three';
import { Foliage, createRandom } from './foliage.js';

const PANEL_FRONT = 0.4;   // the panels sit back a little...
const BEAM_FRONT = 0.5;    // ...behind the beams
const TOP_BEAM = 0.4;      // how tall the beam you walk on is
const SIDE_BEAM = 0.24;
const BELOW = 5;           // ground at the bottom of a level carries on down, out of sight
const PLANK_ROWS = 3;      // textures/planks.jpg has three planks, one above the other
const MOSS = ['#6f9668', '#7fa676', '#5f8660', '#93b585'];

// isSolid(x, y) says where there's ground; isBare(x, y) where no plants should grow.
export function createGround({ minX, maxX, minY, maxY, isSolid, isBare = () => false, seed = 1 }, assets) {
  const root = new THREE.Group();
  const random = createRandom(seed);
  const solid = (x, y) => (y < minY ? y >= minY - BELOW && isSolid(x, minY) : isSolid(x, y));
  const isTop = (x, y) => solid(x, y) && !solid(x, y + 1);
  const isCorner = (x, y) => isTop(x, y) && (!solid(x - 1, y) || !solid(x + 1, y));

  const panels = new Shape();
  const beams = new Shape();
  const foliage = new Foliage(random);
  const moss = [];

  // How many tiles in from the open air, for the darkening.
  const depthOf = (x, y) => {
    for (let d = 0; d < 4; d++) {
      for (let i = -d; i <= d; i++) {
        const j = d - Math.abs(i);
        if (!solid(x + i, y + j) || !solid(x + i, y - j)) return d;
      }
    }
    return 4;
  };
  const shadeAt = (x, y) => { // at the corner where four tiles meet
    const depth = (depthOf(x, y) + depthOf(x + 1, y) + depthOf(x, y + 1) + depthOf(x + 1, y + 1)) / 4;
    return THREE.MathUtils.lerp(0.85, 0.45, Math.min(depth / 3, 1));
  };

  for (let y = minY - BELOW; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (!solid(x, y)) continue;
      if (isCorner(x, y)) {
        const block = assets.create('platform_block');
        block.position.set(x, y, 0);
        root.add(block);
      } else {
        panels.panel(x, y, [shadeAt(x - 1, y - 1), shadeAt(x, y - 1), shadeAt(x, y), shadeAt(x - 1, y)], {
          left: !solid(x - 1, y), right: !solid(x + 1, y), bottom: !solid(x, y - 1),
        });
      }
    }
  }

  // Calls use(from, to) for each stretch of tiles in a row (or column) that passes the test.
  const stretches = (from, to, test, use) => {
    for (let i = from; i <= to; i++) {
      if (!test(i)) continue;
      let end = i;
      while (end < to && test(end + 1)) end++;
      use(i - 0.5, end + 0.5);
      i = end;
    }
  };
  // Splits a stretch into planks of two or three tiles, each very slightly different.
  const planks = (from, to, use) => {
    let at = from;
    while (at < to - 0.01) {
      let length = 2 + Math.floor(random() * 2);
      if (to - at - length < 1) length = to - at;
      use(at + 0.008, at + length - 0.008, Math.floor(random() * PLANK_ROWS), (random() - 0.5) * 0.03);
      at += length;
    }
  };

  for (let y = minY - BELOW; y <= maxY; y++) {
    stretches(minX, maxX, (x) => isTop(x, y) && !isCorner(x, y), (from, to) => planks(from, to, (a, b, row, jut) => {
      beams.beam(a, b, y + 0.5 - TOP_BEAM, y + 0.5, BEAM_FRONT + 0.02 + jut, row, false, 1);
    }));
    stretches(minX, maxX, (x) => solid(x, y) && !solid(x, y - 1) && !isCorner(x, y), (from, to) => planks(from, to, (a, b, row, jut) => {
      beams.beam(a, b, y - 0.5, y - 0.5 + SIDE_BEAM, BEAM_FRONT - 0.04 + jut, row, false, 0.75);
    }));
  }
  for (let x = minX; x <= maxX; x++) {
    for (const side of [-1, 1]) {
      const edge = x + side * 0.5;
      stretches(minY - BELOW, maxY, (y) => solid(x, y) && !solid(x + side, y) && !isCorner(x, y), (from, to) => planks(from, to, (a, b, row, jut) => {
        beams.beam(a, b, Math.min(edge, edge - side * SIDE_BEAM), Math.max(edge, edge - side * SIDE_BEAM), BEAM_FRONT - 0.04 + jut, row, true, 0.85);
      }));
    }
  }

  // Moss and plants along the top.
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (!isTop(x, y)) continue;
      const top = y + 0.5;
      for (let i = 0; i < 4; i++) {
        moss.push({ x: x - 0.375 + i * 0.25, y: top - 0.015, wide: 0.2 + random() * 0.1, high: 0.045 + random() * 0.025, color: MOSS[Math.floor(random() * MOSS.length)] });
      }
      if (isBare(x, y + 1)) continue; // thorns stand here: keep them easy to read
      const front = BEAM_FRONT + 0.06;
      if (random() < 0.6) foliage.bunch(x + (random() - 0.5) * 0.5, top + 0.03, front, 4 + Math.floor(random() * 5), 0.2);
      if (random() < 0.34) {
        // Ivy only hangs where there's ground behind it, so it never looks like something in the way.
        let room = 0;
        while (room < 3 && solid(x, y - room)) room++;
        foliage.strand(x + (random() - 0.5) * 0.6, top, front, Math.min(0.5 + random() * 1.8, room - 0.1), 0.2);
      }
      if (random() < 0.16) foliage.flower(x + (random() - 0.5) * 0.7, top - 0.02 - random() * 0.1, front + 0.09, 0.2);
    }
  }

  root.add(panels.build('panel.jpg', new THREE.Color(2.1, 2.6, 3.7), true), beams.build('planks.jpg', new THREE.Color(2.6, 2.75, 3.1), false), buildMoss(moss), foliage.build());
  return root;
}

// Collects flat four-cornered pieces, then joins them into one mesh.
class Shape {
  points = [];
  normals = [];
  uvs = [];
  shades = [];
  indexes = [];

  // corners: four [x, y, z], anticlockwise. uv: [u, v] for each. shade: one brightness or four.
  piece(corners, normal, uv, shade) {
    const first = this.points.length / 3;
    corners.forEach((corner, i) => {
      const light = Array.isArray(shade) ? shade[i] : shade;
      this.points.push(...corner);
      this.normals.push(...normal);
      this.uvs.push(...uv[i]);
      this.shades.push(light, light, light);
    });
    this.indexes.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  // The inside of one tile. The picture carries on from tile to tile, so no grid shows.
  panel(x, y, shades, open) {
    const [l, r, b, t] = [x - 0.5, x + 0.5, y - 0.5, y + 0.5];
    const [f, k] = [PANEL_FRONT, -0.5];
    const uv = (u, v) => [u / 2.6, v / 2.6];
    this.piece([[l, b, f], [r, b, f], [r, t, f], [l, t, f]], [0, 0, 1], [uv(l, b), uv(r, b), uv(r, t), uv(l, t)], shades);
    if (open.left) this.piece([[l, b, k], [l, b, f], [l, t, f], [l, t, k]], [-1, 0, 0], [uv(k, b), uv(f, b), uv(f, t), uv(k, t)], 0.7);
    if (open.right) this.piece([[r, b, f], [r, b, k], [r, t, k], [r, t, f]], [1, 0, 0], [uv(f, b), uv(k, b), uv(k, t), uv(f, t)], 0.7);
    if (open.bottom) this.piece([[l, b, k], [r, b, k], [r, b, f], [l, b, f]], [0, -1, 0], [uv(l, k), uv(r, k), uv(r, f), uv(l, f)], 0.5);
  }

  // A long plank. from/to run along it; low/high are its edges the other way.
  beam(from, to, low, high, front, row, upright, light) {
    const back = -0.5;
    const v0 = 1 - (row + 0.97) / PLANK_ROWS;
    const v1 = 1 - (row + 0.03) / PLANK_ROWS;
    const u1 = Math.min((to - from) / 3, 1);
    const [l, r, b, t] = upright ? [low, high, from, to] : [from, to, low, high];
    const face = upright ? [[0, v1], [0, v0], [u1, v0], [u1, v1]] : [[0, v0], [u1, v0], [u1, v1], [0, v1]];
    this.piece([[l, b, front], [r, b, front], [r, t, front], [l, t, front]], [0, 0, 1], face, light);
    this.piece([[l, t, front], [r, t, front], [r, t, back], [l, t, back]], [0, 1, 0], face, light);
    this.piece([[l, b, back], [r, b, back], [r, b, front], [l, b, front]], [0, -1, 0], face, light * 0.7);
    this.piece([[l, b, back], [l, b, front], [l, t, front], [l, t, back]], [-1, 0, 0], face, light * 0.85);
    this.piece([[r, b, front], [r, b, back], [r, t, back], [r, t, front]], [1, 0, 0], face, light * 0.85);
  }

  build(picture, color, repeats) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.shades, 3));
    geometry.setIndex(this.indexes);
    const map = pictures.get(picture) ?? null;
    if (map && repeats) map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      map, color: map ? color : '#6b4f3a', vertexColors: true, roughness: 0.9,
    }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

const pictures = new Map(); // loaded once, then shared by every level

// Call this before making any ground, so the wood never shows up late. If a picture won't load,
// the ground is simply plain brown.
export async function loadWoodPictures() {
  await Promise.all(['panel.jpg', 'planks.jpg'].map(async (file) => {
    try {
      const texture = await new THREE.TextureLoader().loadAsync(`./textures/${file}`);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      pictures.set(file, texture);
    } catch {
      console.warn(`Patchwork: couldn't load textures/${file}, so plain wood is used.`);
    }
  }));
}

// Low rounded cushions, overlapping so they read as one soft layer.
function buildMoss(cushions) {
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 6),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    cushions.length,
  );
  const place = new THREE.Matrix4();
  cushions.forEach(({ x, y, wide, high, color }, i) => {
    place.makeScale(wide, high, 0.56);
    place.setPosition(x, y, 0);
    mesh.setMatrixAt(i, place);
    mesh.setColorAt(i, new THREE.Color(color));
  });
  mesh.receiveShadow = true;
  return mesh;
}
