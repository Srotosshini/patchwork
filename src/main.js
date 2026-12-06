// Picks what to show: the game, or the asset viewer when the address ends in #assets.

window.addEventListener('hashchange', () => window.location.reload());

if (window.location.hash === '#assets') {
  import('./render/assetViewer.js');
} else {
  import('./app.js');
}
