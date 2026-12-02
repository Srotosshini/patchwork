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
- `?debug` shows the grid

## Controls

- `W` `A` `S` `D` or the arrow keys: move
- `Z`: undo
- `R`: restart
- `Esc`: pause

## Test the rules

You need [Node.js](https://nodejs.org), but nothing has to be installed with it:

```
npm test
```

The rules are in `src/game/rules.js`, the level maps in `src/game/levels.js`, and undo and restart in `src/game/state.js`. None of them use any graphics.

## Third-party code

- [Three.js](https://threejs.org) 0.187.0 is in `vendor/three/` (MIT licence, see `vendor/three/LICENSE`).
- The Draco decoder is in `vendor/draco/` (Apache 2.0 licence). It came with the same Three.js release.
- The Patrick Hand font is in `fonts/` (Open Font License, see `fonts/patrick_hand_license.txt`).
