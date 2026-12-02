// All the levels, as text maps. The first line is the top row.
//   #  ground    .  air    S  the Worm's head (its body trails to the left)
//   I  item      C  crate  ^  thorns    G  Creation Spot

import { parseLevel } from './rules.js';

export const LEVELS = [
  parseLevel({
    friend: 'button',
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
];
