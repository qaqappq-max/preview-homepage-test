// PREVIEW 관리자 페이지
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // 따옴표까지 바꿔서 속성값(value="...")에 넣어도 안전합니다
    var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
  var CAT = { led: 'LED 부스', event: '행사·컨퍼런스', tv: 'TV·디스플레이' };
  var toast = function (msg, bad) { var t = $('.adm-toast'); t.textContent = msg; t.classList.toggle('bad', !!bad); clearTimeout(t._h); t._h = setTimeout(function () { t.textContent = ''; }, 5000); };

  function api(method, path, body) {
    return fetch(path, {
      method: method, credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json', 'X-Admin': '1' } : { 'X-Admin': '1' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || '요청을 처리하지 못했습니다.'); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  var show = function (id) { ['offline', 'login', 'dash'].forEach(function (x) { $('#' + x).hidden = x !== id; }); $('.adm-hd-nav').hidden = id !== 'dash'; };

  // ── 시작: 서버가 켜져 있는지, 로그인했는지 ──
  if (location.protocol.indexOf('http') !== 0) { show('offline'); return; }
  fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (me) { if (me.admin) start(); else { show('login'); $('#pw').focus(); } })
    .catch(function () { show('offline'); });

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('#loginForm .form-msg'); msg.textContent = '확인 중…'; msg.classList.remove('bad');
    api('POST', '/api/login', { password: $('#pw').value }).then(function () { $('#pw').value = ''; start(); })
      .catch(function (err) { msg.textContent = err.message; msg.classList.add('bad'); $('#pw').select(); });
  });
  $('#logout').addEventListener('click', function () { api('POST', '/api/logout', {}).then(function () { show('login'); }); });

  // ── 탭 ──
  $$('.adm-tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.adm-tabs button').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
      $$('.adm-panel').forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.tab; });
    });
  });

  var WORKS = [];
  function start() {
    show('dash');
    loadWorks(); loadSite(); loadJobs();
  }

  // ── 시공사례 ──
  function loadWorks() {
    api('GET', '/api/works').then(function (w) {
      WORKS = w; renderWorks();
      var ps = {}; WORKS.forEach(function (x) { if (x.partner) ps[x.partner] = 1; });
      $('#partnerList').innerHTML = Object.keys(ps).sort().map(function (p) { return '<option value="' + esc(p) + '">'; }).join('');
    }).catch(fail);
  }
  function catsBoxes(w) {
    return '<div class="adm-cats">' + Object.keys(CAT).map(function (c) {
      return '<label><input type="checkbox" data-n="' + w.n + '" value="' + c + '"' + ((w.cats || []).indexOf(c) > -1 ? ' checked' : '') + '> ' + CAT[c] + '</label>';
    }).join('') + '</div>';
  }
  function renderWorks() {
    var q = ($('#workQ').value || '').trim().toLowerCase();
    var list = WORKS.filter(function (w) { return !q || [w.event, w.client, w.partner, w.place].join(' ').toLowerCase().indexOf(q) > -1; });
    $('#workCount').textContent = list.length + ' / ' + WORKS.length + '건';
    $('#workRows').innerHTML = list.map(function (w) {
      return '<tr><td><img src="' + esc(w.thumb) + '" alt="" loading="lazy"></td>' +
        '<td><b>' + (esc(w.event) || '(행사명 없음)') + '</b>' + esc(w.client) + (w.place ? ' · ' + esc(w.place) : '') + '</td>' +
        '<td>' + esc(w.year) + (w.year_est ? ' <small title="목록 순서로 추정한 연도">(추정)</small>' : '') + '</td>' +
        '<td>' + esc(w.partner || '직접') + '</td><td>' + catsBoxes(w) + '</td>' +
        '<td><div class="adm-row-btns"><button type="button" data-edit="' + w.n + '">수정</button><button type="button" class="del" data-del="' + w.n + '">삭제</button></div></td></tr>';
    }).join('');
  }
  $('#workQ').addEventListener('input', renderWorks);
  $('#workRows').addEventListener('change', function (e) {
    var box = e.target; if (!box.dataset.n) return;
    var n = +box.dataset.n, cats = $$('input[data-n="' + n + '"]:checked').map(function (i) { return i.value; });
    if (!cats.length) { box.checked = true; toast('분류는 하나 이상 있어야 합니다.', true); return; }
    api('POST', '/api/works/' + n + '/cats', { cats: cats }).then(function (w) { replace(w); toast('분류를 저장했습니다.'); }).catch(fail);
  });
  $('#workRows').addEventListener('click', function (e) {
    var t = e.target;
    if (t.dataset.del) {
      var w = find(+t.dataset.del);
      if (!confirm('“' + (w.event || '이 사례') + '”를 삭제할까요? 사진 파일도 함께 지워집니다.')) return;
      api('DELETE', '/api/works/' + w.n).then(function () { WORKS = WORKS.filter(function (x) { return x.n !== w.n; }); renderWorks(); toast('삭제했습니다.'); }).catch(fail);
    }
    if (t.dataset.edit) openEdit(find(+t.dataset.edit));
  });
  function find(n) { return WORKS.filter(function (w) { return w.n === n; })[0]; }
  function replace(w) { WORKS = WORKS.map(function (x) { return x.n === w.n ? w : x; }); renderWorks(); }

  // 수정 창
  var dlg = $('#editDlg'), editing = null;
  function openEdit(w) {
    editing = w;
    ['event', 'client', 'place', 'year', 'partner'].forEach(function (k) { $('#editForm [name="' + k + '"]').value = w[k] || ''; });
    $('#editForm .form-msg').textContent = '';
    dlg.showModal();
  }
  $('#editCancel').addEventListener('click', function () { dlg.close(); });
  $('#editForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = {}; ['event', 'client', 'place', 'year', 'partner'].forEach(function (k) { body[k] = $('#editForm [name="' + k + '"]').value; });
    api('POST', '/api/works/' + editing.n, body).then(function (w) { replace(w); dlg.close(); toast('수정했습니다.'); })
      .catch(function (err) { $('#editForm .form-msg').textContent = err.message; });
  });

  // 새 사례: 사진은 브라우저에서 줄여서 보냅니다
  var picked = [];
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = function () { no(new Error(file.name + ' 을(를) 읽지 못했습니다.')); };
      img.src = url;
    });
  }
  $('#w-imgs').addEventListener('change', function (e) {
    var files = Array.prototype.slice.call(e.target.files, 0, 8);
    Promise.all(files.map(shrink)).then(function (urls) {
      picked = urls;
      var box = $('#previews'); box.innerHTML = '';
      urls.forEach(function (u) { var i = new Image(); i.src = u; i.alt = ''; box.appendChild(i); });
    }).catch(function (err) { toast(err.message, true); });
  });
  $('#workForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = $('.form-msg', f);
    var cats = $$('input[name="cats"]:checked', f).map(function (i) { return i.value; });
    if (!cats.length) { msg.textContent = '분류를 하나 이상 골라 주세요.'; return; }
    if (!picked.length) { msg.textContent = '사진을 한 장 이상 올려 주세요.'; return; }
    msg.textContent = '올리는 중…';
    api('POST', '/api/works', { event: f.event.value, client: f.client.value, place: f.place.value, year: f.year.value, partner: f.partner.value, cats: cats, images: picked })
      .then(function (w) {
        WORKS.unshift(w); renderWorks(); f.reset(); picked = []; $('#previews').innerHTML = '';
        msg.textContent = ''; toast('“' + w.event + '” 사례를 추가했습니다. 시공사례 페이지 맨 앞에 보입니다.');
      }).catch(function (err) { msg.textContent = err.message; });
  });

  // ── 홈페이지 문구 ──
  function loadSite() {
    api('GET', '/api/site').then(function (s) { Object.keys(s).forEach(function (k) { var el = $('#siteForm [name="' + k + '"]'); if (el) el.value = s[k]; }); }).catch(fail);
  }
  $('#siteForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = {}; $$('#siteForm [name]').forEach(function (el) { body[el.name] = el.value; });
    var msg = $('#siteForm .form-msg'); msg.textContent = '저장 중…';
    api('POST', '/api/site', body).then(function () { msg.textContent = ''; toast('홈페이지 문구를 저장했습니다.'); }).catch(function (err) { msg.textContent = err.message; });
  });

  // ── 채용공고 ──
  var JOBS = [];
  var FIELDS = [['title', '공고 제목'], ['team', '팀'], ['career', '경력'], ['type', '고용 형태'], ['place', '근무지'], ['deadline', '마감']];
  var LISTS = [['tasks', '하는 일 (한 줄에 하나)'], ['require', '자격 요건 (한 줄에 하나)'], ['prefer', '우대 사항 (한 줄에 하나)']];
  function loadJobs() { api('GET', '/api/jobs').then(function (j) { JOBS = j; renderJobs(); }).catch(fail); }
  function renderJobs() {
    $('#jobForms').innerHTML = JOBS.map(function (j, i) {
      var id = 'j' + i;
      return '<div class="adm-job" data-i="' + i + '"><div class="adm-job-head"><b>' + (esc(j.title) || '새 공고') + '</b>' +
        '<span><label><input type="checkbox" data-k="open"' + (j.open !== false ? ' checked' : '') + '> 공개</label> ' +
        '<button type="button" class="btn btn-line btn-sm" data-rm="' + i + '">삭제</button></span></div>' +
        '<div class="form-row">' + FIELDS.map(function (f) {
          return '<div class="field"><label for="' + id + f[0] + '">' + f[1] + '</label><input id="' + id + f[0] + '" data-k="' + f[0] + '" value="' + esc(j[f[0]]) + '"></div>';
        }).join('') + '</div>' +
        '<div class="field"><label for="' + id + 'sum">한 줄 소개</label><input id="' + id + 'sum" data-k="summary" value="' + esc(j.summary) + '"></div>' +
        LISTS.map(function (f) {
          return '<div class="field"><label for="' + id + f[0] + '">' + f[1] + '</label><textarea id="' + id + f[0] + '" data-k="' + f[0] + '">' + esc((j[f[0]] || []).join('\n')) + '</textarea></div>';
        }).join('') + '</div>';
    }).join('') || '<p>등록된 공고가 없습니다.</p>';
  }
  function collectJobs() {
    return $$('.adm-job').map(function (box) {
      var j = { id: JOBS[+box.dataset.i].id };
      $$('[data-k]', box).forEach(function (el) { j[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
      return j;
    });
  }
  $('#addJob').addEventListener('click', function () {
    JOBS = collectJobs(); JOBS.push({ id: '', title: '', team: '', career: '신입 · 경력', type: '정규직', place: '경기도 구리시 고산로 1', deadline: '채용 시 마감', open: true, summary: '', tasks: [], require: [], prefer: [] });
    renderJobs();
  });
  $('#jobForms').addEventListener('click', function (e) {
    var i = e.target.dataset.rm; if (i == null) return;
    if (!confirm('이 공고를 삭제할까요? 저장하기를 눌러야 실제로 지워집니다.')) return;
    JOBS = collectJobs(); JOBS.splice(+i, 1); renderJobs();
  });
  $('#saveJobs').addEventListener('click', function () {
    var msg = $('[data-panel="jobs"] .form-msg'); msg.textContent = '저장 중…';
    api('POST', '/api/jobs', { jobs: collectJobs() }).then(function (j) { JOBS = j; renderJobs(); msg.textContent = ''; toast('채용공고를 저장했습니다.'); })
      .catch(function (err) { msg.textContent = err.message; });
  });

  // ── 비밀번호 ──
  $('#pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('#pwForm .form-msg');
    api('POST', '/api/password', { old: $('#pw-old').value, new: $('#pw-new').value })
      .then(function () { e.target.reset(); msg.textContent = ''; toast('비밀번호를 바꿨습니다.'); })
      .catch(function (err) { msg.textContent = err.message; });
  });

  function fail(err) {
    if (err && err.status === 401) { show('login'); return; }
    toast((err && err.message) || '오류가 났습니다.', true);
  }
})();
