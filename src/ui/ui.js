// Everything you see on top of the 3D picture: the title, the cards and the panels.
// The words and layout are in index.html, and the look is in styles.css.

// A small drawing of each awakened friend. The others come with their levels.
const FRIEND_ICONS = {
  button: `
    <svg viewBox="0 0 100 100" role="img" aria-label="Button friend">
      <circle cx="50" cy="50" r="46" fill="#7fa3d9"/>
      <circle cx="50" cy="50" r="36" fill="#5f86c4"/>
      <g fill="#2f4672">
        <circle cx="41" cy="27" r="4.5"/><circle cx="59" cy="27" r="4.5"/>
        <circle cx="41" cy="40" r="4.5"/><circle cx="59" cy="40" r="4.5"/>
      </g>
      <circle cx="35" cy="56" r="5" fill="#2e2433"/><circle cx="65" cy="56" r="5" fill="#2e2433"/>
      <path d="M41 64 Q50 73 59 64" fill="none" stroke="#2e2433" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="27" cy="65" r="5" fill="#e8bdb5"/><circle cx="73" cy="65" r="5" fill="#e8bdb5"/>
    </svg>`,
};

// "actions" has one function for each data-action in index.html, for example actions.play().
export function createUI(actions) {
  const find = (id) => document.getElementById(id);
  const hud = find('hud');
  const screens = [...document.querySelectorAll('.screen')];

  find('ui').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    button.blur(); // so that Space or Enter doesn't press it again while playing
    actions[button.dataset.action]();
  });

  // Only touches the page when the words really change.
  function setText(id, text) {
    const element = find(id);
    if (element.textContent !== text) element.textContent = text;
  }

  return {
    // Shows one screen: 'title', 'playing', 'paused', 'gameover' or 'complete'.
    showScreen(name) {
      hud.hidden = name === 'title';
      hud.inert = name !== 'playing'; // no clicking what's behind a panel
      for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
      // Ready for Enter, so the whole game can be played from the keyboard.
      document.querySelector(`[data-screen="${name}"] .main-button:not([hidden])`)?.focus();
    },

    // Lets Play be pressed, once everything has loaded.
    setReady() {
      document.querySelector('[data-action="play"]').disabled = false;
    },

    setObjective: (text) => setText('objective', text),
    setHint: (text) => setText('hint', text),
    setGameOverText: (text) => setText('gameover-text', text),

    setFriends(friends) {
      find('friends').innerHTML = friends.map((friend) => `<li>${FRIEND_ICONS[friend]}</li>`).join('');
    },

    // Prepares the Level Complete panel. The last level has Replay instead of Next.
    setNewFriend(friend, hasNextLevel) {
      find('new-friend').innerHTML = FRIEND_ICONS[friend];
      find('next-button').hidden = !hasNextLevel;
      find('replay-button').hidden = hasNextLevel;
    },
  };
}
