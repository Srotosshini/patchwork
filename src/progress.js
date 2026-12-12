// Remembers between visits which levels are done, which friends are awake, whether the
// sound is off and whether the music is on. It's kept in the browser's localStorage, so it stays on this computer.

const KEY = 'patchwork-progress';

export function loadProgress() {
  const progress = { levelsDone: [], friends: [], muted: false, music: true };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved?.levelsDone)) progress.levelsDone = saved.levelsDone.filter(Number.isInteger);
    if (Array.isArray(saved?.friends)) progress.friends = saved.friends.filter((name) => typeof name === 'string');
    progress.muted = saved?.muted === true;
    progress.music = saved?.music !== false;
  } catch {
    // Nothing saved yet, or something unreadable: start fresh.
  }
  return progress;
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage is blocked (some private windows): the game still works, it just won't remember.
  }
}
