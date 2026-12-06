# Patchwork

A cozy 2.5D puzzle game about a tiny plush worm finding its way out of a forgotten craft room.

It is plain HTML, CSS and JavaScript. There is nothing to install or build, and it works offline.

## Run it

You need Python, only to serve the files to your browser. In this folder, run:

```
python -m http.server 8000 --bind 127.0.0.1
```

Then open <http://localhost:8000>. Press `Ctrl+C` in the terminal to stop.

If you change a file and don't see the difference, press `Ctrl+F5`. That reloads the page without using old saved copies.

Extras you can add to the address:

- `?ortho` shows a completely flat view
- `?debug` shows the grid, each tile's coordinates and a box around every object
- `#assets` (at the very end) opens the asset viewer, which shows every 3D model in its 1-tile box

## Controls

- `W` `A` `S` `D` or the arrow keys: move
- `Z`: undo
- `R`: restart
- `Esc`: pause

## Add or replace a 3D model

1. Save the GLB file in `models/` with its exact name, all lowercase (the names are in `src/render/assets.config.js`, and prompts for making them are in `reference/model_prompts.md`).
2. Open the asset viewer (`#assets`) and check that it shows in green, fits its box and faces you.
3. If it faces the wrong way or sits a little off, change `rotY`, `scaleMul` or `offset` for it in `src/render/assets.config.js`.

Any model that's missing or won't load is replaced by a coloured placeholder, with a warning in the browser console (F12).

## Change the back wall

Save a picture as `backdrop/wall.png` and it replaces the painted wall behind the room. Keep it soft and not too busy, so the level stays easy to read. Without it, a warm painted gradient is drawn instead.

## Test the rules

You need [Node.js](https://nodejs.org), but nothing has to be installed with it:

```
npm test
```

To check that every level can be won (and see the shortest solution), run:

```
npm run solve
```

The rules are in `src/game/rules.js`, the level maps in `src/game/levels.js`, and undo and restart in `src/game/state.js`. None of them use any graphics.

## Third-party code

- [Three.js](https://threejs.org) 0.187.0 is in `vendor/three/` (MIT licence, see `vendor/three/LICENSE`).
- The Draco decoder is in `vendor/draco/` (Apache 2.0 licence). It came with the same Three.js release.
- The Patrick Hand font is in `fonts/` (Open Font License, see `fonts/patrick_hand_license.txt`).
