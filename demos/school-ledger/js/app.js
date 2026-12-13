(function () {
  'use strict';
  var db = window.storageAdapter;
  var SL = window.SL = { views: {}, db: db };
  var params = new URLSearchParams(location.search);
  if (params.get('lang') === 'hi' || params.get('lang') === 'en') db.prefs({ lang: params.get('lang') });

  SL.lang = db.prefs().lang === 'hi' ? 'hi' : 'en';
  SL.prefs = function (patch) { return db.prefs(patch); };

  /* ---------- text, money, dates ---------- */
  SL.t = function (name, vars) {
    var s = window.I18N[SL.lang][name];
    if (s === undefined) s = window.I18N.en[name] !== undefined ? window.I18N.en[name] : name;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] === undefined ? '' : vars[k]; }) : s;
  };
  SL.esc = function (v) {
    return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  SL.sum = function (rows, field) { return rows.reduce(function (n, r) { return n + (Number(r[field]) || 0); }, 0); };
  SL.money = function (paise) {
    var v = (Number(paise) || 0) / 100;
    var digits = v % 1 ? 2 : 0;
    return '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };
  function locale() { return SL.lang === 'hi' ? 'hi-IN' : 'en-IN'; }
  SL.month = function (m, short) {
    if (!m) return '';
    return new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString(locale(), { month: short ? 'short' : 'long', year: short ? '2-digit' : 'numeric' });
  };
  SL.date = function (iso) {
    return iso ? new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  };

  /* ---------- icons ---------- */
  var ICONS = {
    l1: '<circle cx="12" cy="12" r="5" fill="currentColor"/>',
    l2: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.5" opacity=".35"/><path d="M12 4a8 8 0 0 0 0 16" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>',
    l3: '<path d="M4.5 12.5l5 5L19.5 7" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
    l0: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    print: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    next: '<path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  SL.icon = function (name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
  };
  SL.levelPill = function (level) {
    var n = level >= 1 && level <= 3 ? level : 0;
    return '<span class="pill lv' + n + '">' + SL.icon('l' + n) + '<span>' + SL.t('level.' + n) + '</span></span>';
  };

  var toastTimer;
  SL.toast = function (text) {
    var el = document.getElementById('toast');
    el.innerHTML = SL.icon('check') + '<span>' + SL.esc(text || SL.t('act.saved')) + '</span>';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); el.textContent = ''; }, 1500);
  };

  /* latest level per skill for one child */
  SL.latest = function (assessments) {
    var out = {};
    assessments.forEach(function (a) { if (!out[a.skill_id] || a.date > out[a.skill_id].date) out[a.skill_id] = a; });
    return out;
  };

  /* ---------- routing and role separation ---------- */
  var ROLES = ['owner', 'teacher', 'parent'];
  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    return { name: parts[0] || 'home', arg: parts[1] || '' };
  }
  SL.go = function (hash) { if (location.hash === hash) SL.render(); else location.hash = hash; };
  SL.focus = function (selector) { var el = document.querySelector(selector); if (el) el.focus(); };

  function chrome(r) {
    var role = ROLES.indexOf(r.name) > -1 ? r.name : '';
    var seg = function (group, value, label, on) {
      return '<button type="button" data-' + group + '="' + value + '" aria-pressed="' + on + '">' + label + '</button>';
    };
    var size = SL.prefs().size === 'large' ? 'large' : 'normal';
    var tabs = '';
    if (role === 'owner') {
      tabs = ['fees', 'pay'].map(function (p) {
        var on = (r.arg || 'fees') === p;
        return '<a class="tab" href="#/owner/' + p + '"' + (on ? ' aria-current="page"' : '') + '>' + SL.t('nav.' + p) + '</a>';
      }).join('');
    }
    document.getElementById('topbar').innerHTML =
      '<div class="bar"><a class="brand" href="#/"><span class="mark" aria-hidden="true"></span>' + SL.t('app.name') + '</a>' +
      '<div class="tools">' +
      '<div class="bx-seg" role="group" aria-label="' + SL.t('app.language') + '">' + seg('lang', 'en', 'EN', SL.lang === 'en') + seg('lang', 'hi', 'हिं', SL.lang === 'hi') + '</div>' +
      '<div class="bx-seg" role="group" aria-label="' + SL.t('app.textSize') + '">' + seg('size', 'normal', 'A', size === 'normal') + seg('size', 'large', 'A+', size === 'large') + '</div>' +
      '</div></div>' +
      (role ? '<div class="subbar"><span class="role">' + SL.t('nav.' + role) + '</span><nav class="tabs">' + tabs + '</nav><a class="switch" href="#/">' + SL.t('app.switchRole') + '</a></div>' : '');
    document.getElementById('banner').textContent = SL.t('app.banner');
    document.querySelector('.skip').textContent = SL.t('app.skip');
    document.getElementById('foot').innerHTML =
      '<a href="#/inside">' + SL.t('nav.inside') + '</a><a href="#/behind">' + SL.t('nav.behind') + '</a>' +
      '<button type="button" class="bx bx-refresh" id="reset"><span class="lbl">' + SL.t('act.reset') + '</span></button>';
  }

  /* ---------- shared screens ---------- */
  SL.views.home = function (el) {
    var card = function (role) {
      return '<li><button type="button" class="rolecard" data-role="' + role + '"><span class="rc-name">' + SL.t('nav.' + role) + '</span>' +
        '<span class="rc-text">' + SL.t('home.' + role) + '</span>' + SL.icon('next', 'arr') + '</button></li>';
    };
    el.innerHTML = '<div class="home"><div class="hello"><h1>' + SL.t('home.title') + '</h1><p>' + SL.t('home.lead') + '</p></div>' +
      '<ul class="roles">' + card('owner') + card('teacher') + card('parent') +
      '<li><a class="rolecard quiet" href="#/behind"><span class="rc-name">' + SL.t('nav.behind') + '</span><span class="rc-text">' + SL.t('home.behind') + '</span>' + SL.icon('next', 'arr') + '</a></li></ul>' +
      '<p class="hint">' + SL.t('home.note') + '</p>' +
      '<p><a class="bx bx-fill" href="#/inside"><span>' + SL.t('nav.inside') + '</span></a></p></div>';
  };

  var INSIDE = {
    en: {
      'Owner': ['See every fee at once', 'Collected and due totals update', 'Record cash, UPI or bank', 'Gentle WhatsApp draft, you send', 'Track fixed and per-session pay'],
      'Teacher': ['Only your assigned children appear', 'One tap records each skill', 'Add a one-line weekly note', 'Fees stay hidden from teachers'],
      'Parent': ['See only your own child', 'Rings show skills at a glance', 'Read the teacher\'s weekly note', 'Keep every fee receipt handy', 'Print a clean A4 report'],
      'For everyone': ['English and Hindi, one tap', 'Larger text when you want', 'Works on phone and laptop', 'Demo resets with one button']
    },
    hi: {
      'संचालक': ['हर महीने की फ़ीस एक साथ', 'प्राप्त और बाकी तुरंत जुड़ें', 'नकद, यूपीआई या बैंक दर्ज करें', 'विनम्र संदेश, भेजते आप हैं', 'तय और प्रति सत्र भुगतान'],
      'शिक्षक': ['केवल अपने सौंपे गए बच्चे', 'हर कौशल एक स्पर्श में', 'एक पंक्ति का साप्ताहिक नोट', 'शिक्षक को फ़ीस नहीं दिखती'],
      'अभिभावक': ['केवल अपने बच्चे की जानकारी', 'गोल घेरे से प्रगति समझें', 'शिक्षक का साप्ताहिक नोट पढ़ें', 'हर फ़ीस रसीद पास रखें', 'साफ़ A4 रिपोर्ट आसानी से छापें'],
      'सबके लिए': ['हिंदी और अंग्रेज़ी, एक स्पर्श', 'चाहें तो बड़े अक्षर करें', 'फ़ोन और लैपटॉप दोनों पर', 'एक बटन से डेमो रीसेट']
    }
  };
  SL.views.inside = function (el) {
    var groups = INSIDE[SL.lang];
    el.innerHTML = '<div class="page"><h1>' + SL.t('nav.inside') + '</h1><div class="cols">' +
      Object.keys(groups).map(function (g) {
        return '<section class="card"><h2>' + g + '</h2><ul class="bullets">' + groups[g].map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul></section>';
      }).join('') + '</div></div>';
  };

  SL.views.behind = function (el) {
    var rows = [
      ['Where data lives', 'Fake data, stored in this browser only.', 'An encrypted database, with regular backups.'],
      ['Who can get in', 'Anyone can pick any role.', 'Private logins for owner, teachers and parents.'],
      ['Who sees what', 'Screens show how the roles are separated.', 'Role-based access, checked by the server on every request.'],
      ['Guardian consent', 'A sample flag on each fictional child.', 'Verified guardian consent, recorded at admission.'],
      ['History of changes', 'None.', 'An audit log of who changed what, and when.'],
      ['Your data rights', 'Reset demo clears it.', 'Export and erase on request.']
    ];
    el.innerHTML = '<div class="page" lang="en"><h1>Behind the Scenes</h1>' +
      '<p class="lead">This demo shows how the software would feel to use. It is not ready to hold real children\'s records.</p>' +
      '<div class="card compare"><table><thead><tr><th scope="col">Topic</th><th scope="col">This demo</th><th scope="col">Live software</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td data-label="This demo">' + r[1] + '</td><td data-label="Live software">' + r[2] + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<p>Before going live, the school owner should confirm their legal duties for children\'s data with a privacy lawyer.</p>' +
      '<section class="card"><h2>Try it with a bigger school</h2><p>Loads 150 fictional children to show that the screens stay quick. Reset demo brings back the usual 20.</p>' +
      '<p><button type="button" class="bx bx-next" id="stress"><span>Load 150 test children</span></button></p></section></div>';
  };

  /* ---------- render ---------- */
  var renderNo = 0, lastHash = null;
  SL.render = function () {
    var r = route(), main = document.getElementById('main'), mine = ++renderNo;
    var p = SL.prefs();
    if (ROLES.indexOf(r.name) > -1 && p.role !== r.name) { location.replace('#/'); return Promise.resolve(); }
    document.documentElement.lang = SL.lang;
    document.documentElement.dataset.size = p.size === 'large' ? 'large' : 'normal';
    chrome(r);
    var view = SL.views[r.name] || SL.views.home;
    var box = document.createElement('div');
    return Promise.resolve(view(box, r.arg)).then(function () {
      if (mine !== renderNo) return;          // a newer screen won
      var samePage = lastHash === location.hash;
      lastHash = location.hash;
      var y = window.scrollY;
      main.replaceChildren(box);
      window.scrollTo(0, samePage ? y : 0);
    });
  };

  var resetArmed = 0;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button, a');
    if (!b) return;
    if (b.classList.contains('skip')) { e.preventDefault(); document.getElementById('main').focus(); return; }
    if (b.dataset.lang) {
      SL.lang = b.dataset.lang;
      SL.prefs({ lang: SL.lang });
      SL.render().then(function () { SL.focus('[data-lang="' + SL.lang + '"]'); });
    } else if (b.dataset.size) {
      SL.prefs({ size: b.dataset.size });
      SL.render().then(function () { SL.focus('[data-size="' + b.dataset.size + '"]'); });
    } else if (b.dataset.role) {
      SL.prefs({ role: b.dataset.role });
      SL.go('#/' + b.dataset.role);
    } else if (b.id === 'reset') {
      if (Date.now() - resetArmed > 4000) {
        resetArmed = Date.now();
        b.querySelector('.lbl').textContent = SL.t('act.resetConfirm');
        setTimeout(function () { var l = b.querySelector('.lbl'); if (l) l.textContent = SL.t('act.reset'); }, 4000);
        return;
      }
      resetArmed = 0;
      SL.prefs({ month: '', filter: 'all' });
      window.demoSeed.load().then(SL.render).then(function () { SL.toast(); });
    } else if (b.id === 'stress') {
      window.demoSeed.load(150).then(function () { SL.toast('150 children loaded'); });
    }
  });

  window.addEventListener('hashchange', function () {
    SL.render().then(function () { document.getElementById('main').focus({ preventScroll: true }); });
  });
  window.addEventListener('storage', function () { db.forget(); SL.render(); });

  SL.start = function () {
    var ready = db.isEmpty() ? window.demoSeed.load() : Promise.resolve();
    ready.then(SL.render);
  };
})();
