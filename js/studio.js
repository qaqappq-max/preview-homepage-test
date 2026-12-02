// PREVIEW Content Studio
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  // ── LED 화면 렌더러: 낮은 해상도로 색을 계산해 키우고, 소자 사이 틈을 덮습니다 ──
  function Field(canvas, gen, opt) {
    this.c = canvas; this.gen = gen; this.opt = opt || {}; this.st = { rip: [], mx: -99, my: -99 };
    this.visible = false; this.size();
  }
  Field.prototype.size = function () {
    var w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var P = Math.max(3, Math.round((this.opt.cell || 8) * dpr));
    this.P = P; this.cols = Math.ceil(w * dpr / P); this.rows = Math.ceil(h * dpr / P);
    this.c.width = this.cols * P; this.c.height = this.rows * P;
    this.ctx = this.c.getContext('2d');
    this.low = document.createElement('canvas'); this.low.width = this.cols; this.low.height = this.rows;
    this.lx = this.low.getContext('2d'); this.img = this.lx.createImageData(this.cols, this.rows);
    var t = document.createElement('canvas'); t.width = t.height = P;
    var tc = t.getContext('2d'); tc.fillStyle = '#000'; tc.fillRect(0, 0, P, P);
    tc.globalCompositeOperation = 'destination-out'; tc.beginPath(); tc.arc(P / 2, P / 2, P * (this.opt.dot || .38), 0, TAU); tc.fill();
    this.dots = this.ctx.createPattern(t, 'repeat');
    if (this.opt.onSize) this.opt.onSize(this);
  };
  var px = [0, 0, 0];
  Field.prototype.draw = function (t) {
    if (!this.ctx) return;
    var d = this.img.data, i = 0, c = this.cols, r = this.rows, g = this.gen, st = this.st;
    if (this.opt.pre) this.opt.pre(this, t);
    for (var y = 0; y < r; y++) for (var x = 0; x < c; x++) {
      g(x, y, c, r, t, px, st);
      d[i++] = px[0]; d[i++] = px[1]; d[i++] = px[2]; d[i++] = 255;
    }
    this.lx.putImageData(this.img, 0, 0);
    var ctx = this.ctx; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.low, 0, 0, this.c.width, this.c.height);
    ctx.fillStyle = this.dots; ctx.fillRect(0, 0, this.c.width, this.c.height);
  };

  // 색 도구
  var mix = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  var R = [255, 59, 92], G = [25, 226, 141], B = [61, 123, 255], SKY = [0, 151, 224], DEEP = [8, 10, 40], WHITE = [255, 255, 255];
  var hash = function (x, y) { var s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
  function ramp(k, o) { // 남색 → 파랑 → 하늘 → 분홍
    var c = k < .35 ? mix(DEEP, B, k / .35) : k < .7 ? mix(B, SKY, (k - .35) / .35) : mix(SKY, R, (k - .7) / .3);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  }
  function ripples(x, y, t, st, o, scale) {
    for (var k = 0; k < st.rip.length; k++) {
      var p = st.rip[k], a = t - p.t; if (a > 2.2) continue;
      var dx = x - p.x, dy = y - p.y, e = Math.sqrt(dx * dx + dy * dy) - a * (scale || 22);
      var w = Math.exp(-e * e * .12) * (1 - a / 2.2);
      if (w > .01) { o[0] += p.c[0] * w; o[1] += p.c[1] * w; o[2] += p.c[2] * w; }
    }
    var md = (x - st.mx) * (x - st.mx) + (y - st.my) * (y - st.my);
    if (md < 30) { var q = 1 - md / 30; o[0] += 255 * q; o[1] += 255 * q; o[2] += 255 * q; }
  }

  var GEN = {
    flow: function (x, y, c, r, t, o, st) {
      var asp = c / r, u = x / c * 3.2 * asp, v = y / r * 3.2;
      var n = Math.sin(u + t * .55 + Math.sin(v * 1.3 - t * .4) * 1.7) + Math.sin(v * 1.6 - t * .5 + u * .5) + Math.sin((u + v) * .7 + t * .3);
      ramp(Math.min(1, Math.max(0, (n + 3) / 6)) * .95, o);
      var glint = hash(x, y + Math.floor(t * 3)); if (glint > .996) { o[0] = o[1] = o[2] = 255; }
      if (st.rip.length || st.mx > -50) ripples(x, y, t, st, o);
    },
    anamorphic: function (x, y, c, r, t, o) { // 터널: 화면 안으로 깊이 들어가는 착시
      var dx = x - c / 2, dy = (y - r / 2) * 1.25, d = Math.sqrt(dx * dx + dy * dy) + .001;
      var tu = 40 / d + t * 1.1, tv = Math.atan2(dy, dx) / Math.PI * 6 + t * .25;
      var ch = ((Math.floor(tu * 2) + Math.floor(tv * 2)) & 1);
      var sh = Math.min(1, d / (c * .55)), col = ch ? mix(B, SKY, .5 + .5 * Math.sin(tu)) : mix(DEEP, R, .6 + .4 * Math.sin(tv * 2));
      o[0] = col[0] * sh; o[1] = col[1] * sh; o[2] = col[2] * sh;
    },
    bars: function (x, y, c, r, t, o) { // RGB 막대가 대각선으로 지나갑니다
      var k = x + y * .7 - t * 26, band = ((Math.floor(k / 10) % 3) + 3) % 3, f = (k / 10) - Math.floor(k / 10);
      var col = band === 0 ? R : band === 1 ? G : B, v = Math.pow(1 - f, 2.2);
      var sweep = Math.exp(-Math.pow(((x - (t * 40) % (c * 2)) ), 2) * .002);
      o[0] = col[0] * v * .9 + 255 * sweep * .5; o[1] = col[1] * v * .9 + 255 * sweep * .5; o[2] = col[2] * v * .9 + 255 * sweep * .5;
    },
    rings: function (x, y, c, r, t, o) {
      var dx = x - c / 2, dy = y - r / 2, d = Math.sqrt(dx * dx + dy * dy);
      var v = .5 + .5 * Math.sin(d * .55 - t * 4.2), h = (d * 5 + t * 50) % 360 / 360;
      var col = h < .33 ? mix(R, G, h * 3) : h < .66 ? mix(G, B, (h - .33) * 3) : mix(B, R, (h - .66) * 3);
      var k = Math.pow(v, 3) * Math.max(0, 1 - d / (c * .62));
      o[0] = col[0] * k; o[1] = col[1] * k; o[2] = col[2] * k;
    },
    grid: function (x, y, c, r, t, o, st) { // 바닥 타일: 지나가는 점을 따라 불이 켜집니다
      var tx = Math.floor(x / 5), ty = Math.floor(y / 5);
      var px2 = (Math.sin(t * .7) * .4 + .5) * c / 5, py2 = (Math.sin(t * .9 + 1) * .35 + .5) * r / 5;
      var d = Math.sqrt((tx - px2) * (tx - px2) + (ty - py2) * (ty - py2));
      var v = Math.max(0, 1 - d / 4) + .5 * Math.max(0, Math.sin(d * 1.4 - t * 5)) * Math.max(0, 1 - d / 9);
      var edge = (x % 5 === 0 || y % 5 === 0) ? .25 : 1;
      var col = mix(B, G, Math.min(1, v)); o[0] = (10 + col[0] * v) * edge; o[1] = (12 + col[1] * v) * edge; o[2] = (24 + col[2] * v) * edge;
    },
    type: function (x, y, c, r, t, o, st) {
      var m = st.mask; if (!m) { o[0] = o[1] = o[2] = 0; return; }
      var row = Math.floor((y / r) * m.h), on = m.d[row * m.w + ((x + Math.floor(t * 14)) % m.w + m.w) % m.w];
      if (on) { var k = (x / c + t * .15) % 1; var col = k < .33 ? mix(R, G, k * 3) : k < .66 ? mix(G, B, (k - .33) * 3) : mix(B, R, (k - .66) * 3); o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; }
      else { var g = 6 + 10 * hash(x, y); o[0] = g; o[1] = g; o[2] = g + 6; }
    },
    gate: function (x, y, c, r, t, o) { // 입구: 어둠 속에서 소자 몇 개가 깜빡입니다
      var h = hash(x, y), tw = .5 + .5 * Math.sin(t * (1 + h * 2) + h * 40);
      var v = h > .985 ? tw : h > .94 ? tw * .18 : .02;
      var col = h > .993 ? R : h > .989 ? G : B;
      o[0] = col[0] * v; o[1] = col[1] * v; o[2] = col[2] * v;
    }
  };
  function textMask(text, rows) {
    rows = Math.max(1, Math.round(rows || 1));
    var cv = document.createElement('canvas').getContext('2d'), font = '900 ' + Math.round(rows * .72) + 'px Unbounded, "Arial Black", sans-serif';
    cv.font = font; var w = Math.ceil(cv.measureText(text).width);
    cv.canvas.width = w; cv.canvas.height = rows; cv.font = font; cv.textBaseline = 'middle'; cv.fillStyle = '#fff'; cv.fillText(text, 0, rows / 2 + 1);
    var d = cv.getImageData(0, 0, w, rows).data, out = new Uint8Array(w * rows);
    for (var i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    return { w: w, h: rows, d: out };
  }

  // ── 화면 목록과 그리기 ──
  var fields = [];
  function add(canvas, gen, opt) {
    var f = new Field(canvas, GEN[gen], opt);
    if (gen === 'type') { f.opt.onSize = function (ff) { if (ff.rows > 0) ff.st.mask = textMask('PREVIEW CONTENT STUDIO  ', ff.rows); }; if (f.rows) f.opt.onSize(f); }
    fields.push(f); return f;
  }
  var hero = add($('#heroField'), 'flow', { cell: 9 });
  var gateF = $('#gateField') ? add($('#gateField'), 'gate', { cell: 10 }) : null;
  $$('canvas[data-gen]').forEach(function (cv) { add(cv, cv.dataset.gen, { cell: cv.closest('.svc') ? 5 : 8 }); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var f = fields.filter(function (x) { return x.c === e.target; })[0]; if (f) f.visible = e.isIntersecting; }); }, { rootMargin: '100px' });
    fields.forEach(function (f) { io.observe(f.c); });
  } else fields.forEach(function (f) { f.visible = true; });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { fields.forEach(function (f) { f.size(); }); fitRender(); }, 150); });

  var last = 0;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (document.hidden || ms - last < 33) return;
    last = ms; var t = ms / 1000;
    for (var i = 0; i < fields.length; i++) if (fields[i].visible || fields[i] === hero && !html.classList.contains('entered')) fields[i].draw(t);
  }
  if (reduce) { setTimeout(function () { fields.forEach(function (f) { f.draw(4); }); }, 50); } else requestAnimationFrame(loop);

  // 첫 화면: 마우스가 지나가면 물결
  var heroEl = $('.st-hero'), lastRip = 0, rgb = [R, G, B], ri = 0;
  heroEl.addEventListener('pointermove', function (e) {
    var b = hero.c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * hero.cols, y = (e.clientY - b.top) / b.height * hero.rows, now = performance.now() / 1000;
    hero.st.mx = x; hero.st.my = y;
    if (now - lastRip > .09) { lastRip = now; hero.st.rip.push({ x: x, y: y, t: now, c: rgb[ri++ % 3] }); if (hero.st.rip.length > 18) hero.st.rip.shift(); }
  });
  heroEl.addEventListener('pointerleave', function () { hero.st.mx = hero.st.my = -99; });

  // ── 입구: 로고 액자 안으로 들어갑니다 ──
  var studio = $('#studio'), mark = $('#gateMark'), go = $('#gateGo');
  function inner() {
    var r = mark.getBoundingClientRect();
    return { l: r.left + r.width * .12, t: r.top + r.height * .17, r: r.right - r.width * .105, b: r.bottom - r.height * .19, box: r };
  }
  function clipTo(i) {
    var H = studio.scrollHeight, W = document.documentElement.clientWidth;
    studio.style.clipPath = 'inset(' + i.t + 'px ' + (W - i.r) + 'px ' + (H - i.b) + 'px ' + i.l + 'px round 4px)';
  }
  function entered() {
    html.classList.add('entered'); html.classList.remove('going');
    studio.style.clipPath = ''; studio.style.transition = '';
    try { sessionStorage.setItem('pv-studio-in', '1'); } catch (e) {}
    setTimeout(function () { heroEl.classList.add('in'); }, 60);
    if (gateF) gateF.visible = false;
    fields.forEach(function (f) { f.size(); });
  }
  if (html.classList.contains('entered')) {
    entered();
  } else {
    if (gateF) gateF.visible = true;
    // 처음에는 스튜디오를 완전히 숨겨 둡니다. 버튼을 누르는 순간 액자 안에서 열립니다.
    studio.style.clipPath = 'inset(50% 50% 50% 50%)';
    setTimeout(function () { go.focus({ preventScroll: true }); }, 1100);
    go.addEventListener('click', function () {
      if (reduce) { entered(); return; }
      var i = inner(), b = i.box, W = document.documentElement.clientWidth, H = window.innerHeight;
      var S = Math.max(W / (i.r - i.l), H / (i.b - i.t)) * 1.25;
      mark.style.animation = 'none'; mark.style.opacity = '1';
      mark.style.transformOrigin = ((i.l + i.r) / 2 - b.left) + 'px ' + ((i.t + i.b) / 2 - b.top) + 'px';
      mark.style.transition = 'transform 1.25s cubic-bezier(.75,0,.15,1), opacity .4s ease .95s';
      html.classList.add('going');
      studio.style.transition = 'none';
      clipTo(i);                       // 액자 안쪽 크기로 먼저 맞추고
      void studio.offsetWidth;
      studio.style.transition = 'clip-path 1.25s cubic-bezier(.75,0,.15,1)';
      requestAnimationFrame(function () {
        mark.style.transform = 'scale(' + S + ')'; mark.style.opacity = '0';
        studio.style.clipPath = 'inset(0px 0px ' + (studio.scrollHeight - H) + 'px 0px round 0px)';
      });
      setTimeout(entered, 1320);
    });
  }

  // ── 머리글 ──
  var hd = $('.st-hd');
  window.addEventListener('scroll', function () { hd.classList.toggle('solid', window.scrollY > 40); sayUpdate(); }, { passive: true });

  // ── 소개 문장: 스크롤할수록 단어가 켜집니다 ──
  var say = $('#sayText'), words = [];
  if (say) {
    var HOT = /화면|해상도|밝기|거리/;
    say.innerHTML = say.textContent.split(' ').map(function (w) { return '<span class="w' + (HOT.test(w) ? ' h' : '') + '">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join(' ');
    words = $$('.w', say);
  }
  function sayUpdate() {
    if (!words.length) return;
    var r = say.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.max(0, Math.min(1, (vh * .85 - r.top) / (r.height + vh * .35)));
    var n = Math.round(p * words.length);
    words.forEach(function (w, i) { var on = i < n; w.classList.toggle('on', on); w.classList.toggle('hot', on && w.classList.contains('h')); });
  }
  sayUpdate();

  // ── 등장 ──
  $$('.wk, .cat, .play, .proc li, .fit, .req, .st-head').forEach(function (el, i) { el.classList.add('rv'); el.style.setProperty('--i', i % 4); });
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(function (el) { ro.observe(el); });
  } else $$('.rv').forEach(function (el) { el.classList.add('in'); });

  // ── Pixel Fit ──
  var fitW = $('#fitW'), fitH = $('#fitH'), fitPx = 192, fitCv = $('#fitCanvas'), fitScreen = $('#fitScreen');
  var gcd = function (a, b) { return b ? gcd(b, a % b) : a; };
  function fitCalc() {
    var w = Math.max(.5, +fitW.value || .5), h = Math.max(.5, +fitH.value || .5);
    var cols = Math.round(w / .5), rows = Math.round(h / .5), g = gcd(cols, rows);
    return { w: w, h: h, cols: cols, rows: rows, rw: cols * fitPx, rh: rows * fitPx, ratio: (cols / g) + ' : ' + (rows / g) };
  }
  function fitRender() {
    if (!fitCv) return;
    var f = fitCalc();
    $('#fitRes').textContent = f.rw + ' × ' + f.rh + ' px';
    $('#fitRatio').textContent = f.ratio;
    $('#fitCab').textContent = f.cols + ' × ' + f.rows;
    var box = fitScreen.parentNode, bw = box.clientWidth * .86, bh = box.clientHeight * .78, k = Math.min(bw / f.cols, bh / f.rows);
    var sw = Math.round(f.cols * k), sh = Math.round(f.rows * k);
    fitScreen.style.width = sw + 'px'; fitScreen.style.height = sh + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2); fitCv.width = sw * dpr; fitCv.height = sh * dpr;
    var c = fitCv.getContext('2d'); c.scale(dpr, dpr);
    var bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    bars.forEach(function (col, i) { c.fillStyle = col; c.fillRect(i * sw / 7, 0, sw / 7 + 1, sh * .68); });
    var g2 = c.createLinearGradient(0, 0, sw, 0); g2.addColorStop(0, '#000'); g2.addColorStop(1, '#fff');
    c.fillStyle = g2; c.fillRect(0, sh * .68, sw, sh * .32);
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1;
    for (var x = 1; x < f.cols; x++) { c.beginPath(); c.moveTo(x * k + .5, 0); c.lineTo(x * k + .5, sh); c.stroke(); }
    for (var y = 1; y < f.rows; y++) { c.beginPath(); c.moveTo(0, y * k + .5); c.lineTo(sw, y * k + .5); c.stroke(); }
    var label = f.rw + ' × ' + f.rh, fs = Math.max(11, Math.min(28, sw / 12));
    c.font = '700 ' + fs + 'px Unbounded, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var tw = c.measureText(label).width + fs * 1.2;
    c.fillStyle = 'rgba(0,0,0,.82)'; c.fillRect(sw / 2 - tw / 2, sh * .34 - fs, tw, fs * 2);
    c.fillStyle = '#fff'; c.fillText(label, sw / 2, sh * .34);
  }
  if (fitCv) {
    [fitW, fitH].forEach(function (i) { i.addEventListener('input', fitRender); });
    $$('#fitPitch button').forEach(function (b) {
      b.addEventListener('click', function () {
        fitPx = +b.dataset.px; $$('#fitPitch button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); fitRender();
      });
    });
    document.fonts && document.fonts.ready.then(fitRender);
    fitRender();
    $('#fitAsk').addEventListener('click', function () {
      var f = fitCalc(), pitch = $('#fitPitch .on').textContent;
      $('#reqSize').value = f.w + ' × ' + f.h + ' m · ' + f.rw + ' × ' + f.rh + ' px (' + pitch + ')';
      $('#request').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  // ── 제작 의뢰: 메일로 보냅니다 ──
  var form = $('#reqForm');
  if (form) {
    var msg = $('.req-msg', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = ['company', 'name', 'tel'].filter(function (n) {
        var el = form.elements[n], miss = !el.value.trim(); el.closest('.req-f').classList.toggle('bad', miss); el.setAttribute('aria-invalid', miss); return miss;
      });
      if (bad.length) { msg.className = 'req-msg bad'; msg.textContent = '회사명, 담당자, 연락처를 적어 주세요.'; form.elements[bad[0]].focus(); return; }
      var f = form.elements, kinds = $$('input[name="kind"]:checked', form).map(function (i) { return i.value; }).join(', ');
      var body = ['회사명: ' + f.company.value, '담당자: ' + f.name.value, '연락처: ' + f.tel.value, '이메일: ' + f.mail.value,
        '필요한 콘텐츠: ' + (kinds || '-'), '행사명·일정: ' + f.event.value, 'LED 크기·해상도: ' + f.size.value,
        '영상 길이: ' + f.len.value, '참고 링크: ' + f.ref.value, '', f.body.value].join('\n');
      location.href = 'mailto:' + form.dataset.mailto + '?subject=' + encodeURIComponent('[콘텐츠 제작 의뢰] ' + f.company.value) + '&body=' + encodeURIComponent(body);
      msg.className = 'req-msg'; msg.textContent = '메일 프로그램을 열었습니다. 메일을 보내면 의뢰가 접수됩니다.';
    });
    $$('input', form).forEach(function (el) { el.addEventListener('input', function () { var p = el.closest('.req-f'); if (p) p.classList.remove('bad'); }); });
  }

  // ── 콘텐츠 분류 탭 ──
  var ctabs = $$('.cat-tabs [role="tab"]');
  function ctab(t, focus) {
    ctabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    if (focus) t.focus();
  }
  ctabs.forEach(function (t, i) {
    t.addEventListener('click', function () { ctab(t); });
    t.addEventListener('keydown', function (e) {
      var n = ctabs.length, k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); ctab(ctabs[(i + 1) % n], true); }
      if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); ctab(ctabs[(i - 1 + n) % n], true); }
    });
  });

  // ── 바로 해 보기 1: 럭키 룰렛 ──
  var wheel = $('#spinWheel');
  if (wheel) {
    var PRIZE = ['텀블러', '커피 쿠폰', '에코백', '한 번 더', '스티커', '보조배터리', '키링', '다음 기회에'];
    var COL = ['#ff3b5c', '#3d7bff', '#19e28d', '#f5c400', '#ff3b5c', '#3d7bff', '#19e28d', '#3a3a46'];
    var wc = wheel.getContext('2d'), rot = 0, spinning = false, seg = TAU / PRIZE.length;
    var drawWheel = function () {
      var W = wheel.width, cx = W / 2, R = W / 2 - 8;
      wc.clearRect(0, 0, W, W);
      PRIZE.forEach(function (p, i) {
        var a0 = rot + i * seg - Math.PI / 2;
        wc.beginPath(); wc.moveTo(cx, cx); wc.arc(cx, cx, R, a0, a0 + seg); wc.closePath();
        wc.fillStyle = COL[i]; wc.fill(); wc.strokeStyle = '#07070b'; wc.lineWidth = 4; wc.stroke();
        wc.save(); wc.translate(cx, cx); wc.rotate(a0 + seg / 2);
        wc.fillStyle = i === 3 ? '#07070b' : '#fff'; wc.font = '700 26px Paperlogy, sans-serif'; wc.textAlign = 'right'; wc.textBaseline = 'middle';
        wc.fillText(p, R - 22, 0); wc.restore();
      });
      wc.beginPath(); wc.arc(cx, cx, 46, 0, TAU); wc.fillStyle = '#07070b'; wc.fill();
      wc.lineWidth = 6; wc.strokeStyle = '#f3f3f6'; wc.stroke();
      wc.fillStyle = '#f3f3f6'; wc.font = '900 18px Unbounded, sans-serif'; wc.textAlign = 'center'; wc.textBaseline = 'middle'; wc.fillText('SPIN', cx, cx + 1);
    };
    var spinOut = $('#spinOut'), spinGo = $('#spinGo');
    spinGo.addEventListener('click', function () {
      if (spinning) return;
      spinning = true; spinGo.disabled = true; spinOut.textContent = '';
      var pick = Math.floor(Math.random() * PRIZE.length);
      var target = TAU * (5 + Math.floor(Math.random() * 3)) - (pick * seg + seg / 2) - (rot % TAU) + (Math.random() - .5) * seg * .6;
      var from = rot, dur = reduce ? 10 : 4200, t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        rot = from + target * e; drawWheel();
        if (k < 1) requestAnimationFrame(step);
        else { spinning = false; spinGo.disabled = false; spinOut.textContent = PRIZE[pick] === '다음 기회에' ? '아쉬워요, 다음 기회에!' : PRIZE[pick] === '한 번 더' ? '한 번 더 돌려 보세요!' : '당첨! ' + PRIZE[pick]; }
      })(t0);
    });
    if (document.fonts) document.fonts.ready.then(drawWheel); drawWheel();
  }

  // ── 바로 해 보기 2: OX 퀴즈 ──
  var quizQ = $('#quizQ');
  if (quizQ) {
    var QS = [
      ['P2.6 LED는 소자 사이 간격이 2.6mm라는 뜻이다.', 'O', '맞아요. 숫자가 작을수록 더 촘촘하고 또렷합니다.'],
      ['LED 화면에는 가로세로 비율이 달라도 아무 영상이나 꽉 맞는다.', 'X', '화면 비율에 맞춰 만들어야 잘리거나 늘어나지 않습니다.'],
      ['휘어지는 LED로 원기둥 모양 화면을 만들 수 있다.', 'O', '맞아요. 곡면 LED를 이어 기둥을 감쌀 수 있습니다.'],
      ['터치 TV 프로그램은 회사 로고와 색으로 바꿀 수 없다.', 'X', '로고, 색, 문항, 사진 모두 행사에 맞춰 바꿉니다.']
    ];
    var qi = 0, score = 0, lock = false, qN = $('#quizN'), qOut = $('#quizOut'), oxs = $$('.ox');
    var showQ = function () {
      oxs.forEach(function (b) { b.classList.remove('right', 'wrong'); b.disabled = false; });
      if (qi >= QS.length) {
        qN.textContent = 'RESULT'; quizQ.textContent = QS.length + '문제 중 ' + score + '문제 정답!';
        qOut.textContent = '다시 하려면 아무 버튼이나 누르세요'; return;
      }
      qN.textContent = 'Q' + (qi + 1) + ' / ' + QS.length; quizQ.textContent = QS[qi][0]; qOut.textContent = '';
    };
    oxs.forEach(function (b) {
      b.addEventListener('click', function () {
        if (lock) return;
        if (qi >= QS.length) { qi = 0; score = 0; showQ(); return; }
        var ok = b.dataset.a === QS[qi][1]; lock = true;
        b.classList.add(ok ? 'right' : 'wrong'); if (ok) score++;
        qOut.textContent = (ok ? '정답! ' : '아쉬워요. ') + QS[qi][2];
        setTimeout(function () { qi++; lock = false; showQ(); }, reduce ? 300 : 1700);
      });
    });
    showQ();
  }

  // ── 바로 해 보기 3: 반응속도 게임 ──
  var rgrid = $('#reactGrid');
  if (rgrid) {
    for (var ci = 0; ci < 9; ci++) { var cb = document.createElement('button'); cb.type = 'button'; cb.setAttribute('aria-label', (ci + 1) + '번 칸'); rgrid.appendChild(cb); }
    var cells = $$('button', rgrid), rScore = $('#reactScore'), rTime = $('#reactTime'), rOut = $('#reactOut'), rGo = $('#reactGo');
    var lit = -1, pts = 0, left = 0, timer = null, playing = false, best = 0;
    try { best = +localStorage.getItem('pv-react-best') || 0; } catch (e) {}
    if (best) rOut.textContent = '최고 기록 ' + best + '점';
    var light = function () {
      if (lit > -1) cells[lit].classList.remove('lit');
      var n; do { n = Math.floor(Math.random() * 9); } while (n === lit);
      lit = n; cells[lit].classList.add('lit');
    };
    var end = function () {
      playing = false; clearInterval(timer); if (lit > -1) cells[lit].classList.remove('lit'); lit = -1; rGo.disabled = false; rGo.textContent = '다시';
      if (pts > best) { best = pts; try { localStorage.setItem('pv-react-best', best); } catch (e) {} rOut.textContent = '새 기록! ' + pts + '점'; }
      else rOut.textContent = pts + '점 · 최고 기록 ' + best + '점';
    };
    rGo.addEventListener('click', function () {
      pts = 0; left = 15; playing = true; rGo.disabled = true; rScore.textContent = '0점'; rTime.textContent = '15초'; rOut.textContent = '불이 켜진 칸을 누르세요!';
      light();
      timer = setInterval(function () { left--; rTime.textContent = left + '초'; if (left <= 0) end(); }, 1000);
    });
    rgrid.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !playing) return;
      var i = cells.indexOf(b);
      if (i === lit) { pts++; rScore.textContent = pts + '점'; b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 120); light(); }
    });
  }

})();
