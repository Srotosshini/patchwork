// The 3D stage: renderer, camera, lights, the back wall and the debug grid.
//
// One tile is one unit. Tile (x, y) is centred on the point (x, y, 0), so it
// covers x-0.5..x+0.5 and y-0.5..y+0.5. The camera looks straight at it from +Z.

import * as THREE from 'three';
import { listFolder } from './assets.js';

const FOV = 25;           // degrees, top to bottom. Narrow, so the view stays nearly flat.
const MARGIN = 0.75;      // empty space around the level, in tiles
const TILE_FRONT = 0.5;   // the front face of a tile is this far in front of z = 0
const ORTHO_DISTANCE = 50;

const WALL_Z = -8;        // the back wall, behind all the decor (which sits at z = -2 to -6)
const WALL_FILE = 'wall.png';
const HAZE_COLOR = '#a9bcc4'; // far things fade towards this, so the decor stays soft

// The camera drifts a little towards the Worm and sways slowly. Because it keeps looking at the
// middle of the level, the level hardly moves but the decor behind it shifts: that's the parallax.
const DRIFT_X = 0.7;      // tiles, at most
const DRIFT_Y = 0.35;
const SWAY = 0.12;
const DRIFT_SPEED = 2;    // how quickly it follows (bigger is faster)

// The warm window light comes from the upper right, a little in front.
const SUN_DIRECTION = new THREE.Vector3(0.55, 0.75, 0.38).normalize();

export function createStage(canvas, { ortho = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the models' painted colours as they were made
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // soft edges come from shadow.radius below

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(HAZE_COLOR);
  scene.fog = new THREE.Fog(HAZE_COLOR, 50, 60); // set properly in fitCamera

  // The room is a soft, dusty blue. A gentle cream sun comes from the window, so the tops and
  // right-hand sides of things light up warm against the cool shadows.
  scene.add(new THREE.HemisphereLight('#dbe8ff', '#66708a', 2));
  const sun = new THREE.DirectionalLight('#ffe6c2', 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  // A faint cool light from the front left, so the Worm's face never sits in shadow.
  const fill = new THREE.DirectionalLight('#f4f3ff', 1.1);
  fill.position.set(-4, 2, 10);
  scene.add(fill);

  const wall = createWall();
  scene.add(wall);

  const camera = ortho
    ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
    : new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

  let levelWidth = 1;
  let levelHeight = 1;
  let view = null;                    // the ending's own framing (see setView), or null
  const base = new THREE.Vector3();   // where the camera sits with no drift
  const centre = new THREE.Vector3(); // the middle of the level, which it always looks at
  const drift = new THREE.Vector2();

  // Shakes and zooms, for big moments. Players who ask their computer for less motion get none.
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let shakeAmount = 0; // tiles; it dies away quickly
  let zoom = 0;        // 0 is normal; 0.05 is 5% closer
  let zoomTarget = 0;
  let zoomHoldMs = 0;
  const shakeOffset = new THREE.Vector2();

  function resize() {
    if (window.innerWidth === 0 || window.innerHeight === 0) return; // minimised window
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    fitCamera();
  }

  // Place the camera so the whole level fits, whatever shape the window is.
  // The ending instead says where to look and how much to show.
  function fitCamera() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width === 0 || height === 0) return; // minimised window
    const aspect = width / height;

    // Half the height we must show. A narrow window is limited by the level's width instead.
    const halfHeight = view ? Math.max(view.halfHeight, (view.halfWidth ?? 0) / aspect) : Math.max(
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

    if (view) centre.set(view.x, view.y, 0);
    else centre.set((levelWidth - 1) / 2, (levelHeight - 1) / 2, 0);
    base.set(centre.x, centre.y, distance);
    camera.far = distance - WALL_Z + 20;
    camera.updateProjectionMatrix();
    placeCamera();

    // The haze starts just behind the level, so the level itself is never faded.
    scene.fog.near = distance + 0.6;
    scene.fog.far = distance + 12;

    // The wall must fill the view, even with the drift, and keep its picture's shape.
    const wallHalfHeight = ortho ? halfHeight : (distance - WALL_Z) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const coverHeight = 2 * (wallHalfHeight + DRIFT_Y + 1);
    const coverWidth = 2 * (wallHalfHeight * aspect + DRIFT_X + 1);
    const pictureAspect = wall.userData.aspect;
    const scale = Math.max(coverHeight, coverWidth / pictureAspect);
    wall.scale.set(scale * pictureAspect, scale, 1);
    wall.position.set(centre.x, centre.y, WALL_Z);

    // The sun's shadows only need to cover the level.
    const reach = Math.max(levelWidth, levelHeight) / 2 + 3;
    sun.target.position.copy(centre);
    sun.position.copy(centre).addScaledVector(SUN_DIRECTION, 30);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  function placeCamera() {
    const z = centre.z + (base.z - centre.z) * (1 - zoom);
    camera.position.set(base.x + drift.x + shakeOffset.x, base.y + drift.y + shakeOffset.y, z);
    camera.lookAt(centre.x + shakeOffset.x, centre.y + shakeOffset.y, centre.z);
  }

  window.addEventListener('resize', resize);
  resize();
  loadWallPicture(wall, fitCamera);

  return {
    scene,
    setLevelSize(width, height) {
      levelWidth = width;
      levelHeight = height;
      fitCamera();
    },
    // newView: { x, y, halfHeight } to look there (the ending pans with it every frame), and
    // halfWidth too if that much must fit across,
    // or null to fit the level again.
    setView(newView) {
      view = newView;
      fitCamera();
    },
    // A little shake. "amount" is in tiles; 0.1 is a big bump.
    shake(amount) {
      if (!calm) shakeAmount = Math.max(shakeAmount, amount);
    },
    // Moves in a little closer for a moment, then back. "amount" 0.05 is 5% closer.
    punch(amount, holdMs = 400) {
      if (calm || ortho) return;
      zoomTarget = amount;
      zoomHoldMs = holdMs;
    },
    // focus: the Worm's head position, or null to drift back to the middle.
    update(ms, now, focus) {
      shakeAmount *= Math.exp(-ms / 90);
      if (shakeAmount < 0.002) shakeAmount = 0;
      shakeOffset.set(
        shakeAmount * Math.sin(now * 0.09),
        shakeAmount * Math.sin(now * 0.11 + 1.3),
      );
      zoomHoldMs -= ms;
      if (zoomHoldMs <= 0) zoomTarget = 0;
      zoom += (zoomTarget - zoom) * (1 - Math.exp(-ms / (zoomTarget > zoom ? 120 : 450)));
      if (ortho) {
        placeCamera(); // no drift, but a shake still shows
        return;
      }
      const targetX = focus ? DRIFT_X * THREE.MathUtils.clamp((focus.x - centre.x) / (levelWidth / 2), -1, 1) : 0;
      const targetY = focus ? DRIFT_Y * THREE.MathUtils.clamp((focus.y - centre.y) / (levelHeight / 2), -1, 1) : 0;
      const follow = 1 - Math.exp(-DRIFT_SPEED * ms / 1000);
      drift.x += (targetX + SWAY * Math.sin(now / 4100) - drift.x) * follow;
      drift.y += (targetY + SWAY * 0.5 * Math.sin(now / 5300) - drift.y) * follow;
      placeCamera();
    },
    render() {
      renderer.render(scene, camera);
    },
    // Which point of the room is under this point of the page, this far in front of the level.
    roomPoint(pageX, pageY, z = 0) {
      const point = new THREE.Vector3((pageX / window.innerWidth) * 2 - 1, 1 - (pageY / window.innerHeight) * 2, 0.5).unproject(camera);
      if (ortho) return { x: point.x, y: point.y };
      const along = (camera.position.z - z) / (camera.position.z - point.z);
      return {
        x: THREE.MathUtils.lerp(camera.position.x, point.x, along),
        y: THREE.MathUtils.lerp(camera.position.y, point.y, along),
      };
    },
    // Draws a little scene of its own (see portrait.js) onto a square canvas on the page. It borrows
    // a corner of the game's picture for a moment, so call it before render(), which paints over it.
    drawPortrait(portrait, target) {
      const size = Math.min(target.width, canvas.width, canvas.height);
      const cssSize = size / renderer.getPixelRatio();
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, cssSize, cssSize);
      renderer.setViewport(0, 0, cssSize, cssSize);
      renderer.render(portrait.scene, portrait.camera);
      target.getContext('2d').drawImage(canvas, 0, canvas.height - size, size, size, 0, 0, target.width, target.height);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    },
  };
}

// The back wall: a painted-looking blue plaster gradient until backdrop/wall.png exists.
function createWall() {
  const texture = new THREE.CanvasTexture(paintWall());
  texture.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    // Not lit and not tone mapped, so it shows exactly the painted colours.
    new THREE.MeshBasicMaterial({ map: texture, fog: false, toneMapped: false }),
  );
  wall.userData.aspect = 1.6;
  return wall;
}

