// Everything you see on top of the 3D picture: the title, the cards and the panels.
// The words and layout are in index.html, and the look is in styles.css.

// A felt heart with stitches, one for each friend on the win card.
const HEART = `
  <svg viewBox="0 0 100 92"><path d="M50 88 C10 60 2 38 8 22 C16 2 42 2 50 24 C58 2 84 2 92 22 C98 38 90 60 50 88 Z"/>
  <path class="stitches" d="M50 76 C20 54 13 38 18 26 C24 13 42 14 50 38 C58 14 76 13 82 26 C87 38 80 54 50 76 Z"/></svg>`;

// A small drawing of each awakened friend, one for each level.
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
  spool: `
    <svg viewBox="0 0 100 100" role="img" aria-label="Spool friend">
      <rect x="14" y="6" width="72" height="14" rx="6" fill="#c99a6b"/>
      <rect x="24" y="20" width="52" height="60" fill="#d27a8c"/>
      <g stroke="#b9606f" stroke-width="2.5">
        <line x1="24" y1="30" x2="76" y2="30"/><line x1="24" y1="70" x2="76" y2="70"/>
      </g>
      <rect x="14" y="80" width="72" height="14" rx="6" fill="#c99a6b"/>
      <circle cx="40" cy="47" r="5" fill="#2e2433"/><circle cx="60" cy="47" r="5" fill="#2e2433"/>
      <path d="M42 56 Q50 64 58 56" fill="none" stroke="#2e2433" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="32" cy="58" r="4.5" fill="#f2c6c0"/><circle cx="68" cy="58" r="4.5" fill="#f2c6c0"/>
    </svg>`,
  ribbon: `
    <svg viewBox="0 0 100 100" role="img" aria-label="Ribbon friend">
      <path d="M50 46 L12 22 Q4 46 12 70 Z" fill="#e07a8a"/>
      <path d="M50 46 L88 22 Q96 46 88 70 Z" fill="#e07a8a"/>
      <path d="M44 56 L30 94 L42 88 L48 60 Z" fill="#c95f71"/>
      <path d="M56 56 L70 94 L58 88 L52 60 Z" fill="#c95f71"/>
      <circle cx="50" cy="48" r="17" fill="#ef9aa6"/>
      <circle cx="44" cy="45" r="3.5" fill="#2e2433"/><circle cx="56" cy="45" r="3.5" fill="#2e2433"/>
      <path d="M44 52 Q50 58 56 52" fill="none" stroke="#2e2433" stroke-width="3" stroke-linecap="round"/>
      <circle cx="38" cy="52" r="3" fill="#f7c9c4"/><circle cx="62" cy="52" r="3" fill="#f7c9c4"/>
    </svg>`,
  safetypin: `
    <svg viewBox="0 0 100 100" role="img" aria-label="Safety pin friend">
      <path d="M42 84 L42 22 Q50 12 58 22 L58 84" fill="none" stroke="#b9c2cc" stroke-width="7" stroke-linecap="round"/>
      <rect x="34" y="8" width="32" height="18" rx="7" fill="#d9a441"/>
      <circle cx="50" cy="86" r="10" fill="none" stroke="#b9c2cc" stroke-width="6"/>
      <rect x="30" y="38" width="40" height="34" rx="14" fill="#cfd6de"/>
      <circle cx="42" cy="51" r="3.5" fill="#2e2433"/><circle cx="58" cy="51" r="3.5" fill="#2e2433"/>
      <path d="M44 59 Q50 65 56 59" fill="none" stroke="#2e2433" stroke-width="3" stroke-linecap="round"/>
      <circle cx="36" cy="60" r="3" fill="#f2c6c0"/><circle cx="64" cy="60" r="3" fill="#f2c6c0"/>
    </svg>`,
  bead: `
    <svg viewBox="0 0 100 100" role="img" aria-label="Bead friend">
      <path d="M24 18 Q8 50 24 82 L76 82 Q92 50 76 18 Z" fill="#5fae6b"/>
      <ellipse cx="50" cy="18" rx="26" ry="7" fill="#86c88d"/>
      <ellipse cx="50" cy="18" rx="9" ry="3" fill="#2f6b41"/>
      <g stroke="#4b9458" stroke-width="2.5" fill="none">
        <path d="M18 34 Q50 40 82 34"/><path d="M18 68 Q50 74 82 68"/>
      </g>
      <circle cx="40" cy="48" r="5" fill="#2e2433"/><circle cx="60" cy="48" r="5" fill="#2e2433"/>
      <path d="M42 57 Q50 65 58 57" fill="none" stroke="#2e2433" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="31" cy="58" r="4.5" fill="#f2b8a8"/><circle cx="69" cy="58" r="4.5" fill="#f2b8a8"/>
    </svg>`,
  thimble: `
    <svg viewBox="0 0 100 100" role="img" aria-label="Thimble friend">
      <path d="M26 82 L32 26 Q50 8 68 26 L74 82 Z" fill="#d4a94f"/>
      <rect x="20" y="78" width="60" height="12" rx="6" fill="#b88a35"/>
      <g fill="#b88a35">
        <circle cx="42" cy="24" r="2.5"/><circle cx="50" cy="20" r="2.5"/><circle cx="58" cy="24" r="2.5"/>
        <circle cx="38" cy="34" r="2.5"/><circle cx="50" cy="31" r="2.5"/><circle cx="62" cy="34" r="2.5"/>
        <circle cx="36" cy="70" r="2.5"/><circle cx="50" cy="72" r="2.5"/><circle cx="64" cy="70" r="2.5"/>
      </g>
      <circle cx="41" cy="49" r="5" fill="#2e2433"/><circle cx="59" cy="49" r="5" fill="#2e2433"/>
      <path d="M43 58 Q50 66 57 58" fill="none" stroke="#2e2433" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="33" cy="59" r="4.5" fill="#f2b8a8"/><circle cx="67" cy="59" r="4.5" fill="#f2b8a8"/>
    </svg>`,
};

