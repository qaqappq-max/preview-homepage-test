// PREVIEW Content Studio — We Make 카드 미리보기
(function () {
  'use strict';
  var items = Array.prototype.slice.call(document.querySelectorAll('.cat-it[data-scene]'));
  if (!items.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;
  var KO = 'Paperlogy, SUIT, "Apple SD Gothic Neo", sans-serif', EN = 'Unbounded, Paperlogy, sans-serif';
  var C = { fg: '#f3f3f6', dim: '#8a8a96', r: '#ff3b5c', g: '#19e28d', b: '#3d7bff', y: '#ffb800', v: '#a259ff', s: '#00b8d4' };

  // ── 그리기 도구 ──
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function box(c, x, y, w, h, r, f, s) { rr(c, x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = 1; c.stroke(); } }
  function tx(c, s, x, y, sz, col, o) {
    o = o || {}; c.font = (o.w || 700) + ' ' + sz + 'px ' + (o.f || KO);
    c.fillStyle = col; c.textAlign = o.a || 'left'; c.textBaseline = 'middle'; c.fillText(s, x, y);
  }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function eo(k) { k = cl(k); return 1 - Math.pow(1 - k, 3); }
  function eio(k) { k = cl(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function rgba(h, a) { var p = rgb(h); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
  function mix(a, b, k) { var p = rgb(a), q = rgb(b); return 'rgb(' + Math.round(p[0] + (q[0] - p[0]) * k) + ',' + Math.round(p[1] + (q[1] - p[1]) * k) + ',' + Math.round(p[2] + (q[2] - p[2]) * k) + ')'; }
  function shade(h, k) { var p = rgb(h); return 'rgb(' + Math.min(255, Math.round(p[0] * k)) + ',' + Math.min(255, Math.round(p[1] * k)) + ',' + Math.min(255, Math.round(p[2] * k)) + ')'; }
  function bg(c, W, H, a, b) { var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a || '#0d0d14'); g.addColorStop(1, b || '#050507'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function glow(c, x, y, r, col, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a == null ? 1 : a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function clip(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); }
  var dotPat = null;
  function led(c, x, y, w, h) {
    if (!dotPat) {
      var t = document.createElement('canvas'); t.width = t.height = 4; var q = t.getContext('2d');
      q.fillStyle = 'rgba(0,0,0,.42)'; q.fillRect(0, 0, 4, 4); q.globalCompositeOperation = 'destination-out';
      q.beginPath(); q.arc(2, 2, 1.35, 0, TAU); q.fill(); dotPat = c.createPattern(t, 'repeat');
    }
    c.fillStyle = dotPat; c.fillRect(x, y, w, h);
  }
  function tv(c, x, y, w, h) { box(c, x, y, w, h, 7, '#17171f', 'rgba(255,255,255,.14)'); c.fillStyle = '#08080c'; c.fillRect(x + 5, y + 5, w - 10, h - 10); return { x: x + 5, y: y + 5, w: w - 10, h: h - 10 }; }
  function phone(c, x, y, w, h) { box(c, x, y, w, h, w * .17, '#1b1b23', 'rgba(255,255,255,.2)'); var p = w * .06; box(c, x + p, y + p, w - 2 * p, h - 2 * p, w * .12, '#0b0b10'); return { x: x + p, y: y + p, w: w - 2 * p, h: h - 2 * p }; }
  function finger(c, x, y, press) {
    c.save(); c.beginPath(); c.arc(x, y, press > 0 && press < 1 ? 8 : 10, 0, TAU);
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke();
    if (press > 0 && press < 1) { c.globalAlpha = 1 - press; c.beginPath(); c.arc(x, y, 12 + press * 22, 0, TAU); c.stroke(); }
    c.restore();
  }
  function person(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y - 40 * s, 7 * s, 0, TAU); c.fill(); box(c, x - 10 * s, y - 31 * s, 20 * s, 34 * s, 8 * s, col); }
  function qr(c, x, y, s, seed) {
    var n = 21, m = s / n, i, j;
    c.fillStyle = '#fff'; c.fillRect(x - m * 1.5, y - m * 1.5, s + m * 3, s + m * 3); c.fillStyle = '#000';
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue;
      if (hash(i * 31 + j * 7 + seed) > .5) c.fillRect(x + i * m, y + j * m, m + .3, m + .3);
    }
    [[0, 0], [14, 0], [0, 14]].forEach(function (p) {
      c.fillStyle = '#000'; c.fillRect(x + p[0] * m, y + p[1] * m, 7 * m, 7 * m);
      c.fillStyle = '#fff'; c.fillRect(x + (p[0] + 1) * m, y + (p[1] + 1) * m, 5 * m, 5 * m);
      c.fillStyle = '#000'; c.fillRect(x + (p[0] + 2) * m, y + (p[1] + 2) * m, 3 * m, 3 * m);
    });
  }
  function live(c, x, y, s, t) { c.fillStyle = Math.floor(t * 2) % 2 ? rgba(C.r, .35) : C.r; c.beginPath(); c.arc(x + 4, y, 3.5, 0, TAU); c.fill(); tx(c, s, x + 13, y, 9, 'rgba(255,255,255,.8)', { f: EN, w: 600 }); }

  // ── 입체 도형 ──
  function rot(v, ax, ay) {
    var ca = Math.cos(ay), sa = Math.sin(ay), cb = Math.cos(ax), sb = Math.sin(ax);
    var x = v[0] * ca + v[2] * sa, z = -v[0] * sa + v[2] * ca, y = v[1] * cb - z * sb; z = v[1] * sb + z * cb;
    return [x, y, z];
  }
  function proj(v, ax, ay, cx, cy, s) { var r = rot(v, ax, ay), k = s * 5 / (5 + r[2]); return [cx + r[0] * k, cy + r[1] * k, r[2]]; }
  function mesh(c, V, F, ax, ay, cx, cy, s, cols, edge) {
    var R = V.map(function (v) { return rot(v, ax, ay); });
    var P = R.map(function (v) { var k = s * 5 / (5 + v[2]); return [cx + v[0] * k, cy + v[1] * k]; });
    F.map(function (f, i) {
      var a = R[f[0]], b = R[f[1]], d = R[f[2]];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l; ny /= l; nz /= l; if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
      var z = 0; f.forEach(function (k) { z += R[k][2]; });
      return { f: f, z: z / f.length, li: Math.max(0, nx * -.4 + ny * -.6 + nz * -.69), col: cols[i % cols.length] };
    }).sort(function (p, q) { return q.z - p.z; }).forEach(function (o) {
      c.beginPath(); o.f.forEach(function (k, j) { if (j) c.lineTo(P[k][0], P[k][1]); else c.moveTo(P[k][0], P[k][1]); }); c.closePath();
      c.fillStyle = shade(o.col, .32 + .85 * o.li); c.fill();
      c.lineWidth = 1; c.strokeStyle = edge || 'rgba(255,255,255,.18)'; c.stroke();
    });
  }
  function boxV(w, h, d, oy) { var V = []; for (var i = 0; i < 8; i++) V.push([(i & 1 ? 1 : -1) * w / 2, (i & 2 ? 1 : -1) * h / 2 + (oy || 0), (i & 4 ? 1 : -1) * d / 2]); return V; }
  var BOXF = [[0, 2, 6, 4], [1, 3, 7, 5], [0, 1, 5, 4], [2, 3, 7, 6], [0, 1, 3, 2], [4, 5, 7, 6]];
  function prism(n, r, h) {
    var V = [], F = [], top = [], bot = [];
    for (var i = 0; i < n; i++) { var a = i / n * TAU; V.push([Math.cos(a) * r, -h / 2, Math.sin(a) * r]); }
    for (i = 0; i < n; i++) { var a2 = i / n * TAU; V.push([Math.cos(a2) * r, h / 2, Math.sin(a2) * r]); }
    for (i = 0; i < n; i++) { F.push([i, (i + 1) % n, n + (i + 1) % n, n + i]); top.push(i); bot.push(n + i); }
    F.push(top); F.push(bot); return { V: V, F: F };
  }
  var HEX = prism(6, .9, 1.7);

  // ── 장면 31개 ──
  function landscape(c, x, y, w, h, t) {
    var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2a1a5e'); g.addColorStop(.55, '#ff7a59'); g.addColorStop(1, '#ffc46b');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x + w * .62, y + h * .58, h * .2, 0, TAU); c.fill();
    [['#7a3b6e', .55, .1, 0], ['#3c1f4f', .7, .14, 2], ['#1b1030', .84, .1, 4]].forEach(function (m) {
      c.fillStyle = m[0]; c.beginPath(); c.moveTo(x, y + h);
      for (var i = 0; i <= 24; i++) c.lineTo(x + w * i / 24, y + h * (m[1] + m[2] * Math.sin(i * .9 + m[3] + t * .15 * (m[3] + 1))));
      c.lineTo(x + w, y + h); c.fill();
    });
  }
  var SCN = {
    booth: function (c, W, H, t) {
      bg(c, W, H, '#0b0b12', '#030305');
      c.fillStyle = '#121219'; c.beginPath(); c.moveTo(0, H); c.lineTo(58, 150); c.lineTo(342, 150); c.lineTo(W, H); c.fill();
      glow(c, 200, 168, 150, C.b, .22);
      c.fillStyle = '#1d1d27'; c.beginPath(); c.moveTo(26, 14); c.lineTo(70, 26); c.lineTo(70, 150); c.lineTo(26, 174); c.fill();
      c.beginPath(); c.moveTo(374, 14); c.lineTo(330, 26); c.lineTo(330, 150); c.lineTo(374, 174); c.fill();
      var L = { x: 70, y: 26, w: 260, h: 124 };
      var g = c.createLinearGradient(L.x, 0, L.x + L.w, 0); g.addColorStop(0, '#160a35'); g.addColorStop(.5, '#2847c9'); g.addColorStop(1, '#d42a55');
      c.fillStyle = g; c.fillRect(L.x, L.y, L.w, L.h);
      clip(c, L.x, L.y, L.w, L.h);
      for (var i = 0; i < 7; i++) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(L.x, L.y + ((i * 26 + t * 34) % (L.h + 40)) - 20, L.w, 9); }
      glow(c, L.x + L.w * (.5 + .42 * Math.sin(t * .8)), L.y + L.h * .5, 95, C.g, .5);
      var k = (t % 4) / 4, word = ['NEW ERA', 'PREVIEW', 'BEYOND'][Math.floor(t / 4) % 3];
      c.globalAlpha = cl(Math.min(k * 5, (1 - k) * 5)); tx(c, word, L.x + L.w / 2, L.y + L.h / 2 + (1 - eo(k * 3)) * 18, 34, '#fff', { a: 'center', f: EN, w: 800 }); c.globalAlpha = 1;
      c.restore(); led(c, L.x, L.y, L.w, L.h);
      box(c, 70, 11, 260, 11, 2, '#ececf2'); tx(c, 'BRAND EXPO 2026', 200, 16.5, 7, '#111', { a: 'center', f: EN });
      box(c, 150, 162, 100, 34, 4, '#ececf2'); c.fillStyle = C.b; c.fillRect(150, 188, 100, 8);
      person(c, 92, 214, 1.05, '#2b2b35'); person(c, 312, 220, 1.15, '#24242d'); person(c, 120, 222, 1.2, '#1c1c24');
    },
    motion3d: function (c, W, H, t) {
      bg(c, W, H, '#0c0d1a', '#040408'); glow(c, 140, 118, 150, C.b, .3);
      var e = eio((Math.sin(t * .9 - 1.2) + 1) / 2), ay = t * .45 + .6, ax = -.55, cols = [C.b, '#2a2a36', C.r];
      for (var i = 2; i >= 0; i--) mesh(c, boxV(1.5, .1, 1.5, (i - 1) * (.16 + e * .55)), BOXF, ax, ay, 140, 116, 60, [cols[i]]);
      var names = ['디스플레이 패널', '메인 보드', '배터리 셀'], sub = ['0.8 mm OLED', '5 nm CHIP', '5,000 mAh'];
      for (i = 0; i < 3; i++) {
        var p = proj([.75, (i - 1) * (.16 + e * .55), .75], ax, ay, 140, 116, 60), ly = 52 + i * 62;
        c.globalAlpha = eo(e * 1.6 - .2);
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(254, ly); c.lineTo(268, ly); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 2.5, 0, TAU); c.fill();
        tx(c, names[i], 274, ly - 7, 13, '#fff'); tx(c, sub[i], 274, ly + 9, 9, C.dim, { f: EN, w: 600 });
      }
      c.globalAlpha = 1;
    },
    anamorphic: function (c, W, H, t) {
      bg(c, W, H, '#1a1c26', '#0a0b10');
      var poly = [[14, 36], [200, 12], [386, 36], [386, 196], [200, 216], [14, 196]];
      function path(s) { c.beginPath(); poly.forEach(function (p, i) { var x = 200 + (p[0] - 200) * s, y = 114 + (p[1] - 114) * s; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); }
      c.save(); path(1); c.fillStyle = '#04050a'; c.fill(); c.clip();
      for (var i = 0; i < 8; i++) { var s = ((i / 8 + t * .12) % 1); path(1 - s * .9); c.strokeStyle = rgba(C.b, .5 * (1 - s)); c.lineWidth = 1; c.stroke(); }
      glow(c, 200, 114, 120, C.v, .35);
      var sc = 60 + 12 * Math.sin(t * 1.1);
      mesh(c, boxV(1.6, 1.6, 1.6), BOXF, .5 + .2 * Math.sin(t * .6), t * .8, 200, 112, sc, [C.r, C.b, C.g, C.y, C.v, C.s], 'rgba(0,0,0,.35)');
      led(c, 0, 0, W, H); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(200, 12); c.lineTo(200, 216); c.stroke();
      c.save(); path(1); c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke(); c.restore();
    },
    opening: function (c, W, H, t) {
      var T = t % 7, L = { x: 40, y: 18, w: 320, h: 130 }, cx = 200, cy = 83;
      bg(c, W, H, '#050507', '#000'); c.fillStyle = '#06060a'; c.fillRect(L.x, L.y, L.w, L.h);
      clip(c, L.x, L.y, L.w, L.h);
      if (T < 3.6) {
        var n = 3 - Math.floor(T / 1.2), k = (T % 1.2) / 1.2;
        c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L.x, cy); c.lineTo(L.x + L.w, cy); c.moveTo(cx, L.y); c.lineTo(cx, L.y + L.h); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 44, 0, TAU); c.stroke();
        c.strokeStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 44, -Math.PI / 2, -Math.PI / 2 + k * TAU); c.stroke();
        c.globalAlpha = 1 - k * .5; tx(c, String(n), cx, cy + 2, 52 - k * 8, '#fff', { a: 'center', f: EN, w: 900 }); c.globalAlpha = 1;
      } else {
        var k2 = (T - 3.6) / 3.4;
        glow(c, cx, cy, 30 + eo(k2 * 2) * 230, C.r, .65 * (1 - k2 * .5)); glow(c, cx, cy, 20 + eo(k2 * 2) * 140, C.y, .7 * (1 - k2));
        c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1;
        for (var i = 0; i < 24; i++) { var a = i / 24 * TAU + T * .2, r0 = 20 + eo(k2 * 2) * 60; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * (r0 + 80), cy + Math.sin(a) * (r0 + 80)); c.stroke(); }
        c.globalAlpha = eo((k2 - .08) * 3); tx(c, 'PREVIEW SUMMIT', cx, cy - 6, 24, '#fff', { a: 'center', f: EN, w: 800 });
        tx(c, '2026 · OPENING', cx, cy + 20, 10, 'rgba(255,255,255,.8)', { a: 'center', f: EN, w: 600 }); c.globalAlpha = 1;
      }
      c.restore(); led(c, L.x, L.y, L.w, L.h);
      c.fillStyle = '#111118'; c.beginPath(); c.moveTo(24, 160); c.lineTo(376, 160); c.lineTo(400, 182); c.lineTo(0, 182); c.fill();
      c.save(); c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 3; i++) {
        var sw = Math.sin(t * 1.1 + i * 2) * 70, x0 = 80 + i * 120, gg = c.createLinearGradient(0, 0, 0, 170);
        gg.addColorStop(0, 'rgba(255,255,255,.22)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gg; c.beginPath(); c.moveTo(x0 - 3, 0); c.lineTo(x0 + 3, 0); c.lineTo(x0 + sw + 28, 170); c.lineTo(x0 + sw - 28, 170); c.fill();
      }
      c.restore();
      for (i = 0; i < 17; i++) { c.fillStyle = '#000'; c.beginPath(); c.arc(i * 25 + 6, 214 + (i % 2) * 5, 13, 0, TAU); c.fill(); }
    },
    promo: function (c, W, H, t) {
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      var sc = Math.floor(t / 3) % 3, k = (t % 3) / 3, z = 1 + k * .08, i;
      clip(c, 0, 12, W, 160);
      c.translate(200, 92); c.scale(z, z); c.translate(-200, -92);
      if (sc === 0) {
        bg(c, W, 200, '#151530', '#05050a'); glow(c, 200, 80, 130, C.b, .5);
        c.save(); c.translate(200, 92); c.rotate(-.25 + k * .1);
        var g = c.createLinearGradient(-30, -60, 30, 60); g.addColorStop(0, '#e8e8f0'); g.addColorStop(.5, '#6c6c80'); g.addColorStop(1, '#202030');
        box(c, -28, -62, 56, 124, 10, g); box(c, -24, -57, 48, 114, 7, '#0a0a14');
        var g2 = c.createLinearGradient(-24, -57, 24, 57); g2.addColorStop(0, C.v); g2.addColorStop(1, C.b); box(c, -22, -55, 44, 110, 6, g2); c.restore();
      } else if (sc === 1) {
        landscape(c, 0, 12, W, 160, t);
        for (i = 0; i < 14; i++) { var bh = 30 + hash(i) * 60; c.fillStyle = '#120a22'; c.fillRect(i * 30 - (k * 30), 172 - bh, 24, bh); }
      } else {
        c.fillStyle = '#f3f3f6'; c.fillRect(0, 0, W, 200);
        tx(c, 'PREVIEW', 200, 88, 34, '#08080b', { a: 'center', f: EN, w: 800 });
        c.fillStyle = C.r; c.fillRect(200 - eo(k * 2) * 80, 112, eo(k * 2) * 160, 3);
      }
      c.restore();
      c.globalAlpha = cl(1 - k * 8); c.fillStyle = '#000'; c.fillRect(0, 12, W, 160); c.globalAlpha = 1;
      var sub = ['가장 얇은 화면을 만나다', '더 넓은 세상을 비추다', ''][sc];
      if (sub) { c.fillStyle = 'rgba(0,0,0,.55)'; c.font = '700 13px ' + KO; var sw = c.measureText(sub).width + 18; c.fillRect(200 - sw / 2, 144, sw, 20); tx(c, sub, 200, 154, 13, '#fff', { a: 'center' }); }
      var p = (t % 9) / 9;
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(44, 196, 250, 3); c.fillStyle = C.r; c.fillRect(44, 196, 250 * p, 3);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(44 + 250 * p, 197.5, 5, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(16, 190); c.lineTo(28, 197.5); c.lineTo(16, 205); c.fill();
      var sec = Math.floor(p * 30); tx(c, '0:' + (sec < 10 ? '0' : '') + sec + ' / 0:30', 386, 197.5, 9, '#fff', { a: 'right', f: EN, w: 600 });
      box(c, 356, 207, 26, 13, 3, null, 'rgba(255,255,255,.5)'); tx(c, '4K', 369, 213.5, 8, '#fff', { a: 'center', f: EN });
    },
    kinetic: function (c, W, H, t) {
      bg(c, W, H, '#f3f3f6', '#e4e4ea');
      var T = t % 6, v = Math.round(eo(T / 2) * 128);
      tx(c, v + '%', 24, 72, 48, '#08080b', { f: EN, w: 900 });
      c.globalAlpha = eo((T - .6) * 2); tx(c, '더 밝아진 화면', 28, 122, 15, '#08080b'); c.globalAlpha = 1;
      ['BRIGHTER', 'SHARPER', 'BIGGER'].forEach(function (w, i) {
        var k = eo((T - .4 - i * .35) * 2); c.save(); c.beginPath(); c.rect(244, 30 + i * 46, 156, 42); c.clip();
        tx(c, w, 246, 51 + i * 46 + (1 - k) * 42, 21, i === 1 ? C.r : '#08080b', { f: EN, w: 800 }); c.restore();
      });
      c.fillStyle = '#08080b'; c.fillRect(24, 205, 150, 1);
      [.4, .65, 1].forEach(function (h, i) {
        var k = eo((T - 1 - i * .2) * 1.5); c.fillStyle = i === 2 ? C.b : '#08080b'; c.fillRect(30 + i * 46, 205 - h * 56 * k, 30, h * 56 * k);
        tx(c, ['2024', '2025', '2026'][i], 45 + i * 46, 214, 8, '#55555f', { a: 'center', f: EN, w: 600 });
      });
      c.fillStyle = C.r; c.fillRect(238, 176, eo((T - 1.8) * 1.5) * 130, 4);
    },
    remaster: function (c, W, H, t) {
      bg(c, W, H, '#0d0d13', '#050507');
      var L = { x: 20, y: 58, w: 360, h: 100 }, d = L.x + L.w * (.5 + .4 * Math.sin(t * .9));
      clip(c, L.x, L.y, L.w, L.h); landscape(c, L.x, L.y, L.w, L.h, t); c.restore();
      clip(c, L.x, L.y, d - L.x, L.h); c.fillStyle = '#000'; c.fillRect(L.x, L.y, L.w, L.h);
      var bw = L.h * 16 / 9; clip(c, L.x + (L.w - bw) / 2, L.y, bw, L.h); landscape(c, L.x + (L.w - bw) / 2, L.y, bw, L.h, t); c.restore();
      c.restore(); led(c, L.x, L.y, L.w, L.h);
      c.fillStyle = '#fff'; c.fillRect(d - 1, L.y - 12, 2, L.h + 24);
      c.beginPath(); c.arc(d, L.y + L.h / 2, 11, 0, TAU); c.fill();
      c.fillStyle = '#08080b'; c.beginPath(); c.moveTo(d - 7, L.y + L.h / 2); c.lineTo(d - 2, L.y + L.h / 2 - 4); c.lineTo(d - 2, L.y + L.h / 2 + 4); c.fill();
      c.beginPath(); c.moveTo(d + 7, L.y + L.h / 2); c.lineTo(d + 2, L.y + L.h / 2 - 4); c.lineTo(d + 2, L.y + L.h / 2 + 4); c.fill();
      tx(c, 'BEFORE · 1920×1080', L.x, 38, 10, C.dim, { f: EN, w: 600 }); tx(c, 'AFTER · 5760×1600', L.x + L.w, 38, 10, C.g, { a: 'right', f: EN, w: 600 });
      tx(c, 'LED 비율에 맞춰 잘림·늘어남 없이 다시 편집', 200, 190, 12, 'rgba(255,255,255,.75)', { a: 'center' });
    },
    motionwall: function (c, W, H, t) {
      bg(c, W, H, '#070714', '#020205');
      var px = 200 + 150 * Math.sin(t * .55), vx = Math.cos(t * .55), py = 112;
      for (var i = 0; i < 34; i++) for (var j = 0; j < 20; j++) {
        var x = 8 + i * 11.6, y = 6 + j * 11, dx = x - px, dy = y - py, d = Math.sqrt(dx * dx + dy * dy), f = Math.max(0, 1 - d / 115);
        var a = Math.atan2(dy, dx) + f * 2.2 * (vx > 0 ? 1 : -1), r = f * 24, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r;
        c.fillStyle = f > 0 ? 'hsla(' + ((190 + f * 150 + t * 30) % 360) + ',95%,' + (52 + f * 12) + '%,' + (.25 + f * .75) + ')' : 'rgba(255,255,255,.1)';
        c.beginPath(); c.arc(X, Y, 1.1 + f * 2.2, 0, TAU); c.fill();
      }
      c.save(); c.shadowColor = C.s; c.shadowBlur = 16; c.fillStyle = '#000';
      c.beginPath(); c.arc(px, 120, 11, 0, TAU); c.fill(); box(c, px - 15, 134, 30, 52, 12, '#000');
      c.lineCap = 'round'; c.lineWidth = 10; c.strokeStyle = '#000'; var sw = Math.sin(t * 6);
      c.beginPath(); c.moveTo(px - 6, 182); c.lineTo(px - 6 + sw * 12, 224); c.moveTo(px + 6, 182); c.lineTo(px + 6 - sw * 12, 224); c.stroke();
      c.lineWidth = 7; c.beginPath(); c.moveTo(px - 13, 140); c.lineTo(px - 13 - sw * 10, 178); c.moveTo(px + 13, 140); c.lineTo(px + 13 + sw * 10, 178); c.stroke();
      c.restore(); live(c, 12, 14, 'MOTION TRACKING', t);
    },
    floor: function (c, W, H, t) {
      bg(c, W, H, '#05050b', '#0b0b14');
      function P(u, v) { var z = 1 + (1 - v) * 3; return [200 + (u - .5) * 520 / z, 26 + 200 / z]; }
      var rip = [], cols = [C.g, C.b, C.v, C.s], i, j, k;
      for (k = 0; k < 7; k++) { var ts = (Math.floor(t / .55) - k) * .55; rip.push({ u: .5 + .32 * Math.sin(ts * .8) + (Math.floor(ts / .55) % 2 ? .04 : -.04), v: .62 + .3 * Math.sin(ts * .45), age: t - ts, c: cols[((Math.floor(ts / .55) % 4) + 4) % 4] }); }
      var NU = 16, NV = 12;
      for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) {
        var u0 = i / NU, v0 = j / NV, cu = (i + .5) / NU, cv = (j + .5) / NV, best = 0, bc = C.g;
        rip.forEach(function (r) { var d = Math.sqrt((cu - r.u) * (cu - r.u) + (cv - r.v) * (cv - r.v) * 1.6), rr2 = r.age * .22, e = Math.max(0, 1 - Math.abs(d - rr2) / .07) * Math.max(0, 1 - r.age / 2.6); if (e > best) { best = e; bc = r.c; } });
        var a = P(u0, v0), b = P(u0 + 1 / NU, v0), d2 = P(u0 + 1 / NU, v0 + 1 / NV), e2 = P(u0, v0 + 1 / NV);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d2[0], d2[1]); c.lineTo(e2[0], e2[1]); c.closePath();
        c.fillStyle = best > .02 ? rgba(bc, .15 + best * .85) : '#14141f'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1.2; c.stroke();
      }
      rip.forEach(function (r) { if (r.age > .9) return; var p = P(r.u, r.v); c.fillStyle = 'rgba(255,255,255,' + (1 - r.age) * .8 + ')'; c.beginPath(); c.ellipse(p[0], p[1], 5, 2.5, 0, 0, TAU); c.fill(); });
      tx(c, 'INTERACTIVE FLOOR', 12, 14, 9, 'rgba(255,255,255,.7)', { f: EN, w: 600 });
    },
    genart: function (c, W, H, t) {
      c.fillStyle = '#050507'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.1;
      for (var i = 0; i < 110; i++) {
        var x = hash(i) * W, y = hash(i + 99) * H; c.beginPath(); c.moveTo(x, y);
        for (var s = 0; s < 34; s++) { var a = Math.sin(x * .011 + t * .35) * 1.7 + Math.cos(y * .014 - t * .27) * 1.7; x += Math.cos(a) * 4.2; y += Math.sin(a) * 4.2; c.lineTo(x, y); }
        c.strokeStyle = 'hsla(' + ((210 + i * 1.6 + t * 18) % 360) + ',95%,62%,.38)'; c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
      tx(c, 'REAL-TIME GENERATIVE', 12, 212, 9, 'rgba(255,255,255,.7)', { f: EN, w: 600 });
    },
    multisync: function (c, W, H, t) {
      bg(c, W, H, '#101018', '#060609');
      var S = [{ x: 14, y: 66, w: 100, h: 58 }, { x: 124, y: 34, w: 152, h: 112 }, { x: 286, y: 66, w: 100, h: 58 }];
      S.forEach(function (s) { box(c, s.x - 4, s.y - 4, s.w + 8, s.h + 8, 5, '#1d1d26'); c.fillStyle = '#05050a'; c.fillRect(s.x, s.y, s.w, s.h); });
      c.save(); c.beginPath(); S.forEach(function (s) { c.rect(s.x, s.y, s.w, s.h); }); c.clip();
      [C.r, C.g, C.b].forEach(function (col, k) {
        c.strokeStyle = col; c.lineWidth = 3; c.beginPath();
        for (var x = 0; x <= W; x += 4) { var y = 92 + Math.sin(x * .028 - t * 3 + k * 1.2) * (22 - k * 4); if (x) c.lineTo(x, y); else c.moveTo(x, y); }
        c.stroke();
      });
      var ox = (t * 130) % (W + 80) - 40; glow(c, ox, 92 + Math.sin(ox * .028 - t * 3) * 22, 40, '#ffffff', .9);
      led(c, 0, 0, W, H); c.restore();
      var f = Math.floor(t * 30), tc = '00:12:' + ('0' + Math.floor(t % 60)).slice(-2) + ':' + ('0' + f % 30).slice(-2);
      S.forEach(function (s, i) { tx(c, ['TV 1', 'MAIN LED', 'TV 2'][i], s.x + s.w / 2, s.y + s.h + 16, 9, '#fff', { a: 'center', f: EN, w: 600 }); tx(c, tc, s.x + s.w / 2, s.y + s.h + 29, 8, C.g, { a: 'center', f: EN, w: 600 }); });
      tx(c, '모든 화면이 한 프레임까지 맞춰 움직입니다', 200, 18, 11, 'rgba(255,255,255,.7)', { a: 'center' });
    },
    mobile: function (c, W, H, t) {
      bg(c, W, H, '#0d0d14', '#050507');
      var L = { x: 16, y: 20, w: 250, h: 150 }, cols = [C.r, C.g, C.b], period = 1.4, k, i;
      c.fillStyle = '#04040a'; c.fillRect(L.x, L.y, L.w, L.h);
      clip(c, L.x, L.y, L.w, L.h);
      for (k = 0; k < 4; k++) {
        var tt = (Math.floor(t / period) - k) * period, age = t - tt - .25; if (age < 0) continue;
        var col = cols[((Math.floor(tt / period) % 3) + 3) % 3], ex = L.x + 40 + hash(Math.floor(tt / period)) * (L.w - 80), ey = L.y + 40 + hash(Math.floor(tt / period) + 5) * 50;
        for (i = 0; i < 28; i++) { var a = i / 28 * TAU, r = eo(age / 1.4) * 52; c.fillStyle = rgba(col, Math.max(0, 1 - age / 1.6)); c.beginPath(); c.arc(ex + Math.cos(a) * r, ey + Math.sin(a) * r + age * age * 14, 2.4, 0, TAU); c.fill(); }
      }
      c.restore(); led(c, L.x, L.y, L.w, L.h);
      c.setLineDash([3, 5]); c.lineDashOffset = -t * 20; c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(300, 66); c.quadraticCurveTo(290, 30, 262, 40); c.stroke(); c.setLineDash([]);
      var s = phone(c, 292, 62, 86, 154), cur = Math.floor(t / period) % 3, pk = (t % period) / period;
      tx(c, 'TAP TO PLAY', s.x + s.w / 2, s.y + 18, 7, '#fff', { a: 'center', f: EN, w: 600 });
      cols.forEach(function (col, j) { c.fillStyle = col; c.beginPath(); c.arc(s.x + s.w / 2, s.y + 46 + j * 36, 13 + (j === cur && pk < .2 ? -2 : 0), 0, TAU); c.fill(); });
      finger(c, s.x + s.w / 2 + 6, s.y + 52 + cur * 36, pk < .4 ? pk / .4 : 0);
      tx(c, '관람객 휴대폰으로 큰 화면을 조작', 141, 196, 11, 'rgba(255,255,255,.75)', { a: 'center' });
    },
    dataviz: function (c, W, H, t) {
      bg(c, W, H, '#0a0c14', '#04050a');
      live(c, 14, 16, 'LIVE', t);
      tx(c, '오늘 방문객', 16, 42, 11, C.dim); tx(c, (1200 + Math.floor(t * 7)).toLocaleString('ko-KR'), 14, 72, 34, '#fff', { f: EN, w: 800 });
      tx(c, '▲ 12.4%', 16, 100, 10, C.g, { f: EN, w: 600 });
      var X = 170, Y = 20, w = 214, h = 90, i;
      c.strokeStyle = 'rgba(255,255,255,.08)'; for (i = 0; i <= 3; i++) { c.beginPath(); c.moveTo(X, Y + i * 30); c.lineTo(X + w, Y + i * 30); c.stroke(); }
      var pts = []; for (i = 0; i <= 40; i++) { var q = i + t * 4; pts.push([X + i * w / 40, Y + h * (.55 - .25 * Math.sin(q * .3) - .12 * Math.sin(q * .71) + .04 * Math.sin(q * 2.3))]); }
      var g = c.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, rgba(C.g, .4)); g.addColorStop(1, rgba(C.g, 0));
      c.beginPath(); c.moveTo(X, Y + h); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(X + w, Y + h); c.fillStyle = g; c.fill();
      c.beginPath(); pts.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.strokeStyle = C.g; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(pts[40][0], pts[40][1], 3.5, 0, TAU); c.fill();
      var step = Math.floor(t / 1.5), kk = eo((t % 1.5) / .6);
      for (i = 0; i < 7; i++) {
        var a = .3 + .65 * hash(i + step * 7), b0 = .3 + .65 * hash(i + (step - 1) * 7), v = b0 + (a - b0) * kk;
        c.fillStyle = i === 6 ? C.b : 'rgba(255,255,255,.22)'; box(c, 20 + i * 52, 210 - v * 72, 34, v * 72, 4, c.fillStyle);
        tx(c, (10 + i) + '시', 37 + i * 52, 218, 8, C.dim, { a: 'center' });
      }
    },
    corp: function (c, W, H, t) {
      bg(c, W, H, '#14141b', '#09090d');
      var s = tv(c, 10, 8, 380, 209), T = t % 6, i;
      c.fillStyle = '#f4f5f8'; c.fillRect(s.x, s.y, s.w, s.h);
      box(c, s.x + 14, s.y + 12, 18, 18, 5, C.b); tx(c, 'BRAND', s.x + 40, s.y + 21, 11, '#111', { f: EN, w: 800 });
      tx(c, '회사 소개 프로그램', s.x + s.w - 14, s.y + 21, 10, '#777', { a: 'right' });
      var names = ['회사 소개', '연혁', '사업 영역', '제품'], tc = ['#dfe7ff', '#ffe1e6', '#dff7ec', '#fff1d0'], ic = [C.b, C.r, C.g, C.y];
      for (i = 0; i < 4; i++) {
        var x = s.x + 14 + (i % 2) * 180, y = s.y + 42 + Math.floor(i / 2) * 76;
        box(c, x, y, 172, 68, 10, tc[i]); c.fillStyle = ic[i]; c.beginPath(); c.arc(x + 22, y + 22, 9, 0, TAU); c.fill();
        tx(c, names[i], x + 14, y + 50, 14, '#111');
      }
      var fx = s.x + 300 - eo(T / 1.3) * 120, fy = s.y + 150 - eo(T / 1.3) * 60;
      var open = eio((T - 1.6) / .5) - eio((T - 5.3) / .5);
      if (open > 0) {
        var px = s.x + s.w * (1 - open);
        c.save(); c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
        c.fillStyle = '#0d0f1a'; c.fillRect(px, s.y, s.w, s.h);
        tx(c, '연혁', px + 20, s.y + 26, 16, '#fff'); tx(c, 'HISTORY', px + 62, s.y + 27, 9, C.dim, { f: EN, w: 600 });
        c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(px + 30, s.y + 110); c.lineTo(px + s.w - 30, s.y + 110); c.stroke();
        ['2015', '2018', '2021', '2026'].forEach(function (yv, j) {
          var a = eo((T - 2 - j * .4) * 2), x2 = px + 50 + j * 92; c.globalAlpha = a;
          c.fillStyle = j === 3 ? C.g : '#fff'; c.beginPath(); c.arc(x2, s.y + 110, 5, 0, TAU); c.fill();
          tx(c, yv, x2, s.y + 88 - a * 4, 14, '#fff', { a: 'center', f: EN, w: 800 }); tx(c, ['설립', '사업 확장', '해외 진출', '새 비전'][j], x2, s.y + 134, 10, C.dim, { a: 'center' });
          c.globalAlpha = 1;
        });
        c.restore();
      }
      if (T < 1.9) finger(c, fx, fy, T > 1.3 ? (T - 1.3) / .6 : 0);
    },
    catalog: function (c, W, H, t) {
      bg(c, W, H, '#14141b', '#09090d');
      var s = tv(c, 10, 8, 380, 209), T = t % 4, sh = eio((T - 2) / .8), off = (Math.floor(t / 4) % 4 + sh) * 118, i;
      c.fillStyle = '#0c0c12'; c.fillRect(s.x, s.y, s.w, s.h);
      tx(c, 'PRODUCTS', s.x + 16, s.y + 20, 12, '#fff', { f: EN, w: 800 });
      ['전체', 'LED', 'TV', '키오스크'].forEach(function (n, j) { box(c, s.x + 110 + j * 52, s.y + 11, 46, 18, 9, j === 0 ? '#fff' : null, j ? 'rgba(255,255,255,.25)' : null); tx(c, n, s.x + 133 + j * 52, s.y + 20, 9, j ? '#ccc' : '#111', { a: 'center' }); });
      clip(c, s.x, s.y + 36, s.w, s.h - 40);
      var cols = [C.b, C.r, C.g, C.y, C.v, C.s, C.b, C.r];
      for (i = 0; i < 8; i++) {
        var x = s.x + 16 + i * 118 - off, y = s.y + 42;
        box(c, x, y, 108, 140, 10, '#181820');
        var g = c.createLinearGradient(x, y, x + 108, y + 90); g.addColorStop(0, rgba(cols[i], .9)); g.addColorStop(1, rgba(cols[i], .2)); box(c, x + 6, y + 6, 96, 82, 7, g);
        mesh(c, boxV(1.2, .8, .2), BOXF, -.3, .5 + Math.sin(t + i) * .3, x + 54, y + 47, 26, ['#e9e9f0']);
        tx(c, 'MODEL ' + String.fromCharCode(65 + i) + '-' + (10 + i * 3), x + 10, y + 104, 10, '#fff', { f: EN, w: 700 });
        tx(c, ['P1.9 실내', '4K 75형', '터치 55형', '곡면 P2.6'][i % 4], x + 10, y + 122, 10, C.dim);
      }
      c.restore();
      if (T > 1.6 && T < 3) { var fk = cl((T - 1.7) / 1.1); finger(c, s.x + 300 - fk * 130, s.y + 120, 0); }
      for (i = 0; i < 4; i++) { c.fillStyle = i === (Math.floor(t / 4) % 4) ? '#fff' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(s.x + s.w / 2 - 18 + i * 12, s.y + s.h - 8, 2.5, 0, TAU); c.fill(); }
    },
    config: function (c, W, H, t) {
      bg(c, W, H, '#1a1b22', '#0b0b0f'); glow(c, 200, 120, 170, '#ffffff', .07);
      var cols = ['#e3e3e8', C.r, C.b, '#1d1d24', C.y], P = 1.6, cur = Math.floor(t / P) % 5, prev = (cur + 4) % 5, k = eo((t % P) / .45), body = mix(cols[prev], cols[cur], k);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(200, 172, 150, 12, 0, 0, TAU); c.fill();
      c.fillStyle = body; c.beginPath(); c.moveTo(62, 152); c.lineTo(62, 128); c.quadraticCurveTo(66, 116, 96, 112); c.lineTo(140, 108); c.quadraticCurveTo(170, 78, 212, 76);
      c.quadraticCurveTo(262, 76, 290, 108); c.lineTo(326, 114); c.quadraticCurveTo(342, 118, 340, 136); c.lineTo(338, 152); c.closePath(); c.fill();
      var sh = c.createLinearGradient(0, 76, 0, 152); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = sh; c.fill();
      c.fillStyle = 'rgba(10,14,24,.85)'; c.beginPath(); c.moveTo(150, 108); c.quadraticCurveTo(174, 86, 206, 85); c.lineTo(206, 108); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(214, 85); c.quadraticCurveTo(254, 86, 276, 108); c.lineTo(214, 108); c.closePath(); c.fill();
      [118, 284].forEach(function (x) { c.fillStyle = '#0b0b0f'; c.beginPath(); c.arc(x, 152, 22, 0, TAU); c.fill(); c.fillStyle = '#8a8a96'; c.beginPath(); c.arc(x, 152, 11, 0, TAU); c.fill(); c.fillStyle = '#2a2a33'; c.beginPath(); c.arc(x, 152, 4, 0, TAU); c.fill(); });
      tx(c, 'COLOR', 22, 24, 10, C.dim, { f: EN, w: 600 }); tx(c, ['펄 화이트', '레이싱 레드', '딥 블루', '미드나잇', '선셋 옐로'][cur], 22, 42, 15, '#fff');
      cols.forEach(function (col, i) {
        var x = 128 + i * 36; c.fillStyle = col; c.beginPath(); c.arc(x, 200, 11, 0, TAU); c.fill();
        if (i === cur) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, 200, 15, 0, TAU); c.stroke(); }
      });
      var pk = (t % P) / P; finger(c, 128 + ((cur + 1) % 5) * 36 + 5, 206, pk > .7 ? (pk - .7) / .3 : 0);
    },
    viewer3d: function (c, W, H, t) {
      bg(c, W, H, '#16161f', '#08080c'); glow(c, 200, 100, 120, C.b, .25);
      var dx = Math.sin(t * .8), ay = t * .25 + dx * .9;
      c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(200, 176, 70, 10, 0, 0, TAU); c.fill();
      mesh(c, HEX.V, HEX.F, -.32, ay, 200, 104, 52, ['#3a3f55', '#2d3245', '#e7e9f2', '#3a3f55', '#2d3245', '#e7e9f2', '#c6c9d6', '#1a1c26']);
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(200, 190, 120, 14, 0, 0, TAU); c.stroke();
      var a = ay % TAU; c.fillStyle = C.g; c.beginPath(); c.arc(200 + Math.cos(a) * 120, 190 + Math.sin(a) * 14, 4.5, 0, TAU); c.fill();
      tx(c, '360°', 22, 24, 16, '#fff', { f: EN, w: 800 }); tx(c, '손가락으로 돌리고 확대해 보세요', 22, 44, 10, C.dim);
      ['+', '−'].forEach(function (s, i) { box(c, 352, 70 + i * 34, 28, 28, 8, null, 'rgba(255,255,255,.3)'); tx(c, s, 366, 84 + i * 34, 16, '#fff', { a: 'center', f: EN }); });
      finger(c, 200 + dx * 90, 150, 0);
    },
    guide: function (c, W, H, t) {
      bg(c, W, H, '#14141b', '#09090d');
      var s = tv(c, 8, 8, 384, 209), i;
      c.fillStyle = '#eef0f5'; c.fillRect(s.x, s.y, s.w, s.h);
      c.fillStyle = '#d8dbe5'; c.fillRect(s.x + 10, s.y + 10, 240, 179);
      var tgts = [[2, 0], [3, 2], [0, 1], [1, 2]], tg = tgts[Math.floor(t / 3.5) % 4];
      for (i = 0; i < 12; i++) {
        var col = i % 4, row = Math.floor(i / 4), x = s.x + 20 + col * 58, y = s.y + 20 + row * 56, on = col === tg[0] && row === tg[1];
        box(c, x, y, 44, 38, 4, on ? C.b : '#fff');
        tx(c, String.fromCharCode(65 + row) + (col + 1), x + 22, y + 19, 11, on ? '#fff' : '#555', { a: 'center', f: EN, w: 700 });
      }
      var sx = s.x + 24, sy = s.y + 182, ex = s.x + 42 + tg[0] * 58, ey = s.y + 58 + tg[1] * 56 + 9, midY = ey + 3;
      var pts = [[sx, sy], [sx, s.y + 172], [s.x + 15, s.y + 172], [s.x + 15, midY], [ex, midY], [ex, ey - 2]];
      var len = 0; for (i = 1; i < pts.length; i++) len += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
      var k = eo(((t % 3.5) - .2) / 1.6);
      c.save(); c.setLineDash([len * k, len]); c.strokeStyle = C.r; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
      pts.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); c.restore();
      var pu = (t % 1.2) / 1.2; c.fillStyle = rgba(C.r, .3 * (1 - pu)); c.beginPath(); c.arc(sx, sy, 6 + pu * 12, 0, TAU); c.fill();
      c.fillStyle = C.r; c.beginPath(); c.arc(sx, sy, 6, 0, TAU); c.fill();
      tx(c, '현재 위치', sx + 12, sy, 9, '#c01e3c');
      tx(c, '부스 찾기', s.x + 264, s.y + 22, 14, '#111');
      ['10:30  신제품 발표', '13:00  기술 세미나', '15:30  경품 추첨'].forEach(function (r, j) { box(c, s.x + 262, s.y + 42 + j * 40, 104, 32, 6, j === Math.floor(t / 3.5) % 3 ? '#111' : '#fff'); tx(c, r, s.x + 270, s.y + 58 + j * 40, 9, j === Math.floor(t / 3.5) % 3 ? '#fff' : '#333'); });
      tx(c, String.fromCharCode(65 + tg[1]) + (tg[0] + 1) + ' 부스까지 40m', s.x + 264, s.y + 176, 11, C.b);
    },
    archive: function (c, W, H, t) {
      bg(c, W, H, '#14141b', '#09090d');
      var s = tv(c, 8, 8, 384, 209), sel = Math.floor(t / 1.8) % 6, cols = [[C.b, C.v], [C.r, C.y], [C.g, C.s], [C.v, C.r], [C.y, C.g], [C.s, C.b]], i;
      tx(c, 'ARCHIVE', s.x + 14, s.y + 18, 11, '#fff', { f: EN, w: 800 });
      for (i = 0; i < 6; i++) {
        var x = s.x + 14 + (i % 3) * 82, y = s.y + 34 + Math.floor(i / 3) * 80, g = c.createLinearGradient(x, y, x + 74, y + 54);
        g.addColorStop(0, cols[i][0]); g.addColorStop(1, cols[i][1]); box(c, x, y, 74, 50, 6, g);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(x + 37, y + 25, 11, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 33, y + 19); c.lineTo(x + 43, y + 25); c.lineTo(x + 33, y + 31); c.fill();
        tx(c, ['브랜드 필름', '제품 소개', '설치 사례', '인터뷰', '브로슈어', '카탈로그'][i], x, y + 62, 9, '#ddd');
        if (i === sel) { c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, x - 3, y - 3, 80, 56, 8); c.stroke(); }
      }
      box(c, s.x + 266, s.y + 30, 104, 154, 10, '#fff');
      qr(c, s.x + 284, s.y + 46, 68, sel * 13);
      tx(c, '휴대폰으로 받기', s.x + 318, s.y + 140, 11, '#111', { a: 'center' }); tx(c, 'SCAN QR', s.x + 318, s.y + 160, 8, '#888', { a: 'center', f: EN, w: 600 });
    },
    roulette: function (c, W, H, t) {
      bg(c, W, H, '#11081f', '#05050a'); glow(c, 128, 112, 120, C.v, .35);
      var P = 4.5, k = (t % P) / P, cx = 128, cy = 112, R = 88, n = 8, seg = TAU / n, cols = [C.r, C.b, C.g, C.y, C.v, C.s, C.r, C.b], i;
      var a0 = Math.floor(t / P) * 1.7 + eo(k / .75) * TAU * 3;
      c.fillStyle = '#16161e'; c.beginPath(); c.arc(cx, cy, R + 9, 0, TAU); c.fill();
      for (i = 0; i < n; i++) {
        var a = a0 + i * seg; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a, a + seg); c.closePath(); c.fillStyle = cols[i]; c.fill();
        c.save(); c.translate(cx, cy); c.rotate(a + seg / 2); tx(c, ['텀블러', '쿠폰', '에코백', '한 번 더', '스티커', '키링', '배터리', '꽝'][i], R - 8, 0, 9, '#fff', { a: 'right', w: 800 }); c.restore();
      }
      for (i = 0; i < 20; i++) { var b = i / 20 * TAU; c.fillStyle = (i + Math.floor(t * 8)) % 3 ? '#4a4436' : '#fff3c4'; c.beginPath(); c.arc(cx + Math.cos(b) * (R + 4.5), cy + Math.sin(b) * (R + 4.5), 2.2, 0, TAU); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 18, 0, TAU); c.fill(); tx(c, 'SPIN', cx, cy + 1, 8, '#111', { a: 'center', f: EN, w: 900 });
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx - 9, cy - R - 14); c.lineTo(cx + 9, cy - R - 14); c.lineTo(cx, cy - R + 4); c.fill();
      tx(c, 'LUCKY', 248, 70, 26, '#fff', { f: EN, w: 900 }); tx(c, 'SPIN', 248, 100, 26, C.y, { f: EN, w: 900 });
      if (k > .78) { var r = eo((k - .78) / .12); c.globalAlpha = r; box(c, 246, 124, 134, 40, 20, C.g); tx(c, '커피 쿠폰 당첨!', 313, 144, 13, '#06140c', { a: 'center' }); c.globalAlpha = 1; }
      else tx(c, '경품·확률·수량 설정', 248, 140, 11, C.dim);
    },
    quiz: function (c, W, H, t) {
      bg(c, W, H, '#0b1230', '#05050a');
      var P = 5, k = (t % P) / P, q = Math.floor(t / P) % 3, i;
      for (i = 0; i < 5; i++) { c.fillStyle = i < q + 2 ? C.g : i === q + 2 ? '#fff' : 'rgba(255,255,255,.2)'; box(c, 20 + i * 18, 18, 14, 5, 2, c.fillStyle); }
      var left = 1 - cl(k / .55); c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 4; c.beginPath(); c.arc(366, 28, 14, 0, TAU); c.stroke();
      c.strokeStyle = left < .3 ? C.r : '#fff'; c.beginPath(); c.arc(366, 28, 14, -Math.PI / 2, -Math.PI / 2 + left * TAU); c.stroke();
      tx(c, String(Math.ceil(left * 10)), 366, 29, 11, '#fff', { a: 'center', f: EN, w: 800 });
      tx(c, 'Q' + (q + 3) + ' / 5', 200, 50, 11, C.dim, { a: 'center', f: EN, w: 600 });
      var Q = [['P2.6 LED는 소자 사이 간격이', '2.6mm라는 뜻이다.', 'O'], ['휘어지는 LED로 원기둥 모양', '화면을 만들 수 있다.', 'O'], ['LED에는 아무 비율의 영상이나', '꽉 맞는다.', 'X']][q];
      tx(c, Q[0], 200, 78, 15, '#fff', { a: 'center' }); tx(c, Q[1], 200, 100, 15, '#fff', { a: 'center' });
      var rev = k > .6, ans = Q[2];
      ['O', 'X'].forEach(function (a, j) {
        var x = 72 + j * 140, right = rev && a === ans, dim = rev && a !== ans;
        box(c, x, 126, 116, 64, 14, right ? rgba(C.g, .25) : 'rgba(255,255,255,.06)', right ? C.g : 'rgba(255,255,255,.2)');
        c.globalAlpha = dim ? .3 : 1; tx(c, a, x + 58, 159, 38, a === 'O' ? C.g : C.r, { a: 'center', f: EN, w: 900 }); c.globalAlpha = 1;
      });
      if (rev) { c.globalAlpha = eo((k - .6) * 6); tx(c, '정답입니다!', 200, 208, 13, C.g, { a: 'center' }); c.globalAlpha = 1; }
      var fx = ans === 'O' ? 130 : 270; finger(c, fx + 20, 166, k > .45 && k < .65 ? (k - .45) / .2 : 0);
    },
    minigame: function (c, W, H, t) {
      bg(c, W, H, '#0a0f0c', '#040605');
      var step = Math.floor(t / .45), lit = Math.floor(hash(step) * 16), red = Math.floor(hash(step + 50) * 16), pk = (t % .45) / .45, i;
      for (i = 0; i < 16; i++) {
        var x = 20 + (i % 4) * 46, y = 18 + Math.floor(i / 4) * 46, on = i === lit, bad = i === red && i !== lit && step % 3 === 0;
        box(c, x, y, 40, 40, 8, on ? C.g : bad ? C.r : '#141a17');
        if (on) glow(c, x + 20, y + 20, 34, C.g, .35);
      }
      finger(c, 40 + (lit % 4) * 46 + 4, 38 + Math.floor(lit / 4) * 46 + 4, pk > .5 ? (pk - .5) / .5 : 0);
      tx(c, 'SCORE', 228, 24, 9, C.dim, { f: EN, w: 600 }); tx(c, String(step % 60), 228, 50, 28, '#fff', { f: EN, w: 900 });
      tx(c, '0:' + ('0' + (20 - (step % 45) % 21)).slice(-2), 372, 50, 14, C.y, { a: 'right', f: EN, w: 800 });
      tx(c, 'RANKING', 228, 86, 9, C.dim, { f: EN, w: 600 });
      [['KJH', 48], ['LEE', 44], ['PRK', 41], ['YOU', step % 60], ['CHO', 33]].sort(function (a, b) { return b[1] - a[1]; }).forEach(function (r, j) {
        var me = r[0] === 'YOU', y = 104 + j * 22; box(c, 224, y - 9, 152, 19, 5, me ? rgba(C.g, .22) : 'rgba(255,255,255,.04)');
        tx(c, (j + 1) + '', 234, y, 10, me ? C.g : '#888', { f: EN, w: 700 }); tx(c, r[0], 252, y, 10, '#fff', { f: EN, w: 700 }); tx(c, String(r[1]), 368, y, 10, '#fff', { a: 'right', f: EN, w: 700 });
      });
    },
    photo: function (c, W, H, t) {
      var T = t % 6, i;
      bg(c, W, H, '#3a3550', '#1c1a28'); glow(c, 160, 90, 140, '#ffb8a0', .3);
      [[120, '#2a2638'], [196, '#221f2e']].forEach(function (p, j) { c.fillStyle = p[1]; c.beginPath(); c.arc(p[0], 92 + j * 4, 24, 0, TAU); c.fill(); box(c, p[0] - 40, 120 + j * 4, 80, 110, 34, p[1]); });
      c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(14, 14, 290, 197);
      c.fillStyle = '#fff'; c.fillRect(14, 172, 290, 39); tx(c, 'PREVIEW', 26, 192, 14, '#111', { f: EN, w: 900 }); tx(c, '2026 EXPO · #부스인증', 292, 192, 10, '#555', { a: 'right' });
      c.fillStyle = C.r; c.fillRect(20, 20, 30, 4); c.fillRect(20, 20, 4, 30); c.fillRect(268, 20, 30, 4); c.fillRect(294, 20, 4, 30);
      if (T < 3) { var n = 3 - Math.floor(T), kk = T % 1; c.globalAlpha = 1 - kk * .6; tx(c, String(n), 159, 92, 64 - kk * 14, '#fff', { a: 'center', f: EN, w: 900 }); c.globalAlpha = 1; }
      if (T > 3 && T < 3.5) { c.fillStyle = 'rgba(255,255,255,' + (1 - (T - 3) / .5) + ')'; c.fillRect(0, 0, W, H); }
      var pk = eo((T - 3.4) / .8);
      if (T > 3.4) {
        c.save(); c.translate(318 + (1 - pk) * 60, 34); c.rotate(.06 * pk);
        box(c, 0, 0, 72, 108, 4, '#fff'); var g = c.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, '#3a3550'); g.addColorStop(1, '#1c1a28'); c.fillStyle = g; c.fillRect(5, 5, 62, 70);
        qr(c, 24, 82, 22, 7); c.restore();
      } else { box(c, 318, 34, 72, 108, 4, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.2)'); tx(c, 'QR로 받기', 354, 88, 10, 'rgba(255,255,255,.6)', { a: 'center' }); }
      for (i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(334 + i * 20, 170, 6, 0, TAU); c.fill(); }
    },
    poll: function (c, W, H, t) {
      bg(c, W, H, '#0e0b1c', '#05050a');
      tx(c, '가장 기대되는 신제품은?', 20, 28, 16, '#fff'); live(c, 20, 52, 'LIVE VOTE', t);
      var base = [42, 31, 19], drift = [Math.sin(t * .7) * 6, Math.sin(t * .5 + 1) * 5, 0], v = base.map(function (b, i) { return b + drift[i] + t * [1.3, 1, .7][i]; }), sum = v[0] + v[1] + v[2];
      var cols = [C.v, C.b, C.g], names = ['투명 OLED', '마이크로 LED', '롤러블 TV'], i;
      for (i = 0; i < 3; i++) {
        var y = 78 + i * 42, pc = v[i] / sum; tx(c, names[i], 20, y, 12, '#ddd'); box(c, 20, y + 10, 300, 14, 7, 'rgba(255,255,255,.07)');
        box(c, 20, y + 10, Math.max(14, 300 * pc), 14, 7, cols[i]); tx(c, Math.round(pc * 100) + '%', 380, y + 17, 13, '#fff', { a: 'right', f: EN, w: 800 });
      }
      for (i = 0; i < 9; i++) { var k = ((t * .9 + i / 9) % 1), lane = i % 3, x = 30 + hash(i) * 260, yy = 225 - k * (225 - (95 + lane * 42)); c.fillStyle = rgba(cols[lane], 1 - k); c.beginPath(); c.arc(x + k * (300 * v[lane] / sum - x + 10), yy, 3, 0, TAU); c.fill(); }
      tx(c, '참여 ' + Math.floor(sum * 6.2).toLocaleString('ko-KR') + '명', 380, 52, 10, C.dim, { a: 'right' });
    },
    msgwall: function (c, W, H, t) {
      bg(c, W, H, '#141220', '#08070e');
      var msgs = ['대박이에요!', '또 올게요', '최고예요', '응원합니다', '멋져요 👍', '사진 찍고 가요', '덕분에 즐거웠어요', '내년에도!', '반가웠어요'], pal = ['#ffd6e0', '#d6e4ff', '#d8f7e8', '#fff1c7', '#ead9ff'];
      for (var i = 0; i < 14; i++) {
        var sp = 8 + hash(i) * 10, y = 250 - ((t * sp + hash(i + 3) * 300) % 300), x = 14 + hash(i + 7) * 300, r = (hash(i + 11) - .5) * .25, sc = cl((250 - y) / 30);
        c.save(); c.translate(x + 40, y); c.rotate(r); c.scale(.6 + .4 * eo(sc), .6 + .4 * eo(sc)); c.globalAlpha = .4 + .6 * cl(y / 120);
        box(c, -42, -20, 84, 40, 6, pal[i % 5]); tx(c, msgs[i % msgs.length], 0, -3, 10, '#222', { a: 'center' });
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-26, 9); c.quadraticCurveTo(-10, 12, 0, 8); c.quadraticCurveTo(14, 5, 24, 10); c.stroke();
        c.restore();
      }
      tx(c, 'MESSAGE WALL', 14, 16, 9, 'rgba(255,255,255,.75)', { f: EN, w: 600 });
    },
    stamp: function (c, W, H, t) {
      bg(c, W, H, '#10131d', '#06070b');
      var s = phone(c, 138, 6, 124, 214), T = t % 6, i;
      c.fillStyle = '#fafafc'; rr(c, s.x, s.y, s.w, s.h, 12); c.fill();
      tx(c, 'STAMP TOUR', s.x + s.w / 2, s.y + 22, 10, '#111', { a: 'center', f: EN, w: 800 }); tx(c, '부스 6곳을 모아 보세요', s.x + s.w / 2, s.y + 38, 8, '#777', { a: 'center' });
      var got = Math.min(6, Math.floor(T / .65));
      for (i = 0; i < 6; i++) {
        var x = s.x + 26 + (i % 2) * 60, y = s.y + 68 + Math.floor(i / 2) * 44;
        c.strokeStyle = '#ccc'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(x + 6, y, 17, 0, TAU); c.stroke(); c.setLineDash([]);
        if (i < got) { var k = eo(((T / .65) - i - 1) * 3 + 1), z = 1.6 - .6 * k; c.save(); c.translate(x + 6, y); c.rotate(-.3); c.scale(z, z); c.globalAlpha = k; c.strokeStyle = C.r; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.stroke(); tx(c, 'OK', 0, 1, 10, C.r, { a: 'center', f: EN, w: 900 }); c.restore(); }
      }
      var done = got >= 6; box(c, s.x + 14, s.y + s.h - 38, s.w - 28, 26, 13, done ? C.g : '#e4e4ea'); tx(c, '경품 받기', s.x + s.w / 2, s.y + s.h - 25, 10, done ? '#06140c' : '#999', { a: 'center' });
      qr(c, 300, 70, 66, 21); tx(c, '부스마다 QR', 333, 158, 10, '#fff', { a: 'center' });
      [[40, 60], [78, 120], [40, 170]].forEach(function (p, j) { box(c, p[0], p[1], 52, 34, 6, j < got / 2 ? rgba(C.g, .25) : 'rgba(255,255,255,.06)', 'rgba(255,255,255,.2)'); tx(c, 'BOOTH ' + (j + 1), p[0] + 26, p[1] + 17, 7, '#ddd', { a: 'center', f: EN, w: 600 }); });
    },
    checkin: function (c, W, H, t) {
      bg(c, W, H, '#12141b', '#07080b');
      var T = t % 5, s = { x: 40, y: 14, w: 320, h: 196 };
      box(c, s.x - 8, s.y - 8, s.w + 16, s.h + 16, 16, '#1d1e26', 'rgba(255,255,255,.15)'); c.fillStyle = '#0b0c10'; c.fillRect(s.x, s.y, s.w, s.h);
      tx(c, 'CHECK-IN', s.x + 14, s.y + 18, 10, '#fff', { f: EN, w: 800 }); tx(c, '사전 등록 QR을 비춰 주세요', s.x + s.w - 14, s.y + 18, 9, C.dim, { a: 'right' });
      var fx = s.x + 110, fy = s.y + 40, fs = 110;
      c.strokeStyle = '#fff'; c.lineWidth = 3;
      [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach(function (q) { var x = fx + q[0] * fs, y = fy + q[1] * fs; c.beginPath(); c.moveTo(x, y + q[3] * 18); c.lineTo(x, y); c.lineTo(x + q[2] * 18, y); c.stroke(); });
      var pin = eo((T - .2) / .8), px = s.x + s.w + 40 - pin * (s.w + 40 - fx - 18);
      c.save(); c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      box(c, px - 10, fy - 14, 94, 150, 14, '#2a2b33'); box(c, px - 4, fy - 8, 82, 138, 10, '#fff'); qr(c, px + 8, fy + 20, 58, 3);
      c.restore();
      if (T > 1 && T < 2.6) { var sy = fy + ((T - 1) / .8 % 1) * fs; c.fillStyle = rgba(C.g, .9); c.fillRect(fx + 4, sy, fs - 8, 2); glow(c, fx + fs / 2, sy, 50, C.g, .25); }
      if (T > 2.6) {
        var k = eo((T - 2.6) / .4); c.fillStyle = rgba('#06140c', .88 * k); c.fillRect(s.x, s.y, s.w, s.h);
        c.globalAlpha = k; c.fillStyle = C.g; c.beginPath(); c.arc(200, 92, 28 * k, 0, TAU); c.fill();
        c.strokeStyle = '#06140c'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(187, 92); c.lineTo(197, 102); c.lineTo(214, 82); c.stroke(); c.lineCap = 'butt';
        tx(c, '입장 확인되었습니다', 200, 146, 15, '#fff', { a: 'center' }); tx(c, '홍*동 님 · 사전 등록 · 3관', 200, 168, 10, '#b8f5d8', { a: 'center' }); c.globalAlpha = 1;
      }
    },
    queue: function (c, W, H, t) {
      bg(c, W, H, '#14141b', '#09090d');
      var s = tv(c, 8, 8, 384, 209), P = 3.2, n = 23 + Math.floor(t / P) % 20, k = (t % P), i;
      c.fillStyle = '#0b1530'; c.fillRect(s.x, s.y, 240, s.h);
      tx(c, '지금 상담 차례', s.x + 120, s.y + 34, 14, '#cfe0ff', { a: 'center' });
      var flip = eo(k / .5); c.save(); c.translate(s.x + 120, s.y + 98); c.scale(1, Math.max(.05, flip));
      tx(c, 'A-' + ('00' + n).slice(-3), 0, 0, 50, '#fff', { a: 'center', f: EN, w: 900 }); c.restore();
      if (k < 1.2 && Math.floor(k * 5) % 2 === 0) { c.strokeStyle = C.y; c.lineWidth = 3; c.strokeRect(s.x + 8, s.y + 8, 224, s.h - 16); }
      tx(c, '3번 상담석으로 와 주세요', s.x + 120, s.y + 150, 12, C.y, { a: 'center' });
      tx(c, '대기', s.x + 258, s.y + 24, 12, '#fff');
      for (i = 1; i <= 4; i++) { box(c, s.x + 254, s.y + 34 + i * 30 - 26, 112, 24, 6, 'rgba(255,255,255,.06)'); tx(c, 'A-' + ('00' + (n + i)).slice(-3), s.x + 264, s.y + 34 + i * 30 - 14, 12, '#ddd', { f: EN, w: 700 }); tx(c, i * 4 + '분', s.x + 358, s.y + 34 + i * 30 - 14, 10, C.dim, { a: 'right' }); }
      c.fillStyle = '#000'; c.fillRect(s.x, s.y + s.h - 22, s.w, 22);
      clip(c, s.x, s.y + s.h - 22, s.w, 22); tx(c, '상담 신청은 태블릿에서 · 평균 대기 시간 8분 · 경품 이벤트는 B 부스', s.x + s.w - ((t * 40) % 760), s.y + s.h - 11, 10, '#ccc'); c.restore();
    },
    signage: function (c, W, H, t) {
      bg(c, W, H, '#101117', '#07070a');
      var rows = ['메인 LED', 'TV 1', 'TV 2'], cols = [C.b, C.r, C.g, C.y, C.v, C.s], ph = 210, sp = 28, i, j;
      var clipsOf = function (r) { var a = [], x = 0, k = 0; while (x < 1200) { var w = 60 + hash(r * 17 + k) * 90; a.push([x, w, cols[(r + k) % 6]]); x += w + 3; k++; } return a; };
      for (i = 0; i < 3; i++) {
        var y = 90 + i * 40; tx(c, rows[i], 12, y + 14, 10, '#ddd');
        clip(c, 74, y, 316, 28); clipsOf(i).forEach(function (cp) { var x = 74 + cp[0] - (t * sp) % 600; box(c, x, y, cp[1], 28, 5, rgba(cp[2], .75)); tx(c, 'clip_' + Math.floor(cp[0]), x + 6, y + 14, 8, '#fff', { f: EN, w: 600 }); }); c.restore();
        var cur = '#333'; clipsOf(i).forEach(function (cp) { var x = 74 + cp[0] - (t * sp) % 600; if (x <= ph && x + cp[1] >= ph) cur = cp[2]; });
        box(c, 74 + i * 108, 14, 96, 54, 4, '#1c1c24'); c.fillStyle = cur; c.fillRect(78 + i * 108, 18, 88, 46); led(c, 78 + i * 108, 18, 88, 46);
        tx(c, rows[i], 122 + i * 108, 76, 8, C.dim, { a: 'center' });
      }
      for (j = 0; j < 8; j++) { var x2 = 74 + j * 50 - (t * sp) % 50; c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x2, 84, 1, 4); }
      c.fillStyle = C.r; c.fillRect(ph - 1, 82, 2, 132); c.beginPath(); c.moveTo(ph - 5, 82); c.lineTo(ph + 5, 82); c.lineTo(ph, 88); c.fill();
      var mm = Math.floor(t * 2) % 60; tx(c, '10:' + ('0' + mm).slice(-2), ph, 222 - 4, 9, C.r, { a: 'center', f: EN, w: 700 });
    },
    leaflet: function (c, W, H, t) {
      bg(c, W, H, '#14121c', '#08070c');
      qr(c, 40, 64, 76, 9); tx(c, 'QR로 열기', 78, 160, 11, '#fff', { a: 'center' });
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(130, 102); c.lineTo(178, 102); c.stroke(); c.setLineDash([]);
      var s = phone(c, 186, 6, 120, 214), off = ((t * 26) % 330);
      c.save(); rr(c, s.x, s.y, s.w, s.h, 12); c.clip(); c.fillStyle = '#fff'; c.fillRect(s.x, s.y, s.w, s.h);
      c.translate(0, -off);
      for (var rep = 0; rep < 2; rep++) {
        var y = s.y + rep * 330, g = c.createLinearGradient(s.x, y, s.x + s.w, y + 110); g.addColorStop(0, C.v); g.addColorStop(1, C.b);
        c.fillStyle = g; c.fillRect(s.x, y, s.w, 110);
        tx(c, '2026', s.x + 10, y + 56, 18, '#fff', { f: EN, w: 900 }); tx(c, 'BRAND EXPO', s.x + 10, y + 76, 10, '#fff', { f: EN, w: 700 }); tx(c, '5.20 – 5.23 · 코엑스', s.x + 10, y + 94, 8, 'rgba(255,255,255,.85)');
        ['행사 안내', '세션 일정', '부스 지도', '경품 이벤트'].forEach(function (n, j) { box(c, s.x + 8, y + 122 + j * 40, s.w - 16, 32, 6, '#f1f2f6'); tx(c, n, s.x + 18, y + 138 + j * 40, 9, '#222'); tx(c, '›', s.x + s.w - 18, y + 138 + j * 40, 12, '#999'); });
        box(c, s.x + 8, y + 290, s.w - 16, 28, 14, '#111'); tx(c, '사전 등록하기', s.x + s.w / 2, y + 304, 9, '#fff', { a: 'center' });
      }
      c.restore();
      tx(c, '앱 설치 없이', 318, 92, 11, '#fff'); tx(c, '바로 열려요', 318, 110, 11, '#fff'); tx(c, 'WEB · QR', 318, 132, 9, C.g, { f: EN, w: 600 });
    },
    dashboard: function (c, W, H, t) {
      bg(c, W, H, '#0b0d14', '#05060a');
      live(c, 14, 14, 'OPERATIONS', t); tx(c, '2026.05.21  14:' + ('0' + Math.floor(t) % 60).slice(-2), 386, 14, 9, C.dim, { a: 'right', f: EN, w: 600 });
      [['등록', 1284 + Math.floor(t * 3), C.b], ['참여', 862 + Math.floor(t * 2), C.g], ['상담', 147 + Math.floor(t / 2), C.y]].forEach(function (k, i) {
        var x = 14 + i * 126; box(c, x, 28, 118, 58, 10, '#141722'); tx(c, k[0], x + 12, 44, 10, C.dim);
        tx(c, k[1].toLocaleString('ko-KR'), x + 12, 68, 20, '#fff', { f: EN, w: 800 }); c.fillStyle = k[2]; c.fillRect(x + 12, 80, 40 + 50 * ((Math.sin(t + i) + 1) / 2), 2);
      });
      box(c, 14, 96, 236, 118, 10, '#141722'); tx(c, '시간대별 입장', 26, 110, 9, C.dim);
      var pts = []; for (var i = 0; i < 24; i++) pts.push([26 + i * 9.4, 200 - 70 * (.35 + .3 * Math.sin(i * .45 + 1) + .15 * Math.sin(i * 1.3 + t))]);
      c.strokeStyle = C.b; c.lineWidth = 2; c.beginPath(); pts.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke();
      box(c, 258, 96, 128, 118, 10, '#141722'); tx(c, '상담 분야', 270, 110, 9, C.dim);
      var vals = [.4, .25, .2, .15], a0 = -Math.PI / 2 + t * .1, colors = [C.b, C.g, C.y, C.r];
      vals.forEach(function (v, j) { c.strokeStyle = colors[j]; c.lineWidth = 14; c.beginPath(); c.arc(322, 162, 30, a0, a0 + v * TAU - .04); c.stroke(); a0 += v * TAU; });
      tx(c, '147', 322, 163, 12, '#fff', { a: 'center', f: EN, w: 800 });
    }
  };

  // ── 미리보기 창 ──
  var pv = document.createElement('div'); pv.className = 'pv'; pv.setAttribute('aria-hidden', 'true');
  pv.innerHTML = '<div class="pv-scr"><canvas width="800" height="450"></canvas></div><div class="pv-cap"><i></i><b></b><span>PREVIEW</span></div>';
  document.body.appendChild(pv);
  var cv = pv.querySelector('canvas'), cx = cv.getContext('2d'), cap = pv.querySelector('b'), W = 400, H = 225;
  var dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
  var hoverable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var cur = null, on = false, x = 0, y = 0, gx = 0, gy = 0, s = 0, raf = 0, t0 = 0, pinned = null;

  function place(mx, my) {
    var w = pv.offsetWidth, h = pv.offsetHeight, gap = 26, X = mx + gap, Y = my + gap;
    if (X + w > innerWidth - 12) X = mx - gap - w;
    if (Y + h > innerHeight - 12) Y = my - gap - h;
    gx = Math.max(12, Math.min(innerWidth - w - 12, X)); gy = Math.max(12, Math.min(innerHeight - h - 12, Y));
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var k = reduce ? 1 : .18; x += (gx - x) * k; y += (gy - y) * k; s += ((on ? 1 : 0) - s) * (reduce ? 1 : .2);
    pv.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (.92 + .08 * s).toFixed(3) + ')';
    pv.style.opacity = s.toFixed(3);
    if (cur && s > .01) {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      cx.save(); try { SCN[cur](cx, W, H, reduce ? 2.4 : (now - t0) / 1000 + .4); } catch (e) { } cx.restore();
    }
    if (!on && s < .01) { cancelAnimationFrame(raf); raf = 0; s = 0; pv.style.opacity = 0; }
  }
  function show(it, mx, my, jump) {
    var k = it.dataset.scene; if (!SCN[k]) return;
    if (cur !== k) { cur = k; t0 = performance.now(); }
    cap.textContent = it.querySelector('b').textContent; on = true;
    if (mx != null) place(mx, my);
    if (jump || s < .02) { x = gx; y = gy; }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function hide() { on = false; pinned = null; }

  if (hoverable) {
    items.forEach(function (it) {
      it.addEventListener('mouseenter', function (e) { show(it, e.clientX, e.clientY); });
      it.addEventListener('mousemove', function (e) { place(e.clientX, e.clientY); });
      it.addEventListener('mouseleave', hide);
    });
  } else {
    items.forEach(function (it) {
      it.addEventListener('click', function () {
        if (pinned === it) { hide(); return; }
        pinned = it; var r = it.getBoundingClientRect();
        show(it, null, null);
        var w = pv.offsetWidth, h = pv.offsetHeight;
        gx = (innerWidth - w) / 2; gy = r.top - h - 10 > 64 ? r.top - h - 10 : Math.min(innerHeight - h - 12, r.bottom + 10);
        x = gx; y = gy;
      });
    });
    window.addEventListener('scroll', function () { if (pinned) hide(); }, { passive: true });
    document.addEventListener('click', function (e) { if (pinned && !e.target.closest('.cat-it')) hide(); });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.cat-tabs [role="tab"]'), function (b) { b.addEventListener('click', hide); });
  var hint = document.createElement('p'); hint.className = 'cat-hint';
  hint.textContent = hoverable ? '카드에 마우스를 올리면 실제 화면 예시가 나옵니다' : '카드를 누르면 실제 화면 예시가 나옵니다';
  var panels = document.querySelector('.cat-panels'); if (panels) panels.insertBefore(hint, panels.firstChild);
})();
