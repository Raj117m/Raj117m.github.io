/* Two tabs: #owner (fees, parents to contact, progress by teacher) and #teacher (a checklist per child). */
(function () {
  'use strict';
  var db = window.storageAdapter;
  var main = document.getElementById('main');
  var teacherId = 't1';
  var open = {};   // which child checklists are unfolded, kept across redraws

  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function money(p) { return '₹' + (p / 100).toLocaleString('en-IN'); }
  function day(iso) { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
  function monthName() { return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); }
  function sum(list) { return list.reduce(function (a, s) { return a + s.fee_paise; }, 0); }
  function count(c) { return c.filter(function (p) { return p.done_at; }).length; }
  function kids(n) { return n + (n === 1 ? ' child' : ' children'); }

  function bar(done, total) {
    return '<span class="progress"><span class="bar"><i style="width:' + (total ? Math.round(done / total * 100) : 0) +
      '%"></i></span><span class="num">' + done + ' of ' + total + '</span></span>';
  }

  function draft(s) {
    var text = 'Namaste ' + s.parent + ', a gentle reminder that the school fee of ' + money(s.fee_paise) +
      ' for ' + s.name + ' for ' + monthName() + ' is pending. Thank you.';
    return 'https://wa.me/?text=' + encodeURIComponent(text);
  }

  function dueRow(s) {
    return '<li class="due"><p class="who"><b>' + esc(s.name) + '</b><span>' + esc(s.parent) + ' · ' + money(s.fee_paise) + '</span></p>' +
      '<p class="state ' + (s.contacted_at ? 'done' : 'todo') + '">' + (s.contacted_at ? 'Contacted ' + day(s.contacted_at) : 'Not contacted yet') + '</p>' +
      '<div class="acts"><a class="btn" id="msg-' + s.id + '" href="' + draft(s) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<button type="button" class="btn" id="con-' + s.id + '" data-act="contact" data-id="' + s.id + '">' + (s.contacted_at ? 'Undo contacted' : 'Mark contacted') + '</button>' +
      '<button type="button" class="btn solid" id="pay-' + s.id + '" data-act="paid" data-id="' + s.id + '">Mark paid</button></div></li>';
  }

  function ownerView() {
    var all = db.students();
    var paid = all.filter(function (s) { return s.paid_at; });
    var due = all.filter(function (s) { return !s.paid_at; })
      .sort(function (a, b) { return (a.contacted_at ? 1 : 0) - (b.contacted_at ? 1 : 0); });
    var waiting = due.filter(function (s) { return !s.contacted_at; }).length;

    var fees = '<section aria-labelledby="h-fees"><h2 id="h-fees">Fees, ' + monthName() + '</h2>' +
      '<div class="figures"><p class="figure"><span>Collected</span><b id="collected">' + money(sum(paid)) + '</b><span>' + kids(paid.length) + '</span></p>' +
      '<p class="figure pending"><span>Pending</span><b id="pending">' + money(sum(due)) + '</b><span>' + kids(due.length) + '</span></p></div>' +
      '<h3>Parents to contact <span class="tag">' + waiting + ' not contacted yet</span></h3>' +
      (due.length ? '<ul class="list">' + due.map(dueRow).join('') + '</ul>' : '<p class="empty">Every fee for this month is paid.</p>') +
      '<details class="paid" data-key="paid"' + (open.paid ? ' open' : '') + '><summary id="sum-paid">Paid this month (' + paid.length + ')</summary><ul class="list">' +
      paid.map(function (s) {
        return '<li class="row"><p class="who"><b>' + esc(s.name) + '</b><span>' + money(s.fee_paise) + ' · ' + day(s.paid_at) + '</span></p>' +
          '<button type="button" class="btn" id="un-' + s.id + '" data-act="unpaid" data-id="' + s.id + '">Undo</button></li>';
      }).join('') + '</ul></details></section>';

    var progress = '<section aria-labelledby="h-prog"><h2 id="h-prog">Teachers and children</h2>' +
      db.teachers().map(function (t) {
        var mine = all.filter(function (s) { return s.teacher_id === t.id; });
        var done = 0, total = 0;
        mine.forEach(function (s) { done += count(s.checklist); total += s.checklist.length; });
        return '<article class="teacher"><header><h3>' + esc(t.name) + '</h3>' + bar(done, total) + '</header>' +
          mine.map(function (s) {
            var key = 'o-' + s.id;
            return '<details data-key="' + key + '"' + (open[key] ? ' open' : '') + '><summary id="' + key + '"><span class="name">' + esc(s.name) + '</span>' +
              bar(count(s.checklist), s.checklist.length) + '</summary><ul class="points read">' +
              s.checklist.map(function (p) {
                return '<li class="' + (p.done_at ? 'yes' : 'no') + '"><span>' + esc(p.text) + '</span><small>' + (p.done_at ? 'Done ' + day(p.done_at) : 'Not yet') + '</small></li>';
              }).join('') + '</ul></details>';
          }).join('') + '</article>';
      }).join('') + '</section>';

    return '<h1 class="sr">Owner</h1><div class="owner">' + fees + progress + '</div>';
  }

  function teacherView() {
    var mine = db.students().filter(function (s) { return s.teacher_id === teacherId; });
    return '<div class="teach"><h1 class="sr">Teacher</h1><label class="pick">I am <select id="pick">' +
      db.teachers().map(function (t) { return '<option value="' + t.id + '"' + (t.id === teacherId ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') +
      '</select></label><p class="hint">Tap a child to open their checklist. A tick saves at once.</p>' +
      mine.map(function (s) {
        var key = 't-' + s.id;
        return '<details class="child" data-key="' + key + '"' + (open[key] ? ' open' : '') + '><summary id="' + key + '"><span class="name">' + esc(s.name) + '</span>' +
          bar(count(s.checklist), s.checklist.length) + '</summary><ul class="points">' +
          s.checklist.map(function (p) {
            var id = 'c-' + s.id + '-' + p.id;
            return '<li><label><input type="checkbox" id="' + id + '" data-id="' + s.id + '" data-point="' + p.id + '"' + (p.done_at ? ' checked' : '') + '>' +
              '<span>' + esc(p.text) + '</span><small>' + (p.done_at ? day(p.done_at) : '') + '</small></label></li>';
          }).join('') +
          '</ul><form class="add" data-id="' + s.id + '"><input id="add-' + s.id + '" maxlength="80" placeholder="Add a point for this child" aria-label="Add a point for ' + esc(s.name) + '">' +
          '<button class="btn" type="submit">Add</button></form></details>';
      }).join('') + '</div>';
  }

  function render() {
    var tab = location.hash === '#teacher' ? 'teacher' : 'owner';
    var focused = document.activeElement && document.activeElement.id;
    main.innerHTML = tab === 'teacher' ? teacherView() : ownerView();
    ['owner', 'teacher'].forEach(function (name) {
      var a = document.getElementById('tab-' + name);
      if (name === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var again = focused && document.getElementById(focused);
    if (again && main.contains(again)) again.focus({ preventScroll: true });
  }

  main.addEventListener('toggle', function (e) {
    if (e.target.dataset.key) open[e.target.dataset.key] = e.target.open;
  }, true);

  main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var s = db.get(b.dataset.id), now = new Date().toISOString();
    if (b.dataset.act === 'contact') s.contacted_at = s.contacted_at ? null : now;
    if (b.dataset.act === 'paid') s.paid_at = now;
    if (b.dataset.act === 'unpaid') s.paid_at = null;
    db.save();
    render();
  });

  main.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'pick') { teacherId = el.value; render(); return; }
    if (!el.dataset.point) return;
    db.get(el.dataset.id).checklist.forEach(function (p) {
      if (p.id === el.dataset.point) p.done_at = el.checked ? new Date().toISOString() : null;
    });
    db.save();
    render();
  });

  main.addEventListener('submit', function (e) {
    e.preventDefault();
    var s = db.get(e.target.dataset.id), text = e.target.querySelector('input').value.trim();
    if (!text) return;
    s.checklist.push({ id: 'p' + s.checklist.length, text: text, done_at: null });
    db.save();
    e.target.reset();
    render();
  });

  var reset = document.getElementById('reset'), armed;
  reset.addEventListener('click', function () {
    if (!armed) {
      reset.textContent = 'Tap again to reset';
      armed = setTimeout(function () { armed = null; reset.textContent = 'Reset demo'; }, 4000);
      return;
    }
    clearTimeout(armed); armed = null; reset.textContent = 'Reset demo';
    db.reset(); open = {}; teacherId = 't1';
    render();
  });

  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  render();
})();
