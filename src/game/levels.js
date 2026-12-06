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

  // Level 2: in a tunnel one tile high the Worm can't turn around. Drop down the hole with S,
  // grab the spool, and use the little nook above the shaft to turn back.
  // Without the nook the solver says it can't be done, so the nook is the puzzle.
  parseLevel({
    friend: 'spool',
    itemName: 'spool',
    rows: [
      '..................',
      '..................',
      '..................',
      '......########....',
      '...S..............',
      '#########.####.G^^',
      '########..####.###',
      '########I......###',
      '##################',
    ],
  }),
];
