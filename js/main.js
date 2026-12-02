// PREVIEW 사이트 스크립트
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 1025px)');

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
      if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }

  // ── 머리글: 마우스를 올리면 하위 메뉴가 펼쳐집니다 ──
  var hd = $('#hd'), gnb = $('#gnb'), menuBtn = $('.hd-menu');
  if (hd && gnb) {
    gnb.addEventListener('mouseenter', function () { if (desktop.matches) hd.classList.add('open'); });
    hd.addEventListener('mouseleave', function () { hd.classList.remove('open'); });
    gnb.addEventListener('focusin', function () { if (desktop.matches) hd.classList.add('open'); });
    hd.addEventListener('focusout', function (e) { if (!hd.contains(e.relatedTarget)) hd.classList.remove('open'); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      hd.classList.remove('open');
      if (gnb.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
  }
  function setMenu(open) {
    gnb.classList.toggle('open', open);
    hd.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!gnb.classList.contains('open')); });
    $$('a', gnb).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    desktop.addEventListener('change', function () { setMenu(false); });
  }

  // ── 견적함: 여러 페이지에서 담은 장비를 견적 문의 양식으로 넘깁니다 ──
  var CART = 'preview-quote';
  function cart() { return store(CART) || []; }
  function renderCart() {
    var list = cart();
    $$('.cart-n').forEach(function (n) { n.hidden = !list.length; n.textContent = list.length; });
    $$('.cart-count').forEach(function (n) { n.textContent = list.length; });
    var bar = $('.cart-bar'); if (bar) bar.classList.toggle('show', list.length > 0);
    $$('[data-add]').forEach(function (b) {
      var on = list.indexOf(b.dataset.add) > -1, long = b.closest('.type-body, .prod-body');
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? (long ? '견적함에 담김' : '담김') : (long ? '견적함에 담기' : '담기');
    });
  }
  $$('[data-add]').forEach(function (b) {
    b.addEventListener('click', function () {
      var list = cart(), i = list.indexOf(b.dataset.add);
      if (i > -1) list.splice(i, 1); else list.push(b.dataset.add);
      store(CART, list); renderCart();
    });
  });
  renderCart();

  // ── 하위 페이지 탭: 보고 있는 구역을 표시합니다 ──
  var lnbLinks = $$('.lnb a[href^="#"]');
  if (lnbLinks.length && 'IntersectionObserver' in window) {
    var secs = lnbLinks.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
    var mark = function (id) { lnbLinks.forEach(function (a) { var on = a.getAttribute('href') === '#' + id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
    mark(secs[0].id);
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    secs.forEach(function (s) { spy.observe(s); });
  }

  // ── 메인 첫 화면: 배경 사진이 넘어가고, 표시기와 멈춤 버튼이 있습니다 ──
  var hero = $('.hero'), bgBox = $('.hero-bg');
  if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('in'); }); });
  if (bgBox) {
    var srcs = (bgBox.dataset.slides || '').split(/\s+/).filter(Boolean);
    var imgs = [], cur = -1, timer, started = false, paused = reduce;
    var dots = $('.hero-dots'), count = $('.hero-count'), pauseBtn = $('.hero-pause');
    var ready = function () { return imgs.filter(Boolean); };
    var show = function (i) {
      var list = ready(); if (!list.length) return;
      if (cur > -1 && list[cur]) list[cur].classList.remove('on');
      cur = (i + list.length) % list.length;
      list[cur].classList.add('on');
      $$('button', dots).forEach(function (d, k) {
        d.classList.toggle('on', k === cur); d.setAttribute('aria-current', k === cur ? 'true' : 'false');
        var bar = $('i', d); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
      if (count) count.textContent = (cur + 1) + ' / ' + list.length;
      clearTimeout(timer);
      if (!paused && list.length > 1) timer = setTimeout(function () { show(cur + 1); }, 6000);
    };
    var buildDots = function () {
      if (!dots) return;
      dots.innerHTML = '';
      ready().forEach(function (_, k) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-label', (k + 1) + '번째 사진 보기'); b.innerHTML = '<i></i>';
        b.addEventListener('click', function () { show(k); });
        dots.appendChild(b);
      });
    };
    srcs.forEach(function (src, i) {
      var im = new Image();
      im.alt = ''; im.decoding = 'async';
      im.onload = function () {
        imgs[i] = im; bgBox.appendChild(im); buildDots();
        if (!started && (i === 0 || imgs[0] === null)) { started = true; show(0); } else if (started) show(cur);
      };
      im.onerror = function () { imgs[i] = null; if (!started && i === 0 && ready().length) { started = true; buildDots(); show(0); } };
      im.src = src;
    });
    if (pauseBtn) {
      var setPause = function (v) {
        paused = v; dots && dots.classList.toggle('paused', v);
        pauseBtn.setAttribute('aria-pressed', v);
        pauseBtn.setAttribute('aria-label', v ? '배경 사진 다시 넘기기' : '배경 사진 멈춤');
        pauseBtn.innerHTML = v ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z"/></svg>'
                               : '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1" width="3" height="10"/><rect x="7" y="1" width="3" height="10"/></svg>';
        clearTimeout(timer); if (!v) show(cur);
      };
      pauseBtn.addEventListener('click', function () { setPause(!paused); });
      if (reduce) setPause(true);
    }
  }

  // ── 스크롤에 따라 움직이는 것들 (진행 막대, 머리글, 맨 위로, 배경 시차, 연혁 선, LED 가로 넘김, 진행 절차) ──
  var bar = $('.progress i'), topBtn = $('.q-top'), lineup = $('#lineup'), flow = $('#flow'), since = $('#sinceLine');
  var track = lineup && $('.lineup-track', lineup), pinMQ = window.matchMedia('(min-width: 1025px)');
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var lineupSize = function () {
    if (!lineup) return;
    if (!pinMQ.matches || reduce) { lineup.style.height = ''; track.style.transform = ''; return; }
    var extra = Math.max(0, track.scrollWidth - window.innerWidth + 40);
    lineup.style.height = (window.innerHeight + extra) + 'px';
  };
  var ticking = false;
  var onScroll = function () {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight, max = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (hd) hd.classList.toggle('scrolled', y > 10);
    if (topBtn) topBtn.classList.toggle('show', y > vh * 0.8);
    if (bgBox && !reduce && y < vh * 1.2) bgBox.style.transform = 'translate3d(0,' + (y * 0.28) + 'px,0) scale(1.06)';
    if (since) { var r0 = since.getBoundingClientRect(); since.style.setProperty('--p', clamp((vh * 0.9 - r0.top) / (vh * 0.5)).toFixed(3)); }
    if (lineup && pinMQ.matches && !reduce) {
      var hh = hd ? hd.offsetHeight : 0, r = lineup.getBoundingClientRect();
      var extra = Math.max(0, track.scrollWidth - window.innerWidth + 40);
      var prog = extra > 0 ? clamp((hh - r.top) / (extra + hh)) : 0;
      track.style.transform = 'translate3d(' + (-extra * prog) + 'px,0,0)';
      var cards = $$('.lu', track).length, n = Math.min(cards, Math.floor(prog * cards) + 1);
      $('.lineup-n', lineup).textContent = n + ' / ' + cards;
      $('.lineup-bar', lineup).style.setProperty('--p', Math.max(1 / cards, prog).toFixed(3));
    }
    if (flow) {
      var rf = flow.getBoundingClientRect(), pf = clamp((vh * 0.8 - rf.top) / (rf.height + vh * 0.25));
      flow.style.setProperty('--p', pf.toFixed(3));
      $$('.steps li', flow).forEach(function (li, i, all) { li.classList.toggle('on', pf >= i / all.length + 0.02 || pf > 0.98); });
    }
  };
  var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { lineupSize(); req(); });
  window.addEventListener('load', function () { lineupSize(); req(); });
  lineupSize(); onScroll();
  if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  // ── 보이는 순간 올라오기, 숫자 세기 ──
  var countUp = function (el) {
    var to = +el.dataset.to, t0 = null, dur = 1400;
    if (reduce) { el.textContent = to; return; }
    var step = function (t) {
      if (t0 === null) t0 = t;
      var k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = '0'; requestAnimationFrame(step);
  };
  var rvs = $$('[data-rv]'), counts = $$('.count[data-to]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('rv-in');
        $$('.count[data-to]', e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('rv-in'); });
  }

  // ── LED 크기 계산기 (500 × 500 mm 캐비닛 기준) ──
  var calc = $('.calc');
  if (calc) {
    var CAB = 0.5, st = { w: 4.5, h: 2.5, p: 2.604, px: 192 };
    var scr = $('#calcScreen'), person = $('.calc-person'), view = $('.calc-view');
    var fmt = function (n) { return (Math.round(n * 10) / 10).toString(); };
    var render = function () {
      var cols = Math.round(st.w / CAB), rows = Math.round(st.h / CAB);
      var inch = Math.sqrt(st.w * st.w + st.h * st.h) / 0.0254;
      $('#calcW').textContent = fmt(st.w);
      $('#calcH').textContent = fmt(st.h);
      $('#rSize').textContent = fmt(st.w) + ' × ' + fmt(st.h) + ' m';
      $('#rInch').textContent = '약 ' + Math.round(inch) + '인치';
      $('#rCab').textContent = cols + ' × ' + rows + ' = ' + cols * rows + '장';
      $('#rRes').textContent = cols * st.px + ' × ' + rows * st.px;
      $('#rDist').textContent = '약 ' + fmt(st.p) + ' m 이상';
      var k = Math.min((view.clientWidth - 60) / st.w, (view.clientHeight - 24) / Math.max(st.h, 1.9), 110);
      scr.style.width = st.w * k + 'px';
      scr.style.height = st.h * k + 'px';
      scr.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
      scr.style.gap = k * CAB > 8 ? '1px' : '0';
      var need = cols * rows;
      if (scr.children.length !== need) {
        var s = ''; for (var i = 0; i < need; i++) s += '<i></i>';
        scr.innerHTML = s;
      }
      person.style.height = Math.max(0, 1.7 * k - 18) + 'px';
      $$('#calcPreset button').forEach(function (b) {
        b.classList.toggle('on', +b.dataset.w === st.w && +b.dataset.h === st.h);
        b.setAttribute('aria-pressed', b.classList.contains('on'));
      });
      $$('#calcPitch button').forEach(function (b) { b.setAttribute('aria-pressed', b.classList.contains('on')); });
    };
    $$('#calcPreset button').forEach(function (b) {
      b.addEventListener('click', function () { st.w = +b.dataset.w; st.h = +b.dataset.h; render(); });
    });
    $$('#calcPitch button').forEach(function (b) {
      b.addEventListener('click', function () {
        st.p = +b.dataset.p; st.px = +b.dataset.px;
        $$('#calcPitch button').forEach(function (x) { x.classList.toggle('on', x === b); });
        render();
      });
    });
    $$('.step button', calc).forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.dataset.k, max = key === 'w' ? 20 : 10;
        st[key] = Math.min(max, Math.max(0.5, st[key] + +b.dataset.d));
        render();
      });
    });
    window.addEventListener('resize', render);
    render();
    $('#calcAsk').addEventListener('click', function () {
      store('preview-led-size', $('#rSize').textContent + ' (' + $('#rInch').textContent + '), ' +
        $('#calcPitch .on').firstChild.textContent + ', 캐비닛 ' + $('#rCab').textContent.split('= ')[1]);
    });
  }

  // ── 시공사례: 분류, 찾기, 더 보기, 사진 보기 창 ──
  var worksEl = $('#works');
  if (worksEl) {
    var PAGE = 16, shown = PAGE, cat = 'all', q = '', partner = '';
    var items = $$('.work', worksEl), fBtns = $$('.filter button'), more = $('#worksMore'), qIn = $('#worksQ');
    var countEl = $('.works-count'), emptyEl = $('.works-empty');
    var CAT = { all: '전체', led: 'LED 부스', event: '행사·컨퍼런스', tv: 'TV·디스플레이' };
    var apply = function () {
      var match = items.filter(function (li) {
        var ok = (cat === 'all' || li.dataset.cat.split(' ').indexOf(cat) > -1) && (!q || li.dataset.q.indexOf(q) > -1) && (!partner || li.dataset.partner === partner);
        li.classList.toggle('is-hidden', !ok);
        return ok;
      });
      match.forEach(function (li, i) { li.classList.toggle('is-more', i >= shown); });
      more.parentElement.hidden = match.length <= shown;
      emptyEl.hidden = match.length > 0;
      countEl.textContent = (partner ? partner + ' · ' : '') + CAT[cat] + ' ' + match.length + '건' + (q ? ' (“' + qIn.value.trim() + '” 검색)' : '');
    };
    fBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.dataset.f; shown = PAGE;
        fBtns.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        apply();
      });
    });
    if (qIn) qIn.addEventListener('input', function () { q = qIn.value.trim().toLowerCase(); shown = PAGE; apply(); });
    if (more) more.addEventListener('click', function () { shown += PAGE; apply(); });
    var pSel = $('#worksP');
    if (pSel) pSel.addEventListener('change', function () { partner = pSel.value; shown = PAGE; apply(); });
    var qc = new URLSearchParams(location.search).get('cat');
    if (CAT[qc]) { var fb = $('.filter button[data-f="' + qc + '"]'); if (fb) fb.click(); } else apply();

    // 사진 보기 창
    var data = {}, lb = $('#lb');
    try { JSON.parse($('#worksData').textContent).forEach(function (w) { data[w.n] = w; }); } catch (err) {}
    var cur = null, idx = 0, lastFocus = null;
    var draw = function () {
      var w = cur, src = w.imgs[idx];
      $('.lb-img', lb).src = src;
      $('.lb-img', lb).alt = w.event + ' ' + w.client + ' 사진 ' + (idx + 1);
      $('.lb-count', lb).textContent = (idx + 1) + ' / ' + w.imgs.length;
      $$('.lb-thumbs button', lb).forEach(function (t, k) { t.classList.toggle('on', k === idx); t.setAttribute('aria-current', k === idx); });
      var one = w.imgs.length < 2;
      $('.lb-prev', lb).hidden = one; $('.lb-next', lb).hidden = one;
    };
    var openW = function (n, from) {
      var w = data[n]; if (!w || !lb.showModal) return false;
      cur = w; idx = 0; lastFocus = from || document.activeElement;
      $('.lb-cat', lb).textContent = (w.cats || []).map(function (c) { return CAT[c]; }).join(' · ');
      $('.lb-title', lb).textContent = w.event;
      $('.lb-meta', lb).textContent = [w.client, w.place].filter(Boolean).join(', ');
      $('.lb-partner', lb).textContent = w.partner ? '부스 디자인 ' + w.partner : '';
      var th = $('.lb-thumbs', lb); th.innerHTML = '';
      w.imgs.forEach(function (src, k) {
        var b = document.createElement('button'), im = document.createElement('img');
        b.type = 'button'; b.setAttribute('aria-label', (k + 1) + '번째 사진');
        im.src = src; im.alt = ''; im.loading = 'lazy'; b.appendChild(im);
        b.addEventListener('click', function () { idx = k; draw(); });
        th.appendChild(b);
      });
      draw();
      if (!lb.open) lb.showModal();
      history.replaceState(null, '', '#w' + (n < 10 ? '0' : '') + n);
      return true;
    };
    var step = function (d) { if (!cur) return; idx = (idx + d + cur.imgs.length) % cur.imgs.length; draw(); };
    $$('.work-a', worksEl).forEach(function (a) {
      a.addEventListener('click', function (ev) { if (openW(+a.dataset.n, a)) ev.preventDefault(); });
    });
    $('.lb-prev', lb).addEventListener('click', function () { step(-1); });
    $('.lb-next', lb).addEventListener('click', function () { step(1); });
    $('.lb-close', lb).addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (ev) { if (ev.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') step(-1); if (ev.key === 'ArrowRight') step(1); });
    lb.addEventListener('close', function () {
      cur = null; history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
    var fromHash = function () { var hm = location.hash.match(/^#w(\d+)$/); if (hm) openW(+hm[1]); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  // ── 견적 문의 양식 ──
  var form = $('#quote');
  if (form) {
    var msg = $('.form-msg', form), body = form.elements.body;
    var GROUP = function (item) {
      if (/^(TV|터치|스탠바이미)/.test(item)) return 'TV';
      if (/^멀티비전/.test(item)) return '멀티비전';
      if (/^모니터/.test(item)) return '27인치 모니터';
      if (/^아이패드/.test(item)) return '아이패드';
      if (/^갤럭시탭/.test(item)) return '갤럭시탭';
      if (/PC|노트북/.test(item)) return 'PC';
      if (/^(스파이더|알파|엔본)/.test(item)) return '평면 LED';
      if (/^FC/.test(item)) return 'FC LED';
      return item;
    };
    // 다른 페이지에서 담아 온 장비와 LED 크기를 미리 채웁니다
    var picked = cart(), size = store('preview-led-size'), lines = [];
    picked.forEach(function (item) {
      var box = $('input[name="need"][value="' + GROUP(item) + '"]', form);
      if (box) box.checked = true;
    });
    if (picked.length) lines.push('[견적함] ' + picked.join(', '));
    if (size) {
      lines.push('[LED 크기] ' + size);
      var flat = $('input[name="need"][value="평면 LED"]', form); if (flat) flat.checked = true;
    }
    if (lines.length && !body.value) body.value = lines.join('\n') + '\n\n';

    $$('input, textarea', form).forEach(function (el) {
      el.addEventListener('input', function () { var f = el.closest('.field'); if (f) f.classList.remove('bad'); });
    });
    form.agree.addEventListener('change', function () { $('#agreeBox').classList.remove('bad'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      ['company', 'name', 'tel'].forEach(function (n) {
        var el = form.elements[n], f = el.closest('.field'), miss = !el.value.trim();
        f.classList.toggle('bad', miss);
        el.setAttribute('aria-invalid', miss);
        if (miss) bad.push(el);
      });
      var agreeBad = !form.agree.checked;
      $('#agreeBox').classList.toggle('bad', agreeBad);
      if (bad.length || agreeBad) {
        msg.className = 'form-msg bad';
        msg.textContent = agreeBad && !bad.length ? '개인정보 수집과 이용에 동의해 주세요.' : '빨간색으로 표시한 칸을 채워 주세요.';
        (bad[0] || form.agree).focus();
        return;
      }
      var to = form.dataset.mailto;
      if (!to) {
        msg.className = 'form-msg';
        msg.textContent = '온라인 접수를 준비하고 있습니다. preview@pvw.co.kr 로 메일 주세요.';
        return;
      }
      var f = form.elements;
      var needs = $$('input[name="need"]:checked', form).map(function (i) { return i.value; }).join(', ');
      var text = [
        '회사명: ' + f.company.value, '담당자: ' + f.name.value, '연락처: ' + f.tel.value, '이메일: ' + f.mail.value,
        '행사명: ' + f.event.value, '전시장: ' + f.venue.value, '행사 기간: ' + f.from.value + ' ~ ' + f.to.value,
        '필요한 장비: ' + (needs || '-'), '', f.body.value
      ].join('\n');
      location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('[견적 문의] ' + f.company.value) + '&body=' + encodeURIComponent(text);
      msg.className = 'form-msg';
      msg.textContent = '메일 프로그램을 열었습니다. 메일을 보내면 접수됩니다.';
    });
  }

  // ── 인재채용: 공고 목록과 상세 ──
  var jobsData = $('#jobsData'), jobsUl = $('#jobs-ul');
  if (jobsData && jobsUl) {
    var JOBS = [];
    try { JOBS = JSON.parse(jobsData.textContent).filter(function (j) { return j.open !== false; }); } catch (err) {}
    // 따옴표까지 바꿔서 속성값(value="...")에 넣어도 안전합니다
    var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
    var mailto = function (j) {
      var mail = (document.querySelector('.cr-mail b') || {}).textContent || 'preview@pvw.co.kr';
      return 'mailto:' + mail + '?subject=' + encodeURIComponent('[지원] ' + (j ? j.title : '') + ' / 이름');
    };
    var tags = function (j) {
      return '<span class="on">' + esc(j.career) + '</span><span>' + esc(j.type) + '</span><span>' + esc(j.team) + '</span><span>' + esc(j.deadline) + '</span>';
    };
    jobsUl.innerHTML = JOBS.map(function (j) {
      return '<li><button type="button" class="job-a" data-id="' + esc(j.id) + '"><b>' + esc(j.title) + '</b>' +
        '<span class="job-sum">' + esc(j.summary) + '</span><span class="job-tags">' + tags(j) + '</span><span class="job-go">자세히 보기</span></button></li>';
    }).join('');
    $('.jobs-empty').hidden = JOBS.length > 0;
    var list = $('#jobList'), view = $('#jobView');
    var li = function (xs) { return '<ul>' + (xs || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
    var showJob = function (id, scroll) {
      var j = JOBS.filter(function (x) { return x.id === id; })[0];
      if (!j) { list.hidden = false; view.hidden = true; return; }
      view.innerHTML = '<button type="button" class="job-back">← 채용공고 목록</button>' +
        '<header class="job-head"><div class="job-tags">' + tags(j) + '</div><h2>' + esc(j.title) + '</h2><p>' + esc(j.summary) + '</p></header>' +
        '<div class="job-body"><div>' +
          '<section><h3>이런 일을 합니다</h3>' + li(j.tasks) + '</section>' +
          '<section><h3>이런 분을 찾습니다</h3>' + li(j.require) + '</section>' +
          (j.prefer && j.prefer.length ? '<section><h3>이런 분이면 더 좋습니다</h3>' + li(j.prefer) + '</section>' : '') +
          '<section><h3>지원 방법</h3><ul><li>이력서(자유 양식)를 이메일로 보내 주세요.</li><li>메일 제목: [지원] ' + esc(j.title) + ' / 이름</li><li>서류 확인 후 면접 일정을 개별로 안내드립니다.</li></ul></section>' +
        '</div><aside class="job-side"><dl class="info">' +
          '<div><dt>팀</dt><dd>' + esc(j.team) + '</dd></div><div><dt>경력</dt><dd>' + esc(j.career) + '</dd></div>' +
          '<div><dt>고용 형태</dt><dd>' + esc(j.type) + '</dd></div><div><dt>근무지</dt><dd>' + esc(j.place) + '</dd></div>' +
          '<div><dt>마감</dt><dd>' + esc(j.deadline) + '</dd></div></dl>' +
          '<a class="btn btn-primary" href="' + mailto(j) + '">이메일로 지원하기</a></aside></div>';
      list.hidden = true; view.hidden = false;
      $('.job-back', view).addEventListener('click', function () { history.pushState(null, '', 'careers.html#jobs'); showJob(null, true); });
      if (scroll) $('#jobs').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    };
    jobsUl.addEventListener('click', function (e) {
      var b = e.target.closest('.job-a'); if (!b) return;
      history.pushState(null, '', 'careers.html#job=' + b.dataset.id); showJob(b.dataset.id, true);
    });
    var fromHash = function () { var m = location.hash.match(/^#job=(.+)$/); showJob(m ? decodeURIComponent(m[1]) : null, !!m); };
    window.addEventListener('popstate', fromHash);
    fromHash();
  }

  // ── 관리자 모드: 관리 서버(admin_server.py)로 열었을 때만 켜집니다 ──
  if (location.protocol.indexOf('http') === 0) {
    fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (me) {
      if (!me || !me.admin) return;
      document.documentElement.classList.add('is-admin');
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/admin.css'; document.head.appendChild(css);
      $$('.hd-admin').forEach(function (a) { a.classList.add('on'); var s = $('span', a); if (s) s.textContent = '관리자 모드'; a.setAttribute('aria-label', '관리자 페이지'); });
      var works = $('#works');
      if (!works) return;
      var CATS = [['led', 'LED 부스'], ['event', '행사·컨퍼런스'], ['tv', 'TV·디스플레이']];
      var pop = document.createElement('div');
      pop.className = 'adm-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '사례 분류');
      document.body.appendChild(pop);
      var cur = null;
      var close = function () { pop.hidden = true; cur = null; };
      var place = function (a) {
        var r = a.getBoundingClientRect(), w = 240;
        var left = r.right + 12 + w < window.innerWidth ? r.right + 12 : Math.max(12, r.left - w - 12);
        pop.style.left = (left + window.scrollX) + 'px';
        pop.style.top = (r.top + window.scrollY) + 'px';
      };
      var label = function (li) {
        var cs = li.dataset.cat.split(' ').filter(Boolean);
        $('.work-cat', li).textContent = cs.map(function (c) { return CATS.filter(function (x) { return x[0] === c; })[0][1]; }).join(' · ') || '분류 없음';
      };
      works.addEventListener('click', function (e) {
        var a = e.target.closest('.work-a'); if (!a) return;
        e.preventDefault(); e.stopImmediatePropagation();
        var li = a.closest('.work'), n = +a.dataset.n, have = li.dataset.cat.split(' ');
        cur = { li: li, n: n };
        var tt = document.createElement('p'); tt.textContent = $('strong', li).textContent || '이름 없는 사례';
        pop.innerHTML = '<p class="adm-pop-t">' + tt.innerHTML + '</p>' +
          CATS.map(function (c) { return '<label><input type="checkbox" value="' + c[0] + '"' + (have.indexOf(c[0]) > -1 ? ' checked' : '') + '> ' + c[1] + '</label>'; }).join('') +
          '<p class="adm-pop-msg" role="status"></p><div class="adm-pop-btns"><button type="button" data-act="view">사진 보기</button><button type="button" data-act="close">닫기</button></div>';
        place(a); pop.hidden = false; $('input', pop).focus();
      }, true);
      pop.addEventListener('change', function () {
        if (!cur) return;
        var cats = $$('input:checked', pop).map(function (i) { return i.value; }), msg = $('.adm-pop-msg', pop);
        if (!cats.length) { msg.textContent = '하나 이상 골라 주세요.'; return; }
        msg.textContent = '저장 중…';
        fetch('/api/works/' + cur.n + '/cats', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Admin': '1' }, body: JSON.stringify({ cats: cats }) })
          .then(function (r) { if (!r.ok) throw new Error(); cur.li.dataset.cat = cats.join(' '); label(cur.li); msg.textContent = '저장했습니다. 각 탭에 바로 반영됩니다.'; })
          .catch(function () { msg.textContent = '저장하지 못했습니다. 관리 서버가 켜져 있는지 확인해 주세요.'; });
      });
      pop.addEventListener('click', function (e) {
        var act = e.target.dataset && e.target.dataset.act; if (!act) return;
        if (act === 'close') close();
        if (act === 'view' && cur) { var n = cur.n; close(); location.hash = '#w' + (n < 10 ? '0' : '') + n; }
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) close(); });
      document.addEventListener('click', function (e) { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.work-a')) close(); });
      var note = document.createElement('p');
      note.className = 'adm-note';
      note.textContent = '관리자 모드: 사례를 누르면 분류(LED 부스 · 행사·컨퍼런스 · TV·디스플레이)를 바로 바꿀 수 있습니다. 사례 추가·수정은 관리자 페이지에서 합니다.';
      works.parentNode.insertBefore(note, works);
    }).catch(function () {});
  }


  // ── 메인: 콘텐츠 스튜디오 입구의 작은 LED 화면 ──
  var door = $('#doorField');
  if (door) {
    var dctx = door.getContext('2d'), dlow = document.createElement('canvas'), dlx = dlow.getContext('2d'), dimg, dc, dr, dP, dpat;
    var dsize = function () {
      var w = door.clientWidth, h = door.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      dP = Math.max(3, Math.round(5 * dpr)); dc = Math.ceil(w * dpr / dP); dr = Math.ceil(h * dpr / dP);
      door.width = dc * dP; door.height = dr * dP; dlow.width = dc; dlow.height = dr; dimg = dlx.createImageData(dc, dr);
      var t = document.createElement('canvas'); t.width = t.height = dP; var tc = t.getContext('2d');
      tc.fillStyle = '#000'; tc.fillRect(0, 0, dP, dP); tc.globalCompositeOperation = 'destination-out'; tc.beginPath(); tc.arc(dP / 2, dP / 2, dP * .38, 0, 6.2832); tc.fill();
      dpat = dctx.createPattern(t, 'repeat');
    };
    var cols3 = [[255, 59, 92], [25, 226, 141], [61, 123, 255]];
    var ddraw = function (t) {
      var d = dimg.data, i = 0;
      for (var y = 0; y < dr; y++) for (var x = 0; x < dc; x++) {
        var u = x / dc * 5, v = y / dr * 2.4;
        var n = (Math.sin(u + t * .8 + Math.sin(v * 2 - t * .6) * 1.4) + Math.sin(v * 2.2 + u * .6 - t * .5) + 2) / 4;
        var k = Math.floor(n * 3) % 3, f = n * 3 - Math.floor(n * 3), a = cols3[k], b = cols3[(k + 1) % 3], br = .35 + .65 * Math.pow(n, 1.4);
        d[i++] = (a[0] + (b[0] - a[0]) * f) * br; d[i++] = (a[1] + (b[1] - a[1]) * f) * br; d[i++] = (a[2] + (b[2] - a[2]) * f) * br; d[i++] = 255;
      }
      dlx.putImageData(dimg, 0, 0); dctx.imageSmoothingEnabled = false; dctx.drawImage(dlow, 0, 0, door.width, door.height);
      dctx.fillStyle = dpat; dctx.fillRect(0, 0, door.width, door.height);
    };
    dsize(); ddraw(1.5);
    window.addEventListener('resize', function () { dsize(); ddraw(performance.now() / 1000); });
    if (!reduce) {
      var dlast = 0, dvis = true;
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { dvis = es[0].isIntersecting; }).observe(door);
      (function dloop(ms) { requestAnimationFrame(dloop); if (!dvis || document.hidden || ms - dlast < 40) return; dlast = ms; ddraw(ms / 1000); })(0);
    }
  }

})();
