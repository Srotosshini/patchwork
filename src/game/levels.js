// All the levels, as text maps. The first line is the top row.
//   #  ground    .  air    S  the Worm's head (its body trails to the left)
//   I  item      C  crate  ^  thorns    G  Creation Spot
//
// friend    which friend wakes up (the names are in section 5 of the brief)
// itemName  what the item is called in sentences
// hints     optional one-time cards: "when" decides the moment, from the current state

import { parseLevel, tileAt } from './rules.js';

// Is the Worm's head at most two tiles away?
function isHeadNear(state, { x, y }) {
  const head = state.worm[0];
  return Math.abs(head.x - x) + Math.abs(head.y - y) <= 2;
}

function isNearCrate(state) {
  return state.crates.some((crate) => !crate.lost && isHeadNear(state, crate));
}

function isNearOpenThorns(state) {
  const { level, crates } = state;
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const isCovered = crates.some((crate) => crate.x === x && crate.y === y);
      if (tileAt(level, x, y) === '^' && !isCovered && isHeadNear(state, { x, y })) return true;
    }
  }
  return false;
}

export const LEVELS = [
  parseLevel({
    friend: 'button',
    itemName: 'button',
    hints: [
      { text: 'Tap D to walk. The worm follows its head.', when: () => true },
      { text: 'Walk into the crate to push it.', when: isNearCrate },
      { text: 'Thorns hurt. Something heavy might cover them.', when: isNearOpenThorns },
    ],
    rows: [
      '...................',
      '...................',
      '...................',
      '...................',
      '...S...............',
      '######..........G..',
      '..............#####',
      '..............#####',
      '.........I..C^#####',
      '......#############',
      '......#############',
    ],
  }),

  // Level 2: tunnels, and turning around where it's dangerous.
  // The top tunnel's 3-wide thorn trench can't be bridged, so the way on is S down the hole
  // (a one-way drop: 3 tiles is too high to climb back). Going right first strands you.
  // The spool sits on one tile across a 2-wide thorn gap. The usual turn (up, right, down)
  // lands on the thorns; up, right, right makes the Worm fall flat and hang safely instead.
  // With the room above the spool only 2 wide the solver says it can't be won.
  parseLevel({
    friend: 'spool',
    itemName: 'spool',
    rows: [
      '...................',
      '......#############',
      '...S............G.#',
      '#######.##^^^##.###',
      '##...##.#####...###',
      '##I...........#####',
      '###^^##############',
      '###################',
      '###################',
      '###################',
    ],
  }),

  // Level 3: two crates, two jobs. The first must cover the thorns, but the only space behind
  // it is over a pit: hang out over the pit to push it. The second, on the tower, becomes the
  // step that lets the Worm stretch across to the goal wall. The ribbon is down in the gap, so
  // that crate has to be moved back and set up again. Without either crate it can't be won.
  parseLevel({
    friend: 'ribbon',
    itemName: 'ribbon',
    rows: [
      '..................',
      '..................',
      '..................',
      '..................',
      '.................G',
      '...........C...###',
      '....#......##..###',
      '...S#.C.^..##.I###',
      '#####.############',
    ],
  }),

  // Level 4: the body as a bridge. The goal is right by the start, but the pin is far right.
  // The tower is too high to climb back, and dropping off it needs care to miss the thorn.
  // Stretch from the first crate across the pit onto the island crate, then hang down into
  // the pit to push that crate into the thorn trench. On the way home, push the first crate
  // left onto the thorn: it becomes the step back up the tower. Without either crate it can't
  // be won.
  parseLevel({
    friend: 'safetypin',
    itemName: 'safety pin',
    rows: [
      '....................',
      '....................',
      '....................',
      '...S..G.............',
      '#####.##............',
      '#####.##............',
      '#####.##^..C..C....I',
      '############..#^^^##',
      '############..######',
    ],
  }),

  // Level 5: plan your way back. The bead is at the bottom, and the way home needs a crate on
  // two steps, but only one crate is up top. Push it off the wall shelf: it lands on the crate
  // below. Then drop down the hole into the hollow behind them and push the bottom crate out:
  // the top one drops into its place as the step up to the shelf, and the bottom one goes on
  // down to the floor as the other step. Kick the bottom crate down before dropping the top one
  // and there's no way back up. The thorn waits where you'd land. The dip at the bottom of the
  // hole stops a crate being used to climb straight back out of it.
  parseLevel({
    friend: 'bead',
    itemName: 'bead',
    rows: [
      '..................',
      '..................',
      '..................',
      'G..S...C..........',
      '####.###..........',
      '####..............',
      '####....C.........',
      '####..#######.....',
      '#############.....',
      '#############.^..I',
      '##################',
      '##################',
      '##################',
    ],
  }),

  // Level 6: through the pipe. The thimble fell into the gap behind the sewing box, and the
  // only way back in is the low pipe under it, where the Worm can't turn around. The gap needs
  // two crates to climb back out. The crate at the box's foot is the step up to the lid, so use
  // it to climb up and push the lid's crate into the gap, then push it through the pipe: it
  // was blocking the pipe anyway, and it lands on the first crate. On the way home the last
  // crate sits by a thorny crack: climb onto it, lean over the crack and push it from behind
  // to the box. Without any one of the three crates it can't be won.
  parseLevel({
    friend: 'thimble',
    itemName: 'thimble',
    rows: [
      '...............',
      '...............',
      '..S......GC....',
      '###.....####...',
      '###.....####...',
      '###.C..C.......',
      '###^########...',
      '############...',
      '############..I',
      '############^^#',
      '###############',
    ],
  }),
];
