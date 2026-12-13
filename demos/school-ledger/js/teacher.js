/* This screen never reads fee or pay tables. */
(function () {
  'use strict';
  var SL = window.SL, db = SL.db, t = SL.t, esc = SL.esc;
  var TEACHER_ID = 't1';   // the demo login
  var AREAS = ['communication', 'daily_living', 'motor', 'social'];

  function thisWeek(iso) { return window.demoSeed.weekStart(iso) === window.demoSeed.weekStart(); }

  function list(el, me, mine, assessments) {
    var done = mine.filter(function (s) {
      return assessments.some(function (a) { return a.student_id === s.id && thisWeek(a.date); });
    });
    el.innerHTML = '<div class="page"><div class="head"><h1>' + t('teach.title') + '</h1><p class="sub">' + esc(t('teach.as', { name: me.display_name })) + '</p></div>' +
      (!mine.length ? '<p class="empty card">' + t('teach.none') + '</p>' :
        '<p>' + t('teach.progress', { done: done.length, total: mine.length }) + '</p><ul class="kids">' +
        mine.map(function (s) {
          var ok = done.indexOf(s) > -1;
          return '<li><a class="kid" href="#/teacher/' + esc(s.id) + '"><span class="kid-name">' + esc(s.display_name) + '</span>' +
            '<span class="kid-state' + (ok ? ' ok' : '') + '">' + (ok ? SL.icon('check') : '') + t(ok ? 'teach.done' : 'teach.todo') + '</span></a></li>';
        }).join('') + '</ul>') + '</div>';
  }

  function child(el, me, mine, student, skills, assessments, notes) {
    var latest = SL.latest(assessments.filter(function (a) { return a.student_id === student.id; }));
    var week = window.demoSeed.weekStart();
    var note = notes.find(function (n) { return n.student_id === student.id && n.week_start === week; });
    var i = mine.findIndex(function (s) { return s.id === student.id; });
    var next = mine[(i + 1) % mine.length];

    el.innerHTML = '<div class="page child"><p><a class="bx bx-back small" href="#/teacher">' + SL.icon('back', 'arr') + '<span>' + t('teach.list') + '</span></a></p>' +
      '<h1 class="child-name">' + esc(student.display_name) + '</h1><p class="sub">' + t('teach.hint') + '</p><div class="areas">' +
      AREAS.map(function (area) {
        var own = skills.filter(function (k) { return k.area === area; });
        if (!own.length) return '';
        return '<section class="card"><h2>' + t('area.' + area) + '</h2>' + own.map(function (k) {
          var label = SL.lang === 'hi' ? k.label_hi : k.label_en;
          var now = latest[k.id] ? latest[k.id].level : 0;
          return '<div class="skill"><h3 id="h-' + k.id + '">' + esc(label) + '</h3><div class="levels" role="group" aria-labelledby="h-' + k.id + '">' +
            [1, 2, 3].map(function (n) {
              return '<button type="button" class="level lv' + n + '" data-skill="' + k.id + '" data-level="' + n + '" aria-pressed="' + (now === n) + '">' +
                SL.icon('l' + n) + '<span>' + t('level.' + n) + '</span></button>';
            }).join('') + '</div></div>';
        }).join('') + '</section>';
      }).join('') + '</div>' +
      '<form class="card noteform"><label for="note">' + t('teach.note') + '</label>' +
      '<input id="note" name="note" type="text" maxlength="160" autocomplete="off" placeholder="' + t('teach.notePh') + '" value="' + esc(note ? note.text : '') + '">' +
      '<div class="row"><button class="bx bx-save" type="submit"><span>' + t('teach.saveNote') + '</span></button>' +
      (next && next.id !== student.id ? '<a class="bx bx-next" href="#/teacher/' + esc(next.id) + '"><span>' + t('teach.next') + '</span>' + SL.icon('next', 'arr') + '</a>' : '') +
      '</div></form></div>';

    var input = el.querySelector('#note');
    function saveNote() {
      var text = input.value.trim();
      if (text === (note ? note.text : '')) return Promise.resolve(false);
      return db.upsert('weekly_notes', {
        id: note ? note.id : 'wn_' + student.id + '_' + week, student_id: student.id, teacher_id: me.id,
        week_start: week, text: text, created_at: new Date().toISOString()
      }).then(function (saved) { note = saved; SL.toast(); return true; });
    }
    el.querySelectorAll('.level').forEach(function (b) {
      b.addEventListener('click', function () {
        b.parentNode.querySelectorAll('.level').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        var now = new Date();
        db.upsert('skill_assessments', {
          id: 'as_' + student.id + '_' + b.dataset.skill + '_' + window.demoSeed.weekStart() + '_' + now.getDay(),
          student_id: student.id, skill_id: b.dataset.skill, teacher_id: me.id,
          level: Number(b.dataset.level), date: now.toISOString()
        }).then(function () { SL.toast(); });
      });
    });
    el.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); saveNote(); });
    /* a typed note is kept even if the teacher moves on without pressing Save */
    input.addEventListener('change', saveNote);
  }

  SL.views.teacher = function (el, studentId) {
    return Promise.all([
      db.get('teachers', TEACHER_ID), db.query('students', { assigned_teacher_id: TEACHER_ID }),
      db.list('skills_catalog'), db.list('skill_assessments'), db.list('weekly_notes')
    ]).then(function (res) {
      var me = res[0] || { id: TEACHER_ID, display_name: '' }, mine = res[1];
      if (!studentId) return list(el, me, mine, res[3]);
      var student = mine.find(function (s) { return s.id === studentId; });
      if (!student) {
        el.innerHTML = '<div class="page"><p class="empty card">' + t('teach.denied') + '</p><p><a class="bx bx-back" href="#/teacher"><span>' + t('teach.list') + '</span></a></p></div>';
        return;
      }
      child(el, me, mine, student, res[2], res[3], res[4]);
    });
  };
})();
