// PREVIEW 체험 키오스크 — 룰렛 · OX 퀴즈 · 반응속도 챌린지
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement;
  var Q = new URLSearchParams(location.search);
  var APP = ['spin', 'quiz', 'react'].indexOf(Q.get('app')) > -1 ? Q.get('app') : 'spin';
  var EMBED = Q.get('embed') === '1';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;
  html.dataset.app = APP;
  if (EMBED) html.classList.add('embed');

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('pvk-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('pvk-' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  // ── 행사 이름 ──
  var title = Q.get('title') || store.get('title', '');
  $('#kTitle').textContent = title;

  // ── 소리: 짧은 신호음을 직접 만듭니다 ──
  var AC = null, muted = EMBED ? true : store.get('mute', false);
  function ctx() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f, d, type, vol, at) {
    if (muted) return; var a = ctx(); if (!a) return;
    var t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .12, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .03);
  }
  var SFX = {
    tick: function () { tone(1700, .04, 'square', .035); },
    tap: function () { tone(720, .09, 'triangle', .1); },
    good: function () { tone(660, .12, 'sine', .14); tone(990, .2, 'sine', .14, .08); },
    bad: function () { tone(196, .28, 'sawtooth', .07); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, .3, 'triangle', .12, i * .1); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, .3, 'triangle', .1, i * .14); }); },
    count: function () { tone(880, .12, 'sine', .13); },
    go: function () { tone(1320, .3, 'sine', .14); }
  };
  var soundBtn = $('#kSound');
  function drawSound() {
    soundBtn.innerHTML = muted
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 0 1 0 8M19.5 5.5a9 9 0 0 1 0 13"/></svg>';
    soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  }
  soundBtn.addEventListener('click', function () { muted = !muted; if (!EMBED) store.set('mute', muted); drawSound(); if (!muted) SFX.tap(); });
  drawSound();

  // ── 전체 화면 ──
  $('#kFull').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen(); else if (html.requestFullscreen) html.requestFullscreen().catch(function () {});
  });

  // ── 축하 효과 ──
  var cf = $('#confetti'), cfx = cf.getContext('2d'), bits = [], cfOn = false, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function cfSize() { cf.width = innerWidth * dpr; cf.height = innerHeight * dpr; }
  cfSize(); window.addEventListener('resize', cfSize);
  var CCOL = ['#ff3b5c', '#19e28d', '#3d7bff', '#ffb800', '#f5f5f8', '#a259ff'];
  function confetti(n) {
    if (reduce) return;
    var W = cf.width, H = cf.height;
    for (var i = 0; i < (n || 160); i++) {
      var side = i % 2 ? 1 : -1;
      bits.push({ x: W / 2 + side * W * .32, y: H * .55, vx: -side * rand(.004, .018) * W + rand(-.004, .004) * W, vy: -rand(.012, .03) * H,
        w: rand(6, 14) * dpr, h: rand(10, 22) * dpr, r: rand(0, TAU), vr: rand(-.3, .3), c: CCOL[i % CCOL.length], life: 0 });
    }
    if (!cfOn) { cfOn = true; requestAnimationFrame(cfLoop); }
  }
  function cfLoop() {
    var H = cf.height; cfx.clearRect(0, 0, cf.width, H);
    bits = bits.filter(function (b) { return b.y < H + 40 && b.life < 400; });
    bits.forEach(function (b) {
      b.life++; b.vy += H * .0006; b.vx *= .99; b.x += b.vx * .5; b.y += b.vy * .5; b.r += b.vr;
      cfx.save(); cfx.translate(b.x, b.y); cfx.rotate(b.r); cfx.scale(1, Math.cos(b.life * .2)); cfx.fillStyle = b.c; cfx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); cfx.restore();
    });
    if (bits.length) requestAnimationFrame(cfLoop); else cfOn = false;
  }

  // ── 아무도 없으면 처음 화면으로 ──
  var IDLE = 45000, idleT = null, apps = {};
  function poke() { clearTimeout(idleT); idleT = setTimeout(function () { if (!$('#settings').open) apps[APP].reset(); }, IDLE); }
  document.addEventListener('pointerdown', function () { ctx(); poke(); }, true);

  function show(id) { $$('.app[data-app="' + APP + '"] .scr').forEach(function (s) { s.classList.toggle('on', s.id === id); }); }

  // ═════════════ 럭키 룰렛 ═════════════
  var DEFAULT_PRIZES = '텀블러, 10, 20\n커피 쿠폰, 20, 50\n에코백, 14, 30\n한 번 더, 8\n스티커 세트, 22\n보조배터리, 4, 5\n키링, 14, 40\n다음 기회에, 18';
  function parsePrizes(txt) {
    return txt.split('\n').map(function (l) { return l.split(',').map(function (s) { return s.trim(); }); })
      .filter(function (p) { return p[0]; })
      .map(function (p) { return { name: p[0], w: Math.max(0, parseFloat(p[1]) || 1), stock: p[2] === undefined || p[2] === '' ? null : Math.max(0, parseInt(p[2], 10) || 0) }; })
      .slice(0, 12);
  }
  apps.spin = (function () {
    var wheel = $('#wheel'), box = $('#spinBox'), ptr = $('#spinPtr'), btn = $('#spinBtn'), att = $('#spinAttract');
    var res = $('#spinRes'), wx = wheel.getContext('2d');
    var prizes = [], rot = 0, spinning = false, seg = 1, bulbT = 0, mode = 'idle', S = 0, lastSeg = 0, resT = null;
    var PAL = ['#ff3b5c', '#3d7bff', '#19e28d', '#ffb800', '#a259ff', '#00b8d4'];
    var LIGHT = { '#19e28d': 1, '#ffb800': 1, '#00b8d4': 1 };
    function load() {
      prizes = parsePrizes(store.get('prizes', DEFAULT_PRIZES));
      var stock = store.get('stock', {});
      prizes.forEach(function (p) { if (p.stock !== null && stock[p.name] !== undefined) p.left = stock[p.name]; else p.left = p.stock; });
      seg = TAU / prizes.length;
    }
    function lose(p) { return /다음|꽝|아쉽/.test(p.name); }
    function size() {
      var r = box.getBoundingClientRect(); S = Math.round(Math.min(r.width, r.height) * dpr);
      wheel.width = wheel.height = S; draw();
    }
    function draw() {
      if (!S) return;
      var c = S / 2, R = c * .9, rim = c * .085;
      wx.clearRect(0, 0, S, S);
      // 바깥 테두리
      var rg = wx.createLinearGradient(0, 0, S, S); rg.addColorStop(0, '#2b2b36'); rg.addColorStop(.5, '#0c0c12'); rg.addColorStop(1, '#2b2b36');
      wx.beginPath(); wx.arc(c, c, R + rim, 0, TAU); wx.fillStyle = rg; wx.fill();
      // 칸
      prizes.forEach(function (p, i) {
        var a0 = rot + i * seg - Math.PI / 2, col = PAL[i % PAL.length];
        if (prizes.length % PAL.length === 1 && i === prizes.length - 1) col = PAL[1];
        wx.beginPath(); wx.moveTo(c, c); wx.arc(c, c, R, a0, a0 + seg); wx.closePath();
        var g = wx.createRadialGradient(c, c, R * .15, c, c, R); g.addColorStop(0, shade(col, .25)); g.addColorStop(1, col);
        wx.fillStyle = p.left === 0 ? '#2a2a33' : g; wx.fill();
        wx.lineWidth = S * .006; wx.strokeStyle = 'rgba(0,0,0,.45)'; wx.stroke();
        wx.save(); wx.translate(c, c); wx.rotate(a0 + seg / 2);
        var fs = Math.min(R * .1, R * 1.9 / Math.max(4, p.name.length) * .55);
        wx.font = '800 ' + fs + 'px Paperlogy, sans-serif'; wx.textAlign = 'right'; wx.textBaseline = 'middle';
        wx.fillStyle = p.left === 0 ? '#6c6c78' : (LIGHT[col] ? '#08080c' : '#fff');
        wx.fillText(p.left === 0 ? p.name + ' (소진)' : p.name, R * .9, 0); wx.restore();
      });
      // 유리 광택
      var gl = wx.createLinearGradient(0, c - R, 0, c + R); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(.45, 'rgba(255,255,255,0)');
      wx.beginPath(); wx.arc(c, c, R, 0, TAU); wx.fillStyle = gl; wx.fill();
      // 전구
      var N = 28;
      for (var k = 0; k < N; k++) {
        var a = k / N * TAU + rot * .0, on;
        if (mode === 'win') on = Math.floor(bulbT * 6) % 2 === 0;
        else if (mode === 'spin') on = (k + Math.floor(bulbT * 26)) % 3 === 0;
        else on = (k + Math.floor(bulbT * 4)) % 4 === 0;
        var bx = c + Math.cos(a) * (R + rim / 2), by = c + Math.sin(a) * (R + rim / 2), br = rim * .26;
        wx.beginPath(); wx.arc(bx, by, br, 0, TAU);
        wx.fillStyle = on ? '#fff6cc' : '#4a4436'; wx.fill();
        if (on) { wx.beginPath(); wx.arc(bx, by, br * 2.2, 0, TAU); wx.fillStyle = 'rgba(255,214,102,.22)'; wx.fill(); }
      }
      // 가운데
      var hr = R * .18, hg = wx.createRadialGradient(c - hr * .3, c - hr * .3, hr * .1, c, c, hr);
      hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#c9c9d4');
      wx.beginPath(); wx.arc(c, c, hr + S * .008, 0, TAU); wx.fillStyle = '#07070b'; wx.fill();
      wx.beginPath(); wx.arc(c, c, hr, 0, TAU); wx.fillStyle = hg; wx.fill();
      wx.fillStyle = '#07070b'; wx.font = '900 ' + hr * .42 + 'px Unbounded, sans-serif'; wx.textAlign = 'center'; wx.textBaseline = 'middle';
      wx.fillText('SPIN', c, c + hr * .03);
    }
    function shade(hex, k) {
      var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
      return 'rgb(' + Math.round(r + (255 - r) * k) + ',' + Math.round(g + (255 - g) * k) + ',' + Math.round(b + (255 - b) * k) + ')';
    }
    function pick() {
      var pool = prizes.map(function (p, i) { return { i: i, w: p.left === 0 ? 0 : p.w }; }).filter(function (x) { return x.w > 0; });
      if (!pool.length) return -1;
      var sum = pool.reduce(function (s, x) { return s + x.w; }, 0), r = Math.random() * sum;
      for (var j = 0; j < pool.length; j++) { r -= pool[j].w; if (r <= 0) return pool[j].i; }
      return pool[pool.length - 1].i;
    }
    function tickCheck() {
      var s = Math.floor(((-rot) % TAU + TAU) % TAU / seg);
      if (s !== lastSeg) { lastSeg = s; SFX.tick(); ptr.classList.remove('tick'); void ptr.offsetWidth; ptr.classList.add('tick'); }
    }
    function spin(power) {
      if (spinning) return;
      var i = pick();
      if (i < 0) { $('#spinHint').textContent = '준비된 경품이 모두 소진되었습니다'; return; }
      spinning = true; mode = 'spin'; btn.disabled = true; att.classList.add('off'); clearTimeout(resT);
      var cur = ((rot % TAU) + TAU) % TAU, target = ((-(i * seg + seg / 2) + rand(-.35, .35) * seg) % TAU + TAU) % TAU;
      var turns = Math.round(5 + (power || .5) * 4), delta = (target - cur + TAU) % TAU + turns * TAU;
      var from = rot, dur = reduce ? 50 : 4800 + (power || .5) * 1600, t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        rot = from + delta * e; tickCheck();
        if (k < 1) requestAnimationFrame(step); else done(i);
      })(t0);
    }
    function done(i) {
      spinning = false; var p = prizes[i];
      if (p.left !== null && p.left > 0 && !lose(p) && p.name !== '한 번 더') {
        p.left--; var st = store.get('stock', {}); st[p.name] = p.left; store.set('stock', st);
      }
      var bad = lose(p), again = p.name === '한 번 더';
      mode = bad ? 'idle' : 'win';
      $('#spinResK').textContent = bad ? 'SO CLOSE' : again ? 'ONE MORE' : 'CONGRATULATIONS';
      $('#spinResBig').textContent = bad ? '아쉬워요!' : again ? '한 번 더!' : p.name;
      $('#spinResS').textContent = bad ? '다음 기회에 꼭 만나요' : again ? '한 번 더 돌릴 수 있어요' : '당첨을 축하드립니다! 직원에게 화면을 보여 주세요';
      res.hidden = false;
      if (bad) SFX.lose(); else { SFX.win(); confetti(again ? 80 : 200); }
      resT = setTimeout(closeRes, 9000);
    }
    function closeRes() { res.hidden = true; mode = 'idle'; btn.disabled = false; draw(); }
    $('#spinResOk').addEventListener('click', function () { SFX.tap(); clearTimeout(resT); closeRes(); });
    btn.addEventListener('click', function () { SFX.tap(); spin(.6); });
    att.addEventListener('pointerdown', function () { att.classList.add('off'); SFX.tap(); });

    // 손가락으로 돌리기
    var drag = null;
    function ang(e) { var r = box.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); }
    box.addEventListener('pointerdown', function (e) {
      if (spinning || !res.hidden) return; att.classList.add('off');
      box.setPointerCapture(e.pointerId); drag = { a: ang(e), r: rot, t: performance.now(), v: 0, la: ang(e), lt: performance.now() };
    });
    box.addEventListener('pointermove', function (e) {
      if (!drag) return; var a = ang(e), now = performance.now(), d = a - drag.la;
      if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
      rot += d; drag.v = d / Math.max(1, now - drag.lt); drag.la = a; drag.lt = now; tickCheck(); draw();
    });
    box.addEventListener('pointerup', function () {
      if (!drag) return; var v = Math.abs(drag.v); drag = null;
      if (v > .004) spin(Math.min(1, v / .03));
    });

    function frame(ms) { requestAnimationFrame(frame); bulbT = ms / 1000; if (!document.hidden) draw(); }
    load(); size(); window.addEventListener('resize', size);
    if (document.fonts) document.fonts.ready.then(draw);
    requestAnimationFrame(frame);
    // 아무도 없을 때 천천히 돕니다
    (function idleRot() { if (!spinning && !drag && att && !att.classList.contains('off')) rot += .0025; requestAnimationFrame(idleRot); })();
    return {
      reset: function () { if (spinning) return; clearTimeout(resT); res.hidden = true; mode = 'idle'; btn.disabled = false; att.classList.remove('off'); $('#spinHint').innerHTML = '룰렛을 손가락으로 힘껏 돌리거나<br>아래 버튼을 눌러 주세요'; },
      reload: function () { load(); draw(); }
    };
  })();

  // ═════════════ OX 퀴즈 ═════════════
  var DEFAULT_QUIZ = [
    'P2.6 LED는 소자 사이 간격이 2.6mm라는 뜻이다. | O | 맞아요. 숫자가 작을수록 더 촘촘하고 또렷합니다.',
    'LED 화면에는 가로세로 비율이 달라도 아무 영상이나 꽉 맞는다. | X | 화면 비율에 맞춰 만들어야 잘리거나 늘어나지 않습니다.',
    '휘어지는 LED로 원기둥 모양 화면을 만들 수 있다. | O | 곡면 LED를 이어 기둥을 감쌀 수 있습니다.',
    'LED 화면을 천장에 매다는 설치를 리깅이라고 한다. | O | 트러스와 호이스트로 천장에 매답니다.',
    '터치 TV 프로그램은 회사 로고와 색으로 바꿀 수 없다. | X | 로고, 색, 문항, 사진 모두 행사에 맞춰 바꿉니다.'
  ].join('\n');
  function parseQuiz(t) {
    return t.split('\n').map(function (l) { return l.split('|').map(function (s) { return s.trim(); }); })
      .filter(function (q) { return q[0] && /^[OX]$/i.test(q[1] || ''); })
      .map(function (q) { return { q: q[0], a: q[1].toUpperCase(), e: q[2] || '' }; }).slice(0, 15);
  }
  apps.quiz = (function () {
    var QS = [], i = 0, score = 0, lock = false, t0 = 0, raf = 0, nextT = null, endT = null, LIMIT = 10;
    var ring = $('#qRing'), sec = $('#qSec'), btns = $$('.q-ans button'), exp = $('#qExp');
    function load() {
      QS = parseQuiz(store.get('quiz', DEFAULT_QUIZ));
      $('#qIntro').textContent = store.get('quizIntro', QS.length + '문제 모두 맞히면 기념품을 드려요!');
    }
    function dots() { $('#qDots').innerHTML = QS.map(function (_, k) { return '<i class="' + (k < i ? (QS[k].ok ? 'ok' : 'no') : k === i ? 'on' : '') + '"></i>'; }).join(''); }
    function ask() {
      if (i >= QS.length) return finish();
      lock = false; exp.hidden = true;
      btns.forEach(function (b) { b.className = b.dataset.a === 'O' ? 'q-o' : 'q-x'; b.disabled = false; });
      $('#qNum').textContent = 'Q' + (i + 1) + ' / ' + QS.length;
      $('#qQ').textContent = QS[i].q; dots();
      t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(timer);
    }
    function timer(now) {
      var left = Math.max(0, LIMIT - (now - t0) / 1000);
      ring.style.strokeDashoffset = 276.5 * (1 - left / LIMIT);
      $('.q-ring').classList.toggle('low', left < 3.5);
      var s = Math.ceil(left); if (sec.textContent !== String(s)) { sec.textContent = s; if (s <= 3 && s > 0) SFX.tick(); }
      if (left <= 0) return answer(null);
      raf = requestAnimationFrame(timer);
    }
    function answer(a) {
      if (lock) return; lock = true; cancelAnimationFrame(raf);
      var q = QS[i], ok = a === q.a; q.ok = ok; if (ok) score++;
      btns.forEach(function (b) {
        b.disabled = true;
        if (b.dataset.a === q.a) b.classList.add('right'); else if (b.dataset.a === a) b.classList.add('wrong'); else b.classList.add('dim');
      });
      $('#qExpK').textContent = a === null ? '시간 초과!' : ok ? '정답입니다!' : '아쉬워요, 정답은 ' + q.a;
      $('#qExpK').className = ok ? 'ok' : 'no';
      $('#qExpT').textContent = q.e; exp.hidden = false;
      if (ok) SFX.good(); else SFX.bad();
      i++; dots(); nextT = setTimeout(ask, reduce ? 600 : 2600);
    }
    function finish() {
      show('qResult');
      var n = 0, el = $('#qScore'); $('#qTotal').textContent = '/ ' + QS.length;
      (function up() { el.textContent = n; if (n < score) { n++; setTimeout(up, 160); } })();
      var perfect = score === QS.length;
      $('#qMsg').textContent = perfect ? '만점! 직원에게 화면을 보여 주고 기념품을 받아 가세요' : score >= QS.length - 1 ? '거의 다 맞혔어요! 다시 도전해 보세요' : '참여해 주셔서 감사합니다';
      if (perfect) { SFX.win(); confetti(220); } else SFX.good();
      endT = setTimeout(reset, 14000);
    }
    function start() { SFX.go(); clearTimeout(endT); i = 0; score = 0; QS.forEach(function (q) { delete q.ok; }); show('qPlay'); ask(); }
    function reset() { clearTimeout(nextT); clearTimeout(endT); cancelAnimationFrame(raf); show('qAttract'); }
    btns.forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); answer(b.dataset.a); }); });
    $('#qStart').addEventListener('click', start);
    $('#qAgain').addEventListener('click', function () { SFX.tap(); reset(); });
    load();
    return { reset: reset, reload: load };
  })();

  // ═════════════ 반응속도 챌린지 ═════════════
  apps.react = (function () {
    var grid = $('#rGrid'), cells = [], DUR = 20, playing = false, t0 = 0, pts = 0, combo = 0, lastHit = 0;
    var green = -1, red = -1, redT = 0, raf = 0, endT = null, mine = null;
    for (var k = 0; k < 16; k++) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (k + 1) + '번 칸'); grid.appendChild(b); cells.push(b); }
    function board() { return store.get('board', []); }
    function drawBoard(el, hi) {
      var bd = board();
      el.innerHTML = bd.length ? bd.map(function (r, idx) { return '<li class="' + (idx === hi ? 'me' : '') + '"><span>' + r.n.replace(/[^A-Z]/g, '') + '</span><b>' + (r.s | 0) + '</b></li>'; }).join('')
        : '<li><span>---</span><b>0</b></li>';
    }
    function free() { var f; do { f = Math.floor(Math.random() * 16); } while (f === green || f === red); return f; }
    function setG() { if (green > -1) cells[green].classList.remove('g'); green = free(); cells[green].classList.add('g'); }
    function setR() { if (red > -1) cells[red].classList.remove('r'); red = free(); cells[red].classList.add('r'); redT = performance.now(); }
    function clearR() { if (red > -1) cells[red].classList.remove('r'); red = -1; }
    function float(cell, txt, col) {
      var f = document.createElement('span'); f.className = 'r-float'; f.textContent = txt; f.style.color = col;
      f.style.left = (cell.offsetLeft + cell.offsetWidth / 2 - 20) + 'px'; f.style.top = (cell.offsetTop + 10) + 'px';
      grid.appendChild(f); setTimeout(function () { f.remove(); }, 700);
    }
    function hud() {
      $('#rScore').textContent = pts;
      var c = $('#rCombo'); c.textContent = combo >= 5 ? 'COMBO x2' : combo >= 3 ? combo + ' COMBO' : '';
      if (combo >= 3) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    }
    function loop(now) {
      var left = Math.max(0, DUR - (now - t0) / 1000);
      $('#rTime').textContent = left.toFixed(1); $('#rBar').style.transform = 'scaleX(' + left / DUR + ')';
      if (red > -1 && now - redT > 1300) clearR();
      if (red < 0 && Math.random() < .012) setR();
      if (left <= 0) return end();
      raf = requestAnimationFrame(loop);
    }
    grid.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('button'); if (!b || !playing) return; e.preventDefault();
      var i = cells.indexOf(b); b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 100);
      if (i === green) {
        var now = performance.now(); combo = now - lastHit < 900 ? combo + 1 : 1; lastHit = now;
        var add = combo >= 5 ? 2 : 1; pts += add; float(b, '+' + add, '#19e28d'); SFX.tap(); setG();
      } else if (i === red) {
        pts = Math.max(0, pts - 3); combo = 0; float(b, '-3', '#ff3b5c'); SFX.bad(); clearR();
        grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake');
      } else { combo = 0; }
      hud();
    });
    function countdown(n) {
      var c = $('#rCount');
      if (n === 0) { c.innerHTML = '<span>GO</span>'; SFX.go(); setTimeout(function () { c.innerHTML = ''; go(); }, 500); return; }
      c.innerHTML = '<span>' + n + '</span>'; SFX.count(); setTimeout(function () { countdown(n - 1); }, reduce ? 100 : 800);
    }
    function start() {
      clearTimeout(endT); pts = 0; combo = 0; hud(); clearR(); if (green > -1) cells[green].classList.remove('g'); green = -1;
      $('#rTime').textContent = DUR.toFixed(1); $('#rBar').style.transform = 'scaleX(1)';
      show('rPlay'); countdown(3);
    }
    function go() { playing = true; t0 = performance.now(); setG(); raf = requestAnimationFrame(loop); }
    function end() {
      playing = false; cancelAnimationFrame(raf); clearR(); if (green > -1) cells[green].classList.remove('g'); green = -1;
      $('#rFinal').textContent = pts; show('rResult');
      var bd = board(), rank = bd.filter(function (r) { return r.s >= pts; }).length;
      var name = $('#rName');
      if (pts > 0 && rank < 5) { name.hidden = false; mine = ['A', 'A', 'A']; slots(); SFX.win(); confetti(150); }
      else { name.hidden = true; SFX.good(); }
      drawBoard($('#rBoard2'), -1);
      endT = setTimeout(reset, 25000);
    }
    function slots() {
      var box = $('#rSlots'); box.innerHTML = '';
      mine.forEach(function (ch, idx) {
        var s = document.createElement('div'); s.className = 'r-slot';
        s.innerHTML = '<button type="button" aria-label="' + (idx + 1) + '번째 글자 앞으로">▲</button><b>' + ch + '</b><button type="button" aria-label="' + (idx + 1) + '번째 글자 뒤로">▼</button>';
        var bs = s.querySelectorAll('button');
        bs[0].addEventListener('click', function () { step(idx, -1); }); bs[1].addEventListener('click', function () { step(idx, 1); });
        box.appendChild(s);
      });
    }
    function step(idx, d) { var c = (mine[idx].charCodeAt(0) - 65 + d + 26) % 26; mine[idx] = String.fromCharCode(65 + c); SFX.tick(); slots(); }
    $('#rSave').addEventListener('click', function () {
      var bd = board(), entry = { n: mine.join(''), s: pts, t: Date.now() };
      bd.push(entry); bd.sort(function (a, b) { return b.s - a.s || a.t - b.t; }); bd = bd.slice(0, 5); store.set('board', bd);
      $('#rName').hidden = true; drawBoard($('#rBoard2'), bd.indexOf(entry)); SFX.good();
    });
    function reset() { playing = false; cancelAnimationFrame(raf); clearTimeout(endT); show('rAttract'); drawBoard($('#rBoard1'), -1); }
    $('#rStart').addEventListener('click', start);
    $('#rAgain').addEventListener('click', function () { SFX.tap(); reset(); });
    drawBoard($('#rBoard1'), -1);
    return { reset: reset, reload: function () { drawBoard($('#rBoard1'), -1); } };
  })();

  // ═════════════ 운영자 설정: 로고를 2초 동안 누르기 ═════════════
  var logo = $('#kLogo'), holdT = null, dlg = $('#settings');
  function openSettings() {
    logo.classList.remove('holding');
    $('#setTitle').value = store.get('title', '');
    $('#setPrizes').value = store.get('prizes', DEFAULT_PRIZES);
    var st = store.get('stock', {}), ps = parsePrizes($('#setPrizes').value);
    $('#setStock').textContent = '남은 수량: ' + ps.map(function (p) { return p.stock === null ? p.name + ' 무제한' : p.name + ' ' + (st[p.name] !== undefined ? st[p.name] : p.stock) + '/' + p.stock; }).join(' · ');
    $('#setQuiz').value = store.get('quiz', DEFAULT_QUIZ);
    $('#setQuizIntro').value = store.get('quizIntro', '');
    $('#setBoardN').textContent = store.get('board', []).length;
    if (dlg.showModal) dlg.showModal();
  }
  logo.addEventListener('pointerdown', function () { logo.classList.add('holding'); holdT = setTimeout(openSettings, 2000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { logo.addEventListener(ev, function () { clearTimeout(holdT); logo.classList.remove('holding'); }); });
  logo.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('#setCancel').addEventListener('click', function () { dlg.close(); });
  $('#setSave').addEventListener('click', function () {
    store.set('title', $('#setTitle').value.trim()); $('#kTitle').textContent = Q.get('title') || $('#setTitle').value.trim();
    if (APP === 'spin') { var ps = parsePrizes($('#setPrizes').value); if (ps.length >= 2) store.set('prizes', $('#setPrizes').value); }
    if (APP === 'quiz') { if (parseQuiz($('#setQuiz').value).length) store.set('quiz', $('#setQuiz').value); store.set('quizIntro', $('#setQuizIntro').value.trim() || undefined); }
    apps[APP].reload(); dlg.close();
  });
  $('#setReset').addEventListener('click', function () {
    if (!confirm(APP === 'react' ? '순위표를 모두 지울까요?' : '경품 남은 수량을 처음으로 되돌릴까요?')) return;
    if (APP === 'react') store.set('board', []); else store.set('stock', {});
    apps[APP].reload(); dlg.close();
  });

  poke();
})();
