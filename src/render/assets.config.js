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
//   matteify   true: make it less shiny (metalness at most 0.2, roughness at least 0.6)

import {
  createWormHead, createWormBody, createCrate, createThorns, createCreationSpot, createGround, createFriend,
  createDecorPlant, createDecorHangingPlant, createDecorShelf, createDecorLamp, createDecorFrame,
} from './placeholders.js';

export const FRIENDS = ['button', 'spool', 'ribbon', 'safetypin', 'bead', 'thimble'];

export const ASSETS = {
  worm_head: { fit: [1, 1, 1], anchor: 'center', placeholder: createWormHead },
  worm_body: { fit: [0.9, 0.9, 0.9], anchor: 'center', placeholder: createWormBody },
  crate: { fit: [0.94, 0.94, 0.94], anchor: 'bottom', placeholder: createCrate },
  thorns: { fit: [1, 0.6, 0.8], anchor: 'bottom', stretch: 'x', placeholder: createThorns },
  creation_spot: { fit: [1.2, 1.5, 0.6], anchor: 'bottom', placeholder: createCreationSpot },
  platform_block: { fit: [1, 1, 1], anchor: 'center', stretch: 'all', mustBeCube: true, placeholder: createGround },

  // Background props. They sit behind the level (backdrop.js says where), never on the grid.
  decor_plant: { fit: [1.4, 1.8, 1.4], placeholder: createDecorPlant },
  decor_hanging_plant: { fit: [1.2, 2, 1.2], placeholder: createDecorHangingPlant },
  decor_shelf: { fit: [3, 1.6, 0.8], placeholder: createDecorShelf },
  decor_lamp: { fit: [1.2, 1.4, 1.2], placeholder: createDecorLamp },
  decor_frame: { fit: [1.4, 1.8, 0.15], placeholder: createDecorFrame },
};

// Two models per friend: the lifeless craft object (also the carried item) and the awake friend.
for (const friend of FRIENDS) {
  ASSETS[`friend_${friend}_object`] = { fit: [0.9, 0.9, 0.9], anchor: 'bottom', placeholder: () => createFriend(friend) };
  ASSETS[`friend_${friend}_alive`] = { fit: [0.9, 0.9, 0.9], anchor: 'bottom', placeholder: () => createFriend(friend, true) };
}

// Settings an asset doesn't mention get these values.
export const DEFAULTS = {
  anchor: 'center',
  stretch: false,
  rotY: 0,
  scaleMul: 1,
  offset: [0, 0, 0],
  matteify: true,
  mustBeCube: false,
};
