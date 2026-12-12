// The "something went wrong" card. This is an ordinary script, not a module, and it loads before
// the game, so it still works when the game itself can't start (an old browser, a missing file).
//
// The game calls window.showProblem(text) when it can't carry on, for example when the computer
// has no 3D graphics. Any error nobody caught ends up here too, instead of a silent frozen page.

(function () {
  var shown = false;

  window.showProblem = function (text) {
    if (shown) return; // one card is enough; the first problem is the one that matters
    shown = true;
    var card = document.getElementById('problem');
    if (!card) return;
    document.getElementById('problem-text').textContent = text;
    card.hidden = false;
    card.querySelector('button').focus();
  };

  var CRASH = 'Something went wrong and the game stopped. Reload the page to carry on: '
    + 'your finished levels are saved.';

  window.addEventListener('error', function (event) {
    // Only real script errors. A picture or model that didn't load is handled by the game.
    if (event.error || event.message) window.showProblem(CRASH);
  });
  window.addEventListener('unhandledrejection', function () {
    window.showProblem(CRASH);
  });

  // Very old browsers can't run the game at all, so say so instead of showing an empty room.
  var script = document.createElement('script');
  if (!('noModule' in script) || !(window.HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) {
    document.addEventListener('DOMContentLoaded', function () {
      window.showProblem('This browser is too old for Patchwork. Try a recent Chrome, Edge, Firefox or Safari.');
    });
  }
})();
