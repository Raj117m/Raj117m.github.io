/* Fictional data only. No diagnoses, photos, ID numbers, phone numbers or clinical labels. */
(function () {
  'use strict';
  var TABLES = ['students', 'teachers', 'fee_invoices', 'teacher_payouts', 'skills_catalog', 'skill_assessments', 'weekly_notes'];
  var SKILLS = [
    ['sk_help', 'communication'], ['sk_greet', 'communication'],
    ['sk_button', 'daily_living'], ['sk_wash', 'daily_living'],
    ['sk_crayon', 'motor'], ['sk_ball', 'motor'],
    ['sk_turns', 'social'], ['sk_group', 'social']
  ];
  var NAMES = [
    ['Aarav Sharma', 'Neha Sharma'], ['Diya Patel', 'Kiran Patel'], ['Kabir Khan', 'Sana Khan'], ['Ananya Iyer', 'Ramesh Iyer'],
    ['Vihaan Reddy', 'Lata Reddy'], ['Ishita Banerjee', 'Mitali Banerjee'], ['Arjun Singh', 'Manpreet Singh'], ['Saanvi Joshi', 'Deepak Joshi'],
    ['Reyansh Das', 'Ruma Das'], ['Myra Fernandes', 'Joel Fernandes'], ['Advik Menon', 'Asha Menon'], ['Zoya Ansari', 'Imran Ansari'],
    ['Atharv Patil', 'Sunita Patil'], ['Kiara Kapoor', 'Rohit Kapoor'], ['Ayaan Mirza', 'Nazia Mirza'], ['Navya Rao', 'Suresh Rao'],
    ['Chandrashekharan Venkataraghavan Subramanian', 'Lakshmi Venkataraghavan Subramanian'],
    ['Rudra Chauhan', 'Pooja Chauhan'], ['Tara Bose', 'Anirban Bose'], ['Gurleen Kaur', 'Amarjit Kaur']
  ];
  var TEACHERS = [
    { id: 't1', display_name: 'Meera Nair', pay_model: 'fixed_monthly', rate_paise: 2200000 },
    { id: 't2', display_name: 'Sanjay Kulkarni', pay_model: 'per_session', rate_paise: 45000 },
    { id: 't3', display_name: 'Farida Sheikh', pay_model: 'fixed_monthly', rate_paise: 1850000 },
    { id: 't4', display_name: 'Harpreet Gill', pay_model: 'per_session', rate_paise: 50000 }
  ];
  var NOTES = [
    'Joined circle time and passed the ball to a friend.',
    'Asked for water using a picture card.',
    'Washed hands with one gentle reminder.',
    'Enjoyed colouring and held the crayon for longer.',
    'आज अपनी बारी का इंतज़ार किया और मुस्कुराकर खेल में शामिल हुए।',
    'Said hello at the door without being asked.',
    'Tried buttoning two buttons with patient practice.'
  ];
  var MODES = ['UPI', 'Cash', 'Bank'];

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pad(n, w) { return String(n).padStart(w || 2, '0'); }
  function monthKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function daysAgo(n) { var d = new Date(); d.setHours(10, 0, 0, 0); d.setDate(d.getDate() - n); return d.toISOString(); }
  function weekStart(date) {
    var d = new Date(date || Date.now()); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function lastMonths(n) {
    var out = [], now = new Date();
    for (var i = n - 1; i >= 0; i--) out.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    return out;
  }

  function build(count) {
    var r = rng(20260), months = lastMonths(12), labels = window.I18N;
    var teachers = TEACHERS.map(function (t) { return Object.assign({}, t); });
    var skills = SKILLS.map(function (s) {
      return { id: s[0], area: s[1], label_en: labels.en['skill.' + s[0]], label_hi: labels.hi['skill.' + s[0]] };
    });
    var students = [], invoices = [], assessments = [], notes = [], receipt = 0;

    for (var i = 0; i < count; i++) {
      var base = NAMES[i % NAMES.length];
      var copyNo = Math.floor(i / NAMES.length);
      var suffix = copyNo ? ' ' + (copyNo + 1) : '';
      var id = 's' + pad(i + 1, 3);
      var fee = [250000, 300000, 350000, 400000, 450000][Math.floor(r() * 5)];
      students.push({
        id: id, display_name: base[0] + suffix,
        dob: (2011 + Math.floor(r() * 9)) + '-' + pad(1 + Math.floor(r() * 12)) + '-' + pad(1 + Math.floor(r() * 28)),
        guardian_name: base[1], monthly_fee_paise: fee,
        assigned_teacher_id: teachers[i % 4].id,
        consent_status: i % 11 === 7 ? 'pending' : 'verified'
      });

      months.forEach(function (m, mi) {
        var age = months.length - 1 - mi, roll = r(), status;
        if (age === 0) status = roll < 0.55 ? 'paid' : roll < 0.7 ? 'partial' : 'pending';
        else if (age === 1) status = roll < 0.85 ? 'paid' : roll < 0.93 ? 'partial' : 'pending';
        else status = roll < 0.975 ? 'paid' : 'partial';
        if (i === 0) status = age === 0 ? 'pending' : 'paid';   // the demo parent's child
        var paid = status === 'paid' ? fee : status === 'partial' ? Math.round(fee / 2) : 0;
        if (paid) receipt++;
        invoices.push({
          id: 'f_' + id + '_' + m, student_id: id, month: m, due_paise: fee, paid_paise: paid, status: status,
          payment_mode: paid ? MODES[Math.floor(r() * 3)] : '',
          receipt_no: paid ? 'SL-' + m.slice(2).replace('-', '') + '-' + pad(receipt, 4) : '',
          paid_on: paid ? new Date(+m.slice(0, 4), +m.slice(5) - 1, age === 0 ? 3 : 8, 11).toISOString() : ''
        });
      });

      skills.forEach(function (s, si) {
        var roll = r(), level = roll < 0.25 ? 1 : roll < 0.65 ? 2 : 3;
        if (i === 0) level = [2, 3, 2, 3, 2, 1, 2, 3][si];
        [[45, Math.max(1, level - 1)], [9, level]].forEach(function (h) {
          assessments.push({
            id: 'as_' + id + '_' + s.id + '_' + h[0], student_id: id, skill_id: s.id,
            teacher_id: teachers[i % 4].id, level: h[1], date: daysAgo(h[0])
          });
        });
      });

      var first = i === 0;
      notes.push({
        id: 'wn_' + id + '_seed', student_id: id, teacher_id: teachers[i % 4].id,
        week_start: weekStart(daysAgo(first ? 0 : 9)),
        text: first ? 'Aarav practised buttoning his shirt with a gentle cue today.' : NOTES[i % NOTES.length],
        created_at: daysAgo(first ? 0 : 9)
      });
    }

    var payouts = [];
    teachers.forEach(function (t, ti) {
      months.forEach(function (m, mi) {
        var current = mi === months.length - 1;
        var sessions = t.pay_model === 'per_session' ? (current ? 14 : 30 + ((mi * 7 + ti * 3) % 12)) : 0;
        var due = t.pay_model === 'per_session' ? sessions * t.rate_paise : t.rate_paise;
        payouts.push({
          id: 'p_' + t.id + '_' + m, teacher_id: t.id, month: m, sessions_count: sessions,
          due_paise: due, paid_paise: current ? 0 : due, status: current ? 'pending' : 'paid'
        });
      });
    });

    return {
      students: students, teachers: teachers, fee_invoices: invoices, teacher_payouts: payouts,
      skills_catalog: skills, skill_assessments: assessments, weekly_notes: notes
    };
  }

  window.demoSeed = {
    tables: TABLES,
    weekStart: weekStart,
    months: lastMonths,
    load: function (count) {
      var data = build(count || NAMES.length);
      return Promise.all(TABLES.map(function (t) { return window.storageAdapter.replaceAll(t, data[t]); }));
    }
  };
})();
