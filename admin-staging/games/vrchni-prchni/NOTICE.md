# Notice

`engine.js` is derived from the Chrome offline dino game ("T-Rex runner"):

- Upstream used: https://github.com/wayou/t-rex-runner, `index.js` at commit `5455bfa408ec6b707c7300ff194b7390733a766d` (gh-pages), BSD-3-Clause, extracted from Chromium's `offline.js`.
- Original source: Chromium, `components/neterror/resources/offline.js` (now `dino_game/*.ts`; newest checked commit 6a42b72f49cc20a856e2aa8338995a3559247289). BSD-3-Clause, Copyright The Chromium Authors.
- Licenses are in `LICENSE-chromium` and `LICENSE-t-rex-runner`; the original copyright header is retained in `engine.js`.

Modifications: sprite sheet generated at runtime from our own art, integer zoom + devicePixelRatio-aware crisp canvas, tables instead of cacti/pterodactyls, WebAudio beeps, waiter selection.

No Google sprite-sheet artwork or audio files are used. All sprites and sounds are original.

Hugo Admin additions: `boot.js`, `style.css` and `index.html` frame the game for `Admin/src/pages/WaiterGame.jsx`; `engine.js` additionally zooms in from 500 instead of 600 logical pixels, never zooms past the height of its frame, neither redraws nor pauses on a resize that leaves its width, zoom and pixel ratio unchanged, takes mouse, touch and pen input as pointer events from the whole frame, and keeps its own keys from scrolling the page around it.

Only the iframe's `sandbox` attribute keeps this code away from the Admin session. Opened directly, the page runs on the Admin origin, so review changes here as Admin code.
These files are plain static assets, kept unminified. `engine.js` is a vendored upstream file, so it stays in one piece and is excluded from the Admin lint.
