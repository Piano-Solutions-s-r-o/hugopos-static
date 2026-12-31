/* Vrchni, prchni! - original 1-bit pixel art, drawn procedurally (no Google artwork).
 * Sprite sheet layout mirrors the slots the ported Chromium runner expects. */
(function () {
'use strict';

var INK = '#535353';
var FW = 44, FH = 47; // waiter frame size (same as Chrome's t-rex frame)

function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function tools(g) {
  g.fillStyle = INK;
  var t = {
    R: function (x, y, w, h) { g.fillRect(x, y, w, h); },
    C: function (x, y, w, h) { g.clearRect(x, y, w, h); },
    P: function (x, y) { g.fillRect(x, y, 1, 1); },
    rows: function (x, y, rows) {
      for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) if (rows[j][i] === 'X') g.fillRect(x + i, y + j, 1, 1);
    },
    line: function (x0, y0, x1, y1, th, clear) {
      var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy, o = Math.floor(th / 2);
      for (;;) {
        (clear ? g.clearRect : g.fillRect).call(g, x0 - o, y0 - o, th, th);
        if (x0 === x1 && y0 === y1) break;
        var e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    },
    // limb with a white halo so it reads against the body behind it
    limb: function (pts, th, halo) {
      var i;
      if (halo) for (i = 0; i < pts.length - 1; i++) t.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], th + 2, true);
      for (i = 0; i < pts.length - 1; i++) t.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], th);
    },
    disc: function (cx, cy, r, fn) {
      for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) fn(cx + x, cy + y);
    }
  };
  return t;
}

/* ---------------- waiter figure ---------------- */
var GREY = '#9a9a9a';
function lg(a, b) { return { a: a, b: b }; } // thigh / shin angle from vertical, degrees, + = forward
// Run cycle after Williams / Muybridge: contact, down, passing, up (push-off); frames 5-8 mirror 1-4.
// Each entry: [near leg, far leg, lift]. Lift raises the body so both feet leave the ground (flight).
var RUN = [
  [lg(35, 15),  lg(-30, -55), 0], // 1 contact: front leg reaches, rear leg is leaving the ground
  [lg(35, -40), lg(-20, -85), 0], // 2 down: lowest point, planted knee absorbs, rear heel kicks up
  [lg(-8, -8),  lg(30, -70),  0], // 3 passing: planted leg straight, swing leg folds and comes through
  [lg(-28, -22), lg(55, -5),  1]  // 4 up: push-off leg extended behind, other thigh lifted, airborne
];
var POSES = {
  idle:  { legs: [lg(6, 0), lg(-6, 0)], ground: 1, tray: 0, eyes: 'open' },
  idle2: { legs: [lg(6, 0), lg(-6, 0)], ground: 1, tray: 0, eyes: 'wink' },
  jump:  { legs: [lg(60, -10), lg(-25, -70)], dy: 0, tray: 0, eyes: 'open', flap: 3 },
  crash: { legs: [lg(30, 10), lg(-30, -10)], ground: 1, tray: 0, eyes: 'x', flap: 0, crash: true }
};
for (var ri = 0; ri < 8; ri++) {
  var rk = RUN[ri % 4], sw = ri >= 4;
  POSES['run' + (ri + 1)] = { legs: sw ? [rk[1], rk[0]] : [rk[0], rk[1]], ground: 1, lift: rk[2], tray: 0, eyes: 'open', flap: [2, 1, 0, 1][ri % 4] };
}

