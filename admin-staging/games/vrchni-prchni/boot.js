// Glue between the game and the Admin page that frames it (Admin/src/pages/WaiterGame.jsx).
// The frame is sandboxed without `allow-same-origin`, so the game cannot read the Admin
// session and has no storage. The sound setting comes from the URL; the messages below are
// all it ever sends to its parent.
(function () {
  const post = (event) => window.parent.postMessage(`waiter-game:${event}`, '*');

  // sprites.js draws five waiters; the game offers only the first one for now.
  window.WAITER_INDEX = 0;
  window.GAME_MUTED = new URLSearchParams(location.search).get('muted') === '1';
  // Called by engine.js and music.js.
  window.__started = () => post('start');
  window.__taunt = () => post('crash');
  window.__mutedChanged = (muted) => post(muted ? 'muted' : 'unmuted');
})();
