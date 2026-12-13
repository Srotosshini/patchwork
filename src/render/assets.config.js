// Every 3D model the game uses, and how to fit it into the game.
//
// The file is models/<name>.glb. If it isn't there (or won't load), the placeholder is used,
// so the game always works. Sizes are in tiles (1 tile = 1 unit).
//
//   fit        [width, height, depth] of the box the model is shrunk or grown to fit
//   anchor     'center' puts the model in the middle of its tile, 'bottom' stands it on the floor
//   stretch    false: keep the model's shape. 'x': also stretch it sideways to the full width
//              (so thorns join up). 'all': stretch it to fill the box exactly (ground blocks)
//   rotY       turn it around the up axis, in degrees, if the front doesn't face the camera
//   scaleMul   make it a bit bigger (1.1) or smaller (0.9) after fitting
//   offset     [x, y, z] nudge, in tiles, after fitting
//   brighten   make its colours lighter (1.5) or darker (0.8); the room's lighting darkens textures
//   tint       wash its colours with this colour ('#ffffff' leaves them as they are)
//   bumps      how strong its fine surface bumps are: 1 as made, 0 smooth. Strong bumps look grainy
//              when the model is small on screen
//   matteify   true: make it less shiny (metalness at most 0.2, roughness at least 0.6)

import * as THREE from 'three';
import {
  createWormHead, createWormBody, createCrate, createThorns, createCreationSpot, createGround, createFriend,
  createDecorPlant, createDecorHangingPlant, createDecorShelf, createDecorLamp, createDecorFrame,
} from './placeholders.js';

export const FRIENDS = ['button', 'spool', 'ribbon', 'safetypin', 'bead', 'thimble'];

export const ASSETS = {
  worm_head: { fit: [1, 1, 1], anchor: 'center', scaleMul: 1.22, offset: [0, 0.11, 0.06], brighten: 1.3, bumps: 0.4, placeholder: createWormHead },
  worm_body1: { fit: [0.9, 0.9, 0.9], anchor: 'center', rotY: 40, scaleMul: 1.18, offset: [0, 0.02, 0], brighten: 1.35, bumps: 0.4, placeholder: createWormBody }, // the middle
  worm_body2: { fit: [0.9, 0.9, 0.9], anchor: 'center', scaleMul: 1.18, offset: [0, -0.03, -0.05], brighten: 1.3, bumps: 0.4, placeholder: createWormBody }, // the tail
  crate: { fit: [0.94, 0.94, 0.94], anchor: 'bottom', placeholder: createCrate },
  thorns: { fit: [1.06, 0.62, 0.62], anchor: 'bottom', stretch: 'all', brighten: 2.7, bumps: 0.6, offset: [0, -0.07, 0], placeholder: createThorns },
  creation_spot: { fit: [1.2, 1.5, 0.6], anchor: 'bottom', brighten: 1.3, bumps: 0.6, placeholder: createCreationSpot },
  platform_block: { fit: [1, 1, 1], anchor: 'center', stretch: 'all', brighten: 2.5, tint: '#e3ecff', mustBeCube: true, placeholder: createGround },

  // The nine letters of the name on the start screen, in one file (see logo.js). There's no
  // placeholder: the flat patches in index.html stay instead.
  title_letters: { fit: [10.2, 2, 2], brighten: 1.08, bumps: 0.8, placeholder: () => new THREE.Group() },

  // Background props. They sit behind the level (backdrop.js says where), never on the grid.
  decor_plant: { fit: [1.4, 1.8, 1.4], placeholder: createDecorPlant },
  decor_hanging_plant: { fit: [1.2, 2, 1.2], placeholder: createDecorHangingPlant },
  decor_shelf: { fit: [3, 1.6, 0.8], placeholder: createDecorShelf },
  decor_lamp: { fit: [1.2, 1.4, 1.2], placeholder: createDecorLamp },
  decor_frame: { fit: [1.4, 1.8, 0.15], placeholder: createDecorFrame },
};

// Two models per friend: the lifeless craft object (also the carried item) and the awake friend.
for (const friend of FRIENDS) {
  ASSETS[`friend_${friend}_object`] = { fit: [0.9, 0.9, 0.9], anchor: 'bottom', brighten: 1.35, placeholder: () => createFriend(friend) };
  ASSETS[`friend_${friend}_alive`] = { fit: [0.9, 0.9, 0.9], anchor: 'bottom', brighten: 1.35, placeholder: () => createFriend(friend, true) };
}

ASSETS.friend_button_object.rotY = -90; // this one was made facing sideways

// The awake friends are grown to one whole tile tall, so there are no gaps in the ending's tower.
for (const friend of FRIENDS) ASSETS[`friend_${friend}_alive`].scaleMul = 1.12;
ASSETS.friend_ribbon_alive.scaleMul = 1.24; // these two are wider than they are tall
ASSETS.friend_bead_alive.scaleMul = 1.18;

// Settings an asset doesn't mention get these values.
export const DEFAULTS = {
  anchor: 'center',
  stretch: false,
  rotY: 0,
  scaleMul: 1,
  offset: [0, 0, 0],
  brighten: 1,
  tint: '#ffffff',
  bumps: 1,
  matteify: true,
  mustBeCube: false,
};