function glasses(t, x, y, style, eyes) {
  var big = style === 'big', sq = style === 'square', w = big ? 6 : 5, h = sq ? 4 : (big ? 6 : 5);
  [0, w + 1].forEach(function (ox, i) {
    var lx = x + ox;
    t.R(lx, y, w, h); // ring
    t.C(lx + 1, y + 1, w - 2, h - 2);
    if (!sq) { t.C(lx, y, 1, 1); t.C(lx + w - 1, y, 1, 1); t.C(lx, y + h - 1, 1, 1); t.C(lx + w - 1, y + h - 1, 1, 1); }
    var px = lx + w - 2, py = y + Math.floor(h / 2);
    if (eyes === 'x') { t.P(lx + 1, y + 1); t.P(lx + w - 2, y + 1); t.P(lx + 2, py); t.P(lx + 1, y + h - 2); t.P(lx + w - 2, y + h - 2); }
    else if (eyes === 'wink' && i === 1) t.R(lx + 1, py, w - 2, 1);
    else t.P(px, py);
  });
  t.R(x + w, y + 1, 1, 1); // bridge
}

function tray(t, kind, tx, ty, o) { // (tx,ty) = centre of the plate's top edge
  var i;
  var lift = o && o.crash ? -3 : 0;
  t.R(tx - 7, ty, 15, 1); t.R(tx - 4, ty + 1, 9, 1); // plate
  if (kind === 'cloche') {
    var d = [[11, 1], [11, 1], [9, 1], [7, 1], [3, 1]];
    for (i = 0; i < d.length; i++) t.R(tx - (d[i][0] >> 1), ty - 1 - i + lift, d[i][0], 1);
    t.C(tx - 3, ty - 3 + lift, 2, 1); t.C(tx - 4, ty - 2 + lift, 1, 1); // shine
    t.R(tx - 1, ty - 7 + lift, 3, 1); t.R(tx, ty - 6 + lift, 1, 1);
    if (lift) t.C(tx - 6, ty - 1, 13, 1); // gap: lid popped off
  } else if (kind === 'stack') {
    var w = [11, 9, 9, 7, 5];
    for (i = 0; i < w.length; i++) { t.R(tx - (w[i] >> 1), ty - 2 - i * 2 + lift, w[i], 1); if (i) t.R(tx - 1, ty - 1 - i * 2 + lift, 3, 1); }
  } else if (kind === 'bottle') {
    t.R(tx - 5, ty - 8 + lift, 4, 8); t.R(tx - 4, ty - 12 + lift, 2, 4); t.C(tx - 4, ty - 6 + lift, 1, 3); // bottle
    t.R(tx + 1, ty - 4 + lift, 5, 3); t.C(tx + 2, ty - 4 + lift, 3, 1); t.R(tx + 3, ty - 1, 1, 1); // glass
  } else if (kind === 'cash') {
    for (i = 0; i < 4; i++) { t.R(tx - 6, ty - 2 - i * 2, 6, 1); t.R(tx - 5, ty - 1 - i * 2, 4, 1); } // coin stack
    t.rows(tx + 1, ty - 7 + lift, ['.XXXXX', 'X.XXX.X', 'X..X..X', 'X.XXX.X', '.XXXXX']); // banknote
  }
}

