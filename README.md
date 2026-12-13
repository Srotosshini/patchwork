# Patchwork

A cozy 2.5D puzzle game about a tiny plush worm finding its way out of a forgotten craft room.
Six levels, about 20 minutes. Bring each lost craft object to the Creation Spot to wake it up as a
friend, and at the end the friends stack up so the Worm can climb out of the window.

This is **Game 2 for the CGDD F26 class**, made by Maliha Nahiyan Srotosshini.

**Play it here: <https://srotosshini.github.io/patchwork/>**

It is plain HTML, CSS and JavaScript. There is nothing to install or build, and it works offline.

## Run it on your computer

You need Python, only to serve the files to your browser. In this folder, run:

```
python -m http.server 8000 --bind 127.0.0.1
```

Then open <http://localhost:8000>. Press `Ctrl+C` in the terminal to stop.

(Opening `index.html` by double-clicking it doesn't work: browsers only load the game's code and
models from a web server.)

If you change a file and don't see the difference, press `Ctrl+F5`. That reloads the page without
using old saved copies.

Extras you can add to the address:

- `?ortho` shows a completely flat view
- `?debug` shows the grid, each tile's coordinates and a box around every object
- `#assets` (at the very end) opens the asset viewer, which shows every 3D model in its 1-tile box

## Controls

- `W` `A` `S` `D` or the arrow keys: move
- `Z`: undo
- `R`: restart
- `Esc`: pause (with Music on/off and Mute; Music is also on the title)

## Music and sound

