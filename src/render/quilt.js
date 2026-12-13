// Pictures that look sewn out of cloth, painted by the code: patchwork, hills, trees, clouds and
// the little house. The end scene outdoors is made of them.

import * as THREE from 'three';
import { createRandom } from './foliage.js';

const STITCH = 'rgba(255, 250, 235, 0.75)';
const SEAM = 'rgba(60, 70, 80, 0.16)';

function newCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// A square of patchwork whose edges match up, so it can repeat. Each patch is plain, dotted,
// striped or checked.
function paintPatches(colors, { count = 6, patch = 96, seed = 1 } = {}) {
  const [canvas, context] = newCanvas(count * patch, count * patch);
  const random = createRandom(seed);
  const step = patch / 6;
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      context.save();
      context.translate(column * patch, row * patch);
      context.beginPath();
      context.rect(0, 0, patch, patch);
      context.clip();
      context.fillStyle = colors[Math.floor(random() * colors.length)];
      context.fillRect(0, 0, patch, patch);
      context.fillStyle = 'rgba(255, 255, 255, 0.2)';
      const kind = random();
      if (kind < 0.22) { // dots
        for (let i = 0; i < 36; i++) {
          context.fill(circle((i % 6 + 0.5) * step, (Math.floor(i / 6) + 0.5) * step, step * 0.18));
        }
      } else if (kind < 0.55) { // stripes, or both ways for checks
        for (let i = 0; i < 6; i += 2) {
          context.fillRect(i * step, 0, step, patch);
          if (kind > 0.4) context.fillRect(0, i * step, patch, step);
        }
      }
      // The seam, and the stitches just inside it.
      context.strokeStyle = SEAM;
      context.lineWidth = 3;
      context.strokeRect(0, 0, patch, patch);
      context.strokeStyle = STITCH;
      context.lineWidth = 2;
      context.setLineDash([patch * 0.07, patch * 0.055]);
      context.strokeRect(6, 6, patch - 12, patch - 12);
      context.restore();
    }
  }
  return canvas;
}

