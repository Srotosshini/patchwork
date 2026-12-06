// The asset viewer (open the game with #assets at the end of the address).
//
// Shows every model from assets.config.js inside a 1-tile box, with its file name, whether the
// real model or its placeholder is showing, and its triangle count. Use it to check that each
// new model fits and faces the camera.

import * as THREE from 'three';
import { loadAssets } from './assets.js';

const TURN_DEGREES = 25; // how far each model swings left and right, to show its depth

const canvas = document.getElementById('game');
document.getElementById('ui').hidden = true;
document.getElementById('vignette').hidden = true;

const page = document.createElement('div');
page.id = 'asset-viewer';
page.innerHTML = '<h1>Patchwork models</h1><p>Loading…</p>';
document.body.append(page);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setScissorTest(true);

const scene = new THREE.Scene();
const sun = new THREE.DirectionalLight('#ffe9c4', 2);
sun.position.set(3, 5, 6);
scene.add(new THREE.HemisphereLight('#fff6e6', '#b8a58c', 2), sun);

// The 1-tile box every model is shown in.
scene.add(new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  new THREE.LineBasicMaterial({ color: '#8d5a3f' }),
));

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
camera.position.set(0, 0.35, 3.4);
camera.lookAt(0, 0, 0);

const assets = await loadAssets();
const cards = assets.list.map((asset) => {
  const card = document.createElement('figure');
  const status = asset.source === 'model' ? 'model' : `placeholder (${asset.problem ?? 'no file'})`;
  const size = `${asset.size.x.toFixed(2)} × ${asset.size.y.toFixed(2)} × ${asset.size.z.toFixed(2)}`;
  card.innerHTML = `
    <div class="view"></div>
    <figcaption>
      <b>${asset.file}</b>
      <span class="${asset.source}">${status}</span>
      <span>${asset.triangles.toLocaleString()} triangles</span>
      <span>${size} tiles</span>
    </figcaption>`;
  return { view: card.querySelector('.view'), model: assets.create(asset.name) };
});
page.querySelector('p').textContent = 'Each model sits in a 1-tile box and should face you. Green means your model is showing; orange means its placeholder is, and says why.';
const grid = document.createElement('div');
grid.className = 'cards';
grid.append(...cards.map((card) => card.view.parentElement));
page.append(grid);

function frame(now) {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setScissor(0, 0, window.innerWidth, window.innerHeight);
  renderer.setClearColor('#efe3cb', 1);
  renderer.clear();

  const turn = THREE.MathUtils.degToRad(TURN_DEGREES) * Math.sin(now / 1500);
  for (const { view, model } of cards) {
    const rect = view.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) continue; // scrolled out of sight

    // Draw this model only inside its own card. (The canvas counts y from the bottom.)
    const bottom = window.innerHeight - rect.bottom;
    renderer.setViewport(rect.left, bottom, rect.width, rect.height);
    renderer.setScissor(rect.left, bottom, rect.width, rect.height);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();

    model.rotation.y = turn;
    scene.add(model);
    renderer.render(scene, camera);
    scene.remove(model);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