function figure(g, c, pose, opt) {
  opt = opt || {};
  var t = tools(g), P = POSES[pose], dy = P.dy || 0, i;
  var lean = pose === 'idle' || pose === 'idle2' ? 0 : c.lean;
  var H = c.head, T = c.torso, L = c.legs, footY = FH - 2;
  var len = footY - L.hy, thigh = len >> 1, shin = len - thigh;
  var reach = P.legs.map(function (l) {
    var ar = l.a * Math.PI / 180, br = l.b * Math.PI / 180, kx = thigh * Math.sin(ar), ky = thigh * Math.cos(ar);
    return { kx: Math.round(kx), ky: Math.round(ky), fx: Math.round(kx + shin * Math.sin(br)), fy: Math.round(ky + shin * Math.cos(br)) };
  });
  if (P.ground) dy = footY - Math.max(reach[0].fy, reach[1].fy) - (P.lift || 0) - L.hy;
  var hx = H.x + lean, hy = H.y + dy;
  var ty0 = T.y0 + dy, ty1 = T.y1 + dy;
  var tcx = T.cx + (lean >> 1);

  // tails
  var fl = P.flap || 0;
  for (i = 0; i < c.tails; i++) t.R(tcx - T.wb - 1 - Math.floor(fl * i / c.tails) + (i >> 2), ty1 - 4 + i, 4 - (i >> 2), 1);

  // far arm swings opposite to the near leg (behind the body, light grey); tray arm stays level
  var hipY = L.hy + dy, asw = Math.round(P.legs[0].a * 0.22);
  g.fillStyle = GREY;
  t.limb([[tcx, ty0 + 4], [tcx + (asw >> 1), ty0 + 8], [tcx + asw, ty0 + 11]], 2, false);
  // legs: far leg grey and drawn first, near leg dark with a white halo
  [1, 0].forEach(function (k) {
    var r = reach[k], hipX = tcx - 1 + k * 2 + (lean >> 1), hx0 = hipX, kx = hx0 + r.kx, ky = hipY + r.ky, fx = hx0 + r.fx, fy = hipY + r.fy;
    g.fillStyle = k ? GREY : INK;
    if (k === 0) { t.line(hx0, hipY, kx, ky, 5, true); t.line(kx, ky, fx, fy - 1, 4, true); }
    t.line(hx0, hipY, kx, ky, 3); t.line(kx, ky, fx, fy - 1, 2);
    if (P.legs[k].b < -50) g.fillRect(fx - 1, fy - 1, 2, 3); else g.fillRect(fx - 1, fy, 3, 2); // shoe
    g.fillStyle = INK;
  });

  // torso (jacket) - rows taper from shoulders to waist
  var n = ty1 - ty0;
  for (i = 0; i < n; i++) {
    var half = Math.round(T.wt + (T.wb - T.wt) * Math.min(1, i / (n * 0.9)));
    t.R(tcx - T.wb + (T.wb - half), ty0 + i, half + T.wf, 1);
  }
  t.R(tcx - T.wb, ty1 - 2, T.wb + T.wf, 2); // jacket skirt
  // white shirt front with studs, bow tie
  var sx = tcx + T.wf - 3;
  for (i = 0; i < 5; i++) { var cw = i < 1 ? 7 : i < 2 ? 5 : 3; t.C(sx - (cw >> 1), ty0 + 1 + i, cw, 1); }
  t.rows(sx - 1, ty0 + 1, ['XX.XX', 'XXXXX', 'XX.XX']);
  if (c.hanky) { t.R(tcx - 2, ty0 + 3, 3, 1); t.C(tcx - 1, ty0 + 3, 1, 1); }
  if (c.belly) { t.C(sx - 1, ty0 + 8, 1, 1); }

  // head
  var hw = H.w, hh = H.h;
  t.R(hx, hy, hw, hh); t.C(hx + 1, hy + 1, hw - 2, hh - 2);
  t.C(hx, hy + hh - 1, 1, 1); t.C(hx + hw - 1, hy + hh - 1, 1, 1);
  t.R(hx + hw, hy + Math.round(hh * 0.55), 1, 2); // nose
  t.R(hx + 2, hy + hh, 5, 2); // neck
  if (H.hair === 'slick') { t.R(hx, hy, hw - 1, 3); t.R(hx, hy + 3, 2, 5); t.P(hx + hw - 1, hy + 1); }
  else if (H.hair === 'bald') { t.R(hx, hy + 2, 2, 6); t.R(hx + 1, hy + 1, 2, 1); t.C(hx + 4, hy + 1, 4, 1); }
  else if (H.hair === 'curly') { for (i = 0; i < hw; i += 2) { t.R(hx + i, hy - 2 + (i % 4 ? 1 : 0), 2, 4); } t.R(hx, hy + 3, 2, 4); }
  else if (H.hair === 'cap') { t.R(hx - 1, hy - 1, hw + 1, 3); t.R(hx + hw - 2, hy + 2, 4, 1); t.R(hx, hy + 3, 2, 3); }
  if (H.hair === 'toque') { // chef's hat
    t.R(hx + 1, hy - 6, hw - 2, 1); t.R(hx, hy - 5, hw, 5); t.C(hx + 1, hy - 5, hw - 2, 4);
    t.R(hx + 4, hy - 4, 1, 3); t.R(hx + hw - 5, hy - 4, 1, 3); t.R(hx, hy - 1, hw, 1);
  }
  glasses(t, hx + 3, hy + H.gy, H.glasses, P.eyes);
  if (c.angry) { // frowning brows slanting down towards the nose
    var bx = hx + 3, by = hy + H.gy - 1, bw = H.glasses === 'big' ? 6 : 5;
    t.P(bx, by - 1); t.P(bx + 1, by - 1); t.P(bx + 2, by); t.P(bx + 3, by);
    var rx = bx + bw + 1 + bw - 1; t.P(rx, by - 1); t.P(rx - 1, by - 1); t.P(rx - 2, by); t.P(rx - 3, by);
  }
  if (H.stache) { t.R(hx + hw - 6, hy + hh - 4, 7, 2); t.C(hx + hw - 2, hy + hh - 4, 1, 1); }
  else if (c.shout) { t.R(hx + hw - 5, hy + hh - 4, 4, 3); t.C(hx + hw - 4, hy + hh - 3, 2, 1); } // open mouth
  else t.R(hx + hw - 5, hy + hh - 3, 3, 1); // mouth
  if (P.eyes === 'x') t.R(hx + hw - 4, hy + hh - 3, 3, 1);

  // arm + tray
  var s = [tcx - 1, ty0 + 8], A = c.arm, e, h, trx, tryy;
  if (A === 'front')      { e = [s[0] + 3, s[1] + 5]; h = [s[0] + 10, s[1] + 4]; }
  else if (A === 'low')   { e = [s[0] + 1, s[1] + 7]; h = [s[0] + 9, s[1] + 7]; }
  else if (A === 'raised'){ e = [s[0] + 5, s[1] + 4]; h = [s[0] + 9, s[1] - 4]; }
  else if (A === 'fist')  { // angry mob arm: shaking a fist overhead
    if (opt.fist) { e = [s[0] + 8, s[1] + 2]; h = [s[0] + 14, s[1] - 3]; } else { e = [s[0] + 8, s[1] - 1]; h = [s[0] + 13, s[1] - 8]; }
  }
  else /* high */         { e = [s[0] + 5, s[1] - 1]; h = [s[0] + 7, s[1] - 9]; }
  if (A === 'fist' && c.weapon) h = [h[0] + 3, h[1]];
  var td = c.crashTilt && P.crash ? 2 : 0;
  if (P.crash) { h = [h[0] - 1, h[1] + 2]; }
  h = [h[0], h[1] + P.tray - (opt.fist && A !== 'fist' ? 1 : 0)]; e = [e[0], e[1] + (P.tray >> 1)];
  t.limb([s, e, h], A === 'fist' ? 3 : 2, false);
  t.R(h[0] - 1, h[1], 3, 2); // hand
  trx = h[0] + (c.trayDx || 0); tryy = h[1] - 1 + td;
  if (A === 'fist') {
    t.R(h[0] - 1, h[1] - 2, 4, 4); t.C(h[0], h[1] - 1, 1, 1); // fist
    if (c.weapon === 'pin') { t.R(h[0], h[1] - 11, 2, 9); t.R(h[0] - 1, h[1] - 10, 4, 6); t.C(h[0], h[1] - 9, 2, 4); }
    else if (c.weapon === 'fork') t.rows(h[0] - 2, h[1] - 10, ['X.X.X', 'X.X.X', 'XXXXX', '..X..', '..X..', '..X..']);
  } else tray(t, c.tray, trx, tryy, P);
  if (c.apron) { // white apron with outline over the lower jacket
    var ax = tcx - 2, ay = ty1 - 9, aw = T.wf + 4, ah = 11;
    t.R(ax, ay, aw, ah); t.C(ax + 1, ay + 1, aw - 2, ah - 2); t.R(ax + 2, ay + 3, aw - 4, 1); t.R(tcx + T.wf - 4, ay - 2, 1, 2);
  }
  if (P.crash) { t.P(trx + 8, tryy - 8); t.P(trx + 10, tryy - 5); t.P(trx - 9, tryy - 6); } // flying crumbs
}

