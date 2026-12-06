// The level solver. Run it with:  node src/tools/solver.js   (or: npm run solve)
//
// It tries every possible sequence of moves, shortest first (a "breadth-first search"), using
// the very same step() rules as the game. For each level it prints whether it can be solved,
// the shortest solution as keys (D right, A left, W up, S down), and how many different
// situations it had to look at. No level ships unless this says it can be solved.

import { createState, step } from '../game/rules.js';

const KEYS = { right: 'D', left: 'A', up: 'W', down: 'S' };
const MAX_STATES = 2_000_000; // gives up rather than running forever

// A short text that is the same for two states exactly when they play the same from here on.
// Crates all look alike, so their order doesn't matter.
function keyOf(state) {
  const worm = state.worm.map(({ x, y }) => `${x},${y}`).join(' ');
  const crates = state.crates.map(({ x, y, lost }) => (lost ? 'lost' : `${x},${y}`)).sort().join(' ');
  return `${worm}|${crates}|${state.hasItem ? 1 : 0}`;
}

// Returns { solvable, solution, explored }. "solution" is a key string like "DDWD".
export function solve(level, maxStates = MAX_STATES) {
  const start = createState(level);
  const seen = new Map([[keyOf(start), null]]); // each state's key -> how we got there
  let queue = [start];

  while (queue.length > 0) {
    const nextQueue = [];
    for (const state of queue) {
      const from = keyOf(state);
      for (const direction of Object.keys(KEYS)) {
        const { state: next } = step(state, direction);
        if (next === state || next.status === 'dead') continue; // nothing happened, or lost
        const key = keyOf(next);
        if (seen.has(key)) continue;
        seen.set(key, { from, key: KEYS[direction] });
        if (next.status === 'won') {
          return { solvable: true, solution: pathTo(seen, key), explored: seen.size };
        }
        if (seen.size >= maxStates) return { solvable: false, solution: null, explored: seen.size, gaveUp: true };
        nextQueue.push(next);
      }
    }
    queue = nextQueue;
  }
  return { solvable: false, solution: null, explored: seen.size };
}

function pathTo(seen, key) {
  const keys = [];
  for (let link = seen.get(key); link; link = seen.get(link.from)) keys.push(link.key);
  return keys.reverse().join('');
}

// When run directly (not imported by a test), solve every level and print the results.
if (process.argv[1]?.replace(/\\/g, '/').endsWith('src/tools/solver.js')) {
  const { LEVELS } = await import('../game/levels.js');
  let allGood = true;
  LEVELS.forEach((level, i) => {
    const started = Date.now();
    const result = solve(level);
    const time = `${((Date.now() - started) / 1000).toFixed(1)} s`;
    const name = `Level ${i + 1} (${level.friend})`;
    if (result.solvable) {
      console.log(`${name}: solvable in ${result.solution.length} moves: ${result.solution}`);
    } else {
      allGood = false;
      console.log(`${name}: NOT solvable${result.gaveUp ? ' (gave up: too many states)' : ''}`);
    }
    console.log(`  ${result.explored.toLocaleString()} states explored, ${time}`);
  });
  process.exitCode = allGood ? 0 : 1;
}