// Uses backdrop/wall.png instead of the painted gradient, if it's there.
async function loadWallPicture(wall, refit) {
  const files = await listFolder('./backdrop/', '.png');
  if (files && !files.has(WALL_FILE)) return;
  try {
    const texture = await new THREE.TextureLoader().loadAsync(`./backdrop/${WALL_FILE}`);
    texture.colorSpace = THREE.SRGBColorSpace;
    wall.material.map = texture;
    wall.material.needsUpdate = true;
    wall.userData.aspect = texture.image.width / texture.image.height;
    refit();
  } catch {
    // No picture (for example on GitHub Pages without one): keep the painted wall.
  }
}

// Draws soft blue plaster: lighter towards the window at the upper right, darker at the edges,
// with faint blotches like old paint. The same "random" blotches every time.
function paintWall() {
  const width = 1024;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  const base = context.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#97a8b4');
  base.addColorStop(0.6, '#8b9ca9');
  base.addColorStop(1, '#6f8092');
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 140; i++) {
    const x = random() * width;
    const y = random() * height;
    const r = 20 + random() * 90;
    const blotch = context.createRadialGradient(x, y, 0, x, y, r);
    const tone = random() < 0.5 ? '232,242,250' : '84,104,128';
    blotch.addColorStop(0, `rgba(${tone},0.07)`);
    blotch.addColorStop(1, `rgba(${tone},0)`);
    context.fillStyle = blotch;
    context.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Pale light from the window side.
  const light = context.createRadialGradient(width * 0.85, height * 0.15, 0, width * 0.85, height * 0.15, width * 0.65);
  light.addColorStop(0, 'rgba(255,245,222,0.85)');
  light.addColorStop(0.35, 'rgba(236,236,228,0.36)');
  light.addColorStop(1, 'rgba(210,226,238,0)');
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);

  // Darker towards the edges.
  const shade = context.createRadialGradient(width / 2, height / 2, height * 0.3, width / 2, height / 2, width * 0.7);
  shade.addColorStop(0, 'rgba(34,48,74,0)');
  shade.addColorStop(1, 'rgba(34,48,74,0.42)');
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
  return canvas;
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