/* ---------------- five concepts ---------------- */
var WAITERS = [
  { name: 'Klasik', cz: 'Klasický vrchní',
    en: 'The classic head waiter: upright, slick hair, round specs, cloche held out front like a dino arm - closest to the Chrome silhouette.',
    c: { head: { x: 18, y: 0, w: 13, h: 12, gy: 4, hair: 'slick', glasses: 'round' }, torso: { cx: 22, y0: 14, y1: 33, wt: 5, wb: 4, wf: 6 },
         legs: { hy: 33, th: 3 }, tails: 9, arm: 'front', tray: 'cloche', lean: 1, hanky: 1 } },
  { name: 'Plíživý', cz: 'Plíživý pokladní',
    en: 'The sneaky fake cashier: hunched sprint, moustache, square specs and a plate piled with coins and a banknote - the film\'s con man.',
    c: { head: { x: 19, y: 5, w: 13, h: 11, gy: 3, hair: 'cap', glasses: 'square', stache: 1 }, torso: { cx: 21, y0: 17, y1: 34, wt: 5, wb: 4, wf: 6 },
         legs: { hy: 34, th: 3 }, tails: 7, arm: 'low', tray: 'cash', lean: 3, trayDx: 1 } },
  { name: 'Akrobat', cz: 'Akrobat',
    en: 'The acrobat: tray balanced on fingertips overhead with a bottle and glass, curly hair, big round specs - tallest silhouette, most fun to watch.',
    c: { head: { x: 16, y: 10, w: 13, h: 11, gy: 3, hair: 'curly', glasses: 'big' }, torso: { cx: 20, y0: 23, y1: 35, wt: 5, wb: 4, wf: 5 },
         legs: { hy: 35, th: 3 }, tails: 6, arm: 'high', tray: 'bottle', lean: 1, trayDx: 1 } },
  { name: 'Knedlík', cz: 'Knedlík',
    en: 'The dumpling: chunky and cute, oversized head and big square specs, stubby legs, stack of plates - proportions closest to the Chrome t-rex.',
    c: { head: { x: 16, y: 4, w: 16, h: 14, gy: 4, hair: 'slick', glasses: 'square' }, torso: { cx: 22, y0: 20, y1: 35, wt: 6, wb: 6, wf: 6 },
         legs: { hy: 35, th: 4 }, tails: 6, arm: 'front', tray: 'stack', lean: 1, trayDx: 1 } },
  { name: 'Šéf', cz: 'Pan vrchní',
    en: 'The portly maitre d\': bald with a moustache, belly, platter raised shoulder-high in the classic waiter pose - the most characterful, a bit slower looking.',
    c: { head: { x: 17, y: 2, w: 13, h: 12, gy: 4, hair: 'bald', glasses: 'round', stache: 1 }, torso: { cx: 22, y0: 16, y1: 34, wt: 6, wb: 7, wf: 7 },
         legs: { hy: 34, th: 3 }, tails: 8, arm: 'raised', tray: 'cloche', lean: 1, belly: 1, hanky: 1, crashTilt: 1 } }
];