// "actions" has one function for each data-action in index.html, for example actions.play().
// Each one is given the button's data- values, so a level button says which level it is.
export function createUI(actions) {
  const find = (id) => document.getElementById(id);
  const hud = find('hud');
  const screens = [...document.querySelectorAll('.screen')];

  find('ui').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled || !actions[button.dataset.action]) return;
    button.blur(); // so that Space or Enter doesn't press it again while playing
    // A quick double click would press a button twice, and the second press would land on the
    // next screen (two clicks on Next would skip a level). A button on a screen that has
    // already gone away does nothing.
    if (button.closest('.screen')?.hidden || button.closest('[hidden]')) return;
    actions[button.dataset.action](button.dataset);
  });

  // Starts a CSS animation again from the beginning, even if it's still running.
  function replay(element, className) {
    element.classList.remove(className);
    void element.offsetWidth; // makes the browser notice the class was gone
    element.classList.add(className);
  }

  const titleCase = (words) => words.replace(/\b\w/g, (c) => c.toUpperCase());

  const icons = (friends) => friends.map((friend) => `<li>${FRIEND_ICONS[friend]}</li>`).join('');

  // Only touches the page when the words really change.
  function setText(id, text) {
    const element = find(id);
    if (element.textContent !== text) element.textContent = text;
  }

  return {
    // Where the new friend is drawn, on the win card.
    portraitCanvas: document.querySelector('#new-friend canvas'),

    // Shows one screen: 'title', 'playing', 'paused', 'gameover', 'complete', 'ending' or 'credits'.
    showScreen(name) {
      hud.hidden = name === 'title' || name === 'ending' || name === 'credits';
      // The ending starts with just its film: The End waits until it's over.
      find('the-end').hidden = true;
      find('skip-button').hidden = false;
      find('caption').textContent = '';
      hud.inert = name !== 'playing'; // no clicking what's behind a panel
      for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
      // Ready for Enter, so the whole game can be played from the keyboard.
      document.querySelector(`[data-screen="${name}"] .main-button:not([hidden])`)?.focus();
    },

    // Lets Play be pressed, once everything has loaded.
    setReady() {
      find('play-button').disabled = false;
    },

    // The title's buttons depend on what has been played before.
    //   friends     every level's friend, in level order
    //   done        the indexes of the levels finished so far
    //   continueAt  the level Continue goes to, or null when every level is done
    // A level can be picked once the one before it is done.
    setTitle({ friends, done, continueAt }) {
      const hasProgress = done.length > 0;
      const continueButton = find('continue-button');
      const playButton = find('play-button');
      continueButton.hidden = !hasProgress || continueAt === null;
      playButton.classList.toggle('main-button', continueButton.hidden);
      playButton.textContent = hasProgress ? 'Play from the start' : 'Play';
      find('level-select').hidden = !hasProgress;
      find('watch-ending-button').hidden = !hasProgress || continueAt !== null;
      find('level-buttons').innerHTML = friends.map((friend, i) => {
        const isOpen = i === 0 || done.includes(i - 1);
        const label = done.includes(i) ? FRIEND_ICONS[friend] : i + 1;
        return `<li><button data-action="level" data-level="${i}" aria-label="Level ${i + 1}"${isOpen ? '' : ' disabled'}>${label}</button></li>`;
      }).join('');
    },

    // There's a Music button on the title and one in the pause menu.
    setMusic(on) {
      for (const button of document.querySelectorAll('.music-button')) {
        button.textContent = on ? 'Music: on' : 'Music: off';
        button.setAttribute('aria-pressed', String(on));
      }
    },

    setMuted(muted) {
      const button = find('mute-button');
      button.textContent = muted ? 'Unmute' : 'Mute';
      button.setAttribute('aria-pressed', String(muted));
    },

    setObjective: (text) => setText('objective', text),
    setHint: (text) => setText('hint', text),
    setGameOverText: (text) => setText('gameover-text', text),

    // A friend that wasn't in the bar before pops in.
    setFriends(friends) {
      const list = find('friends');
      const before = list.children.length;
      list.innerHTML = icons(friends);
      if (before > 0 || friends.length === 1) {
        [...list.children].slice(before).forEach((icon) => icon.classList.add('pop'));
      }
    },

    // Shows the level's number and name for a moment, with the warm blink.
    showLevelBanner(number, itemName) {
      find('level-banner-number').textContent = `Level ${number}`;
      find('level-banner-name').textContent = `The ${titleCase(itemName)}`;
      replay(find('level-banner'), 'show');
      this.fadeIn();
    },

    fadeIn() {
      find('curtain').classList.remove('wash');
      replay(find('curtain'), 'blink');
    },

    // Prepares the Level Complete panel. The last level also offers Replay, before the ending.
    //   name          what the friend is called, like 'safety pin'
    //   awake, total  how many friends are awake so far, out of how many
    setNewFriend({ name, awake, total, isLastLevel }) {
      find('new-friend-name').textContent = `Hello, ${titleCase(name)}!`;
      find('friend-hearts').innerHTML = Array.from({ length: total }, (_, i) => (
        `<li class="${i < awake ? 'awake' : ''}${i === awake - 1 ? ' newest' : ''}">${HEART}</li>`
      )).join('');
      find('friend-count-text').textContent = awake === total
        ? `All ${total} friends are awake!`
        : `${awake} of ${total} friends awake`;
      // Scraps of cloth raining down, each a little different.
      find('confetti').innerHTML = Array.from({ length: 46 }, () => {
        const random = (from, to) => (from + Math.random() * (to - from)).toFixed(2);
        return `<i style="left:${random(0, 100)}%; --size:${random(9, 19)}px; --sway:${random(-70, 70)}px; `
          + `animation-duration:${random(3.2, 6)}s; animation-delay:${random(-1, 3)}s"></i>`;
      }).join('');
      find('replay-button').hidden = !isLastLevel;
    },

    // The story under the ending films. Each new line fades in.
    setCaption(text) {
      if (find('caption').textContent === text) return;
      find('caption').textContent = text;
      replay(find('caption'), 'show');
    },

    // Light fills the screen, then clears again.
    washWithLight() {
      this.setCaption('');
      find('curtain').classList.remove('blink');
      replay(find('curtain'), 'wash');
    },

    // Outside there are no dark corners.
    setOutdoors(outdoors) {
      find('vignette').hidden = outdoors;
    },

    // The End, the thank you and the credits, one after another (styles.css has the timing).
    showTheEnd() {
      if (!find('the-end').hidden) return;
      this.setCaption('');
      find('skip-button').hidden = true;
      find('the-end').hidden = false;
      find('the-end').querySelector('.main-button').focus({ preventScroll: true });
    },
  };
}
