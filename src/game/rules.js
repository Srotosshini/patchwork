// The rules of Patchwork. Pure logic: no graphics, no keyboard, no randomness.
//
// step(state, direction) returns { state, events }. It never changes the state it
// was given. "events" lists what happened, in order, so the renderer can animate it.
//
// Positions are { x, y } in tiles. x goes right, y goes up, and y = 0 is the bottom row.

export const WORM_LENGTH = 3;

export const DIRECTIONS = {
  up: { x: 0, y: 1 },
  down: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

// ---------- Reading a level ----------

// Turns a text map (top row first) into a level object. The symbols are in the brief, section 4.
// A mistake in the map throws an error that says what is wrong.
export function parseLevel({ rows, ...info }) {
  const height = rows.length;
  const width = rows[0].length;
  const found = { S: [], I: [], G: [], C: [] };

  rows.forEach((row, rowIndex) => {
    const y = height - 1 - rowIndex;
    if (row.length !== width) {
      throw new Error(`Row ${rowIndex + 1} is ${row.length} tiles wide, but row 1 is ${width}.`);
    }
    [...row].forEach((symbol, x) => {
      if (!'#.SIC^G'.includes(symbol)) {
        throw new Error(`Unknown symbol "${symbol}" in row ${rowIndex + 1}.`);
      }
      if (found[symbol]) found[symbol].push({ x, y });
    });
  });

  for (const symbol of ['S', 'I', 'G']) {
    if (found[symbol].length !== 1) {
      throw new Error(`A level needs exactly one ${symbol}, but this one has ${found[symbol].length}.`);
    }
  }

  const level = {
    ...info,
    rows,
    width,
    height,
    start: found.S[0],
    item: found.I[0],
    goal: found.G[0],
    crates: found.C,
  };

  // The body trails to the left of the head, so those tiles must be empty.
  for (let i = 1; i < WORM_LENGTH; i++) {
    const x = level.start.x - i;
    if (x < 0 || tileAt(level, x, level.start.y) !== '.') {
      throw new Error(`The Worm needs ${WORM_LENGTH - 1} empty tiles to the left of S.`);
    }
  }
  return level;
}

// The map symbol at a tile. Everything outside the map counts as empty air.
export function tileAt(level, x, y) {
  return level.rows[level.height - 1 - y]?.[x] ?? '.';
}

// The state at the start of a level.
export function createState(level) {
  return {
    level,
    worm: Array.from({ length: WORM_LENGTH }, (_, i) => ({ x: level.start.x - i, y: level.start.y })), // head first
    crates: level.crates.map(({ x, y }) => ({ x, y, lost: false })), // lost = fell out of the world
    hasItem: false,
    status: 'playing', // 'playing', 'won' or 'dead'
    deathCause: null, // 'thorns' or 'pit' when dead
  };
}

// ---------- One move ----------

// Possible events:
//   { type: 'blocked', direction }         the move was impossible
//   { type: 'pushed', crate, direction }   "crate" is its index in state.crates
//   { type: 'moved', direction }           the Worm moved one tile
//   { type: 'fell', who: 'worm', distance }
//   { type: 'fell', who: 'crate', crate, distance, lost }
//   { type: 'collected' }  { type: 'died', cause }  { type: 'won' }
//
// If nothing ended up different, the returned state is the very same object that was
// passed in. Undo uses this to ignore moves that did nothing. There can still be events:
// climbing too high gives 'moved' and then 'fell', so the attempt can be animated.
export function step(state, direction) {
  if (state.status !== 'playing') return { state, events: [] };

  const { level } = state;
  const dir = DIRECTIONS[direction];
  const [head, middle] = state.worm;
  const target = { x: head.x + dir.x, y: head.y + dir.y };
  const blocked = { state, events: [{ type: 'blocked', direction }] };

  // Rule 2: what stops the Worm. The tail's tile is fine, because the tail moves away this turn.
  if (isSolid(level, target) || isOutside(level, target) || samePlace(target, middle)) return blocked;

  const events = [];
  let crates = state.crates;

  // Rule 3: pushing a crate, sideways only.
  const pushed = crateAt(crates, target);
  if (pushed !== -1) {
    const behind = { x: target.x + dir.x, y: target.y };
    const canPush = dir.y === 0
      && !isSolid(level, behind)
      && !isOutside(level, behind)
      && crateAt(crates, behind) === -1
      && !state.worm.some((segment) => samePlace(segment, behind));
    if (!canPush) return blocked;

    crates = crates.map((crate, i) => (i === pushed ? { ...crate, ...behind } : crate));
    events.push({ type: 'pushed', crate: pushed, direction });
  }

  // Rule 1: the head moves, and each other segment takes the place of the one in front.
  let worm = [target, ...state.worm.slice(0, -1)];
  events.push({ type: 'moved', direction });

  // Rules 4 and 5: gravity.
  const landed = settle(level, worm, crates);
  worm = landed.worm;
  crates = landed.crates;
  events.push(...landed.events);

  const next = { ...state, worm, crates };

  // Rules 6 and 7: the pit and thorns. A crate on a thorn tile keeps the Worm off that tile.
  if (isInPit(worm)) {
    next.deathCause = 'pit';
  } else if (worm.some((segment) => tileAt(level, segment.x, segment.y) === '^')) {
    next.deathCause = 'thorns';
  }
  if (next.deathCause) {
    next.status = 'dead';
    events.push({ type: 'died', cause: next.deathCause });
    return { state: next, events };
  }

  // Rule 8: any segment can pick up the item.
  if (!next.hasItem && worm.some((segment) => samePlace(segment, level.item))) {
    next.hasItem = true;
    events.push({ type: 'collected' });
  }

  // Rule 9: the head on the Creation Spot, with the item, wins.
  if (next.hasItem && samePlace(worm[0], level.goal)) {
    next.status = 'won';
    events.push({ type: 'won' });
  }

  return { state: isSameState(state, next) ? state : next, events };
}

// ---------- Gravity ----------

// Drops everything that isn't held up, one tile at a time, until nothing moves.
function settle(level, startWorm, startCrates) {
  let worm = startWorm;
  let crates = startCrates;
  let wormDistance = 0;
  const crateDistance = crates.map(() => 0);

  for (;;) {
    const held = findHeld(level, worm, crates);
    const wormFalls = !held.worm && !isInPit(worm);
    const crateFalls = crates.map((crate, i) => !crate.lost && !held.crates[i]);
    if (!wormFalls && !crateFalls.includes(true)) break;

    if (wormFalls) {
      worm = worm.map(({ x, y }) => ({ x, y: y - 1 }));
      wormDistance++;
    }
    crates = crates.map((crate, i) => {
      if (!crateFalls[i]) return crate;
      crateDistance[i]++;
      const y = crate.y - 1;
      return { ...crate, y, lost: y < 0 };
    });
  }

  const events = [];
  if (wormDistance > 0) events.push({ type: 'fell', who: 'worm', distance: wormDistance });
  crateDistance.forEach((distance, i) => {
    if (distance > 0) events.push({ type: 'fell', who: 'crate', crate: i, distance, lost: crates[i].lost });
  });
  return { worm, crates, events };
}

// Works out what is held up. It starts from the ground and spreads upwards: ground holds
// things, and anything that is held can hold whatever rests on it. The Worm is one piece,
// so one held segment holds all of it, and its own segments never count as support.
function findHeld(level, worm, crates) {
  const held = { worm: false, crates: crates.map(() => false) };

  const isHeldFromBelow = ({ x, y }) => {
    const below = { x, y: y - 1 };
    const crate = crateAt(crates, below);
    return isSolid(level, below) || (crate !== -1 && held.crates[crate]);
  };

  let changed = true;
  while (changed) {
    changed = false;
    if (!held.worm && worm.some(isHeldFromBelow)) {
      held.worm = true;
      changed = true;
    }
    crates.forEach((crate, i) => {
      if (crate.lost || held.crates[i]) return;
      const isOnHeldWorm = held.worm && worm.some((segment) => samePlace(segment, { x: crate.x, y: crate.y - 1 }));
      if (isHeldFromBelow(crate) || isOnHeldWorm) {
        held.crates[i] = true;
        changed = true;
      }
    });
  }
  return held;
}

// ---------- Small helpers ----------

function samePlace(a, b) {
  return a.x === b.x && a.y === b.y;
}

function isSolid(level, { x, y }) {
  return tileAt(level, x, y) === '#';
}

// Left, right and top are walls. The bottom is open: that's the pit.
function isOutside(level, { x, y }) {
  return x < 0 || x >= level.width || y >= level.height;
}

function isInPit(worm) {
  return worm.every((segment) => segment.y < 0);
}

// The index of the crate on a tile, or -1. Lost crates are gone, so they don't count.
function crateAt(crates, place) {
  return crates.findIndex((crate) => !crate.lost && samePlace(crate, place));
}

function isSameState(a, b) {
  return a.status === b.status
    && a.hasItem === b.hasItem
    && a.worm.every((segment, i) => samePlace(segment, b.worm[i]))
    && a.crates.every((crate, i) => samePlace(crate, b.crates[i]) && crate.lost === b.crates[i].lost);
}