/* ---------------- sheet ---------------- */
var FRAMES = [['idle', 0], ['idle2', 44], ['jump', 176], ['crash', 220], ['run1', 88], ['run5', 132], ['run2', 264], ['run3', 308], ['run4', 352], ['run6', 396], ['run7', 440], ['run8', 484]];

function drawWaiterFrame(g, idx, pose, ox, oy) {
  g.save(); g.translate(ox, oy); g.beginPath(); g.rect(0, 0, FW, FH); g.clip();
  figure(g, WAITERS[idx].c, pose); g.restore();
}

function table(g, kind, ox, oy) {
  var t = tools(g); g.save(); g.translate(ox, oy);
  if (kind === 'small') { // 22 x 28 bistro table, wine glass + bottle
    t.R(1, 10, 20, 3); t.R(3, 13, 16, 1); t.C(1, 10, 1, 1); t.C(20, 10, 1, 1);
    t.R(4, 3, 5, 3); t.C(5, 3, 3, 1); t.R(6, 6, 1, 4); t.R(4, 9, 5, 1);
    t.R(14, 2, 4, 8); t.R(15, 0, 2, 2); t.C(15, 5, 1, 3);
    t.R(10, 14, 2, 12); t.R(6, 25, 10, 3); t.C(6, 25, 1, 1); t.C(15, 25, 1, 1);
  } else { // 30 x 40 banquet table with cloth, candle, bottle, cloche
    t.R(0, 16, 30, 3);
    t.R(1, 19, 28, 1); t.R(1, 19, 1, 16); t.R(28, 19, 1, 16); t.R(1, 34, 28, 1);
    for (var x = 7; x < 28; x += 7) t.R(x, 21, 1, 11);
    t.R(3, 35, 3, 5); t.R(24, 35, 3, 5);
    t.R(3, 7, 2, 9); t.R(3, 4, 2, 2); t.C(3, 4, 1, 1); // candle
    t.R(12, 14, 8, 2); t.R(10, 11, 12, 3); t.R(12, 9, 8, 2); t.R(15, 7, 2, 2); t.C(12, 11, 3, 1); // cloche
    t.R(24, 6, 4, 10); t.R(25, 2, 2, 4); t.C(25, 9, 1, 3); // bottle
  }
  g.restore();
}

