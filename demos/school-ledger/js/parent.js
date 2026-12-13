/* A parent login is tied to one child. Only that child's rows are ever queried. */
(function () {
  'use strict';
  var SL = window.SL, db = SL.db, t = SL.t, esc = SL.esc, money = SL.money;
  var CHILD_ID = 's001';   // the demo login
  var AREAS = ['communication', 'daily_living', 'motor', 'social'];
  var C = 201.06;          // circumference for r = 32

  function areaData(area, skills, latest) {
    var rows = skills.filter(function (k) { return k.area === area; }).map(function (k) {
      return { label: SL.lang === 'hi' ? k.label_hi : k.label_en, level: latest[k.id] ? latest[k.id].level : 0 };
    });
    var total = rows.length;
    var at = function (n) { return rows.filter(function (r) { return r.level === n; }).length; };
    return { area: area, rows: rows, total: total, alone: at(3), prompt: at(2), steps: SL.sum(rows, 'level'), fill: total ? SL.sum(rows, 'level') / (total * 3) : 0 };
  }
  function ring(a) {
    var label = t('parent.ringLabel', { area: t('area.' + a.area), alone: a.alone, total: a.total, prompt: a.prompt });
    return '<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="' + esc(label) + '">' +
      '<circle class="ring-track" cx="40" cy="40" r="32"/>' +
      (a.fill ? '<circle class="ring-fill" cx="40" cy="40" r="32" transform="rotate(-90 40 40)" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - a.fill)).toFixed(2) + '"/>' : '') +
      '<text x="40" y="41" text-anchor="middle" dominant-baseline="middle">' + a.steps + '/' + (a.total * 3) + '</text></svg>';
  }
  function areaBlock(a) {
    return '<section class="area-ring">' + ring(a) + '<div><h3>' + t('area.' + a.area) + '</h3><ul>' +
      a.rows.map(function (r) { return '<li><span>' + esc(r.label) + '</span>' + SL.levelPill(r.level) + '</li>'; }).join('') + '</ul></div></section>';
  }

  SL.views.parent = function (el) {
    return Promise.all([
      db.get('students', CHILD_ID), db.list('skills_catalog'), db.query('skill_assessments', { student_id: CHILD_ID }),
      db.query('weekly_notes', { student_id: CHILD_ID }), db.query('fee_invoices', { student_id: CHILD_ID }), db.list('teachers')
    ]).then(function (res) {
      var child = res[0];
      if (!child) { el.innerHTML = '<div class="page"><p class="empty card">' + t('parent.none') + '</p></div>'; return; }
      var skills = res[1], latest = SL.latest(res[2]);
      var note = res[3].filter(function (n) { return n.text; }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); })[0];
      var teacherName = function (id) { var x = res[5].find(function (y) { return y.id === id; }); return x ? x.display_name : ''; };
      var invoices = res[4].sort(function (a, b) { return b.month.localeCompare(a.month); });
      var receipts = invoices.filter(function (f) { return f.paid_paise > 0; });
      var open = invoices.filter(function (f) { return f.status !== 'paid'; });
      var areas = AREAS.map(function (a) { return areaData(a, skills, latest); }).filter(function (a) { return a.total; });
      var hasSkills = areas.length && Object.keys(latest).length;
      var rings = hasSkills ? '<div class="rings">' + areas.map(areaBlock).join('') + '</div>' : '<p class="empty">' + t('parent.noSkills') + '</p>';
      var noteHtml = note ? '<blockquote>' + esc(note.text) + '</blockquote><p class="hint">' + esc(t('parent.noteBy', { name: teacherName(note.teacher_id) })) + ' · ' + SL.date(note.created_at) + '</p>' :
        '<p class="empty">' + t('parent.noNote') + '</p>';
      var row = function (label, value) { return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'; };

      el.innerHTML = '<div class="page wide screen"><div class="head"><h1 class="child-name">' + esc(t('parent.title', { name: child.display_name })) + '</h1>' +
        '<button type="button" class="bx bx-down" id="print">' + SL.icon('print', 'ico') + '<span>' + t('act.print') + '</span></button></div>' +
        '<div class="parentgrid"><div><section class="card"><h2>' + t('parent.note') + '</h2>' + noteHtml + '</section>' +
        '<section class="card"><h2>' + t('parent.skills') + '</h2>' + rings + (hasSkills ? '<p class="hint">' + t('parent.ringKey') + '</p>' : '') + '</section></div>' +
        '<div>' + (open.length ? '<section class="card"><h2>' + t('parent.open') + '</h2><ul class="plain">' + open.map(function (f) {
          return '<li class="line"><span>' + SL.month(f.month) + '</span><b>' + money(f.due_paise - f.paid_paise) + '</b></li>';
        }).join('') + '</ul></section>' : '') +
        '<section class="card"><h2>' + t('parent.receipts') + '</h2>' + (receipts.length ? '<ul class="receipts">' + receipts.map(function (f) {
          return '<li><details><summary><span>' + SL.month(f.month) + '</span><b>' + money(f.paid_paise) + '</b></summary><dl>' +
            row(t('parent.receiptNo'), esc(f.receipt_no)) + row(t('parent.for'), SL.month(f.month)) +
            row(t('parent.paidOn'), SL.date(f.paid_on)) + row(t('parent.paidBy'), t('mode.' + f.payment_mode)) + '</dl></details></li>';
        }).join('') + '</ul>' : '<p class="empty">' + t('parent.noReceipts') + '</p>') + '</section></div></div></div>' +

        '<article class="report"><header><div><p class="school">' + t('app.school') + '</p><h1>' + t('print.title') + '</h1></div><p>' + t('print.demo') + '</p></header>' +
        '<dl class="meta">' + row(t('print.child'), esc(child.display_name)) + row(t('print.date'), SL.date(new Date().toISOString())) +
        row(t('print.teacher'), esc(teacherName(child.assigned_teacher_id))) + '</dl>' +
        '<h2>' + t('print.note') + '</h2>' + (note ? '<p class="pnote">' + esc(note.text) + '</p>' : '<p>' + t('parent.noNote') + '</p>') +
        '<h2>' + t('print.areas') + '</h2>' + rings +
        '<p class="legend"><b>' + t('print.legend') + ':</b> ' + [1, 2, 3].map(SL.levelPill).join(' ') + (hasSkills ? '<br>' + t('parent.ringKey') : '') + '</p>' +
        '<div class="signs"><p>' + t('print.signTeacher') + '</p><p>' + t('print.signGuardian') + '</p></div></article>';

      el.querySelector('#print').addEventListener('click', function () { window.print(); });
    });
  };
})();
