/*
 * Let čmeláka (Flight of the Bumblebee) - chiptune version.
 * Rimsky-Korsakov's 1899-1900 composition is public domain. The note data below is our
 * own hand-written 16-bar arrangement of the chromatic semiquaver idea (A minor): no MIDI
 * files or third-party arrangements were used. Square lead + triangle bass, Web Audio only.
 */
(function () {
    'use strict';

    // MIDI note numbers, 8 sixteenth notes per bar. E5=76, A4=69.
    var LEAD = [
        [76, 75, 74, 73, 74, 73, 72, 71], [72, 71, 70, 69, 70, 69, 68, 69],
        [76, 75, 74, 73, 74, 73, 72, 71], [70, 69, 68, 67, 68, 69, 70, 71],
        [69, 70, 71, 72, 73, 74, 75, 76], [77, 76, 75, 74, 73, 72, 71, 70],
        [69, 70, 71, 72, 71, 70, 69, 68], [69, 76, 75, 74, 73, 72, 71, 70],
        [81, 80, 79, 78, 79, 78, 77, 76], [77, 76, 75, 74, 75, 74, 73, 74],
        [75, 74, 73, 72, 71, 72, 73, 74], [75, 76, 77, 78, 79, 80, 81, 80],
        [76, 75, 74, 73, 74, 73, 72, 71], [72, 71, 70, 69, 70, 69, 68, 69],
        [76, 75, 74, 73, 72, 71, 70, 69], [68, 69, 70, 71, 72, 71, 70, 69]
    ];
    // Bass: root of each bar (Am / E / Am / E ...), played root-fifth on eighth notes.
    var BASS = [45, 40, 45, 40, 45, 40, 45, 40, 50, 43, 40, 45, 45, 40, 40, 45];
    var BARS = LEAD.length;
    var BASE_RATE = 9;      // sixteenth notes per second at the starting game speed
    var MAX_RATE = 15;

    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    function note(ctx, dest, m, t, dur, type, vol) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(hz(m), t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.006);
        g.gain.setValueAtTime(vol, t + dur * 0.6);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(dest);
        o.start(t); o.stop(t + dur + 0.02);
    }

    function scheduleStep(ctx, dest, bar, step, t, sixteenth) {
        note(ctx, dest, LEAD[bar][step], t, sixteenth * 0.95, 'square', 0.16);
        if (step % 2 === 0) {
            var b = BASS[bar] + (step % 4 === 2 ? 7 : 0);
            note(ctx, dest, b, t, sixteenth * 1.9, 'triangle', 0.32);
        }
    }

    var M = {
        muted: false, ctx: null, gain: null, timer: null, nextTime: 0, bar: 0, step: 0, rate: BASE_RATE,
        BARS: BARS, BASE_RATE: BASE_RATE,

        init: function (ctx) {
            if (this.ctx === ctx) return;
            this.ctx = ctx;
            this.gain = ctx.createGain();
            this.gain.gain.value = this.muted ? 0 : 0.5;
            this.gain.connect(ctx.destination);
        },

        start: function (reset) {
            if (!this.ctx || this.timer) return;
            if (this.ctx.state === 'suspended') this.ctx.resume();
            if (reset) { this.bar = 0; this.step = 0; }
            this.nextTime = this.ctx.currentTime + 0.05;
            var self = this;
            this.timer = setInterval(function () { self.pump(); }, 25);
            this.pump();
        },

        pump: function () {
            var ctx = this.ctx;
            while (this.nextTime < ctx.currentTime + 0.15) {
                var d = 1 / this.rate;
                scheduleStep(ctx, this.gain, this.bar, this.step, this.nextTime, d);
                this.nextTime += d;
                if (++this.step === 8) { this.step = 0; this.bar = (this.bar + 1) % BARS; }
            }
        },

        stop: function () {
            if (this.timer) { clearInterval(this.timer); this.timer = null; }
        },

        // Tempo follows game speed (6 .. 13 px/frame): 9 .. 15 sixteenths per second.
        setSpeed: function (speed) {
            this.rate = Math.max(BASE_RATE, Math.min(MAX_RATE, BASE_RATE + (speed - 6) * (MAX_RATE - BASE_RATE) / 7));
        },

        // Short descending "wah-wah-wah-waaah" jingle on game over.
        crash: function () {
            if (!this.ctx || this.muted) return;
            var t = this.ctx.currentTime + 0.05, seq = [69, 68, 67, 64], dur = [0.16, 0.16, 0.16, 0.5];
            for (var i = 0; i < 4; i++) { note(this.ctx, this.gain, seq[i], t, dur[i], 'square', 0.18); t += dur[i]; }
        },

        setMuted: function (m) {
            this.muted = !!m;
            if (window.__mutedChanged) window.__mutedChanged(this.muted);
            if (this.gain) this.gain.gain.value = this.muted ? 0 : 0.5;
            if (window.Runner) Runner.muted = this.muted;
            if (this.icon) this.drawIcon();
        },

        // Offline rendering (used for the proof WAV): schedule `bars` bars at a fixed rate.
        render: function (ctx, bars, rate) {
            var g = ctx.createGain(); g.gain.value = 0.5; g.connect(ctx.destination);
            var d = 1 / rate, t = 0;
            for (var b = 0; b < bars; b++) for (var s = 0; s < 8; s++) { scheduleStep(ctx, g, b % BARS, s, t, d); t += d; }
            return t;
        },

        // Small pixel speaker icon (11x9 art, shown at 3x) top-left of the game; click or M toggles.
        drawIcon: function () {
            var c = this.icon, g = c.getContext('2d');
            var body = ['...#', '..##', '###.', '###.', '###.', '..##', '...#'];
            var waves = ['.#.', '..#', '..#', '..#', '.#.'];
            var cross = ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'];
            g.clearRect(0, 0, 11, 9);
            g.fillStyle = '#535353';
            function put(rows, ox, oy) { rows.forEach(function (r, y) { for (var i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(i + ox, y + oy, 1, 1); }); }
            put(body, 0, 1);
            put(this.muted ? cross : waves, this.muted ? 6 : 6, 2);
        },

        mountIcon: function (parent) {
            var c = document.createElement('canvas');
            c.width = 11; c.height = 9; c.className = 'mute-icon';
            c.title = 'M';
            var self = this;
            c.addEventListener('click', function (e) { e.stopPropagation(); self.setMuted(!self.muted); });
            parent.appendChild(c);
            this.icon = c;
            this.drawIcon();
        }
    };

    M.muted = !!window.GAME_MUTED;
    window.addEventListener('keydown', function (e) {
        if (e.key === 'm' || e.key === 'M') M.setMuted(!M.muted);
    });
    window.Music = M;
})();