var FONT = {
  0: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'], 1: ['..X..', '.XX..', '..X..', '..X..', '..X..', '.XXX.'],
  2: ['.XXX.', 'X...X', '...X.', '..X..', '.X...', 'XXXXX'], 3: ['XXXX.', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
  4: ['...X.', '..XX.', '.X.X.', 'XXXXX', '...X.', '...X.'], 5: ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'XXXX.'],
  6: ['.XXX.', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.'], 7: ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...'],
  8: ['.XXX.', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'], 9: ['.XXX.', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
  H: ['X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'], I: ['XXXXX', '..X..', '..X..', '..X..', '..X..', 'XXXXX'],
  G: ['.XXXX', 'X....', 'X....', 'X..XX', 'X...X', '.XXXX'], A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X', 'X...X'], E: ['XXXXX', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'], V: ['X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
  R: ['XXXX.', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X']
};
function glyph(g, ch, x, y) { // 5x6 glyph at 2x
  var rows = FONT[ch];
  for (var j = 0; j < 6; j++) for (var i = 0; i < 5; i++) if (rows[j][i] === 'X') g.fillRect(x + i * 2, y + j * 2, 2, 2);
}

function outline(g, mask, w, h, ox, oy) { // 1px outline of a mask drawn with rect list
  var m = mk(w, h), mg = m.getContext('2d'); mg.fillStyle = '#000'; mask(mg);
  var d = mg.getImageData(0, 0, w, h).data;
  function on(x, y) { return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0; }
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++)
    if (on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1))) g.fillRect(ox + x, oy + y, 1, 1);
}

function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

window.WAITERS = WAITERS;
window.drawWaiterFrame = drawWaiterFrame;
window.drawFigure = function (g, c, pose, opt) { g.save(); g.beginPath(); g.rect(0, 0, FW, FH); g.clip(); figure(g, c, pose, opt); g.restore(); };
window.WAITER_FRAMES = FRAMES;
window.drawTable = table;

