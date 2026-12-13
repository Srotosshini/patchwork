// Loads the 3D models and makes them fit the game, whatever size or shape they arrive in.
// Settings for each model are in assets.config.js.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { ASSETS, DEFAULTS } from './assets.config.js';

const MODELS_FOLDER = './models/';
const TOO_MANY_TRIANGLES = 50000;
const NOT_A_CUBE = 1.2; // a ground block whose longest side is 20% longer than its shortest

// Loads every model in the config. Resolves to an object with:
//   create(name)  a new copy of that model, ready to place (its origin is the centre of its tile)
//   list          details for each model, for the asset viewer
export async function loadAssets(config = ASSETS) {
  const loader = new GLTFLoader()
    .setDRACOLoader(new DRACOLoader().setDecoderPath('./vendor/draco/'))
    .setMeshoptDecoder(MeshoptDecoder);
  const available = await listFolder(MODELS_FOLDER, '.glb');

  const names = Object.keys(config);
  const list = await Promise.all(names.map((name) => loadOne(name, { ...DEFAULTS, ...config[name] }, loader, available)));

  const missing = list.filter((asset) => asset.problem === 'missing').map((asset) => asset.file);
  if (missing.length > 0) {
    console.warn(`Patchwork: ${missing.length} models aren't in models/ yet, so placeholders are used:\n${missing.join(', ')}`);
  }

  const byName = new Map(list.map((asset) => [asset.name, asset]));
  return {
    list,
    create(name) {
      const asset = byName.get(name);
      if (!asset) throw new Error(`There's no asset called "${name}" in assets.config.js.`);
      return clone(asset.template);
    },
  };
}

// Asks the local web server which files with this ending are in a folder, so missing ones
// aren't requested (each missing request shows up as an error in the console). Returns null if
// the server won't say, for example on GitHub Pages. Then every file is simply tried.
export async function listFolder(folder, ending) {
  try {
    const response = await fetch(folder);
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return null;
    const page = await response.text();
    const names = [...page.matchAll(/href="([^"?#]+)"/gi)].map((match) => decodeURIComponent(match[1]));
    return new Set(names.filter((name) => name.toLowerCase().endsWith(ending)));
  } catch {
    return null;
  }
}

async function loadOne(name, settings, loader, available) {
  const file = `${name}.glb`;
  const asset = { name, file, source: 'placeholder', problem: null, triangles: 0, size: null, template: null };

  const wrongCase = available && [...available].find((found) => found !== file && found.toLowerCase() === file);
  if (wrongCase) {
    // Windows doesn't mind, but GitHub Pages does, so this would break once the game is online.
    console.warn(`Patchwork: rename models/${wrongCase} to ${file} (all lowercase).`);
    asset.problem = 'wrong case';
  } else if (available && !available.has(file)) {
    asset.problem = 'missing';
  } else {
    try {
      const gltf = await loader.loadAsync(MODELS_FOLDER + file);
      asset.template = normalizeModel(gltf.scene, settings);
      asset.source = 'model';
    } catch (error) {
      if (error.response?.status === 404) {
        asset.problem = 'missing'; // only happens when the server can't list the folder
      } else {
        console.warn(`Patchwork: couldn't load models/${file}, so its placeholder is used.`, error);
        asset.problem = 'broken';
      }
    }
  }

  if (!asset.template) {
    asset.template = settings.placeholder();
    setShadows(asset.template);
  }

  asset.triangles = countTriangles(asset.template);
  if (asset.triangles > TOO_MANY_TRIANGLES) {
    console.warn(`Patchwork: models/${file} has ${asset.triangles.toLocaleString()} triangles. `
      + `Try to stay under ${TOO_MANY_TRIANGLES.toLocaleString()} so the game runs smoothly.`);
  }
  asset.size = new THREE.Box3().setFromObject(asset.template).getSize(new THREE.Vector3());
  return asset;
}

// Makes a model fit the game. AI-made models can be any size, off-centre, turned the wrong way
// and very shiny, so nothing about them is trusted.
// Returns a group whose origin is the centre of the tile the model stands on.
export function normalizeModel(model, settings) {
  const { fit, anchor, stretch, rotY, scaleMul, offset, brighten, tint, bumps, matteify, mustBeCube } = { ...DEFAULTS, ...settings };

  // Turn it first, so that its width, height and depth are measured the way the camera sees them.
  const turned = new THREE.Group();
  turned.add(model);
  turned.rotation.y = THREE.MathUtils.degToRad(rotY);

  // 1. Measure it.
  const box = new THREE.Box3().setFromObject(turned, true);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const safe = (n) => Math.max(n, 1e-6); // a completely flat model would divide by zero

  if (mustBeCube && Math.max(size.x, size.y, size.z) / safe(Math.min(size.x, size.y, size.z)) > NOT_A_CUBE) {
    console.warn('Patchwork: platform_block.glb isn\'t a clean cube, so a plain box with its look is used instead.');
    return normalizeModel(boxWithLookOf(model), { ...settings, mustBeCube: false, rotY: 0 });
  }

  // 2. Scale it to fit the box: the same amount in every direction, unless told to stretch.
  const fits = [fit[0] / safe(size.x), fit[1] / safe(size.y), fit[2] / safe(size.z)];
  const scale = new THREE.Vector3().setScalar(Math.min(...fits));
  if (stretch === 'x') scale.x = fits[0];
  if (stretch === 'all') scale.set(...fits);
  scale.multiplyScalar(scaleMul);

  // 3. Move it so its middle, or the middle of its base, is where it should be.
  const fitted = new THREE.Group();
  fitted.add(turned);
  fitted.scale.copy(scale);
  fitted.position.set(-centre.x * scale.x, -centre.y * scale.y, -centre.z * scale.z);
  if (anchor === 'bottom') fitted.position.y = -box.min.y * scale.y - 0.5;

  // 4. The optional nudge.
  fitted.position.x += offset[0];
  fitted.position.y += offset[1];
  fitted.position.z += offset[2];

  // 5 and 6. The right look for this room, and casting and catching shadows.
  if (matteify) makeMatte(fitted);
  forEachMaterial(fitted, (material) => {
    material.color?.multiplyScalar(brighten).multiply(new THREE.Color(tint));
    material.normalScale?.multiplyScalar(bumps);
    if (material.map) material.map.anisotropy = 4; // crisper where a surface is seen at an angle
  });
  setShadows(fitted);

  const result = new THREE.Group();
  result.add(fitted);
  return result;
}

function makeMatte(object) {
  forEachMaterial(object, (material) => {
    if ('metalness' in material) material.metalness = Math.min(material.metalness, 0.2);
    if ('roughness' in material) material.roughness = Math.max(material.roughness, 0.6);
  });
}

function setShadows(object) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function forEachMaterial(object, callback) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    for (const material of [child.material].flat()) callback(material);
  });
}

// A plain cube that uses the first material (and so the texture) found in the model.
function boxWithLookOf(model) {
  let material = null;
  forEachMaterial(model, (found) => {
    material ??= found;
  });
  return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material ?? new THREE.MeshStandardMaterial());
}

function countTriangles(object) {
  let triangles = 0;
  object.traverse((child) => {
    if (!child.isMesh) return;
    const { index, attributes } = child.geometry;
    triangles += (index ? index.count : attributes.position.count) / 3;
  });
  return Math.round(triangles);
}
