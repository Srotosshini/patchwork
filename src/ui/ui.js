// Everything you see on top of the 3D picture: the title, the cards and the panels.
// The words and layout are in index.html, and the look is in styles.css.

// A felt heart with stitches, one for each friend on the win card.
const HEART = `
  <svg viewBox="0 0 100 92"><path d="M50 88 C10 60 2 38 8 22 C16 2 42 2 50 24 C58 2 84 2 92 22 C98 38 90 60 50 88 Z"/>
  <path class="stitches" d="M50 76 C20 54 13 38 18 26 C24 13 42 14 50 38 C58 14 76 13 82 26 C87 38 80 54 50 76 Z"/></svg>`;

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

  let pictures = {}; // a small picture of each friend, by name: { url, name }
  const picture = (friend) => `<img src="${pictures[friend].url}" alt="${titleCase(pictures[friend].name)}">`;
  const icons = (friends) => friends.map((friend) => `<li>${picture(friend)}</li>`).join('');

  // Only touches the page when the words really change.
  function setText(id, text) {
    const element = find(id);
    if (element.textContent !== text) element.textContent = text;
  }

  return {
    // Where the new friend is drawn, on the win card.
    portraitCanvas: document.querySelector('#new-friend canvas'),

    // Shows one screen: 'title', 'playing', 'paused', 'gameover', 'complete', 'film' or 'credits'.
    showScreen(name) {
      hud.hidden = name === 'title' || name === 'film' || name === 'credits';
      // A film starts with nothing over it: The End waits until it's over.
      find('the-end').hidden = true;
      find('skip-button').hidden = false;
      find('caption').textContent = '';
      hud.inert = name !== 'playing'; // no clicking what's behind a panel
      for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
      // Ready for Enter, so the whole game can be played from the keyboard.
      document.querySelector(`[data-screen="${name}"] .main-button:not([hidden])`)?.focus();
    },

    // Where each letter of the name is on the page, for the 3D ones (see logo.js).
    logoSpots() {
      return [...find('logo').children].map((letter) => letter.getBoundingClientRect());
    },

    setFriendPictures(newPictures) {
      pictures = newPictures;
    },

    // Lets Play be pressed, once everything has loaded.
    setReady({ has3DLogo }) {
      find('logo').classList.toggle('is-3d', has3DLogo);
      find('play-button').disabled = false;
      document.querySelector('[data-screen="title"]').classList.remove('loading');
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
      find('level-buttons').hidden = !hasProgress;
      find('watch-ending-button').hidden = !hasProgress || continueAt !== null;
      find('level-buttons').innerHTML = friends.map((friend, i) => {
        const isOpen = i === 0 || done.includes(i - 1);
        const label = done.includes(i) ? picture(friend) : i + 1;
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

    // A sleepy blue shade over the room, which lifts slowly.
    setDim(dim) {
      document.body.classList.toggle('dim', dim);
    },

    // The story under the films. Each new line fades in.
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