window.buildSpriteSheet = function (idx) {
  var c = mk(1400, 130), g = c.getContext('2d'), t = tools(g), i, j;
  idx = Math.max(0, Math.min(WAITERS.length - 1, idx | 0));

  // waiter frames at (848,2)
  FRAMES.forEach(function (f) { drawWaiterFrame(g, idx, f[0], 848 + f[1], 2); });

  // tables: strips for 1, 2, 3 side-by-side copies
  [['small', 140, 22], ['large', 280, 30]].forEach(function (d) {
    var xs = [0, 1, 3];
    for (var n = 1; n <= 3; n++) for (var k = 0; k < n; k++) table(g, d[0], d[1] + d[2] * xs[n - 1] + d[2] * k, 2);
  });

  // cloud 46x14
  g.fillStyle = INK;
  outline(g, function (m) {
    m.fillRect(2, 9, 42, 4); m.fillRect(8, 5, 12, 6); m.fillRect(18, 1, 10, 10); m.fillRect(28, 5, 11, 6); m.fillRect(34, 7, 10, 4);
  }, 46, 14, 86, 2);

  // horizon: two 600x12 tiles, ground line on row 7 (feet end at y=140)
  for (var tile = 0; tile < 2; tile++) {
    var r = rng(7 + tile * 31), ox = 2 + tile * 600, oy = 54;
    g.fillRect(ox, oy + 7, 600, 1);
    for (i = 0; i < 26; i++) { var x = 8 + Math.floor(r() * 580); g.fillRect(ox + x, oy + 9 + Math.floor(r() * 3), 1 + Math.floor(r() * 4), 1); }
    for (i = 0; i < 4; i++) { var bx = 20 + Math.floor(r() * 560); g.fillRect(ox + bx, oy + 6, 2 + Math.floor(r() * 2), 1); }
  }

  // moon phases at (484,2): 7 slots
  var phases = [140, 120, 100, 60, 40, 20, 0], shifts = [8, 5, 2, 0, -2, -5, -8];
  phases.forEach(function (off, k) {
    var ox = 484 + off;
    if (k === 3) { t.disc(ox + 20, 22, 13, t.P); return; }
    var sh = shifts[k];
    for (var yy = 0; yy < 40; yy++) for (var xx = 0; xx < 20; xx++) {
      var inMoon = Math.pow(xx - 10, 2) + Math.pow(yy - 20, 2) <= 100;
      var inShadow = Math.pow(xx - 10 - sh, 2) + Math.pow(yy - 20, 2) <= 100;
      if (inMoon && !inShadow) g.fillRect(ox + xx, 2 + yy, 1, 1);
    }
  });

  // stars at (645,2) and (645,11)
  t.R(645 + 4, 2, 1, 9); t.R(645, 2 + 4, 9, 1); t.R(645 + 3, 2 + 3, 3, 3);
  t.P(645 + 1, 11 + 1); t.P(645 + 7, 11 + 1); t.P(645 + 1, 11 + 7); t.P(645 + 7, 11 + 7); t.R(645 + 3, 11 + 3, 3, 3); t.P(645 + 4, 11 + 4 - 4); t.P(645 + 4, 11 + 8);

  // text sprite at (655,2): digits + H + I in 10x13 cells, then GAME OVER
  '0123456789HI'.split('').forEach(function (ch, k) { glyph(g, ch, 655 + k * 10, 2); });
  var go = 'GAME OVER', gx = 655 + Math.round((191 - go.length * 14 + 4) / 2);
  go.split('').forEach(function (ch, k) { if (ch !== ' ') glyph(g, ch, gx + k * 14, 2 + 13); });

  // restart icon at (2,2) 36x32: three quarters of a ring, its top end running into an arrowhead
  for (var y = 0; y < 32; y++) for (var x2 = 0; x2 < 36; x2++) {
    var dx = x2 - 17.5, dy2 = y - 17.5, d = Math.sqrt(dx * dx + dy2 * dy2);
    if (d >= 8.5 && d <= 12.5 && !(dx > 0 && dy2 < 0)) g.fillRect(2 + x2, 2 + y, 1, 1);
  }
  for (j = 0; j < 7; j++) g.fillRect(2 + 18 + j, 2 + j, 1, 14 - 2 * j);
  return c;
};
})();
