# Patchwork

A cozy lil puzzle game about a tiny plush worm stuck in a forgotten craft room. It has 6 levels n takes
around 20 mins. You bring each lost object to the Creation Spot, it wakes up as a friend, n at the end
all the friends stack up so the Worm can climb out the window.

**Game 2 for CGDD F26**, by Maliha Nahiyan Srotosshini.

**Play it here: <https://srotosshini.github.io/patchwork/>**

## Controls

- `W` `A` `S` `D` or arrow keys: move
- `Z`: undo
- `R`: restart
- `Esc`: pause (music n mute are in there too)

U can also click the Worm, the friends n the letters on the start screen :)

## Run it on ur computer

It's just HTML, CSS n JavaScript with Three.js, nothing to install. U only need Python to serve the files:

```
python -m http.server 8000 --bind 127.0.0.1
```

Then open <http://localhost:8000>. Double clicking `index.html` won't work, it needs the server.

If something looks old after a change, press `Ctrl+F5`.

Extra stuff u can add to the address:

- `?ortho`: totally flat view
- `?debug`: grid n boxes around everything
- `#assets`: see all the 3D models (goes at the very end)

## Saves

The browser remembers which levels u finished. To start over, open the console (`F12`), paste this n reload:

```
localStorage.removeItem('patchwork-progress')
```

## Adding a 3D model

1. Put the GLB in `models/`. The name has to match the one in `src/render/assets.config.js`
2. Open `#assets` n check that it looks right
3. Too dark or facing the wrong way? Change `brighten`, `rotY`, `scaleMul` or `offset` in the config

If a model is missing the game uses a placeholder shape (n shows a 404 in the console, that's fine).
Keep the files small, like a few MB, or it loads slow. The model prompts are in `reference/model_prompts.md`.

The back wall is just a picture, `backdrop/wall.png`.

## Adding a level

Levels are text maps in `src/game/levels.js`:

| Symbol | What it is |
|---|---|
| `#` | ground |
| `.` | air |
| `S` | Worm's head (keep the 2 tiles on its left empty, the body goes there) |
| `I` | the item |
| `C` | crate |
| `^` | thorns |
| `G` | Creation Spot |

All rows have to be the same length, n u need exactly one `S`, one `I` n one `G`. A new level also needs
a new friend in `FRIENDS` in `assets.config.js`.

## Tests

Needs [Node.js](https://nodejs.org):

```
npm test
npm run solve
```

`solve` checks that every level can be won n shows the shortest way.

## Where stuff is

- `src/app.js`: screens n the main loop
- `src/game/`: rules, levels, undo
- `src/render/`: all the 3D stuff. `intro.js` is the opening story, `ending.js` n `meadow.js` are the ending
- `src/ui/`: cards n buttons
- `src/music.js` n `src/sound.js`: music n sounds, all made with code so there are no sound files
- `models/`, `textures/`, `backdrop/`, `icons/`: the art
- `reference/`: concept art, model prompts n recording guide

## Stuff I used

- [Three.js](https://threejs.org) 0.187.0 (MIT, see `vendor/three/LICENSE`)
- Draco decoder (Apache 2.0), came with Three.js
- Patrick Hand font (Open Font License, see `fonts/patrick_hand_license.txt`)