Everything you hear is made by the code with the browser's Web Audio, so there are no sound files.
The music (`src/music.js`) is a slow music-box tune over soft chords; the melody is made up fresh
every loop, so it never repeats exactly. Sound starts on the first click or key press (browsers
don't allow it sooner) and goes quiet while the tab is hidden.

## When something goes wrong

The game shows a friendly card with a Reload button instead of freezing when the browser has no
3D graphics (WebGL), when the graphics card drops the picture, when the browser is too old, or
when an error happens. Switching to another tab pauses the level. Finished levels stay saved.

## Saved progress

The browser remembers which levels you have finished, which friends are awake, whether the
sound is muted and whether the music is on. Once a level is done, the title shows **Continue** and a row of level buttons.
Progress is kept per browser and per address, so the online game and the local one keep separate
progress.

To start fresh, open the browser console (`F12`), paste this and press Enter, then reload:

```
localStorage.removeItem('patchwork-progress')
```

## The online version

GitHub Pages serves the game from the `main` branch of <https://github.com/Srotosshini/patchwork>.
Every `git push` updates the online game within a couple of minutes. The empty
`.nojekyll` file tells GitHub to serve the files exactly as they are.

On the online game, the browser console (`F12`) shows a red "404" line for each model that isn't
in `models/` yet. That's expected: GitHub Pages can't list a folder, so the game simply asks for
each file and uses the coloured placeholder for the missing ones.

## Add or replace a 3D model

1. Save the GLB file in `models/` with its exact name, all lowercase (the names are in
   `src/render/assets.config.js`, and prompts for making them are in `reference/model_prompts.md`).
2. Open the asset viewer (`#assets`) and check that it shows in green, fits its box and faces you.
3. If it looks too dark or grainy, change `brighten` or `bumps`. If it faces the wrong way or sits a little off, change `rotY`, `scaleMul` or `offset` for it
   in `src/render/assets.config.js`.

Any model that's missing or won't load is replaced by a coloured placeholder, with a warning in the
browser console (`F12`). Keep models small (under about 50,000 triangles and a few MB each): GitHub
won't take files over 100 MB, and big files make the game slow to load online.

## Change the back wall

Save a picture as `backdrop/wall.png` and it replaces the painted wall behind the room. Keep it soft
and not too busy, so the level stays easy to read. Without it, a warm painted gradient is drawn
instead. If the new wall has different colours, change `HAZE_COLOR` in `src/render/scene.js` to match,
so the things far back blend into it.

## Add a level

The levels are text maps in `src/game/levels.js`, one `parseLevel({ ... })` each, in play order.
The first row of a map is the top of the level. The symbols are:

| Symbol | Meaning |
|---|---|
| `#` | ground |
| `.` | air |
| `S` | the Worm's head at the start (its body trails to the left, so the two tiles left of it must be `.`) |
| `I` | the item to collect |
| `C` | a crate |
| `^` | thorns |
| `G` | the Creation Spot |

Every row must be the same length, and there must be exactly one `S`, one `I` and one `G`.
Each level also says which `friend` wakes up and the `itemName` used in the sentences.

To change a level, edit its map, then run `npm run solve` (see below). No level should ship unless
the solver says it can be won.

A brand-new level also needs a new friend. That means adding the name to `FRIENDS` in
`src/render/assets.config.js` (in the same order as the levels) and its two models
(`friend_<name>_object.glb` and `friend_<name>_alive.glb`). Until the models exist, a placeholder shape is used. The ending
stacks every friend in `FRIENDS`, so it grows by itself.

## The start screen and the opening story

The name is made of nine 3D patches (`models/title_letters.glb`, moved by `src/render/logo.js`). Each
one sits exactly where the flat letter is in `index.html`, so `#logo` in `src/ui/styles.css` sets their
size and place. Click them!

On the start screen (`src/render/titleScene.js`) the Worm watches the mouse, friends you haven't woken
yet are asleep, and everyone reacts to a click. Pressing Play shows a 15-second story
(`src/render/intro.js`) before level 1. `Esc` or the Skip button skips it, and Continue and the level
buttons go straight to a level. The story lines are the `CAPTIONS` at the top of `intro.js`.

## The ending

After the last level two short films play: the friends stack up and the Worm climbs out of the
window (`src/render/ending.js`), then everyone meets outside (`src/render/meadow.js`), with The End,
the thank you and the credits. The story lines are the `CAPTIONS` at the top of those two files, and
the words of The End are in `index.html`. `Esc` or the Skip button jumps to the end. Once every level
is done, the title has a **Watch the ending** link.

## Test the rules

You need [Node.js](https://nodejs.org), but nothing has to be installed with it:

```
npm test
```

To check that every level can be won (and see the shortest solution), run:

```
npm run solve
```

The rules are in `src/game/rules.js`, the level maps in `src/game/levels.js`, and undo and restart
in `src/game/state.js`. None of them use any graphics.

## Where things are

- `index.html`: the page, its panels and buttons, and the import map that points to Three.js
- `src/app.js`: the screens and the main loop
- `src/game/`: the rules, levels, undo and restart (no graphics)
- `src/render/`: everything 3D: the stage, models, the level, the Worm, the backdrop and the ending
  (`ground.js` builds the wooden beams, `foliage.js` grows the ivy, `meadow.js` is the end scene
  outdoors, `quilt.js` paints its patchwork, and `portrait.js` is the friend dancing on the win card)
- `src/ui/`: the cards and panels, and their look
- `icons/`: the picture on the browser tab
- `textures/`: the wood for the beams and panels, cut from the `platform_block` model
- `src/sound.js`: the soft sounds, made by the browser (there are no sound files)
- `src/music.js`: the background music, also made by the browser
- `src/problem.js`: the "Oh no!" card shown when the game can't carry on
- `src/progress.js`: saving progress in the browser
- `reference/`: the art direction picture, the model prompts and the recording guide

## Third-party code

- [Three.js](https://threejs.org) 0.187.0 is in `vendor/three/` (MIT licence, see `vendor/three/LICENSE`).
- The Draco decoder is in `vendor/draco/` (Apache 2.0 licence). It came with the same Three.js release.
- The Patrick Hand font is in `fonts/` (Open Font License, see `fonts/patrick_hand_license.txt`).
