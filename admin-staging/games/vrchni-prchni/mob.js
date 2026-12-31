/* Angry mob of waiters chasing the hero. Own art, procedural, drawn on an overlay canvas
   above the game canvas (same logical size and integer scaling as the game). */
(function () {
  var INK = '#535353';
  var FW = 44, FH = 47;

  /* ---- mob roster: concept bodies from WAITERS with angry mob options ---- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function member(idx, extra) {
    var c = clone(window.WAITERS[idx].c);
    c.angry = 1; c.shout = 1;
    for (var k in extra) c[k] = extra[k];
    return c;
  }
  var ROSTER = [
    { c: member(2, { arm: 'fist' }), x: -34, up: 3, speed: 0.94 },                              // tall curly acrobat
    { c: { head: { x: 19, y: 6, w: 13, h: 11, gy: 3, hair: 'toque', glasses: 'square' },        // cook with a rolling pin
           torso: { cx: 21, y0: 18, y1: 35, wt: 5, wb: 5, wf: 6 }, legs: { hy: 35, th: 3 }, tails: 0,
           arm: 'fist', weapon: 'pin', apron: 1, angry: 1, shout: 1, lean: 2 }, x: -14, up: 0, speed: 1.05 },
    { c: member(4, { arm: 'fist' }), x: 6, up: 3, speed: 1.0 },                                  // portly head waiter
    { c: member(1, { arm: 'fist', weapon: 'fork' }), x: 26, up: 0, speed: 1.08 },                // sneaky one with a fork
    { c: member(3, { arm: 'fist', apron: 1 }), x: 46, up: 2, speed: 0.97 },                      // dumpling in an apron
    { c: member(0, {}), x: 66, up: 0, speed: 1.02 }                                              // classic, still holding his tray
  ];
  var MAXOFF = 56; // how far the mob advances when it catches the hero

  /* ---- 3x5 pixel font (with Czech accents) ---- */
  var G = {
    A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], C: ['.XX', 'X..', 'X..', 'X..', '.XX'], D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'],
    E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'], H: ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'], I: ['XXX', '.X.', '.X.', '.X.', 'XXX'],
    J: ['..X', '..X', '..X', 'X.X', '.X.'], L: ['X..', 'X..', 'X..', 'X..', 'XXX'], M: ['X.X', 'XXX', 'XXX', 'X.X', 'X.X'],
    N: ['XX.', 'X.X', 'X.X', 'X.X', 'X.X'], O: ['.X.', 'X.X', 'X.X', 'X.X', '.X.'], P: ['XX.', 'X.X', 'XX.', 'X..', 'X..'],
    R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'], S: ['.XX', 'X..', '.X.', '..X', 'XX.'], T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
    U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'], V: ['X.X', 'X.X', 'X.X', 'X.X', '.X.'], Z: ['XXX', '..X', '.X.', 'X..', 'XXX'],
    ' ': ['...', '...', '...', '...', '...'], '!': ['.X.', '.X.', '.X.', '...', '.X.'], '?': ['XX.', '..X', '.X.', '...', '.X.'],
    '#': ['X.X', 'XXX', 'X.X', 'XXX', 'X.X'], '@': ['XXX', 'X.X', 'XXX', 'X..', 'XXX'], '$': ['.XX', 'XX.', '.X.', '.XX', 'XX.'],
    '%': ['X.X', '..X', '.X.', 'X..', 'X.X'], '*': ['X.X', '.X.', 'XXX', '.X.', 'X.X'], 'Y': ['X.X', 'X.X', '.X.', '.X.', '.X.']
  };
  var F = {};
  Object.keys(G).forEach(function (k) { F[k] = G[k].join(''); });
  var ACC = { 'Ů': ['U', 'ring'], 'Í': ['I', 'acute'], 'Ě': ['E', 'caron'], 'Ž': ['Z', 'caron'], 'Ú': ['U', 'acute'], 'Á': ['A', 'acute'], 'Č': ['C', 'caron'], 'Ť': ['T', 'caron'] };

  function drawText(g, str, x, y) {
    g.fillStyle = INK;
    for (var n = 0; n < str.length; n++) {
      var ch = str[n], acc = null, bits;
      if (ACC[ch]) { acc = ACC[ch][1]; ch = ACC[ch][0]; }
      bits = F[ch] || F[' '];
      var gx = x + n * 4;
      for (var i = 0; i < 15; i++) if (bits[i] === 'X') g.fillRect(gx + (i % 3), y + Math.floor(i / 3), 1, 1);
      // accents take two rows, with one empty row between them and the letter
      if (acc === 'acute') { g.fillRect(gx + 2, y - 3, 1, 1); g.fillRect(gx + 1, y - 2, 1, 1); }
      else if (acc === 'ring') g.fillRect(gx + 1, y - 3, 1, 2);
      else if (acc === 'caron') { g.fillRect(gx, y - 3, 1, 1); g.fillRect(gx + 2, y - 3, 1, 1); g.fillRect(gx + 1, y - 2, 1, 1); }
    }
  }

  /* ---- comic bits ---- */
  function bubble(g, text, left, top, tailDx) {
    var tw = text.length * 4 - 1, w = tw + 6, h = 12, i;
    g.fillStyle = '#fff'; g.fillRect(left, top, w, h);
    g.fillStyle = INK;
    g.fillRect(left + 1, top, w - 2, 1); g.fillRect(left + 1, top + h - 1, w - 2, 1); // rounded corners
    g.fillRect(left, top + 1, 1, h - 2); g.fillRect(left + w - 1, top + 1, 1, h - 2);
    var tx = left + Math.max(2, Math.min(w - 6, tailDx)); // tail pointing down to the shouter
    g.fillStyle = '#fff'; g.fillRect(tx + 1, top + h - 1, 2, 1);
    g.fillStyle = INK;
    g.fillRect(tx, top + h, 1, 1); g.fillRect(tx + 1, top + h + 1, 1, 1); g.fillRect(tx + 2, top + h + 2, 2, 1);
    g.fillRect(tx + 3, top + h - 1, 1, 1); g.fillRect(tx + 3, top + h, 1, 1); g.fillRect(tx + 3, top + h + 1, 1, 1);
    g.fillStyle = '#fff'; g.fillRect(tx + 1, top + h, 2, 1); g.fillRect(tx + 2, top + h + 1, 1, 1);
    drawText(g, text, left + 3, top + 5);
    return { x: left, y: top, w: w, h: h + 3 };
  }
  function rows(g, x, y, r) {
    g.fillStyle = INK;
    for (var j = 0; j < r.length; j++) for (var i = 0; i < r[j].length; i++) if (r[j][i] === 'X') g.fillRect(x + i, y + j, 1, 1);
  }
  var VEIN = ['XX.XX', 'X...X', '.....', 'X...X', 'XX.XX'];
  var BANG = ['XX', 'XX', 'XX', 'XX', '..', 'XX'];
  var PUFF = [['.XX.', 'X..X', '.XX.'], ['..XX..', '.X..X.', 'X....X', '.X..X.', '..XX..']];
  function symbol(g, kind, cx, top, t) { // cx = head centre x, top = top of head; t = seconds since start
    var blink = Math.floor(t * 8) % 2;
    if (kind === 'vein') { if (blink || t > 0.25) rows(g, cx - 2 + 5, top - 8 + (blink ? 0 : -1), VEIN); }
    else if (kind === 'bang') { rows(g, cx - 1 + (blink ? 1 : 0), top - 10, BANG); rows(g, cx + 3 - (blink ? 1 : 0), top - 8, BANG.slice(0, 4).concat(['..', 'XX']).map(function (r) { return r; })); }
    else if (kind === 'steam') {
      for (var k = 0; k < 3; k++) {
        var p = (t * 1.6 + k / 3) % 1, big = p > 0.45 ? 1 : 0;
        rows(g, cx - 8 + (k % 2) * 14 + Math.round(Math.sin(p * 6 + k) * 1.5), Math.round(top + 2 - p * 14), PUFF[big]);
      }
    }
  }
  var SHOUTS = ['STŮJ!', 'VRCHNÍ!', 'ZLODĚJI!', 'PLATIT!', 'DRŽ HO!', 'ÚČET!', '#@$%!', '*#%!?', '?!', '!!!'];
  var CAUGHT = ['MÁM TĚ!', 'ÚČET!!', 'PLATIT!'];

  /* ---- state ---- */
  var runner, canvas, ctx, frames = [], built = false, state = null;

  // white 1px outline so overlapping members stay readable
  function halo(src) {
    var cv = document.createElement('canvas'); cv.width = FW + 2; cv.height = FH + 2;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    [[0, 1], [2, 1], [1, 0], [0, 0], [2, 0]].forEach(function (o) { g.drawImage(src, o[0], o[1]); });
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, FW + 2, FH + 2);
    g.globalCompositeOperation = 'source-over'; g.drawImage(src, 1, 1);
    return cv;
  }

  function build() {
    if (built) return; built = true;
    ROSTER.forEach(function (m) {
      m.frames = [];
      for (var r = 0; r < 8; r++) {
        m.frames[r] = [0, 1].map(function (f) {
          var cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
          window.drawFigure(cv.getContext('2d'), m.c, 'run' + (r + 1), { fist: f });
          return halo(cv);
        });
      }
      m.ph = Math.random() * 8; m.busy = 0;
    });
  }

  function reset() {
    state = { appear: 0, danger: 0, target: 0, bubbles: [], symbols: [], next: 0.8, t: 0, last: 0, obstacleSeen: {}, caught: false };
  }

  function init(r) {
    runner = r; build();
    canvas = document.createElement('canvas');
    canvas.className = 'mob-canvas';
    canvas.width = r.dimensions.WIDTH; canvas.height = r.dimensions.HEIGHT;
    canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;image-rendering:pixelated';
    r.containerEl.appendChild(canvas);
    ctx = canvas.getContext('2d');
    window.Runner.updateCanvasScaling(canvas);
    reset();
    requestAnimationFrame(loop);
  }
  function resize() {
    if (!canvas) return;
    canvas.width = runner.dimensions.WIDTH; canvas.height = runner.dimensions.HEIGHT;
    window.Runner.updateCanvasScaling(canvas);
  }

  /* near miss: the hero scrapes an obstacle -> the mob gains ground */
  function watchObstacles() {
    var h = runner.tRex, obs = runner.horizon && runner.horizon.obstacles || [];
    obs.forEach(function (o) {
      if (o.__mobSeen) return;
      var overlap = o.xPos < h.xPos + 40 && o.xPos + o.typeConfig.width * o.size > h.xPos + 4;
      if (overlap) {
        var clearance = o.yPos - (h.yPos + 44);
        o.__mobMin = Math.min(o.__mobMin === undefined ? 99 : o.__mobMin, clearance);
      } else if (o.__mobMin !== undefined && o.xPos + o.typeConfig.width * o.size <= h.xPos + 4) {
        o.__mobSeen = true;
        if (o.__mobMin < 5) { state.danger = Math.min(0.85, state.danger + 0.3); shout(true); }
      }
    });
  }

  function pickMember(front) {
    var list = ROSTER.map(function (m, i) { return i; }).filter(function (i) { return !ROSTER[i].busy; });
    if (!list.length) return -1;
    return front ? list[list.length - 1] : list[Math.floor(Math.random() * list.length)];
  }
  function memberPos(i) {
    var m = ROSTER[i], off = state.danger * MAXOFF * (0.75 + 0.25 * i / (ROSTER.length - 1));
    var slide = (1 - ease(state.appear)) * -70;
    return { x: Math.round(m.x + off + slide), y: Math.round(runner.tRex.groundYPos - m.up) };
  }
  function ease(p) { return 1 - (1 - p) * (1 - p); }

  function shout(urgent) {
    var live = state.bubbles.length;
    if (live >= (urgent ? 3 : 2)) return;
    var i = pickMember(urgent);
    if (i < 0) return;
    var txt = (state.caught ? CAUGHT : SHOUTS)[Math.floor(Math.random() * (state.caught ? CAUGHT.length : SHOUTS.length))];
    var m = ROSTER[i], p = memberPos(i), cx = p.x + m.c.head.x + (m.c.head.w >> 1) + 2, w = txt.length * 4 + 5;
    var top = p.y + m.c.head.y - 16 - (m.c.head.hair === 'toque' ? 6 : 0) - (m.c.head.hair === 'curly' ? 2 : 0);
    var left = Math.max(1, cx - w + 8);
    // keep bubbles from stacking on top of each other
    var clash = state.bubbles.some(function (b) { return Math.abs(b.left - left) < 30 && Math.abs(b.top - top) < 12; });
    if (clash && !urgent) return;
    m.busy = 1;
    state.bubbles.push({ i: i, txt: txt, age: 0, life: 1.25 + txt.length * 0.05, off: [0, 0], member: m });
  }
  function emote() {
    var i = pickMember(false);
    if (i < 0 || state.symbols.length >= 3) return;
    ROSTER[i].busy = 1;
    state.symbols.push({ i: i, kind: ['vein', 'steam', 'bang'][Math.floor(Math.random() * 3)], age: 0, life: 1.1 + Math.random() * 0.6 });
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (!ctx || !runner.tRex) return;
    var dt = Math.min(0.1, (now - (state.last || now)) / 1000); state.last = now;
    var W = runner.dimensions.WIDTH, H = runner.dimensions.HEIGHT;
    ctx.clearRect(0, 0, W, H);
    if (!runner.activated && !runner.crashed) { if (!runner.playing) { state.appear = 0; } return; }

    // restarted after a crash
    if (!runner.crashed && state.caught) { reset(); state.appear = 1; ROSTER.forEach(function (m) { m.busy = 0; }); }
    state.t += dt;
    state.appear = Math.min(1, state.appear + dt / 0.9);

    if (runner.crashed) {
      if (!state.caught) { state.caught = true; state.target = 1; state.next = 0; }
      state.danger += (1 - state.danger) * Math.min(1, dt * 5);
    } else {
      if (runner.playing) watchObstacles();
      var base = Math.max(0, Math.min(0.2, (runner.currentSpeed - 6) / 7 * 0.2));
      state.danger = Math.max(base, state.danger - dt * 0.07); // falls back while the hero runs clean
    }

    // comic events, a few at a time
    state.next -= dt;
    if (state.next <= 0) {
      if (Math.random() < 0.6) shout(false); else emote();
      state.next = (state.caught ? 0.25 : 0.55) + Math.random() * 0.7;
    }

    // run animation: cadence follows ground speed, each member a little different
    var fps = Math.min(60, 5 * (runner.currentSpeed || 6)); // same cadence as the hero (frames per second)
    ROSTER.forEach(function (m) { m.ph += dt * fps * m.speed; });

    ctx.imageSmoothingEnabled = false;
    var fistState = Math.floor(state.t * 7) % 2;
    for (var q = ROSTER.length - 1; q >= 0; q--) { // leftmost drawn last so every raised fist stays visible
      var m0 = ROSTER[q], p0 = memberPos(q), fr0 = Math.floor(m0.ph) % 8;
      ctx.drawImage(m0.frames[fr0][(fistState + q) % 2], p0.x - 1, p0.y - 1);
    }

    state.symbols = state.symbols.filter(function (s) {
      s.age += dt; var m = ROSTER[s.i], p = memberPos(s.i);
      if (s.age > s.life) { m.busy = 0; return false; }
      symbol(ctx, s.kind, p.x + m.c.head.x + (m.c.head.w >> 1) + 1, p.y + m.c.head.y - (m.c.head.hair === 'toque' ? 6 : 0), s.age);
      return true;
    });
    state.bubbles = state.bubbles.filter(function (b) {
      b.age += dt; var m = b.member, p = memberPos(b.i);
      if (b.age > b.life) { m.busy = 0; return false; }
      var cx = p.x + m.c.head.x + (m.c.head.w >> 1) + 2, w = b.txt.length * 4 + 5;
      var pop = b.age < 0.1 ? 1 : 0; // quick pop-in
      var jx = Math.floor(b.age * 14) % 2, jy = Math.floor(b.age * 9) % 2;
      var left = Math.max(1, cx - w + 8) + jx, top = p.y + m.c.head.y - 16 - (m.c.head.hair === 'toque' ? 6 : 0) - (m.c.head.hair === 'curly' ? 2 : 0) - jy;
      if (!pop) bubble(ctx, b.txt, left, top, cx - left - 2);
      b.left = left; b.top = top;
      return true;
    });
  }

  window.Mob = { init: init, resize: resize, roster: ROSTER, bubble: bubble, symbol: symbol, drawText: drawText,
    texts: SHOUTS.concat(CAUGHT), hasGlyph: function (ch) { return !!(F[ch] || ACC[ch]); } };
})();
