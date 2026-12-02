// The 3D stage: renderer, camera, lights and debug grid.
//
// One tile is one unit. Tile (x, y) is centred on the point (x, y, 0), so it
// covers x-0.5..x+0.5 and y-0.5..y+0.5. The camera looks straight at it from +Z.

import * as THREE from 'three';

const FOV = 25;           // degrees, top to bottom. Narrow, so the view stays nearly flat.
const MARGIN = 0.75;      // empty space around the level, in tiles
const TILE_FRONT = 0.5;   // the front face of a tile is this far in front of z = 0
const ORTHO_DISTANCE = 50;

export function createStage(canvas, { ortho = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#efe3cb');

  // Simple lights for now: soft light everywhere, and a warm one from the upper right.
  const sun = new THREE.DirectionalLight('#ffe9c4', 2);
  sun.position.set(6, 8, 10);
  scene.add(new THREE.HemisphereLight('#fff6e6', '#b8a58c', 2), sun);

  const camera = ortho
    ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
    : new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

  let levelWidth = 1;
  let levelHeight = 1;

  // Place the camera so the whole level fits, whatever shape the window is.
  function fitCamera() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width === 0 || height === 0) return; // minimised window
    const aspect = width / height;
    renderer.setSize(width, height, false);

    // Half the height we must show. A narrow window is limited by the level's width instead.
    const halfHeight = Math.max(
      levelHeight / 2 + MARGIN,
      (levelWidth / 2 + MARGIN) / aspect,
    );

    let distance = ORTHO_DISTANCE;
    if (ortho) {
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.right = halfHeight * aspect;
      camera.left = -halfHeight * aspect;
    } else {
      camera.aspect = aspect;
      distance = TILE_FRONT + halfHeight / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    }

    const centreX = (levelWidth - 1) / 2;
    const centreY = (levelHeight - 1) / 2;
    camera.position.set(centreX, centreY, distance);
    camera.far = distance + 50;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', fitCamera);
  fitCamera();

  return {
    scene,
    setLevelSize(width, height) {
      levelWidth = width;
      levelHeight = height;
      fitCamera();
    },
    render() {
      renderer.render(scene, camera);
    },
  };
}

// Thin lines around every tile, with a darker outline around the whole level.
export function createDebugGrid(width, height) {
  const left = -0.5;
  const bottom = -0.5;
  const right = width - 0.5;
  const top = height - 0.5;

  const inner = [];
  for (let x = 1; x < width; x++) inner.push(x - 0.5, bottom, 0, x - 0.5, top, 0);
  for (let y = 1; y < height; y++) inner.push(left, y - 0.5, 0, right, y - 0.5, 0);

  const outline = [
    left, bottom, 0, right, bottom, 0,
    right, bottom, 0, right, top, 0,
    right, top, 0, left, top, 0,
    left, top, 0, left, bottom, 0,
  ];

  const grid = new THREE.Group();
  grid.add(makeLines(inner, '#b9a988'), makeLines(outline, '#6f5640'));
  grid.position.z = TILE_FRONT + 0.01; // just in front of the tiles
  return grid;
}

function makeLines(points, color) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color }));
}
