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

  // Level 5: the big climb. Three tiers, and each needs a crate stopped in exactly the right
  // place. The Worm starts in a low tunnel, on the wrong side of the first crate: push it to the
  // gap, climb over, hang down into the gap and push it back. The shelf crate must stop right at
  // the shelf's edge; one push more drops it onto the first crate, and only Undo can save you.
  // The bead waits at the very top, one tile past the Creation Spot. Without any one of the
  // crates it can't be won.
  parseLevel({
    friend: 'bead',
    itemName: 'bead',
    rows: [
      '..................', // spare air, so the turn at the top isn't under the HUD
      '..................',
      '..............GI..',
      '............######',
      '............######',
      '..........C.######',
      '........##########',
      '........##########',
      '..C.........######',
      '..######....######',
      '..######....######',
      '...S....C...######',
      '##########..######',
      '##########..######',
    ],
  }),
];
