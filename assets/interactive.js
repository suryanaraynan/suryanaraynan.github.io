/* Interactive figures for the portfolio. Plain JavaScript, no libraries.
   Each <figure class="viz" data-viz="name"> holds a <canvas> and a <figcaption>.
   Every record, person and team drawn here is made up in the browser. Nothing is stored or sent. */
(function () {
  'use strict';
  var GREEN = '#00594C', PLUM = '#7A2E4D', GREY = '#8D928A', PALE = '#C3C7BF', LINE = '#D5D8D0', BAND = '#E9EBE5', INK = '#1D1F1C', MUTED = '#52564F';
  var FONT = "'Schibsted Grotesk', 'Helvetica Neue', Arial, sans-serif";
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function gauss(r) { return Math.sqrt(-2 * Math.log(r())) * Math.cos(6.283 * r()); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(k) { return k * k * (3 - 2 * k); }

  function pen(x) {
    var o = {
      text: function (s, a, b, c, w, size, align) { x.fillStyle = c || INK; x.font = (w || 400) + ' ' + (size || 14) + 'px ' + FONT; x.textAlign = align || 'left'; x.fillText(s, a, b); return x.measureText(s).width; },
      dot: function (a, b, r, c, al) { x.globalAlpha = al == null ? 1 : al; x.fillStyle = c; x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 6.284); x.fill(); x.globalAlpha = 1; },
      ring: function (a, b, r, c, w, al) { x.globalAlpha = al == null ? 1 : al; x.strokeStyle = c; x.lineWidth = w || 1.5; x.beginPath(); x.arc(a, b, r, 0, 6.284); x.stroke(); x.globalAlpha = 1; },
      line: function (a, b, c, d, col, w, dash) { x.strokeStyle = col; x.lineWidth = w || 1; x.setLineDash(dash || []); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.setLineDash([]); },
      box: function (a, b, w, h, r, fill, stroke, lw, dash) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); } }
    };
    return o;
  }

  var V = {};

  /* Home: ordinary least squares on every point, the cursor included */
  V.regression = {
    wide: true,
    init: function (s) { var r = rng(23), i, u; s.p = []; s.add = s.add || []; for (i = 0; i < 15; i++) { u = 0.07 + 0.86 * (i + 0.5) / 15 + (r() - 0.5) * 0.04; s.p.push([u, clamp(0.2 + 0.58 * u + gauss(r) * 0.075, 0.05, 0.95)]); } s.now = null; },
    fit: function (q) { var n = q.length, mx = 0, my = 0, xx = 0, xy = 0, yy = 0; q.forEach(function (p) { mx += p[0] / n; my += p[1] / n; }); q.forEach(function (p) { xx += (p[0] - mx) * (p[0] - mx); xy += (p[0] - mx) * (p[1] - my); yy += (p[1] - my) * (p[1] - my); }); var b = xy / xx; return [my - b * mx, b, xy * xy / (xx * yy)]; },
    me: function (s) { return [clamp((s.mx - 14) / (s.W - 28), 0.02, 0.98), clamp(1 - (s.my - 34) / (s.H - 60), 0.02, 0.98)]; },
    click: function (s) { s.add.push(this.me(s)); if (s.add.length > 8) s.add.shift(); },
    draw: function (s, x, d) {
      var W = s.W, H = s.H, X = function (u) { return 14 + u * (W - 28); }, Y = function (v) { return 34 + (1 - v) * (H - 60); };
      var me = s.on ? this.me(s) : null, q = s.p.concat(s.add, me ? [me] : []), f = this.fit(q), move = 0, i;
      if (!s.now) s.now = f.slice();
      for (i = 0; i < 3; i++) { move += Math.abs(f[i] - s.now[i]); s.now[i] += (f[i] - s.now[i]) * (still ? 1 : 0.16); }
      var L = function (u) { return s.now[0] + s.now[1] * u; };
      d.line(14, 34, 14, H - 26, LINE); d.line(14, H - 26, W - 14, H - 26, LINE);
      q.forEach(function (p) { d.line(X(p[0]), Y(p[1]), X(p[0]), Y(L(p[0])), 'rgba(122,46,77,.28)'); });
      d.line(X(0.01), Y(L(0.01)), X(0.99), Y(L(0.99)), GREEN, 3);
      s.p.forEach(function (p) { d.dot(X(p[0]), Y(p[1]), 6, '#fff'); d.dot(X(p[0]), Y(p[1]), 4.6, GREEN); });
      s.add.forEach(function (p) { d.dot(X(p[0]), Y(p[1]), 7, '#fff'); d.dot(X(p[0]), Y(p[1]), 5.6, PLUM); });
      if (me) { var rt = me[0] > 0.8; d.dot(X(me[0]), Y(me[1]), 13, PLUM, 0.16); d.dot(X(me[0]), Y(me[1]), 6.5, PLUM); d.text('you', X(me[0]) + (rt ? -17 : 17), Y(me[1]) + 5, PLUM, 600, 14, rt ? 'right' : 'left'); }
      d.text('Variation explained by the line', 14, 16, MUTED, 400, 14); d.text(Math.round(s.now[2] * 100) + '%', W - 14, 17, GREEN, 700, 20, 'right');
      return move > 0.0008;
    }
  };

  /* Reporting platform: one dot for each of the 255 legacy reports */
  V.reports = {
    init: function (s) {
      var r = rng(5), W = s.W, H = s.H, top = 40, tray = 58, n = 255, keep = 200, h = H - top - tray - 14, i;
      var g = Math.sqrt(W * h / keep), c = Math.ceil(W / g), rows = Math.ceil(keep / c), gx = W / c, gy = Math.min(gx, h / rows), a = 0, b = 0, ids = [];
      for (i = 0; i < n; i++) ids.push(i); ids.sort(function () { return r() - 0.5; });
      var tc = Math.min(55, Math.floor((W - 96) / 11)); s.p = [];
      for (i = 0; i < n; i++) { var use = ids[i] < keep, o = { use: use, x: 8 + r() * (W - 16), y: top + 6 + r() * (h - 12), ph: r() * 6.283, sp: 0.4 + r() * 0.5, t: 0, done: false };
        if (use) { o.gx = gx * (a % c + 0.5); o.gy = top + gy * (Math.floor(a / c) + 0.5); a++; } else { o.gx = 90 + 11 * (b % tc) ; o.gy = H - 28 + 12 * (Math.floor(b / tc) - (Math.ceil(55 / tc) - 1) / 2); b++; }
        s.p.push(o); }
      s.n = 0; s.over = false;
    },
    click: function (s) { if (s.over) { this.init(s); s.say(); } },
    draw: function (s, x, d, t) {
      var W = s.W, H = s.H, go = false;
      d.box(0.5, H - 56, W - 1, 55, 6, '#F8F1F4'); d.text('Retired', 12, H - 23, PLUM, 600, 14);
      s.p.forEach(function (p) {
        var w = still || p.done ? 0 : 4, ax = p.x + Math.cos(t * 0.001 * p.sp + p.ph) * w, ay = p.y + Math.sin(t * 0.0012 * p.sp + p.ph) * w;
        if (!p.done && s.on && Math.hypot(ax - s.mx, ay - s.my) < 52) { p.done = true; s.n++; }
        if (p.done && p.t < 1) { p.t = still ? 1 : Math.min(1, p.t + 0.035); go = true; }
        var k = ease(p.t), a = ax + (p.gx - ax) * k, b = ay + (p.gy - ay) * k;
        d.dot(a, b, 3.4 + k * (p.use ? 1.6 : 0.6), GREY, 0.6 * (1 - k)); d.dot(a, b, 3.4 + k * (p.use ? 1.6 : 0.6), p.use ? GREEN : PLUM, k);
      });
      if (s.on && s.n < 255) d.ring(s.mx, s.my, 52, GREEN, 1.5, 0.35);
      d.text('Reports reviewed', 2, 17, MUTED, 400, 14); d.text(s.n + ' of 255', W - 2, 18, GREEN, 700, 18, 'right');
      if (s.n === 255 && !s.over) { s.over = true; s.say('All 255 reviewed. More than 190 were still in use and moved to the new platform. More than 50 were not, so nobody spent time rebuilding them. Click to start again.'); }
      return go || (s.live && !still && s.n < 255);
    }
  };

  /* Wellbeing: an average score can hide the riskiest team */
  V.teams = {
    names: ['Workload', 'Change', 'Job security', 'Control', 'Relationships'],
    init: function (s) {
      var r = rng(41), p = [], g = 0, H = s.H; s.panel = s.W > 600 ? 250 : 0; var w = s.w = s.W - (s.panel ? s.panel + 36 : 0);
      while (p.length < (w > 420 ? 44 : 30) && g++ < 9000) { var a = clamp(w / 2 + gauss(r) * w * 0.22, 16, w - 16), b = clamp(H * 0.46 + gauss(r) * H * 0.2, 34, H - 62);
        if (p.every(function (q) { return Math.hypot(q.x - a, q.y - b) > 25; })) { var m = [r(), r(), r(), r(), r()], sum = m[0] + m[1] + m[2] + m[3] + m[4]; p.push({ x: a, y: b, r: 0.12 + r() * 0.4, m: m.map(function (v) { return v / sum; }), t: 0 }); } }
      var best = p.reduce(function (z, q) { var f = function (o) { return Math.abs(o.x - w / 2) + Math.abs(o.y - H * 0.42) * 0.5; }; return f(q) < f(z) ? q : z; });
      best.r = 0.91; best.top = true; best.m = [0.34, 0.27, 0.19, 0.12, 0.08]; s.p = p; s.best = best; s.bar = [0, 0, 0, 0, 0]; s.risk = 0; s.found = false;
    },
    draw: function (s, x, d) {
      var w = s.w, H = s.H, go = false, near = null, nd = 34;
      d.line(4, H - 28, w - 4, H - 28, LINE); d.line(w / 2, 14, w / 2, H - 28, LINE, 1.2, [3, 6]);
      d.text('lower score', 4, H - 8, MUTED, 400, 13); d.text('average', w / 2, H - 8, MUTED, 400, 13, 'center'); d.text('higher score', w - 4, H - 8, MUTED, 400, 13, 'right');
      s.p.forEach(function (p) {
        var q = s.on ? Math.hypot(p.x - s.mx, p.y - s.my) : 1e4, k = clamp(1.5 - q / 70, 0, 1); if (q < nd) { nd = q; near = p; }
        p.t += (k - p.t) * (still ? 1 : 0.16); if (Math.abs(k - p.t) > 0.004) go = true;
        var R = 7 + p.t * (p.r * 13 - 3); d.dot(p.x, p.y, R, PALE); d.dot(p.x, p.y, R, p.top ? PLUM : GREEN, p.t * (p.top ? 1 : 0.3 + p.r));
      });
      if (near) d.ring(near.x, near.y, 7 + near.t * (near.r * 13 - 3) + 4, near.top ? PLUM : GREEN, 1.5);
      if (s.panel) {
        var px = s.W - s.panel, col = near && near.top ? PLUM : GREEN, tr = near ? near.r * 100 : 0; d.line(px - 18, 8, px - 18, H - 8, LINE);
        s.risk += (tr - s.risk) * (still ? 1 : 0.18); if (Math.abs(tr - s.risk) > 0.3) go = true;
        d.text(near ? 'Predicted turnover risk' : 'Move over a team', px, 24, MUTED, 400, 14); if (near) { d.text(String(Math.round(s.risk)), px, 62, col, 700, 34); d.text('out of 100', px + 50, 61, MUTED, 400, 14); }
        d.text("What drives this team's risk", px, 100, near ? INK : PALE, 600, 14);
        V.teams.names.forEach(function (n, i) { var v = near ? near.m[i] * near.r : 0; s.bar[i] += (v - s.bar[i]) * (still ? 1 : 0.18); if (Math.abs(v - s.bar[i]) > 0.003) go = true; var y = 124 + i * (H - 130) / 5; d.text(n, px, y + 4, near ? INK : PALE, 400, 13); d.box(px, y + 11, s.panel, 9, 3, '#F0F1ED'); if (s.bar[i] > 0.004) d.box(px, y + 11, Math.min(1, s.bar[i] / 0.34) * s.panel, 9, 3, col); });
      }
      if (near && near.top && !s.found) { s.found = true; s.say('Found it. This team has an average wellbeing score and the highest turnover risk, driven by workload and change. A report of averages would have passed over it. Illustrative data.'); }
      if (!s.panel && s.best.t > 0.6) { var l = s.best.x > w * 0.5, bx = s.best.x + (l ? -24 : 24), al = l ? 'right' : 'left'; d.box(l ? bx - 104 : bx - 4, s.best.y - 20, 108, 42, 4, 'rgba(255,255,255,.93)'); d.text('Average score,', bx, s.best.y - 3, INK, 600, 14, al); d.text('highest risk', bx, s.best.y + 15, PLUM, 600, 14, al); }
      return go;
    }
  };

  /* Age assurance: where you set the pass mark decides who gets it wrong */
  V.threshold = {
    init: function (s) { var r = rng(77), i, a; s.p = []; for (i = 0; i < 150; i++) { a = i < 66 ? 12 + r() * 4 : 16 + Math.pow(r(), 1.25) * 9; s.p.push([a, clamp(a + gauss(r) * 2.3, 9.2, 28.6)]); } if (s.thr == null) s.thr = s.goal = 16; },
    draw: function (s, x, d) {
      var W = s.W, H = s.H, top = 62, bot = H - 40, lf = 34, Y = function (v) { return bot - (v - 9) / 20 * (bot - top); }, X = function (v) { return lf + (v - 12) / 13 * (W - lf - 8); };
      if (s.on) s.goal = clamp(9 + (bot - s.my) / (bot - top) * 20, 9.5, 28);
      s.thr += (s.goal - s.thr) * (still ? 1 : 0.22); var u = 0, o = 0, fa = 0, fr = 0, T = s.thr;
      x.fillStyle = 'rgba(122,46,77,.06)'; x.fillRect(X(12), top, X(16) - X(12), Y(T) - top); x.fillRect(X(16), Y(T), X(25) - X(16), bot - Y(T));
      d.line(lf, bot, W - 8, bot, LINE); d.line(X(16), top, X(16), bot, GREY, 1.2, [3, 6]);
      [10, 15, 20, 25].forEach(function (v) { d.text(String(v), lf - 8, Y(v) + 5, MUTED, 400, 12, 'right'); });
      s.p.forEach(function (p) {
        var pass = p[1] >= T, a = X(p[0]), b = Y(p[1]);
        if (p[0] < 16) { u++; if (pass) { fa++; d.dot(a, b, 5, PLUM); return; } } else { o++; if (!pass) { fr++; d.dot(a, b, 4.5, '#fff'); d.ring(a, b, 4.2, PLUM, 2); return; } }
        d.dot(a, b, 3.8, GREEN, 0.42);
      });
      d.line(lf, Y(T), W - 8, Y(T), INK, 2.5); var lab = 'pass mark ' + T.toFixed(1), lw = 118; d.box(W - 8 - lw, Y(T) - 11, lw, 22, 11, INK); d.text(lab, W - 8 - lw / 2, Y(T) + 4.5, '#fff', 600, 13, 'center');
      var narrow = W < 520, A = narrow ? 'Under 16, let in' : 'Under 16, wrongly let in', B = narrow ? '16+, blocked' : '16 or over, wrongly blocked';
      d.dot(8, 13, 5, PLUM); d.text(A, 20, 18, MUTED, 400, 14); d.text(Math.round(fa / u * 100) + '%', 20, 44, PLUM, 700, 22);
      var bx = W / 2 + 10; d.ring(bx, 13, 4.2, PLUM, 2); d.text(B, bx + 12, 18, MUTED, 400, 14); d.text(Math.round(fr / o * 100) + '%', bx + 12, 44, PLUM, 700, 22);
      d.text('actual age: under 16', X(14), H - 18, MUTED, 400, 13, 'center'); d.text('16 or over', X(20.5), H - 18, MUTED, 400, 13, 'center');
      x.save(); x.translate(10, (top + bot) / 2); x.rotate(-Math.PI / 2); d.text('estimated age', 0, 0, MUTED, 400, 13, 'center'); x.restore();
      return Math.abs(s.goal - s.thr) > 0.01;
    }
  };

  /* Deepfakes: inspect drawn faces, flag the swapped ones */
  V.faces = {
    init: function (s) {
      var r = rng(19), c = s.W > 600 ? 8 : 5, rows = s.W > 600 ? 3 : 4, top = 40, g = 10, w = (s.W - g * (c - 1)) / c, h = (s.H - top - g * (rows - 1)) / rows, i, n = c * rows, f = [], k; s.p = [];
      while (f.length < 5) { k = Math.floor(r() * n); if (f.indexOf(k) < 0) f.push(k); }
      for (i = 0; i < n; i++) s.p.push({ x: (i % c) * (w + g), y: top + Math.floor(i / c) * (h + g), w: w, h: h, fake: f.indexOf(i) >= 0, hair: Math.floor(r() * 4), wd: 0.9 + r() * 0.2, eye: 0.85 + r() * 0.3, mo: r(), tone: Math.floor(r() * 3), hc: Math.floor(r() * 3), flag: false });
      s.sel = null; s.over = false;
    },
    hit: function (s) { var o = null; s.p.forEach(function (p) { if (s.mx >= p.x && s.mx <= p.x + p.w && s.my >= p.y && s.my <= p.y + p.h) o = p; }); return o; },
    click: function (s) {
      if (s.over) { this.init(s); s.say(); return; }
      var p = this.hit(s); if (!p) return; if (s.touch && s.sel !== p) { s.sel = p; return; } p.flag = !p.flag;
      var miss = 0, wrong = 0; s.p.forEach(function (q) { if (q.fake && !q.flag) miss++; if (!q.fake && q.flag) wrong++; });
      if (!miss) { s.over = true; s.say(wrong ? 'All five attacks caught, but ' + wrong + ' genuine ' + (wrong === 1 ? 'person was' : 'people were') + ' blocked too. A good detector has to keep both numbers low. Click to start again.' : 'All five attacks caught and nobody genuine was blocked. Real detectors have to manage that across thousands of images. Click to start again.'); }
    },
    face: function (x, d, p, seen) {
      var cx = p.x + p.w / 2, u = Math.min(p.w, p.h) / 100, cy = p.y + p.h * 0.5, skin = ['#E4E0D6', '#CFC8BA', '#B4AC9D'][p.tone], hair = ['#3A3F3B', '#5E645D', '#7D7466'][p.hc], fw = 23 * u * p.wd, fh = 29 * u;
      x.save(); x.beginPath(); x.rect(p.x, p.y, p.w, p.h); x.clip();
      x.fillStyle = '#A9B5AC'; x.beginPath(); x.ellipse(cx, cy + 58 * u, 40 * u, 27 * u, 0, 0, 6.284); x.fill(); x.fillStyle = skin; x.fillRect(cx - 8 * u, cy + 18 * u, 16 * u, 18 * u);
      if (p.hair === 1 || p.hair === 3) { x.fillStyle = hair; x.beginPath(); x.ellipse(cx, cy + 4 * u, fw * 1.32, fh * (p.hair === 3 ? 1.35 : 1.12), 0, 0, 6.284); x.fill(); }
      x.fillStyle = skin; x.beginPath(); x.ellipse(cx, cy, fw, fh, 0, 0, 6.284); x.fill();
      if (p.hair !== 2) { x.fillStyle = hair; x.beginPath(); x.ellipse(cx, cy - 13 * u, fw * 1.06, fh * 0.66, 0, Math.PI, 6.284); x.fill(); } else { x.fillStyle = hair; x.beginPath(); x.ellipse(cx, cy + 14 * u, fw * 0.96, fh * 0.56, 0, 0, Math.PI); x.fill(); }
      var ox = p.fake ? 1.6 * u : 0, oy = p.fake ? 1.2 * u : 0;
      if (p.fake) { x.globalAlpha = seen ? 0.5 : 0.1; x.fillStyle = seen ? '#D9A9BC' : '#8b7a6a'; x.beginPath(); x.ellipse(cx + ox, cy + 2 * u, fw * 0.8, fh * 0.66, 0, 0, 6.284); x.fill(); x.globalAlpha = 1; if (seen) { x.strokeStyle = PLUM; x.lineWidth = 2; x.setLineDash([4, 3]); x.beginPath(); x.ellipse(cx + ox, cy + 2 * u, fw * 0.8, fh * 0.66, 0, 0, 6.284); x.stroke(); x.setLineDash([]); } }
      d.dot(cx - 9 * u * p.eye + ox, cy - 1 * u + oy, 2.3 * u, INK); d.dot(cx + 9 * u * p.eye + ox, cy - 1 * u + oy, 2.3 * u, INK);
      x.strokeStyle = p.hair === 2 ? skin : INK; x.lineWidth = 1.7 * u; x.lineCap = 'round'; x.beginPath(); x.arc(cx + ox, cy + (9 + 2 * p.mo) * u + oy, 6 * u, 0.25 + 0.2 * p.mo, Math.PI - 0.25 - 0.2 * p.mo); x.stroke(); x.restore();
    },
    draw: function (s, x, d) {
      var me = this, miss = 0, wrong = 0, h = s.on ? this.hit(s) : null, R = 38;
      s.p.forEach(function (p) { if (p.fake && !p.flag) miss++; if (!p.fake && p.flag) wrong++; d.box(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, 6, '#F1F3EE'); me.face(x, d, p, s.over); });
      if (h && !s.over) { x.save(); x.beginPath(); x.arc(s.mx, s.my, R, 0, 6.284); x.clip(); s.p.forEach(function (p) { if (Math.abs(p.x + p.w / 2 - s.mx) < p.w && Math.abs(p.y + p.h / 2 - s.my) < p.h) { x.fillStyle = '#fff'; x.fillRect(p.x, p.y, p.w, p.h); me.face(x, d, p, true); } }); x.restore(); d.ring(s.mx, s.my, R, INK, 2); }
      s.p.forEach(function (p) { if (p.flag) { d.box(p.x + 1.5, p.y + 1.5, p.w - 3, p.h - 3, 5, null, PLUM, 3); var t = s.over ? (p.fake ? 'attack' : 'genuine') : 'blocked'; d.box(p.x + 1.5, p.y + p.h - 21, p.w - 3, 19.5, 4, p.fake || !s.over ? PLUM : INK); d.text(t, p.x + p.w / 2, p.y + p.h - 7, '#fff', 600, 12, 'center'); } else if (p === h) d.box(p.x + 1, p.y + 1, p.w - 2, p.h - 2, 6, null, GREEN, 2); });
      var a = d.text('Attacks missed ', 2, 18, MUTED, 400, 14); d.text(String(miss), 4 + a, 19, miss ? PLUM : GREEN, 700, 18); a = d.text(s.W < 420 ? 'Genuine blocked ' : 'Genuine faces blocked ', s.W / 2, 18, MUTED, 400, 14); d.text(String(wrong), s.W / 2 + 2 + a, 19, wrong ? PLUM : GREEN, 700, 18);
      return false;
    }
  };

  /* Golden dataset: remove personal data cell by cell, then the output check lets it through */
  V.scrub = {
    rows: [['Amara Field', '7f3a91c2', 'M14 5TP', 'M14', '12 Mar 2025', '19 Mar 2025', 'Amara has the keys', '[name] has the keys'], ['Tom Ashdown', 'c04be8d7', 'LS6 2QR', 'LS6', '03 Apr 2025', '29 Mar 2025', 'Call Tom on Friday', 'Call [name] on Friday'], ['Priya Nair', '19d6f0ab', 'B15 3HN', 'B15', '21 Apr 2025', '02 May 2025', "Priya's buyer is ready", "[name]'s buyer is ready"], ['Owen Clarke', 'e58b2c46', 'CF10 1AA', 'CF10', '08 May 2025', '01 May 2025', 'Owen signed today', '[name] signed today'], ['Lena Brandt', '4a9c7713', 'SK4 4PL', 'SK4', '30 May 2025', '12 Jun 2025', 'Email Lena the form', 'Email [name] the form']],
    init: function (s) { var n = s.W > 600 ? 4 : 3, f = n === 4 ? [0, 0.22, 0.39, 0.59, 1] : [0, 0.38, 0.65, 1], i, j; s.c = []; s.f = f; s.n = n; for (i = 0; i < 5; i++) for (j = 0; j < n; j++) s.c.push({ i: i, j: j, t: 0, done: false }); s.left = 5 * n; s.over = false; },
    click: function (s) { if (s.over) { this.init(s); s.say(); } },
    draw: function (s, x, d, t) {
      var W = s.W, H = s.H, top = 62, bot = H - 46, rh = (bot - top) / 5, go = false, me = this, r = rng(Math.floor(t / 45) + 1), sz = W > 600 ? 15 : 13;
      ['Client', 'Postcode', 'Completed', 'Note'].slice(0, s.n).forEach(function (h, j) { d.text(h, s.f[j] * W + 10, 48, MUTED, 600, 13); });
      s.c.forEach(function (c) {
        var a = s.f[c.j] * W, b = top + c.i * rh, w = (s.f[c.j + 1] - s.f[c.j]) * W; if (!c.done && s.on && s.mx > a && s.mx < a + w && s.my > b && s.my < b + rh) { c.done = true; s.left--; }
        if (c.done && c.t < 1) { c.t = still ? 1 : Math.min(1, c.t + 0.045); go = true; }
        var raw = me.rows[c.i][c.j * 2], out = me.rows[c.i][c.j * 2 + 1], str = raw, k; if (c.t >= 1) str = out; else if (c.done) { str = ''; for (k = 0; k < out.length; k++) str += k < out.length * c.t ? out[k] : 'abcdef0123456789'[Math.floor(r() * 16)]; }
        d.box(a + 2, b + 3, w - 4, rh - 6, 4, c.done ? 'rgba(0,89,76,.08)' : 'rgba(122,46,77,.09)'); d.text(str, a + 10, b + rh / 2 + 5, c.done ? GREEN : PLUM, c.done ? 400 : 600, sz);
      });
      d.text('Personal details still visible', 2, 18, MUTED, 400, 14); d.text(String(s.left), W - 2, 19, s.left ? PLUM : GREEN, 700, 18, 'right');
      d.box(2, H - 36, W - 4, 35, 6, s.left ? '#F8F1F4' : GREEN); d.text(s.left ? 'Output check: stopped. Nothing is published.' : 'Output check: passed. A new version is published.', W / 2, H - 13, s.left ? PLUM : '#fff', 600, W < 420 ? 13 : 15, 'center');
      if (!s.left && !s.over) { s.over = true; s.say('Nothing personal is left, so the output check lets it through. Each client keeps the same token everywhere, so their records still link up. Click to start again.'); }
      return go;
    }
  };

  /* Health referrals: pull bad records out of the stream */
  V.stream = {
    why: [['missing date of birth', 'unknown client', 'referral date in the future'], ['unknown outcome code', 'no matching referral'], ['target is not a number']], lanes: ['Case system', 'Scheduling', 'Contracts CSV'],
    init: function (s) { var r = s.r = rng(9), i; s.p = []; for (i = 0; i < Math.round(clamp(s.W / 8, 44, 95)); i++) s.p.push({ u: r(), l: Math.floor(r() * 3), j: (r() - 0.5) * 15, v: 0.04 + r() * 0.028, bad: r() < 0.13, q: null }); s.n = 0; s.last = ''; },
    pos: function (s, p) { var a = s.H * (0.17 + 0.235 * p.l), m = s.H * 0.405, k = ease(clamp((p.u - 0.24) / 0.42, 0, 1)); return [p.u * s.W, a + (m - a) * k + p.j * (1 - k * 0.3)]; },
    draw: function (s, x, d, t, dt) {
      var me = this, W = s.W, H = s.H, by = H - 54, l, u, z;
      for (l = 0; l < 3; l++) { x.strokeStyle = BAND; x.lineWidth = 24; x.lineCap = 'round'; x.beginPath(); for (u = 0; u <= 1.001; u += 0.04) { z = me.pos(s, { u: u, l: l, j: 0 }); if (u) x.lineTo(z[0], z[1]); else x.moveTo(z[0], z[1]); } x.stroke(); }
      me.lanes.forEach(function (n, i) { d.text(n, 2, H * (0.17 + 0.235 * i) - 19, MUTED, 600, 13); }); d.text('SLA report', W - 2, H * 0.405 - 22, GREEN, 600, 13, 'right');
      d.box(1, by, W - 2, 53, 6, '#F8F1F4', PLUM, 1.2, [5, 5]); var a = d.text('Quarantined ', 14, by + 23, PLUM, 600, 14); d.text(String(s.n), 16 + a, by + 24, PLUM, 700, 18); if (s.last) d.text('Last reason: ' + s.last, 14, by + 42, MUTED, 400, 13);
      s.p.forEach(function (p) {
        if (p.q) { p.q.t = still ? 1 : Math.min(1, p.q.t + dt * 1.9); var e = 1 - Math.pow(1 - p.q.t, 3); d.dot(p.q.x + (p.q.tx - p.q.x) * e, p.q.y + (by + 18 - p.q.y) * e, 5, PLUM); if (p.q.t >= 1 && s.n - p.q.id > 8) { p.q = null; p.u = 0; p.bad = s.r() < 0.13; } return; }
        if (s.live && !still) p.u += p.v * dt; if (p.u > 1) { p.u = 0; p.bad = s.r() < 0.13; p.l = Math.floor(s.r() * 3); }
        z = me.pos(s, p); if (p.bad && s.on && Math.hypot(z[0] - s.mx, z[1] - s.my) < 34) { var w = me.why[p.l]; s.last = w[Math.floor(s.r() * w.length)]; p.q = { x: z[0], y: z[1], t: 0, id: s.n, tx: W - 16 - (s.n % 9) * 13 }; s.n++; }
        d.dot(z[0], z[1], p.bad ? 5 : 3.6, p.bad ? PLUM : GREEN, p.bad ? 1 : 0.6);
      });
      if (s.on && s.my < by) d.ring(s.mx, s.my, 34, PLUM, 1.5, 0.45);
      return (s.live && !still) || s.p.some(function (p) { return p.q && p.q.t < 1; });
    }
  };

  /* Dissertation: the reader makes interaction data on a small dashboard */
  V.log = {
    init: function (s) {
      var wide = s.W > 600, w = s.w = wide ? s.W - 256 : s.W, h = s.h = wide ? s.H : s.H - 108, g = 10, hw = (w - g) / 2, fh = 34, mh = (h - fh - g * 2) * 0.55;
      s.wide = wide; s.el = [{ n: 'filter', x: 0, y: 0, w: w, h: fh }, { n: 'bar chart', x: 0, y: fh + g, w: hw, h: mh }, { n: 'line chart', x: hw + g, y: fh + g, w: hw, h: mh }, { n: 'table', x: 0, y: fh + g * 2 + mh, w: w, h: h - fh - g * 2 - mh }];
      s.ev = s.ev || []; s.raw = s.raw || 0; s.trail = []; s.cur = null; s.k = s.k || { hover: 0, scroll: 0, click: 0 }; s.f = s.f || 0;
    },
    add: function (s, type, n) { s.ev.push([type, n]); if (s.ev.length > 40) s.ev.shift(); s.k[type]++; },
    hit: function (s) { return s.el.filter(function (e) { return s.mx >= e.x && s.mx <= e.x + e.w && s.my >= e.y && s.my <= e.y + e.h; })[0] || null; },
    move: function (s) { s.raw++; s.trail.push([s.mx, s.my]); if (s.trail.length > 70) s.trail.shift(); var e = this.hit(s); if (e && e !== s.cur) this.add(s, 'hover', e.n); s.cur = e; },
    leave: function (s) { s.cur = null; s.trail = []; },
    click: function (s) { s.raw += 2; var e = this.hit(s); if (!e) return; if (e.n === 'filter') s.f = clamp(Math.floor(s.mx / 92), 0, 2); this.add(s, 'click', e.n); },
    wheel: function (s, t) { s.raw++; if (s.cur && t - (s.wt || 0) > 500) { s.wt = t; this.add(s, 'scroll', s.cur.n); } },
    draw: function (s, x, d) {
      var r = rng(31 + s.f * 7), i, k = s.k, sum = k.hover + k.scroll + k.click;
      s.el.forEach(function (e) { d.box(e.x + 1, e.y + 1, e.w - 2, e.h - 2, 6, '#F8F9F6', e === s.cur ? GREEN : LINE, e === s.cur ? 2 : 1); });
      ['Year', 'Region', 'Type'].forEach(function (n, j) { d.box(6 + j * 92, 6, 84, 22, 11, s.f === j ? GREEN : '#fff', s.f === j ? GREEN : LINE); d.text(n, 48 + j * 92, 21.5, s.f === j ? '#fff' : MUTED, 600, 12.5, 'center'); });
      var e = s.el[1], bw = (e.w - 32) / 6; for (i = 0; i < 6; i++) { var bh = (0.25 + r() * 0.7) * (e.h - 32); d.box(e.x + 16 + i * bw + 3, e.y + e.h - 14 - bh, bw - 6, bh, 2, GREEN); }
      e = s.el[2]; x.strokeStyle = PLUM; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); for (i = 0; i < 8; i++) { var a = e.x + 16 + i * (e.w - 32) / 7, b = e.y + e.h - 16 - (0.15 + r() * 0.75) * (e.h - 34); if (i) x.lineTo(a, b); else x.moveTo(a, b); } x.stroke();
      e = s.el[3]; var rows = Math.max(2, Math.floor((e.h - 16) / 20)); for (i = 0; i < rows; i++) [0.02, 0.34, 0.6, 0.82].forEach(function (f, j) { d.box(e.x + 12 + f * (e.w - 24), e.y + 14 + i * (e.h - 20) / rows, (j ? 0.1 + r() * 0.06 : 0.16 + r() * 0.12) * e.w, 7, 3, i ? '#DADDD5' : '#B4B9B0'); });
      for (i = 1; i < s.trail.length; i++) { x.globalAlpha = i / s.trail.length * 0.75; d.line(s.trail[i - 1][0], s.trail[i - 1][1], s.trail[i][0], s.trail[i][1], PLUM, 2); } x.globalAlpha = 1;
      var theme = k.scroll && k.click ? 'Analysing' : k.scroll ? 'Exploring' : sum ? 'Inspecting' : '', how = k.scroll && k.click ? 'you hover, scroll and click' : k.scroll ? 'you hover and scroll' : k.click ? 'you hover and click, no scrolling yet' : 'you are only hovering', px = s.wide ? s.w + 24 : 0, y = s.wide ? 16 : s.h + 28;
      if (s.wide) d.line(s.w + 11, 0, s.w + 11, s.H, LINE);
      d.text('Raw events', px, y, MUTED, 400, 14); d.text(String(s.raw), px, y + 26, INK, 700, 22); d.text('Meaningful ones', px + 118, y, MUTED, 400, 14); d.text(String(sum), px + 118, y + 26, GREEN, 700, 22);
      if (s.wide) { d.text('Your sequence', px, y + 62, INK, 600, 14); s.ev.slice(-7).forEach(function (v, j) { d.dot(px + 5, y + 82 + j * 23, 4, v[0] === 'click' ? PLUM : v[0] === 'scroll' ? GREY : GREEN); d.text(v[0] + '  ' + v[1], px + 18, y + 87 + j * 23, MUTED, 400, 14); }); if (!sum) d.text('Move over the dashboard', px, y + 88, MUTED, 400, 14); }
      if (theme) { var ty = s.wide ? s.H - 40 : y + 56; d.text(theme, px, ty, PLUM, 700, 17); d.text(how, px, ty + 21, MUTED, 400, 13.5); }
      return false;
    }
  };

  function mount(fig) {
    var v = V[fig.getAttribute('data-viz')], cv = fig.querySelector('canvas'), cap = fig.querySelector('figcaption'); if (!v || !cv || !cv.getContext) return;
    var x = cv.getContext('2d'), d = pen(x), s = { mx: 0, my: 0, on: false, live: true }, D = 1, raf = 0, seen = false, last = 0, active = 0, touchOnly = window.matchMedia && matchMedia('(hover: none)').matches, words = function (t) { return touchOnly ? t.replace(/your cursor/g, 'your finger').replace(/\bClick\b/g, 'Tap').replace(/\bclick to\b/g, 'tap again to') : t; }, first = words(cap.innerHTML), area = v.wide ? fig.closest('.hero') || cv : cv;
    s.say = function (t) { if (t) cap.textContent = words(t); else cap.innerHTML = first; };
    function size() { var r = cv.getBoundingClientRect(); if (!r.width) return; s.W = r.width; s.H = r.height; D = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(s.W * D); cv.height = Math.round(s.H * D); v.init(s); go(); }
    function frame(t) { raf = 0; if (!s.W) return; var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; if (!active) active = t; s.live = s.touch ? t - active < 12000 : s.on || t - active < 4500; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, s.W, s.H); var more = v.draw(s, x, d, t, dt); last = t; if (more) go(); else last = 0; }
    function go() { if (!raf && seen) raf = requestAnimationFrame(frame); }
    function at(e) { var r = cv.getBoundingClientRect(); s.touch = e.pointerType === 'touch'; s.mx = clamp(e.clientX - r.left, 0, s.W); s.my = clamp(e.clientY - r.top, 0, s.H); s.on = true; active = performance.now(); if (v.move) v.move(s); go(); }
    area.addEventListener('pointermove', at); area.addEventListener('pointerdown', at);
    area.addEventListener('pointerleave', function () { if (s.touch) return; s.on = false; if (v.leave) v.leave(s); go(); });
    cv.addEventListener('click', function () { if (v.click) v.click(s); go(); });
    if (v.wheel) cv.addEventListener('wheel', function () { v.wheel(s, performance.now()); go(); }, { passive: true });
    cv.addEventListener('keydown', function (e) { var k = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]; if (k) { if (!s.on) { s.mx = s.W / 2; s.my = s.H / 2; s.on = true; } s.mx = clamp(s.mx + k[0], 0, s.W); s.my = clamp(s.my + k[1], 0, s.H); active = performance.now(); if (v.move) v.move(s); } else if (e.key === 'Enter' || e.key === ' ') { if (v.click && s.on) v.click(s); } else return; e.preventDefault(); go(); });
    cv.addEventListener('blur', function () { s.on = false; go(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) { active = 0; go(); } }).observe(cv); else seen = true;
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { if (Math.abs(cv.getBoundingClientRect().width - s.W) > 1) size(); }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    if (touchOnly) cap.innerHTML = first;
    size();
  }
  document.querySelectorAll('.viz').forEach(mount);
})();