export function patchTexture(colors, options) {
  const texture = toTexture(paintPatches(colors, options));
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Patchwork to fill a shape with, turned by "tilt" degrees.
function patchFill(context, colors, { seed, patch, tilt = 0 }) {
  const pattern = context.createPattern(paintPatches(colors, { seed, patch }), 'repeat');
  pattern.setTransform(new DOMMatrix().rotate(tilt));
  return pattern;
}

function circle(x, y, r) {
  const path = new Path2D();
  path.arc(x, y, r, 0, Math.PI * 2);
  return path;
}

// Cuts a shape (a Path2D) out of cloth: light at the top, with stitches just inside the edge.
function sew(context, shape, fill, { top, bottom, stitch = 9 }) {
  context.save();
  context.clip(shape);
  context.fillStyle = fill;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  const light = context.createLinearGradient(0, top, 0, bottom);
  light.addColorStop(0, 'rgba(255, 246, 220, 0.4)');
  light.addColorStop(0.35, 'rgba(255, 246, 220, 0)');
  light.addColorStop(1, 'rgba(40, 60, 80, 0.2)');
  context.fillStyle = light;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.strokeStyle = 'rgba(60, 70, 80, 0.22)';
  context.lineWidth = 5; // half of it is clipped away
  context.stroke(shape);
  if (stitch) {
    context.translate(0, stitch);
    context.strokeStyle = STITCH;
    context.lineWidth = 3;
    context.setLineDash([11, 8]);
    context.stroke(shape);
  }
  context.restore();
}

// A long row of rolling hills. "waves" are added together: [how high, how many, where it starts].
export function hillTexture(colors, { waves, seed, tilt }) {
  const [canvas, context] = newCanvas(3072, 512);
  const hill = new Path2D();
  hill.moveTo(-20, 560);
  for (let x = -20; x <= 3092; x += 8) {
    const up = waves.reduce((sum, [high, many, start]) => sum + high * Math.sin((x / 3072) * Math.PI * 2 * many + start), 0);
    hill.lineTo(x, 170 - up);
  }
  hill.lineTo(3092, 560);
  hill.closePath();
  sew(context, hill, patchFill(context, colors, { seed, patch: 88, tilt }), { top: 60, bottom: 512 });
  return toTexture(canvas);
}

export function cloudTexture(seed) {
  const [canvas, context] = newCanvas(512, 256);
  const random = createRandom(seed);
  const floor = 190;
  const puffs = Array.from({ length: 5 }, (_, i) => {
    const r = 42 + 34 * Math.sin(Math.PI * (i + 0.5) / 5) + random() * 12;
    return { x: 110 + i * 73, y: floor - r * 0.8, r };
  });
  // Cream felt, flat underneath.
  context.save();
  context.beginPath();
  context.roundRect(60, 0, 392, floor, 30);
  context.clip();
  context.fillStyle = '#fffaf0';
  for (const { x, y, r } of puffs) context.fill(circle(x, y, r));
  context.fillRect(100, 140, 310, 50);
  context.restore();
  // Soft blue shade below, only where there's already cloud.
  context.globalCompositeOperation = 'source-atop';
  const shade = context.createLinearGradient(0, 60, 0, floor);
  shade.addColorStop(0, 'rgba(170, 196, 216, 0)');
  shade.addColorStop(1, 'rgba(170, 196, 216, 0.55)');
  context.fillStyle = shade;
  context.fillRect(0, 0, 512, 256);
  context.strokeStyle = 'rgba(150, 178, 200, 0.8)';
  context.lineWidth = 3;
  context.setLineDash([10, 8]);
  for (const { x, y, r } of puffs) {
    context.beginPath();
    context.arc(x, y, r - 10, Math.PI * 1.2, Math.PI * 1.8);
    context.stroke();
  }
  return toTexture(canvas);
}

export function treeTexture(colors, seed) {
  const [canvas, context] = newCanvas(384, 512);
  const trunk = new Path2D();
  trunk.rect(172, 280, 40, 232);
  sew(context, trunk, '#a98a6b', { top: 280, bottom: 512, stitch: 0 });
  sew(context, circle(192, 180, 166), patchFill(context, colors, { seed, patch: 72, tilt: 18 }), { top: 20, bottom: 350 });
  return toTexture(canvas);
}

// The house with the craft room in it.
export function houseTexture(roofColors) {
  const [canvas, context] = newCanvas(640, 640);
  const wall = new Path2D();
  wall.rect(110, 290, 420, 350);
  sew(context, wall, '#ecdfc6', { top: 290, bottom: 640 });
  const chimney = new Path2D();
  chimney.rect(420, 90, 56, 130);
  sew(context, chimney, '#c99a82', { top: 90, bottom: 220 });
  const roof = new Path2D('M60 310 L320 70 L580 310 Z');
  sew(context, roof, patchFill(context, roofColors, { seed: 4, patch: 64 }), { top: 70, bottom: 330 });

  // The window, warm inside.
  const frame = '#a37c58';
  const rectangles = [
    [frame, 330, 370, 140, 160], ['#ffe9b0', 344, 384, 112, 132],
    [frame, 396, 384, 8, 132], [frame, 344, 444, 112, 8], [frame, 318, 524, 164, 16],
  ];
  for (const [color, ...place] of rectangles) {
    context.fillStyle = color;
    context.fillRect(...place);
  }
  const door = new Path2D('M175 640 V450 A50 50 0 0 1 275 450 V640 Z');
  sew(context, door, '#8fb0c4', { top: 400, bottom: 640 });
  context.fillStyle = '#f2d58c';
  context.fill(circle(258, 545, 7));

  // Ivy down both sides of the window.
  const random = createRandom(9);
  const greens = ['#6f9677', '#86a885', '#5d8468'];
  for (let i = 0; i < 90; i++) {
    const side = random() < 0.5 ? 322 : 478;
    const y = 320 + random() ** 1.4 * 220;
    context.fillStyle = greens[Math.floor(random() * 3)];
    context.beginPath();
    context.ellipse(side + (random() - 0.5) * 34, y, 11, 7, random() * 3, 0, Math.PI * 2);
    context.fill();
  }
  return toTexture(canvas);
}

// Wedges of cloth fanning out from the middle, like a sunburst, with stitches along each one.
export function burstTexture(colors) {
  const [canvas, context] = newCanvas(1024, 1024);
  const wedges = colors.length * 2;
  const turn = (Math.PI * 2) / wedges;
  context.translate(512, 512);
  for (let i = 0; i < wedges; i++) {
    context.save();
    context.rotate(i * turn);
    const wedge = new Path2D();
    wedge.moveTo(0, 0);
    wedge.lineTo(800, 0);
    wedge.lineTo(800 * Math.cos(turn), 800 * Math.sin(turn));
    wedge.closePath();
    context.fillStyle = colors[i % colors.length];
    context.fill(wedge);
    context.strokeStyle = SEAM;
    context.lineWidth = 3;
    context.stroke(wedge);
    context.beginPath();
    context.moveTo(70, 9);
    context.lineTo(800, 9);
    context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    context.lineWidth = 4;
    context.setLineDash([15, 12]);
    context.stroke();
    context.restore();
  }
  return toTexture(canvas);
}

// A round felt sun with stitched rays, and a soft halo.
export function sunTexture() {
  const [canvas, context] = newCanvas(512, 512);
  const halo = context.createRadialGradient(256, 256, 90, 256, 256, 256);
  halo.addColorStop(0, 'rgba(255, 246, 214, 0.85)');
  halo.addColorStop(1, 'rgba(255, 246, 214, 0)');
  context.fillStyle = halo;
  context.fillRect(0, 0, 512, 512);
  context.strokeStyle = 'rgba(244, 206, 122, 0.95)';
  context.lineWidth = 7;
  context.lineCap = 'round';
  context.setLineDash([16, 15]);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const far = i % 2 === 0 ? 205 : 180;
    context.beginPath();
    context.moveTo(256 + Math.cos(angle) * 132, 256 + Math.sin(angle) * 132);
    context.lineTo(256 + Math.cos(angle) * far, 256 + Math.sin(angle) * far);
    context.stroke();
  }
  const disc = circle(256, 256, 110);
  context.save();
  context.setLineDash([]);
  sew(context, disc, '#f8dc94', { top: 140, bottom: 380, stitch: 0 });
  context.restore();
  context.strokeStyle = STITCH;
  context.lineWidth = 4;
  context.setLineDash([13, 10]);
  context.stroke(circle(256, 256, 96));
  return toTexture(canvas);
}

// A soft blue sky, creamy down near the hills.
export function skyTexture() {
  const [canvas, context] = newCanvas(64, 512);
  const sky = context.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#7fb2da');
  sky.addColorStop(0.45, '#b3d6ea');
  sky.addColorStop(0.62, '#e4eef0');
  sky.addColorStop(1, '#f6eeda');
  context.fillStyle = sky;
  context.fillRect(0, 0, 64, 512);
  return toTexture(canvas);
}
